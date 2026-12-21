import React, { useEffect, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';
import type { BarcodeFormat } from '../types/card';

interface BarcodeDisplayProps {
  value: string;
  format: BarcodeFormat;
  compact?: boolean;
  showValue?: boolean;
  className?: string;
}

function isValidUpcA(digits: string): boolean {
  if (!/^\d{12}$/.test(digits)) return false;
  let oddSum = 0;
  let evenSum = 0;
  for (let i = 0; i < 11; i++) {
    const n = Number(digits[i]);
    if (i % 2 === 0) oddSum += n;
    else evenSum += n;
  }
  const check = (10 - ((oddSum * 3 + evenSum) % 10)) % 10;
  return check === Number(digits[11]);
}

function isValidEan13(digits: string): boolean {
  if (!/^\d{13}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const n = Number(digits[i]);
    sum += i % 2 === 0 ? n : n * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  return check === Number(digits[12]);
}

function isValidEan8(digits: string): boolean {
  if (!/^\d{8}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 7; i++) {
    const n = Number(digits[i]);
    sum += i % 2 === 0 ? n * 3 : n;
  }
  const check = (10 - (sum % 10)) % 10;
  return check === Number(digits[7]);
}

export function resolveBarcodeFormat(value: string, requested: BarcodeFormat): Exclude<BarcodeFormat, 'AUTO'> {
  if (requested !== 'AUTO') return requested;
  const trimmed = value.trim();
  if (isValidEan13(trimmed)) return 'EAN13';
  if (isValidUpcA(trimmed)) return 'UPC';
  if (isValidEan8(trimmed)) return 'EAN8';
  return 'CODE128';
}

export const BarcodeDisplay: React.FC<BarcodeDisplayProps> = ({
  value,
  format,
  compact = false,
  showValue = true,
  className = '',
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [resolvedFormat, setResolvedFormat] = useState<string>('');
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const trimmed = value.trim();

  useEffect(() => {
    setErrorMsg(null);
    setFallbackNotice(null);

    if (!trimmed) {
      setQrDataUrl(null);
      setResolvedFormat('');
      return;
    }

    const targetFormat = resolveBarcodeFormat(trimmed, format);

    if (targetFormat === 'QR') {
      let cancelled = false;
      QRCode.toDataURL(trimmed, {
        width: compact ? 180 : 320,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      })
        .then((url) => {
          if (!cancelled) {
            setQrDataUrl(url);
            setResolvedFormat('QR CODE');
          }
        })
        .catch(() => {
          if (!cancelled) {
            setErrorMsg('Could not generate QR code for this value.');
          }
        });
      return () => {
        cancelled = true;
      };
    }

    setQrDataUrl(null);
    const svg = svgRef.current;
    if (!svg) return;

    const render1D = (fmt: string, val: string) => {
      JsBarcode(svg, val, {
        format: fmt,
        lineColor: '#000000',
        background: '#FFFFFF',
        width: compact ? 1.7 : 2.3,
        height: compact ? 48 : 88,
        displayValue: showValue && !compact,
        font: "'Google Sans Mono', monospace",
        fontSize: 15,
        textMargin: 6,
        margin: compact ? 6 : 12,
      });
    };

    try {
      render1D(targetFormat, trimmed);
      setResolvedFormat(targetFormat === 'UPC' ? 'UPC-A' : targetFormat);
    } catch {
      // If strict format (like EAN13/UPC/ITF) fails validation, safely fall back to CODE128
      try {
        render1D('CODE128', trimmed);
        setResolvedFormat('CODE128');
        if (format !== 'AUTO') {
          setFallbackNotice(`"${trimmed}" isn't valid ${format} — encoded as Code 128 instead.`);
        }
      } catch {
        setErrorMsg('Unsupported characters for 1D barcode. Try switching format to QR Code.');
      }
    }
  }, [trimmed, format, compact, showValue]);

  if (!trimmed) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 dark:border-[#383a3d] bg-slate-50/70 dark:bg-[#202123]/60 text-slate-400 dark:text-[#8e9196] ${
          compact ? 'py-4 px-3 text-[11px]' : 'py-8 px-4 text-xs'
        } ${className}`}
      >
        No barcode number added
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div
        className={`rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-amber-800 dark:text-amber-300 text-xs px-4 py-3 text-center ${className}`}
      >
        {errorMsg}
      </div>
    );
  }

  const isQR = resolveBarcodeFormat(trimmed, format) === 'QR';

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div
        className={`w-full bg-white rounded-2xl flex flex-col items-center justify-center overflow-hidden border border-slate-200/80 shadow-2xs ${
          compact ? 'px-2.5 py-2' : 'px-4 py-4'
        }`}
      >
        {isQR ? (
          qrDataUrl ? (
            <div className="flex flex-col items-center">
              <img
                src={qrDataUrl}
                alt={`QR code for ${trimmed}`}
                className={compact ? 'w-20 h-20 object-contain' : 'w-48 h-48 sm:w-56 sm:h-56 object-contain'}
              />
              {showValue && !compact && (
                <span className="mt-2 font-mono text-sm font-semibold tracking-wider text-slate-900 select-all">
                  {trimmed}
                </span>
              )}
            </div>
          ) : (
            <div className={compact ? 'w-20 h-20 animate-pulse bg-slate-100 rounded-lg' : 'w-48 h-48 animate-pulse bg-slate-100 rounded-xl'} />
          )
        ) : (
          <svg
            ref={svgRef}
            className={`max-w-full h-auto ${compact ? 'max-h-[60px]' : 'max-h-[130px]'}`}
            aria-label={`Barcode ${trimmed}`}
          />
        )}
      </div>

      {!compact && resolvedFormat && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-500 dark:text-[#9aa0a6]">
          <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-[#202123] font-semibold tracking-wide">
            {resolvedFormat}
          </span>
          {fallbackNotice && (
            <span className="text-amber-600 dark:text-amber-400 font-medium">{fallbackNotice}</span>
          )}
        </div>
      )}
    </div>
  );
};
