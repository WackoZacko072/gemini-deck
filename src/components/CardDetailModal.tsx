import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Star,
  Copy,
  Check,
  Pencil,
  Trash2,
  Sun,
  Calendar,
  StickyNote,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  BARCODE_FORMATS,
  CARD_COLORS,
  type BarcodeFormat,
  type MembershipCard,
} from '../types/card';
import { BarcodeDisplay } from './BarcodeDisplay';
import { BannerPicker } from './BannerPicker';
import { ModalPortal } from './ModalPortal';
import { getBannerStyle } from '../utils/bannerPresets';

interface CardDetailModalProps {
  card: MembershipCard;
  cardIndex?: number;
  totalCards?: number;
  onNavigate?: (direction: 'prev' | 'next') => void;
  onClose: () => void;
  onUpdateCard: (updated: MembershipCard) => Promise<void> | void;
  onDelete: (cardId: string) => void;
  onToggleFavorite: (card: MembershipCard) => void;
}

export const CardDetailModal: React.FC<CardDetailModalProps> = ({
  card,
  cardIndex = 0,
  totalCards = 1,
  onNavigate,
  onClose,
  onUpdateCard,
  onDelete,
  onToggleFavorite,
}) => {
  const [scanBoost, setScanBoost] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Inline title editing
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(card.name);
  const titleInputRef = useRef<HTMLInputElement>(null);

  // Inline barcode number & format editing
  const [isEditingBarcode, setIsEditingBarcode] = useState(false);
  const [draftBarcode, setDraftBarcode] = useState(card.barcodeNumber);
  const [draftFormat, setDraftFormat] = useState<BarcodeFormat>(card.barcodeFormat);

  // Inline notes editing
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [draftNotes, setDraftNotes] = useState(card.notes || '');
  const [showBannerPicker, setShowBannerPicker] = useState(false);

  // Horizontal swipe gesture tracking
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [dragX, setDragX] = useState(0);

  const canCycle = Boolean(onNavigate && totalCards > 1);

  // Keyboard arrow navigation when not editing text
  useEffect(() => {
    if (!canCycle || !onNavigate) return;
    const handleKey = (e: KeyboardEvent) => {
      if (isEditingTitle || isEditingBarcode || isEditingNotes) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        onNavigate('next');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onNavigate('prev');
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [canCycle, onNavigate, isEditingTitle, isEditingBarcode, isEditingNotes]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!canCycle || isEditingTitle || isEditingBarcode || isEditingNotes) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
    setDragX(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    if (Math.abs(dx) > Math.abs(dy) * 1.15 && Math.abs(dx) > 10) {
      setDragX(Math.max(-90, Math.min(90, dx * 0.65)));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || !onNavigate) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    setDragX(0);

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      onNavigate(dx < 0 ? 'next' : 'prev');
    }
  };

  // Keep local drafts in sync if card prop changes
  useEffect(() => {
    setDraftTitle(card.name);
    setDraftBarcode(card.barcodeNumber);
    setDraftFormat(card.barcodeFormat);
    setDraftNotes(card.notes || '');
  }, [card.id, card.name, card.barcodeNumber, card.barcodeFormat, card.notes]);

  useEffect(() => {
    if (isEditingTitle) {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
  }, [isEditingTitle]);

  // Keep screen awake while viewing barcode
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

  const commitTitle = () => {
    setIsEditingTitle(false);
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      setDraftTitle(card.name);
      return;
    }
    if (trimmed !== card.name) {
      void onUpdateCard({ ...card, name: trimmed, updatedAt: Date.now() });
    }
  };

  const commitBarcode = () => {
    setIsEditingBarcode(false);
    const trimmed = draftBarcode.trim();
    if (trimmed !== card.barcodeNumber || draftFormat !== card.barcodeFormat) {
      void onUpdateCard({
        ...card,
        barcodeNumber: trimmed,
        barcodeFormat: draftFormat,
        updatedAt: Date.now(),
      });
    }
  };

  const commitNotes = () => {
    setIsEditingNotes(false);
    const trimmed = draftNotes.trim();
    const nextNotes = trimmed || null;
    if (nextNotes !== (card.notes ?? null)) {
      void onUpdateCard({ ...card, notes: nextNotes, updatedAt: Date.now() });
    }
  };

  const handleSelectColor = (swatch: string) => {
    void onUpdateCard({ ...card, color: swatch, photoDataUrl: null, updatedAt: Date.now() });
  };

  const handleSelectBanner = (nextBanner: string | null) => {
    void onUpdateCard({ ...card, photoDataUrl: nextBanner, updatedAt: Date.now() });
  };

  const activeBarcode = isEditingBarcode ? draftBarcode : card.barcodeNumber;
  const activeFormat = isEditingBarcode ? draftFormat : card.barcodeFormat;
  const hasBarcode = activeBarcode.trim().length > 0;

  const handleCopyNumber = async () => {
    if (!hasBarcode) return;
    try {
      await navigator.clipboard.writeText(activeBarcode.trim());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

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
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          style={{
            transform: dragX !== 0 ? `translate3d(${dragX}px, 0, 0)` : undefined,
            transition: dragX !== 0 ? 'none' : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className={`w-full max-w-lg max-h-[92vh] rounded-3xl overflow-hidden flex flex-col transition-all ${
            scanBoost
              ? 'bg-white border border-slate-200 shadow-none'
              : 'bg-white dark:bg-[#18191b] border border-slate-200/90 dark:border-[#26282a] shadow-2xl'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Branded Header with Direct Click-to-Edit Title */}
          <div
            className="relative px-6 py-5 text-white overflow-hidden"
            style={getBannerStyle(card.photoDataUrl, card.color)}
          >
            <div className="absolute -right-10 -top-10 w-36 h-36 rounded-full bg-white/15 blur-2xl pointer-events-none" />
            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                {isEditingTitle ? (
                  <div className="flex items-center gap-2">
                    <input
                      ref={titleInputRef}
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onBlur={commitTitle}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitTitle();
                        if (e.key === 'Escape') {
                          setDraftTitle(card.name);
                          setIsEditingTitle(false);
                        }
                      }}
                      maxLength={120}
                      className="w-full px-3 py-1.5 rounded-xl bg-black/25 text-white placeholder-white/60 text-xl font-bold tracking-tight border border-white/35 focus:outline-none focus:ring-2 focus:ring-white/60"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingTitle(true)}
                    className="group/title flex items-center gap-2 max-w-full text-left rounded-xl px-1.5 py-0.5 -ml-1.5 hover:bg-black/15 transition-colors cursor-text"
                    title="Click to rename card"
                  >
                    <h2 className="text-2xl font-bold tracking-tight truncate">{card.name}</h2>
                    <Pencil className="w-4 h-4 text-white/70 opacity-75 group-hover/title:opacity-100 flex-shrink-0" />
                  </button>
                )}

                {card.memberTier && (
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/20 backdrop-blur-xs">
                    {card.memberTier}
                  </span>
                )}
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
            {/* Scannable Barcode */}
            <BarcodeDisplay value={activeBarcode} format={activeFormat} />

            {/* Inline Barcode Editor */}
            {isEditingBarcode ? (
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#202123] border border-slate-200 dark:border-[#383a3d] space-y-2.5 animate-slide-up">
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  <input
                    type="text"
                    value={draftBarcode}
                    onChange={(e) => setDraftBarcode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitBarcode();
                      if (e.key === 'Escape') {
                        setDraftBarcode(card.barcodeNumber);
                        setDraftFormat(card.barcodeFormat);
                        setIsEditingBarcode(false);
                      }
                    }}
                    placeholder="Enter barcode number"
                    autoFocus
                    maxLength={256}
                    className="sm:col-span-3 h-10 px-3 rounded-xl bg-white dark:bg-[#18191b] border border-slate-200 dark:border-[#383a3d] text-sm font-mono text-slate-900 dark:text-[#f8f9fa] focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                  <select
                    value={draftFormat}
                    onChange={(e) => setDraftFormat(e.target.value as BarcodeFormat)}
                    className="sm:col-span-2 h-10 px-2.5 rounded-xl bg-white dark:bg-[#18191b] border border-slate-200 dark:border-[#383a3d] text-xs font-semibold text-slate-900 dark:text-[#f8f9fa]"
                  >
                    {BARCODE_FORMATS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftBarcode(card.barcodeNumber);
                      setDraftFormat(card.barcodeFormat);
                      setIsEditingBarcode(false);
                    }}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-[#c4c7c5] hover:bg-slate-200/70 dark:hover:bg-[#26282a] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={commitBarcode}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Save Barcode
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {hasBarcode && (
                  <button
                    type="button"
                    onClick={handleCopyNumber}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-slate-100 dark:bg-[#202123] hover:bg-slate-200/80 dark:hover:bg-[#26282a] text-slate-700 dark:text-[#e8eaed] transition-colors cursor-pointer google-btn-press"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" /> Copied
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
                  onClick={() => setIsEditingBarcode(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-slate-100 dark:bg-[#202123] hover:bg-slate-200/80 dark:hover:bg-[#26282a] text-slate-700 dark:text-[#e8eaed] transition-colors cursor-pointer google-btn-press"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  {hasBarcode ? 'Edit Barcode' : 'Add Barcode'}
                </button>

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
                  {scanBoost ? 'Exit Boost' : 'Bright Mode'}
                </button>
              </div>
            )}

            {/* Quick Color Picker + Banner Picker + Inline Notes */}
            {!scanBoost && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-center flex-wrap gap-1.5">
                  {CARD_COLORS.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => handleSelectColor(swatch)}
                      className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                        card.color === swatch && !card.photoDataUrl
                          ? 'scale-110 ring-2 ring-offset-2 ring-blue-500 dark:ring-offset-[#18191b]'
                          : 'opacity-80 hover:opacity-100 hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch }}
                      aria-label={`Set card color ${swatch}`}
                    >
                      {card.color === swatch && !card.photoDataUrl && (
                        <Check className="w-3 h-3 text-white stroke-[3]" />
                      )}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowBannerPicker((prev) => !prev)}
                    className={`ml-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                      showBannerPicker || card.photoDataUrl
                        ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-[#8ab4f8]'
                        : 'bg-slate-100 dark:bg-[#202123] text-slate-600 dark:text-[#c4c7c5] hover:bg-slate-200/80'
                    }`}
                  >
                    {showBannerPicker ? 'Hide banner' : 'Banner'}
                  </button>
                </div>

                {showBannerPicker && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#202123]/70 border border-slate-200/70 dark:border-[#26282a] animate-slide-up">
                    <BannerPicker
                      value={card.photoDataUrl}
                      onChange={handleSelectBanner}
                      compact
                    />
                  </div>
                )}

                {/* Expiration + Inline Notes */}
                <div className="rounded-2xl bg-slate-50 dark:bg-[#202123]/70 border border-slate-200/70 dark:border-[#26282a] p-3.5 space-y-2 text-xs">
                  {card.expirationDate && (
                    <div className="flex items-center gap-2 text-slate-700 dark:text-[#e8eaed]">
                      <Calendar className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span className="font-semibold">Expires:</span>
                      <span>{card.expirationDate}</span>
                    </div>
                  )}

                  {isEditingNotes ? (
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        value={draftNotes}
                        onChange={(e) => setDraftNotes(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setDraftNotes(card.notes || '');
                            setIsEditingNotes(false);
                          }
                        }}
                        autoFocus
                        placeholder="Add a note (PIN, phone number, etc.)"
                        maxLength={500}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#18191b] border border-slate-200 dark:border-[#383a3d] text-xs text-slate-900 dark:text-[#f8f9fa] resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setDraftNotes(card.notes || '');
                            setIsEditingNotes(false);
                          }}
                          className="px-2.5 py-1 rounded-full text-[11px] font-semibold text-slate-500 hover:bg-slate-200/70 dark:hover:bg-[#26282a] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={commitNotes}
                          className="px-3 py-1 rounded-full text-[11px] font-semibold bg-[#2563EB] text-white cursor-pointer"
                        >
                          Save Note
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsEditingNotes(true)}
                      className="w-full flex items-start gap-2 text-left text-slate-600 dark:text-[#c4c7c5] hover:text-slate-900 dark:hover:text-white cursor-text"
                    >
                      <StickyNote className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                      <span className={card.notes ? 'whitespace-pre-wrap leading-relaxed' : 'text-slate-400 dark:text-[#8e9196]'}>
                        {card.notes || 'Click to add a note...'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Delete Bar */}
          {!scanBoost && (
            <div className="px-6 py-3.5 border-t border-slate-100 dark:border-[#26282a] flex items-center justify-between gap-3">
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              )}

              {canCycle && onNavigate ? (
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#202123] rounded-full px-1.5 py-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('prev')}
                    className="p-0.5 rounded-full text-slate-600 dark:text-[#e8eaed] hover:bg-slate-200/80 dark:hover:bg-[#26282a] cursor-pointer"
                    aria-label="Previous card"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-[11px] font-bold text-slate-600 dark:text-[#c4c7c5] px-1 tabular-nums">
                    {cardIndex + 1} / {totalCards}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('next')}
                    className="p-0.5 rounded-full text-slate-600 dark:text-[#e8eaed] hover:bg-slate-200/80 dark:hover:bg-[#26282a] cursor-pointer"
                    aria-label="Next card"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-slate-400 dark:text-[#8e9196]">
                  Tap title or barcode to edit
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </ModalPortal>
  );
};
