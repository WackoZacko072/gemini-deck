import React, { useMemo } from 'react';
import {
  Plus,
  Star,
  SlidersHorizontal,
  CreditCard,
  ScanBarcode,
  Sparkles,
} from 'lucide-react';
import type { MembershipCard, SortOption } from '../types/card';
import { CardTile } from './CardTile';
import { BarcodeDisplay } from './BarcodeDisplay';
import { getBannerStyle } from '../utils/bannerPresets';

interface DashboardProps {
  cards: MembershipCard[];
  searchQuery: string;
  activeFilter: 'all' | 'favorites';
  onSelectFilter: (filter: 'all' | 'favorites') => void;
  sortBy: SortOption;
  onChangeSort: (sort: SortOption) => void;
  mobileWalletStack: boolean;
  onOpenCard: (card: MembershipCard) => void;
  onOpenAddCard: () => void;
  onOpenScanner: () => void;
  onToggleFavorite: (card: MembershipCard) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  cards,
  searchQuery,
  activeFilter,
  onSelectFilter,
  sortBy,
  onChangeSort,
  mobileWalletStack,
  onOpenCard,
  onOpenAddCard,
  onOpenScanner,
  onToggleFavorite,
}) => {
  const favoriteCount = useMemo(() => cards.filter((c) => c.isFavorite).length, [cards]);

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = cards.filter((card) => {
      if (activeFilter === 'favorites' && !card.isFavorite) return false;
      if (!q) return true;
      return (
        card.name.toLowerCase().includes(q) ||
        card.barcodeNumber.toLowerCase().includes(q) ||
        (card.memberTier?.toLowerCase().includes(q) ?? false) ||
        (card.notes?.toLowerCase().includes(q) ?? false)
      );
    });

    return list.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'newest') return (b.createdAt || 0) - (a.createdAt || 0);
      if (sortBy === 'favorites') {
        if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
        return a.name.localeCompare(b.name);
      }
      return (b.lastUsedAt || b.updatedAt || 0) - (a.lastUsedAt || a.updatedAt || 0);
    });
  }, [cards, searchQuery, activeFilter, sortBy]);

  return (
    <div className="space-y-6 animate-fade-scale">
      {/* Simple Filter & Sort Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectFilter('all')}
            className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeFilter === 'all'
                ? 'bg-[#2563EB] text-white shadow-xs'
                : 'bg-white dark:bg-[#18191b] text-slate-600 dark:text-[#c4c7c5] border border-slate-200/80 dark:border-[#26282a] hover:bg-slate-100 dark:hover:bg-[#202123]'
            }`}
          >
            All ({cards.length})
          </button>

          <button
            type="button"
            onClick={() => onSelectFilter('favorites')}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeFilter === 'favorites'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-white dark:bg-[#18191b] text-slate-600 dark:text-[#c4c7c5] border border-slate-200/80 dark:border-[#26282a] hover:bg-slate-100 dark:hover:bg-[#202123]'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            Favorites ({favoriteCount})
          </button>
        </div>

        {/* Sort Selector */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={sortBy}
            onChange={(e) => onChangeSort(e.target.value as SortOption)}
            className="h-9 px-3 rounded-full bg-white dark:bg-[#18191b] border border-slate-200/80 dark:border-[#26282a] text-xs font-semibold text-slate-700 dark:text-[#e8eaed] focus:outline-none focus:ring-2 focus:ring-blue-500/40 cursor-pointer"
            aria-label="Sort cards"
          >
            <option value="recent">Recently Used</option>
            <option value="favorites">Favorites First</option>
            <option value="name">Name (A–Z)</option>
            <option value="newest">Newest Added</option>
          </select>
        </div>
      </div>

      {/* Cards Display */}
      {filteredCards.length === 0 ? (
        <div className="bg-white dark:bg-[#18191b] rounded-3xl border border-slate-200/80 dark:border-[#26282a] p-10 sm:p-14 text-center shadow-2xs">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-[#8ab4f8] flex items-center justify-center mx-auto">
            {cards.length === 0 ? (
              <Sparkles className="w-7 h-7" />
            ) : (
              <CreditCard className="w-7 h-7" />
            )}
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-[#f8f9fa]">
            {cards.length === 0
              ? 'Your deck is ready'
              : activeFilter === 'favorites'
              ? 'No favorite cards yet'
              : 'No matching cards'}
          </h3>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-[#8e9196] max-w-sm mx-auto">
            {cards.length === 0
              ? 'Scan a physical card with your camera or type a barcode number to add your first card.'
              : activeFilter === 'favorites'
              ? 'Tap the star icon on any card to pin it here.'
              : 'Try a different search term or switch back to All cards.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {cards.length > 0 && activeFilter === 'favorites' && (
              <button
                type="button"
                onClick={() => onSelectFilter('all')}
                className="px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-slate-100 dark:bg-[#202123] text-slate-700 dark:text-[#e8eaed] hover:bg-slate-200/80 dark:hover:bg-[#26282a] cursor-pointer"
              >
                Show All Cards
              </button>
            )}
            <button
              type="button"
              onClick={onOpenScanner}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-slate-100 dark:bg-[#202123] hover:bg-slate-200/80 dark:hover:bg-[#26282a] text-slate-800 dark:text-[#e8eaed] cursor-pointer google-btn-press"
            >
              <ScanBarcode className="w-4 h-4 text-blue-600 dark:text-[#8ab4f8]" />
              Scan Card
            </button>
            <button
              type="button"
              onClick={onOpenAddCard}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-xs cursor-pointer google-btn-press"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Add Card
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Apple Wallet Stacked Deck (when enabled in Settings) */}
          {mobileWalletStack && (
            <div className="md:hidden pt-1 pb-4">
              {filteredCards.map((card, idx) => {
                const isLast = idx === filteredCards.length - 1;
                const hasBarcode = card.barcodeNumber.trim().length > 0;
                return (
                  <div
                    key={card.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenCard(card)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenCard(card);
                      }
                    }}
                    style={{
                      ...getBannerStyle(card.photoDataUrl, card.color),
                      zIndex: idx + 1,
                    }}
                    className={`relative w-full rounded-[26px] border border-white/25 dark:border-white/15 text-white overflow-hidden cursor-pointer transition-transform active:scale-[0.985] ${
                      idx === 0 ? '' : '-mt-[106px]'
                    } ${
                      isLast
                        ? 'min-h-[210px] shadow-[0_-10px_28px_rgba(0,0,0,0.28)]'
                        : 'h-[172px] shadow-[0_-8px_22px_rgba(0,0,0,0.24)]'
                    }`}
                  >
                    {/* Subtle glossy top edge highlight */}
                    <div className="absolute inset-x-0 top-0 h-px bg-white/35 pointer-events-none" />

                    {/* Top peeking strip (always visible in stack) */}
                    <div className="relative z-10 px-5 pt-4 pb-3 flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[18px] font-bold tracking-tight truncate drop-shadow-xs">
                          {card.name}
                        </h3>
                        <p className="text-[11px] font-mono text-white/80 truncate mt-0.5">
                          {card.memberTier || (hasBarcode ? card.barcodeNumber : 'Tap to view')}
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

                    {/* Front-most card reveals its scannable barcode right inside the wallet pass */}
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

          {/* Standard Fluid Card Grid (always on desktop; on mobile when Wallet Stack is off) */}
          <div className={mobileWalletStack ? 'hidden md:grid fluid-card-grid' : 'fluid-card-grid'}>
            {filteredCards.map((card) => (
              <CardTile
                key={card.id}
                card={card}
                onOpen={onOpenCard}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};
