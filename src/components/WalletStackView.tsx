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

  // Inline editing states for the expanded card
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [isEditingBarcode, setIsEditingBarcode] = useState(false);
  const [draftBarcode, setDraftBarcode] = useState('');
  const [draftFormat, setDraftFormat] = useState<BarcodeFormat>('AUTO');
  const [showStylePicker, setShowStylePicker] = useState(false);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [draftNotes, setDraftNotes] = useState('');

  const titleInputRef = useRef<HTMLInputElement>(null);

  const selectedCard = selectedId ? cards.find((c) => c.id === selectedId) ?? null : null;
  const otherCards = selectedCard ? cards.filter((c) => c.id !== selectedCard.id) : [];

  // Reset inline states whenever the selected card changes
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

  // Keep local drafts synced if card updates externally
  useEffect(() => {
    if (!selectedCard) return;
    if (!isEditingTitle) setDraftTitle(selectedCard.name);
    if (!isEditingBarcode) {
      setDraftBarcode(selectedCard.barcodeNumber);
      setDraftFormat(selectedCard.barcodeFormat);
    }
    if (!isEditingNotes) setDraftNotes(selectedCard.notes || '');
  }, [
    selectedCard?.name,
    selectedCard?.barcodeNumber,
    selectedCard?.barcodeFormat,
    selectedCard?.notes,
    isEditingTitle,
    isEditingBarcode,
    isEditingNotes,
    selectedCard,
  ]);

  useEffect(() => {
    if (isEditingTitle) {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
  }, [isEditingTitle]);

  // Keep phone screen awake while a card is pulled up for scanning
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

  // Escape key collapses the pulled-up card back to the stack
  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isEditingTitle && !isEditingBarcode && !isEditingNotes) {
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId, isEditingTitle, isEditingBarcode, isEditingNotes]);

  const handleSelectCard = (card: MembershipCard) => {
    setSelectedId(card.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseExpanded = () => {
    if (selectedCard) {
      // Update usage stats gently when returning to stack so the stack never jumps mid-view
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

  const isExpanded = Boolean(selectedCard);
  const activeBarcode = selectedCard
    ? isEditingBarcode
      ? draftBarcode
      : selectedCard.barcodeNumber
    : '';
  const activeFormat = selectedCard
    ? isEditingBarcode
      ? draftFormat
      : selectedCard.barcodeFormat
    : 'AUTO';
  const hasActiveBarcode = activeBarcode.trim().length > 0;

  return (
    <div
      className={`md:hidden relative transition-colors duration-300 ${
        scanBoost && isExpanded
          ? 'fixed inset-0 z-50 bg-white px-4 pt-5 pb-8 overflow-y-auto'
          : ''
      }`}
    >
      {/* Top Done / Actions Bar (slides in smoothly when a card is pulled up) */}
      <div
        className={`flex items-center justify-between gap-2 overflow-hidden transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isExpanded ? 'max-h-14 opacity-100 mb-3 translate-y-0' : 'max-h-0 opacity-0 mb-0 -translate-y-2 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={handleCloseExpanded}
          className="px-4 py-1.5 rounded-full bg-slate-200/90 dark:bg-[#26282a] text-slate-900 dark:text-white text-sm font-semibold active:scale-95 transition-transform cursor-pointer"
        >
          Done
        </button>

        {selectedCard && (
          <div className="flex items-center gap-1.5">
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
          </div>
        )}
      </div>

      {/* EXPANDED TOP CARD (Apple Wallet Pull-Up View) */}
      {selectedCard && (
        <div
          key={`expanded-${selectedCard.id}`}
          className="w-full rounded-[28px] overflow-hidden border border-slate-200/80 dark:border-white/15 bg-white dark:bg-[#18191b] shadow-2xl animate-wallet-pull-up mb-24"
        >
          {/* Card Banner Header with Click-to-Edit Title */}
          <div
            className="relative px-5 pt-5 pb-5 text-white overflow-hidden"
            style={getBannerStyle(selectedCard.photoDataUrl, selectedCard.color)}
          >
            <div className="absolute inset-x-0 top-0 h-px bg-white/35 pointer-events-none" />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                {isEditingTitle ? (
                  <input
                    ref={titleInputRef}
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    onBlur={commitTitle}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitTitle();
                      if (e.key === 'Escape') {
                        setDraftTitle(selectedCard.name);
                        setIsEditingTitle(false);
                      }
                    }}
                    maxLength={120}
                    className="w-full px-3 py-1 rounded-xl bg-black/25 text-white text-xl font-bold tracking-tight border border-white/40 focus:outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingTitle(true)}
                    className="flex items-center gap-2 max-w-full text-left rounded-xl px-1.5 py-0.5 -ml-1.5 hover:bg-black/15 cursor-text"
                  >
                    <h2 className="text-2xl font-bold tracking-tight truncate drop-shadow-xs">
                      {selectedCard.name}
                    </h2>
                    <Pencil className="w-4 h-4 text-white/80 flex-shrink-0" />
                  </button>
                )}
                {selectedCard.memberTier && (
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/20 backdrop-blur-xs">
                    {selectedCard.memberTier}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onToggleFavorite(selectedCard)}
                className="p-2 rounded-full bg-black/20 hover:bg-black/30 text-white flex-shrink-0 cursor-pointer"
                aria-label="Toggle favorite"
              >
                <Star
                  className={`w-4 h-4 ${
                    selectedCard.isFavorite ? 'fill-amber-300 text-amber-300' : 'text-white/90'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Card Pass Body: Full Scannable Barcode + Inline Controls */}
          <div className="p-4 sm:p-5 space-y-4">
            <BarcodeDisplay value={activeBarcode} format={activeFormat} />

            {/* Inline Barcode Editor */}
            {isEditingBarcode ? (
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#202123] border border-slate-200 dark:border-[#383a3d] space-y-2.5 animate-slide-up">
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
                      setDraftBarcode(selectedCard.barcodeNumber);
                      setDraftFormat(selectedCard.barcodeFormat);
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

            {/* Collapsible Color & Banner Picker */}
            {showStylePicker && !scanBoost && (
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#202123]/80 border border-slate-200/70 dark:border-[#26282a] space-y-3 animate-slide-up">
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {CARD_COLORS.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() =>
                        void onUpdateCard({
                          ...selectedCard,
                          color: swatch,
                          photoDataUrl: null,
                          updatedAt: Date.now(),
                        })
                      }
                      className={`w-6 h-6 rounded-full flex items-center justify-center cursor-pointer ${
                        selectedCard.color === swatch && !selectedCard.photoDataUrl
                          ? 'scale-110 ring-2 ring-offset-2 ring-blue-500 dark:ring-offset-[#18191b]'
                          : 'opacity-85'
                      }`}
                      style={{ backgroundColor: swatch }}
                    >
                      {selectedCard.color === swatch && !selectedCard.photoDataUrl && (
                        <Check className="w-3 h-3 text-white stroke-[3]" />
                      )}
                    </button>
                  ))}
                </div>
                <BannerPicker
                  value={selectedCard.photoDataUrl}
                  onChange={(next) =>
                    void onUpdateCard({
                      ...selectedCard,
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
                          setDraftNotes(selectedCard.notes || '');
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
                    <span className={selectedCard.notes ? 'whitespace-pre-wrap' : 'text-slate-400'}>
                      {selectedCard.notes || 'Tap to add a note...'}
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
                        const id = selectedCard.id;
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
                  Tap cards below to go back
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* IDLE APPLE WALLET STACK (All cards stacked cleanly when none is selected) */}
      {!isExpanded && (
        <div className="pt-1 pb-4 animate-wallet-stack-return">
          {cards.map((card, idx) => {
            const isLast = idx === cards.length - 1;
            const hasBarcode = card.barcodeNumber.trim().length > 0;
            return (
              <div
                key={card.id}
                role="button"
                tabIndex={0}
                onClick={() => handleSelectCard(card)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectCard(card);
                  }
                }}
                style={{
                  ...getBannerStyle(card.photoDataUrl, card.color),
                  zIndex: idx + 1,
                }}
                className={`relative w-full rounded-[26px] border border-white/25 dark:border-white/15 text-white overflow-hidden cursor-pointer transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] ${
                  idx === 0 ? '' : '-mt-[106px]'
                } ${
                  isLast
                    ? 'min-h-[210px] shadow-[0_-10px_28px_rgba(0,0,0,0.28)]'
                    : 'h-[172px] shadow-[0_-8px_22px_rgba(0,0,0,0.24)]'
                }`}
              >
                <div className="absolute inset-x-0 top-0 h-px bg-white/35 pointer-events-none" />

                <div className="relative z-10 px-5 pt-4 pb-3 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[18px] font-bold tracking-tight truncate drop-shadow-xs">
                      {card.name}
                    </h3>
                    <p className="text-[11px] font-mono text-white/80 truncate mt-0.5">
                      {card.memberTier || (hasBarcode ? card.barcodeNumber : 'Tap to open')}
                    </p>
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

                {isLast && (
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
            );
          })}
        </div>
      )}

      {/* TUCKED BOTTOM CARD TRAY (All other cards smoothly slide down here when one is selected!) */}
      {isExpanded && !scanBoost && otherCards.length > 0 && (
        <div
          role="button"
          tabIndex={0}
          onClick={handleCloseExpanded}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleCloseExpanded();
            }
          }}
          aria-label="Return to card stack"
          className="fixed left-4 right-4 bottom-[62px] z-30 cursor-pointer animate-wallet-tray-down"
        >
          <div className="relative">
            {otherCards.slice(0, 4).map((card, i) => (
              <div
                key={card.id}
                style={{
                  ...getBannerStyle(card.photoDataUrl, card.color),
                  zIndex: i + 1,
                }}
                className={`relative w-full h-12 rounded-t-[22px] border-t border-x border-white/25 px-4 pt-2.5 shadow-[0_-6px_18px_rgba(0,0,0,0.28)] ${
                  i === 0 ? '' : '-mt-8'
                }`}
              >
                <div className="flex items-center justify-between text-white/90">
                  <span className="text-xs font-bold truncate drop-shadow-xs">{card.name}</span>
                  {i === Math.min(otherCards.length, 4) - 1 && (
                    <span className="text-[10px] font-semibold bg-black/25 px-2 py-0.5 rounded-full">
                      {otherCards.length} more
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
