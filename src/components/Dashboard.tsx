import React, { useMemo } from 'react';
import {
  Plus,
  Wallet,
  Star,
  ChevronRight,
  SlidersHorizontal,
  CreditCard,
  Cloud,
  Sparkles,
} from 'lucide-react';
import {
  CARD_CATEGORIES,
  type CardCategory,
  type MembershipCard,
  type SortOption,
} from '../types/card';
import { CardTile } from './CardTile';

interface DashboardProps {
  cards: MembershipCard[];
  searchQuery: string;
  selectedCategory: CardCategory | 'all' | 'favorites';
  onSelectCategory: (cat: CardCategory | 'all' | 'favorites') => void;
  sortBy: SortOption;
  onChangeSort: (sort: SortOption) => void;
  viewMode: 'grid' | 'list';
  onOpenCard: (card: MembershipCard) => void;
  onOpenAddCard: () => void;
  onToggleFavorite: (card: MembershipCard) => void;
  isSignedIn: boolean;
  onSignIn: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  cards,
  searchQuery,
  selectedCategory,
  onSelectCategory,
  sortBy,
  onChangeSort,
  viewMode,
  onOpenCard,
  onOpenAddCard,
  onToggleFavorite,
  isSignedIn,
  onSignIn,
}) => {
  const favoriteCards = useMemo(() => cards.filter((c) => c.isFavorite), [cards]);

  // Quick Access cards for the right hero box (favorites first, then most recently used)
  const quickAccessCards = useMemo(() => {
    return [...cards]
      .sort((a, b) => {
        if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
        return (b.lastUsedAt || 0) - (a.lastUsedAt || 0);
      })
      .slice(0, 4);
  }, [cards]);

  // Category counts for filter pills
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: cards.length, favorites: favoriteCards.length };
    for (const c of cards) {
      counts[c.category] = (counts[c.category] || 0) + 1;
    }
    return counts;
  }, [cards, favoriteCards.length]);

  // Filtered + sorted cards
  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = cards.filter((card) => {
      if (selectedCategory === 'favorites' && !card.isFavorite) return false;
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'favorites' &&
        card.category !== selectedCategory
      ) {
        return false;
      }

      if (!q) return true;
      return (
        card.name.toLowerCase().includes(q) ||
        card.barcodeNumber.toLowerCase().includes(q) ||
        card.category.toLowerCase().includes(q) ||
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
      // 'recent'
      return (b.lastUsedAt || b.updatedAt || 0) - (a.lastUsedAt || a.updatedAt || 0);
    });
  }, [cards, searchQuery, selectedCategory, sortBy]);

  return (
    <div className="space-y-8 animate-fade-scale">
      {/* 1. Gradebook-Style Hero Banner & Quick Access Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-5 w-full">
        {/* Large Blue Hero Card (2 cols on xl) */}
        <div className="xl:col-span-2 min-w-0 bg-gradient-to-r from-[#2052DE] via-[#2563EB] to-[#1D4ED8] dark:from-[#1e3a8a] dark:via-[#2563eb] dark:to-[#1e40af] text-white rounded-3xl p-5 sm:p-7 lg:p-8 relative overflow-hidden flex flex-col justify-between shadow-xs min-h-[205px] google-card">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-start justify-between gap-4 sm:gap-6 relative z-10">
            <div className="min-w-0 flex-1">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-blue-200">
                Your Digital Wallet
              </span>

              <div className="mt-2 flex items-baseline gap-2.5 flex-wrap">
                <span className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight">
                  {cards.length}
                </span>
                <span className="text-lg sm:text-2xl font-bold text-blue-100">
                  {cards.length === 1 ? 'Membership Card' : 'Membership Cards'}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-blue-100/90 font-medium mt-1.5 max-w-md">
                {cards.length > 0
                  ? 'Tap any card to pull up a crisp, scanner-ready barcode or photo at checkout.'
                  : 'Add your first loyalty, gym, library, or warehouse card in seconds.'}
              </p>
            </div>

            <div className="w-14 h-14 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-full border-2 sm:border-3 border-white/20 flex items-center justify-center bg-white/10 flex-shrink-0 shadow-inner">
              <Wallet className="w-6 h-6 sm:w-8 sm:h-8 lg:w-10 lg:h-10 text-white stroke-[2]" />
            </div>
          </div>

          <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenAddCard}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#1D4ED8] hover:bg-blue-50 text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer google-btn-press"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Add New Card
            </button>

            <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 backdrop-blur-xs text-white text-xs font-semibold border border-white/20">
              <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
              <span>{favoriteCards.length} Pinned</span>
            </div>

            {!isSignedIn && (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-xs text-white text-xs font-semibold border border-white/20 transition-colors cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5" />
                Sign in to sync across devices
              </button>
            )}
          </div>
        </div>

        {/* Right Quick Access Box (1 col on xl, matching Gradebook's Upcoming To-Do box) */}
        <div className="xl:col-span-1 min-w-0 bg-white dark:bg-[#18191b] rounded-3xl border border-slate-200/80 dark:border-[#26282a] p-5 shadow-2xs flex flex-col justify-between google-card min-h-[205px]">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#26282a]">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center flex-shrink-0 border border-amber-100 dark:border-amber-500/20">
                <Star className="w-4 h-4 stroke-[2.2]" />
              </div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-[#f8f9fa] truncate">
                Quick Access
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 flex-shrink-0">
                {quickAccessCards.length}
              </span>
            </div>

            {favoriteCards.length > 0 && (
              <button
                type="button"
                onClick={() => onSelectCategory('favorites')}
                className="inline-flex items-center gap-0.5 text-xs font-semibold text-blue-600 dark:text-[#8ab4f8] hover:underline cursor-pointer"
              >
                Favorites <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex-1 flex flex-col justify-center py-2 space-y-1.5">
            {quickAccessCards.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-xs font-medium text-slate-400 dark:text-[#8e9196]">
                  Your pinned & recent cards appear here
                </p>
                <button
                  type="button"
                  onClick={onOpenAddCard}
                  className="mt-1.5 text-xs font-semibold text-blue-600 dark:text-[#8ab4f8] hover:underline cursor-pointer"
                >
                  Add your first card
                </button>
              </div>
            ) : (
              quickAccessCards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onOpenCard(card)}
                  className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-[#202123] transition-colors text-left cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: card.color }}
                    />
                    <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-[#e8eaed] truncate group-hover:text-blue-600 dark:group-hover:text-[#8ab4f8]">
                      {card.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {card.isFavorite && (
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    )}
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 2. Filter Pills & Sort Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Scrollable Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#2563EB] text-white shadow-xs'
                : 'bg-white dark:bg-[#18191b] text-slate-600 dark:text-[#c4c7c5] border border-slate-200/80 dark:border-[#26282a] hover:bg-slate-100 dark:hover:bg-[#202123]'
            }`}
          >
            All ({categoryCounts.all || 0})
          </button>

          <button
            type="button"
            onClick={() => onSelectCategory('favorites')}
            className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === 'favorites'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-white dark:bg-[#18191b] text-slate-600 dark:text-[#c4c7c5] border border-slate-200/80 dark:border-[#26282a] hover:bg-slate-100 dark:hover:bg-[#202123]'
            }`}
          >
            <Star className="w-3 h-3" />
            Favorites ({categoryCounts.favorites || 0})
          </button>

          {CARD_CATEGORIES.map((cat) => {
            const count = categoryCounts[cat.id] || 0;
            if (count === 0 && selectedCategory !== cat.id) return null;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'bg-white dark:bg-[#18191b] text-slate-600 dark:text-[#c4c7c5] border border-slate-200/80 dark:border-[#26282a] hover:bg-slate-100 dark:hover:bg-[#202123]'
                }`}
              >
                {cat.label} ({count})
              </button>
            );
          })}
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

      {/* 3. Cards Grid / List */}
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
            {cards.length === 0 ? 'Your deck is ready' : 'No matching cards'}
          </h3>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-[#8e9196] max-w-sm mx-auto">
            {cards.length === 0
              ? 'Save your membership cards with either a card photo or a scannable barcode generated straight from your member number.'
              : 'Try adjusting your search or switching back to All cards.'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            {cards.length > 0 && (
              <button
                type="button"
                onClick={() => onSelectCategory('all')}
                className="px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-slate-100 dark:bg-[#202123] text-slate-700 dark:text-[#e8eaed] hover:bg-slate-200/80 dark:hover:bg-[#26282a] cursor-pointer"
              >
                Show All Cards
              </button>
            )}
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
      ) : viewMode === 'grid' ? (
        <div className="fluid-card-grid">
          {filteredCards.map((card) => (
            <CardTile
              key={card.id}
              card={card}
              viewMode="grid"
              onOpen={onOpenCard}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredCards.map((card) => (
            <CardTile
              key={card.id}
              card={card}
              viewMode="list"
              onOpen={onOpenCard}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
};
