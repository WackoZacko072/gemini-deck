import React, { useState, useEffect } from 'react';
import {
  X,
  Star,
  Copy,
  Check,
  Pencil,
  Trash2,
  QrCode,
  Image as ImageIcon,
  Sun,
  Calendar,
  StickyNote,
  FlipHorizontal2,
} from 'lucide-react';
import type { MembershipCard } from '../types/card';
import { getCategoryMeta } from '../types/card';
import { BarcodeDisplay } from './BarcodeDisplay';
import { ModalPortal } from './ModalPortal';

interface CardDetailModalProps {
  card: MembershipCard;
  onClose: () => void;
  onEdit: (card: MembershipCard) => void;
  onDelete: (cardId: string) => void;
  onToggleFavorite: (card: MembershipCard) => void;
}

type ActiveView = 'barcode' | 'frontPhoto' | 'backPhoto';

export const CardDetailModal: React.FC<CardDetailModalProps> = ({
  card,
  onClose,
  onEdit,
  onDelete,
  onToggleFavorite,
}) => {
  const hasBarcode = card.barcodeNumber.trim().length > 0;
  const hasFrontPhoto = Boolean(card.photoDataUrl);
  const hasBackPhoto = Boolean(card.backPhotoDataUrl);

  const initialView: ActiveView =
    card.displayMode === 'photo' && hasFrontPhoto
      ? 'frontPhoto'
      : hasBarcode
      ? 'barcode'
      : hasFrontPhoto
      ? 'frontPhoto'
      : 'barcode';

  const [activeView, setActiveView] = useState<ActiveView>(initialView);
  const [scanBoost, setScanBoost] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Keep screen awake while viewing barcode (supported in modern mobile browsers)
  useEffect(() => {
    let wakeLock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (nav.wakeLock) {
      nav.wakeLock
        .request('screen')
        .then((lock) => {
          wakeLock = lock;
        })
        .catch(() => {
          // ignore if unavailable
        });
    }
    return () => {
      if (wakeLock) {
        void wakeLock.release();
      }
    };
  }, []);

  const handleCopyNumber = async () => {
    if (!hasBarcode) return;
    try {
      await navigator.clipboard.writeText(card.barcodeNumber.trim());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const category = getCategoryMeta(card.category);

  return (
    <ModalPortal onClose={onClose}>
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 transition-colors duration-200 animate-fade-scale ${
          scanBoost
            ? 'bg-white'
            : 'bg-slate-900/60 dark:bg-black/75 backdrop-blur-xs'
        }`}
        onClick={onClose}
      >
        <div
          className={`w-full max-w-lg max-h-[92vh] rounded-3xl overflow-hidden flex flex-col transition-all ${
            scanBoost
              ? 'bg-white border border-slate-200 shadow-none'
              : 'bg-white dark:bg-[#18191b] border border-slate-200/90 dark:border-[#26282a] shadow-2xl'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Branded Header */}
          <div
            className="relative px-6 py-5 text-white overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${card.color}, ${card.color}dd)`,
            }}
          >
            <div className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-white/15 blur-2xl pointer-events-none" />
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-black/20 backdrop-blur-xs">
                    {category.label}
                  </span>
                  {card.memberTier && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/20 backdrop-blur-xs">
                      {card.memberTier}
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-2xl font-bold tracking-tight truncate">{card.name}</h2>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(card)}
                  className="p-2 rounded-full bg-black/15 hover:bg-black/25 text-white transition-colors cursor-pointer"
                  title={card.isFavorite ? 'Remove favorite' : 'Favorite card'}
                >
                  <Star
                    className={`w-4 h-4 ${card.isFavorite ? 'fill-amber-300 text-amber-300' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-full bg-black/15 hover:bg-black/25 text-white transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {/* View Switcher Pills (if multiple views exist) */}
            {(hasBarcode && hasFrontPhoto) || hasBackPhoto ? (
              <div className="flex items-center justify-center gap-1.5 p-1 rounded-full bg-slate-100 dark:bg-[#202123] w-fit mx-auto">
                {hasBarcode && (
                  <button
                    type="button"
                    onClick={() => setActiveView('barcode')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      activeView === 'barcode'
                        ? 'bg-white dark:bg-[#26282a] text-blue-600 dark:text-[#8ab4f8] shadow-xs'
                        : 'text-slate-600 dark:text-[#9aa0a6]'
                    }`}
                  >
                    <QrCode className="w-3.5 h-3.5" /> Barcode
                  </button>
                )}
                {hasFrontPhoto && (
                  <button
                    type="button"
                    onClick={() => setActiveView('frontPhoto')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      activeView === 'frontPhoto'
                        ? 'bg-white dark:bg-[#26282a] text-blue-600 dark:text-[#8ab4f8] shadow-xs'
                        : 'text-slate-600 dark:text-[#9aa0a6]'
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" /> Front Photo
                  </button>
                )}
                {hasBackPhoto && (
                  <button
                    type="button"
                    onClick={() => setActiveView('backPhoto')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      activeView === 'backPhoto'
                        ? 'bg-white dark:bg-[#26282a] text-blue-600 dark:text-[#8ab4f8] shadow-xs'
                        : 'text-slate-600 dark:text-[#9aa0a6]'
                    }`}
                  >
                    <FlipHorizontal2 className="w-3.5 h-3.5" /> Back Photo
                  </button>
                )}
              </div>
            ) : null}

            {/* Main Scannable Content */}
            {activeView === 'frontPhoto' && card.photoDataUrl ? (
              <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-[#26282a] bg-slate-50 dark:bg-[#0f0f10]">
                <img
                  src={card.photoDataUrl}
                  alt={`${card.name} front`}
                  className="w-full max-h-72 object-contain mx-auto"
                />
              </div>
            ) : activeView === 'backPhoto' && card.backPhotoDataUrl ? (
              <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-[#26282a] bg-slate-50 dark:bg-[#0f0f10]">
                <img
                  src={card.backPhotoDataUrl}
                  alt={`${card.name} back`}
                  className="w-full max-h-72 object-contain mx-auto"
                />
              </div>
            ) : (
              <BarcodeDisplay value={card.barcodeNumber} format={card.barcodeFormat} />
            )}

            {/* Quick Checkout Controls */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {hasBarcode && (
                <button
                  type="button"
                  onClick={handleCopyNumber}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-slate-100 dark:bg-[#202123] hover:bg-slate-200/80 dark:hover:bg-[#26282a] text-slate-700 dark:text-[#e8eaed] transition-colors cursor-pointer google-btn-press"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" /> Copied Number
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy Number
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setScanBoost((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer google-btn-press ${
                  scanBoost
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-slate-100 dark:bg-[#202123] hover:bg-slate-200/80 dark:hover:bg-[#26282a] text-slate-700 dark:text-[#e8eaed]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                {scanBoost ? 'Exit Scan Boost' : 'Bright Scan Mode'}
              </button>
            </div>

            {/* Metadata (Expiration / Notes) */}
            {(card.expirationDate || card.notes) && (
              <div className="rounded-2xl bg-slate-50 dark:bg-[#202123]/70 border border-slate-200/70 dark:border-[#26282a] p-4 space-y-2.5 text-xs">
                {card.expirationDate && (
                  <div className="flex items-center gap-2 text-slate-700 dark:text-[#e8eaed]">
                    <Calendar className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    <span className="font-semibold">Expires:</span>
                    <span>{card.expirationDate}</span>
                  </div>
                )}
                {card.notes && (
                  <div className="flex items-start gap-2 text-slate-700 dark:text-[#c4c7c5]">
                    <StickyNote className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                    <p className="whitespace-pre-wrap leading-relaxed">{card.notes}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bottom Action Bar */}
          <div className="px-6 py-4 border-t border-slate-100 dark:border-[#26282a] flex items-center justify-between gap-3">
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                  Delete this card?
                </span>
                <button
                  type="button"
                  onClick={() => onDelete(card.id)}
                  className="px-3 py-1.5 rounded-full text-xs font-bold bg-red-600 hover:bg-red-700 text-white cursor-pointer"
                >
                  Yes, Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-[#c4c7c5] hover:bg-slate-100 dark:hover:bg-[#202123] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            )}

            <button
              type="button"
              onClick={() => onEdit(card)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-[#8ab4f8] hover:bg-blue-100 dark:hover:bg-blue-500/25 transition-colors cursor-pointer google-btn-press"
            >
              <Pencil className="w-3.5 h-3.5" /> Edit Card
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
