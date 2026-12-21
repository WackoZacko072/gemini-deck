import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { X, Camera, ImagePlus, AlertCircle } from 'lucide-react';
import { ModalPortal } from './ModalPortal';
import type { BarcodeFormat } from '../types/card';

interface BarcodeScannerModalProps {
  onDetected: (value: string, format: BarcodeFormat) => void;
  onClose: () => void;
}

function mapDetectedFormat(formatName?: string): BarcodeFormat {
  if (!formatName) return 'AUTO';
  const upper = formatName.toUpperCase();
  if (upper.includes('QR')) return 'QR';
  if (upper.includes('EAN_13') || upper === 'EAN13') return 'EAN13';
  if (upper.includes('EAN_8') || upper === 'EAN8') return 'EAN8';
  if (upper.includes('UPC')) return 'UPC';
  if (upper.includes('CODE_39') || upper === 'CODE39') return 'CODE39';
  if (upper.includes('ITF')) return 'ITF';
  if (upper.includes('CODE_128') || upper === 'CODE128') return 'CODE128';
  return 'AUTO';
}

const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.CODABAR,
  Html5QrcodeSupportedFormats.QR_CODE,
];

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  onDetected,
  onClose,
}) => {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const hasDetectedRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'error'>('starting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stopScanner = async () => {
    const instance = scannerRef.current;
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch {
      // ignore cleanup errors
    }
    scannerRef.current = null;
  };

  useEffect(() => {
    let cancelled = false;
    const regionId = 'gemini-deck-barcode-reader';

    const startCamera = async () => {
      try {
        const html5Qr = new Html5Qrcode(regionId, {
          formatsToSupport: SUPPORTED_FORMATS,
          verbose: false,
        });
        scannerRef.current = html5Qr;

        await html5Qr.start(
          { facingMode: 'environment' },
          {
            fps: 12,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
              const width = Math.min(Math.floor(viewfinderWidth * 0.85), 320);
              const height = Math.min(Math.floor(viewfinderHeight * 0.55), 180);
              return { width: Math.max(width, 180), height: Math.max(height, 120) };
            },
            aspectRatio: 1.333,
          },
          (decodedText, decodedResult) => {
            if (hasDetectedRef.current || cancelled) return;
            hasDetectedRef.current = true;
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
              navigator.vibrate(40);
            }
            const detectedFmt = mapDetectedFormat(decodedResult?.result?.format?.formatName);
            void stopScanner().finally(() => {
              onDetected(decodedText.trim(), detectedFmt);
            });
          },
          () => {
            // Frame had no barcode — keep scanning
          }
        );

        if (!cancelled) {
          setCameraState('active');
        }
      } catch (err) {
        console.error('Camera start failed:', err);
        if (!cancelled) {
          setCameraState('error');
          setErrorMsg(
            'Could not access the camera. Allow camera permissions in your browser, or pick a barcode photo below.'
          );
        }
      }
    };

    const timer = setTimeout(() => {
      void startCamera();
    }, 80);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      void stopScanner();
    };
  }, [onDetected]);

  const handleScanFromImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    try {
      await stopScanner();
      const fileScanner = new Html5Qrcode('gemini-deck-barcode-file-reader', {
        formatsToSupport: SUPPORTED_FORMATS,
        verbose: false,
      });
      const result = await fileScanner.scanFileV2(file, false);
      fileScanner.clear();
      const fmt = mapDetectedFormat(result?.result?.format?.formatName);
      onDetected(result.decodedText.trim(), fmt);
    } catch {
      setErrorMsg('No barcode or QR code detected in that image. Try a clearer photo.');
    }
  };

  return (
    <ModalPortal onClose={onClose}>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-xs animate-fade-scale"
        onClick={onClose}
      >
        <div
          className="w-full max-w-md bg-white dark:bg-[#18191b] rounded-3xl border border-slate-200/90 dark:border-[#26282a] shadow-2xl overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-slate-100 dark:border-[#26282a] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-[#8ab4f8] flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-[#f8f9fa]">
                  Scan Membership Card
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#8e9196]">
                  Point your camera at the barcode or QR code
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#202123] cursor-pointer"
              aria-label="Close scanner"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Camera Viewfinder */}
          <div className="p-4 space-y-3">
            <div className="relative rounded-2xl overflow-hidden bg-black min-h-[260px] flex items-center justify-center">
              <div id="gemini-deck-barcode-reader" className="w-full" />
              <div id="gemini-deck-barcode-file-reader" className="hidden" />

              {cameraState === 'starting' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/80 text-xs">
                  <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Starting camera...</span>
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 text-amber-800 dark:text-amber-300 text-xs">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Fallback: Scan from Photo / Screenshot */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleScanFromImage}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-slate-100 dark:bg-[#202123] hover:bg-slate-200/80 dark:hover:bg-[#26282a] text-xs sm:text-sm font-semibold text-slate-700 dark:text-[#e8eaed] transition-colors cursor-pointer google-btn-press"
            >
              <ImagePlus className="w-4 h-4 text-blue-600 dark:text-[#8ab4f8]" />
              Or scan from a saved photo
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
