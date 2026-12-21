import React, { useState, useEffect, useRef } from 'react';
import {
  Star,
  Copy,
  Check,
  Pencil,
  Trash2,
  Sun,
  StickyNote,
  Palette,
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
import { getBannerStyle } from '../utils/bannerPresets';

interface WalletStackViewProps {
  cards: MembershipCard[];
  onUpdateCard: (updated: MembershipCard) => Promise<void> | void;
  onDeleteCard: (cardId: string) => void;
  onToggleFavorite: (card: MembershipCard) => void;
}

const STACK_PEEK = 68;
const IDLE_CARD_HEIGHT = 192;
const EXPANDED_TOP_OFFSET = 48;

export const WalletStackView: React.FC<WalletStackViewProps> = ({
  cards,
  onUpdateCard,
  onDeleteCard,
  onToggleFavorite,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [scanBoost, setScanBoost] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Measure the expanded card so the tucked bottom stack always sits cleanly right beneath it
  const [expandedCardHeight, setExpandedCardHeight] = useState(430);
  const expandedCardRef = useRef<HTMLDivElement | null>(null);

  // Inline editing states for the selected card
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [isEditingBarcode, setIsEditingBarcode] = useState(false);
  const [draftBarcode, setDraftBarcode] = useState('');
  const [draftFormat, setDraftFormat] = useState<BarcodeFormat>('AUTO');
  const [showStylePicker, setShowStylePicker] = useState(false);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [draftNotes, setDraftNotes] = useState('');

  const titleInputRef = useRef<HTMLInputElement>(null);

  // Horizontal swipe gesture tracking for cycling cards while expanded
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [dragX, setDragX] = useState(0);

  const selectedIndex = selectedId ? cards.findIndex((c) => c.id === selectedId) : -1;
  const selectedCard = selectedIndex >= 0 ? cards[selectedIndex] : null;
  const isExpanded = Boolean(selectedCard);

  const cycleCard = (direction: 'prev' | 'next') => {
    if (cards.length <= 1 || selectedIndex < 0) return;
    const nextIdx =
      direction === 'next'
        ? (selectedIndex + 1) % cards.length
        : (selectedIndex - 1 + cards.length) % cards.length;
    setSelectedId(cards[nextIdx].id);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!isExpanded || cards.length <= 1 || isEditingTitle || isEditingBarcode || isEditingNotes) {
      return;
    }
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
    if (!touchStartRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    setDragX(0);

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      cycleCard(dx < 0 ? 'next' : 'prev');
    }
  };

  // Observe expanded card height dynamically
  useEffect(() => {
    if (!isExpanded || !expandedCardRef.current) return;
    const el = expandedCardRef.current;
    const update = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 100) setExpandedCardHeight(Math.ceil(h));
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, [isExpanded, selectedCard?.id, isEditingBarcode, showStylePicker, isEditingNotes, confirmDelete]);

  // Reset inline states when switching selected card
  useEffect(() => {
    setScanBoost(false);
    setConfirmDelete(false);
    setIsEditingTitle(false);
    setIsEditingBarcode(false);
    setShowStylePicker(false);
    setIsEditingNotes(false);
    if (selectedCard) {
      setDraftTitle(selectedCard.name);
      setDraftBarcode(selectedCard.barcodeNumber);
      setDraftFormat(selectedCard.barcodeFormat);
      setDraftNotes(selectedCard.notes || '');
    }
  }, [selectedCard?.id]);

  // Sync drafts if card updates externally
  useEffect(() => {
    if (!selectedCard) return;
    if (!isEditingTitle) setDraftTitle(selectedCard.name);
    if (!isEditingBarcode) {
      setDraftBarcode(selectedCard.barcodeNumber);
      setDraftFormat(selectedCard.barcodeFormat);
    }
    if (!isEditingNotes) setDraftNotes(selectedCard.notes || '');
  }, [
    selectedCard,
    isEditingTitle,
    isEditingBarcode,
    isEditingNotes,
  ]);

  useEffect(() => {
    if (isEditingTitle) {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
  }, [isEditingTitle]);

  // Screen Wake Lock while card is pulled up
  useEffect(() => {
    if (!selectedCard) return;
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
        .catch(() => {});
    }
    return () => {
      if (wakeLock) void wakeLock.release();
    };
  }, [selectedCard?.id]);

  const handleCloseExpanded = () => {
    if (selectedCard) {
      void onUpdateCard({
        ...selectedCard,
        useCount: (selectedCard.useCount || 0) + 1,
        lastUsedAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
    setSelectedId(null);
  };

  const commitTitle = () => {
    setIsEditingTitle(false);
    if (!selectedCard) return;
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      setDraftTitle(selectedCard.name);
      return;
    }
    if (trimmed !== selectedCard.name) {
      void onUpdateCard({ ...selectedCard, name: trimmed, updatedAt: Date.now() });
    }
  };

  const commitBarcode = () => {
    setIsEditingBarcode(false);
    if (!selectedCard) return;
    const trimmed = draftBarcode.trim();
    if (trimmed !== selectedCard.barcodeNumber || draftFormat !== selectedCard.barcodeFormat) {
      void onUpdateCard({
        ...selectedCard,
        barcodeNumber: trimmed,
        barcodeFormat: draftFormat,
        updatedAt: Date.now(),
      });
    }
  };

  const commitNotes = () => {
    setIsEditingNotes(false);
    if (!selectedCard) return;
    const nextNotes = draftNotes.trim() || null;
    if (nextNotes !== (selectedCard.notes ?? null)) {
      void onUpdateCard({ ...selectedCard, notes: nextNotes, updatedAt: Date.now() });
    }
  };

  const handleCopyNumber = async () => {
    if (!selectedCard) return;
    const val = (isEditingBarcode ? draftBarcode : selectedCard.barcodeNumber).trim();
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  // Compute container height cleanly for both idle & expanded states
  const otherCount = isExpanded ? Math.max(0, cards.length - 1) : 0;
  const tuckedStartY = EXPANDED_TOP_OFFSET + expandedCardHeight + 24;
  const idleTotalHeight = Math.max(240, (cards.length - 1) * STACK_PEEK + 225);
  const expandedTotalHeight =
    otherCount > 0 ? tuckedStartY + Math.min(otherCount, 4) * 12 + 90 : tuckedStartY + 20;

  let otherCounter = 0;

  return (
    <div
      className={`md:hidden relative transition-colors duration-300 ${
        scanBoost && isExpanded
          ? 'fixed inset-0 z-50 bg-white px-4 pt-5 pb-10 overflow-y-auto'
          : ''
      }`}
    >
      {/* Persistent Single-Stage Apple Wallet Container */}
      <div
        className="relative w-full"
        style={{
          height: `${isExpanded ? expandedTotalHeight : idleTotalHeight}px`,
          transition: 'height 460ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Top Done / Bright Bar (fades in smoothly above the pulled-up card) */}
        <div
          className={`absolute top-0 left-0 right-0 z-40 h-10 flex items-center justify-between transition-all duration-300 ${
            isExpanded
              ? 'opacity-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 -translate-y-2 pointer-events-none'
          }`}
        >
          <button
            type="button"
            onClick={handleCloseExpanded}
            className="px-4 py-1.5 rounded-full bg-slate-200/90 dark:bg-[#26282a] text-slate-900 dark:text-white text-sm font-semibold active:scale-95 transition-transform cursor-pointer"
          >
            Done
          </button>

          {selectedCard && cards.length > 1 && (
            <div className="flex items-center gap-1 bg-slate-200/80 dark:bg-[#26282a] rounded-full px-1.5 py-1">
              <button
                type="button"
                onClick={() => cycleCard('prev')}
                className="p-0.5 rounded-full text-slate-700 dark:text-[#e8eaed] active:scale-90 cursor-pointer"
                aria-label="Previous card"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-[11px] font-bold text-slate-700 dark:text-[#e8eaed] px-1 tabular-nums">
                {selectedIndex + 1} / {cards.length}
              </span>
              <button
                type="button"
                onClick={() => cycleCard('next')}
                className="p-0.5 rounded-full text-slate-700 dark:text-[#e8eaed] active:scale-90 cursor-pointer"
                aria-label="Next card"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {selectedCard && (
            <button
              type="button"
              onClick={() => setScanBoost((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                scanBoost
                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                  : 'bg-slate-200/80 dark:bg-[#26282a] text-slate-700 dark:text-[#e8eaed]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              {scanBoost ? 'Exit Boost' : 'Bright'}
            </button>
          )}
        </div>

        {/* ALL CARDS — Same DOM nodes animate smoothly up or down! */}
        {cards.map((card, idx) => {
          const isSelected = card.id === selectedId;
          const isLastIdle = idx === cards.length - 1;
          const hasBarcode = card.barcodeNumber.trim().length > 0;

          let translateY = idx * STACK_PEEK;
          let scale = 1;
          let zIndex = idx + 1;
          let opacity = 1;

          if (isExpanded) {
            if (isSelected) {
              translateY = EXPANDED_TOP_OFFSET;
              scale = 1;
              zIndex = 50;
              opacity = 1;
            } else {
              const slot = otherCounter++;
              const visibleSlot = Math.min(slot, 3);
              translateY = tuckedStartY + visibleSlot * 12;
              scale = 0.94 + visibleSlot * 0.015;
              zIndex = 10 + slot;
              opacity = scanBoost ? 0 : slot > 4 ? 0 : 1;
            }
          }

          const activeBarcode = isSelected && isEditingBarcode ? draftBarcode : card.barcodeNumber;
          const activeFormat = isSelected && isEditingBarcode ? draftFormat : card.barcodeFormat;
          const hasActiveBarcode = activeBarcode.trim().length > 0;

          return (
            <div
              key={card.id}
              ref={isSelected ? expandedCardRef : undefined}
              onTouchStart={isSelected ? handleTouchStart : undefined}
              onTouchMove={isSelected ? handleTouchMove : undefined}
              onTouchEnd={isSelected ? handleTouchEnd : undefined}
              role={!isSelected ? 'button' : undefined}
              tabIndex={!isSelected ? 0 : undefined}
              onClick={() => {
                if (!isExpanded) {
                  setSelectedId(card.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } else if (!isSelected) {
                  // Clicking any of the tucked cards at the bottom returns the stack cleanly
                  handleCloseExpanded();
                }
              }}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !isSelected) {
                  e.preventDefault();
                  if (!isExpanded) {
                    setSelectedId(card.id);
                  } else {
                    handleCloseExpanded();
                  }
                }
              }}
              style={{
                transform: `translate3d(${isSelected ? dragX : 0}px, ${translateY}px, 0) scale(${scale})`,
                zIndex,
                opacity,
                transition:
                  isSelected && dragX !== 0
                    ? 'none'
                    : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease, box-shadow 380ms ease',
                willChange: 'transform',
              }}
              className={`absolute top-0 left-0 right-0 rounded-[26px] overflow-hidden ${
                isSelected
                  ? 'bg-white dark:bg-[#18191b] border border-slate-200/80 dark:border-white/15 shadow-2xl'
                  : 'border border-white/25 dark:border-white/15 shadow-[0_-8px_22px_rgba(0,0,0,0.24)] cursor-pointer'
              }`}
            >
              {/* Card Colored/Banner Top Face */}
              <div
                style={{
                  ...getBannerStyle(card.photoDataUrl, card.color),
                  minHeight: isSelected
                    ? 'auto'
                    : isLastIdle && !isExpanded
                    ? '214px'
                    : isExpanded
                    ? '86px'
                    : `${IDLE_CARD_HEIGHT}px`,
                }}
                className="relative text-white overflow-hidden"
              >
                <div className="absolute inset-x-0 top-0 h-px bg-white/35 pointer-events-none" />

                <div className="relative z-10 px-5 pt-4 pb-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {isSelected && isEditingTitle ? (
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
                        className="w-full px-3 py-1 rounded-xl bg-black/25 text-white text-xl font-bold tracking-tight border border-white/40 focus:outline-none"
                      />
                    ) : isSelected ? (
                      <button
                        type="button"
                        onClick={() => setIsEditingTitle(true)}
                        className="flex items-center gap-2 max-w-full text-left rounded-xl px-1.5 py-0.5 -ml-1.5 hover:bg-black/15 cursor-text"
                      >
                        <h2 className="text-2xl font-bold tracking-tight truncate drop-shadow-xs">
                          {card.name}
                        </h2>
                        <Pencil className="w-4 h-4 text-white/80 flex-shrink-0" />
                      </button>
                    ) : (
                      <h3 className="text-[18px] font-bold tracking-tight truncate drop-shadow-xs">
                        {card.name}
                      </h3>
                    )}

                    {!isSelected && (
                      <p className="text-[11px] font-mono text-white/80 truncate mt-0.5">
                        {card.memberTier || (hasBarcode ? card.barcodeNumber : 'Tap to open')}
                      </p>
                    )}

                    {isSelected && card.memberTier && (
                      <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/20 backdrop-blur-xs">
                        {card.memberTier}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(card);
                    }}
                    className="p-1.5 rounded-full bg-black/20 hover:bg-black/30 text-white flex-shrink-0 cursor-pointer"
                    aria-label={card.isFavorite ? 'Remove favorite' : 'Favorite card'}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        card.isFavorite ? 'fill-amber-300 text-amber-300' : 'text-white/90'
                      }`}
                    />
                  </button>
                </div>

                {/* Idle front-most card compact barcode preview */}
                {!isExpanded && isLastIdle && (
                  <div className="relative z-10 px-4 pb-4 pt-1">
                    {hasBarcode ? (
                      <BarcodeDisplay
                        value={card.barcodeNumber}
                        format={card.barcodeFormat}
                        compact
                      />
                    ) : (
                      <div className="py-5 rounded-2xl bg-black/20 backdrop-blur-xs text-center text-xs text-white/85 font-medium">
                        Tap to add barcode
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Expanded Pass Body (only shown on the selected top card) */}
              {isSelected && (
                <div className="p-4 sm:p-5 space-y-4">
                  <BarcodeDisplay value={activeBarcode} format={activeFormat} />

                  {/* Inline Barcode Editor */}
                  {isEditingBarcode ? (
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#202123] border border-slate-200 dark:border-[#383a3d] space-y-2.5">
                      <input
                        type="text"
                        value={draftBarcode}
                        onChange={(e) => setDraftBarcode(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitBarcode();
                        }}
                        placeholder="Enter barcode number"
                        autoFocus
                        maxLength={256}
                        className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#18191b] border border-slate-200 dark:border-[#383a3d] text-sm font-mono text-slate-900 dark:text-[#f8f9fa]"
                      />
                      <select
                        value={draftFormat}
                        onChange={(e) => setDraftFormat(e.target.value as BarcodeFormat)}
                        className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#18191b] border border-slate-200 dark:border-[#383a3d] text-xs font-semibold text-slate-900 dark:text-[#f8f9fa]"
                      >
                        {BARCODE_FORMATS.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setDraftBarcode(card.barcodeNumber);
                            setDraftFormat(card.barcodeFormat);
                            setIsEditingBarcode(false);
                          }}
                          className="px-3 py-1.5 rounded-full text-xs font-semibold text-slate-500 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={commitBarcode}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#2563EB] text-white cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {hasActiveBarcode && (
                        <button
                          type="button"
                          onClick={handleCopyNumber}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-slate-100 dark:bg-[#202123] text-slate-700 dark:text-[#e8eaed] cursor-pointer google-btn-press"
                        >
                          {copied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-500" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" /> Copy
                            </>
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setIsEditingBarcode(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-slate-100 dark:bg-[#202123] text-slate-700 dark:text-[#e8eaed] cursor-pointer google-btn-press"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        {hasActiveBarcode ? 'Edit Barcode' : 'Add Barcode'}
                      </button>

                      {!scanBoost && (
                        <button
                          type="button"
                          onClick={() => setShowStylePicker((prev) => !prev)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer google-btn-press ${
                            showStylePicker
                              ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-[#8ab4f8]'
                              : 'bg-slate-100 dark:bg-[#202123] text-slate-700 dark:text-[#e8eaed]'
                          }`}
                        >
                          <Palette className="w-3.5 h-3.5" />
                          Banner
                        </button>
                      )}
                    </div>
                  )}

                  {/* Style & Banner Picker */}
                  {showStylePicker && !scanBoost && (
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#202123]/80 border border-slate-200/70 dark:border-[#26282a] space-y-3">
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {CARD_COLORS.map((swatch) => (
                          <button
                            key={swatch}
                            type="button"
                            onClick={() =>
                              void onUpdateCard({
                                ...card,
                                color: swatch,
                                photoDataUrl: null,
                                updatedAt: Date.now(),
                              })
                            }
                            className={`w-6 h-6 rounded-full flex items-center justify-center cursor-pointer ${
                              card.color === swatch && !card.photoDataUrl
                                ? 'scale-110 ring-2 ring-offset-2 ring-blue-500 dark:ring-offset-[#18191b]'
                                : 'opacity-85'
                            }`}
                            style={{ backgroundColor: swatch }}
                          >
                            {card.color === swatch && !card.photoDataUrl && (
                              <Check className="w-3 h-3 text-white stroke-[3]" />
                            )}
                          </button>
                        ))}
                      </div>
                      <BannerPicker
                        value={card.photoDataUrl}
                        onChange={(next) =>
                          void onUpdateCard({
                            ...card,
                            photoDataUrl: next,
                            updatedAt: Date.now(),
                          })
                        }
                        compact
                      />
                    </div>
                  )}

                  {/* Inline Notes */}
                  {!scanBoost && (
                    <div className="rounded-2xl bg-slate-50 dark:bg-[#202123]/70 border border-slate-200/70 dark:border-[#26282a] p-3 text-xs">
                      {isEditingNotes ? (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            value={draftNotes}
                            onChange={(e) => setDraftNotes(e.target.value)}
                            autoFocus
                            placeholder="Add a note..."
                            maxLength={500}
                            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#18191b] border border-slate-200 dark:border-[#383a3d] text-xs text-slate-900 dark:text-[#f8f9fa] resize-none"
                          />
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setDraftNotes(card.notes || '');
                                setIsEditingNotes(false);
                              }}
                              className="px-2.5 py-1 rounded-full text-[11px] font-semibold text-slate-500 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={commitNotes}
                              className="px-3 py-1 rounded-full text-[11px] font-semibold bg-[#2563EB] text-white cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setIsEditingNotes(true)}
                          className="w-full flex items-start gap-2 text-left text-slate-600 dark:text-[#c4c7c5] cursor-text"
                        >
                          <StickyNote className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                          <span className={card.notes ? 'whitespace-pre-wrap' : 'text-slate-400'}>
                            {card.notes || 'Tap to add a note...'}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Delete Row */}
                  {!scanBoost && (
                    <div className="pt-1 flex items-center justify-between border-t border-slate-100 dark:border-[#26282a]">
                      {confirmDelete ? (
                        <div className="flex items-center gap-2 pt-2">
                          <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                            Delete card?
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const id = card.id;
                              setSelectedId(null);
                              onDeleteCard(id);
                            }}
                            className="px-3 py-1 rounded-full text-xs font-bold bg-red-600 text-white cursor-pointer"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(false)}
                            className="px-3 py-1 rounded-full text-xs font-semibold text-slate-500 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(true)}
                          className="inline-flex items-center gap-1.5 pt-2 text-xs font-semibold text-red-500 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      )}

                      <span className="pt-2 text-[11px] text-slate-400">
                        Tap stack below to return
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
