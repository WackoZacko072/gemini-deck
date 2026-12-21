import React from 'react';
import { Star, QrCode, Image as ImageIcon, CreditCard, ChevronRight } from 'lucide-react';
import type { MembershipCard } from '../types/card';
import { getCategoryMeta } from '../types/card';
import { BarcodeDisplay } from './BarcodeDisplay';

interface CardTileProps {
  card: MembershipCard;
  viewMode: 'grid' | 'list';
  onOpen: (card: MembershipCard) => void;
  onToggleFavorite: (card: MembershipCard) => void;
}

export const CardTile: React.FC<CardTileProps> = ({
  card,
  viewMode,
  onOpen,
  onToggleFavorite,
}) => {
  const category = getCategoryMeta(card.category);
  const showPhotoAsMain = card.displayMode === 'photo' && Boolean(card.photoDataUrl);
  const hasBarcode = card.barcodeNumber.trim().length > 0;

  if (viewMode === 'list') {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(card)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(card);
          }
        }}
        className="w-full bg-white dark:bg-[#18191b] rounded-2xl border border-slate-200/80 dark:border-[#26282a] hover:border-blue-300 dark:hover:border-[#8ab4f8]/50 px-4 py-3.5 flex items-center justify-between gap-4 shadow-2xs google-card cursor-pointer group"
      >
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          {showPhotoAsMain && card.photoDataUrl ? (
            <img
              src={card.photoDataUrl}
              alt={card.name}
              className="w-12 h-9 rounded-xl object-cover border border-slate-200 dark:border-[#383a3d] flex-shrink-0"
            />
          ) : (
            <div
              className="w-12 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-xs"
              style={{ backgroundColor: card.color }}
            >
              {card.name.slice(0, 2).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-[#f8f9fa] truncate group-hover:text-blue-600 dark:group-hover:text-[#8ab4f8] transition-colors">
                {card.name}
              </h3>
              {card.memberTier && (
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-[#202123] text-slate-600 dark:text-[#c4c7c5]">
                  {card.memberTier}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 dark:text-[#8e9196]">
              <span>{category.label}</span>
              {hasBarcode && (
                <>
                  <span>•</span>
                  <span className="font-mono truncate">{card.barcodeNumber}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-[#202123] text-slate-600 dark:text-[#c4c7c5]">
            {showPhotoAsMain ? (
              <>
                <ImageIcon className="w-3 h-3" /> Photo
              </>
            ) : hasBarcode ? (
              <>
                <QrCode className="w-3 h-3" /> {card.barcodeFormat === 'QR' ? 'QR' : 'Barcode'}
              </>
            ) : (
              <>
                <CreditCard className="w-3 h-3" /> Card
              </>
            )}
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(card);
            }}
            className={`p-2 rounded-full transition-colors cursor-pointer ${
              card.isFavorite
                ? 'text-amber-500 bg-amber-50 dark:bg-amber-500/15'
                : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-[#202123]'
            }`}
            title={card.isFavorite ? 'Remove from favorites' : 'Pin to favorites'}
            aria-label={card.isFavorite ? 'Remove from favorites' : 'Pin to favorites'}
          >
            <Star className={`w-4 h-4 ${card.isFavorite ? 'fill-amber-500' : ''}`} />
          </button>

          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-[#8ab4f8] transition-colors" />
        </div>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(card)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(card);
        }
      }}
      className="bg-white dark:bg-[#18191b] rounded-3xl border border-slate-200/80 dark:border-[#26282a] hover:border-blue-300 dark:hover:border-[#8ab4f8]/50 overflow-hidden shadow-2xs hover:shadow-md google-card cursor-pointer flex flex-col group"
    >
      {/* Card Header Banner */}
      <div
        className="relative px-5 pt-4 pb-4 text-white overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${card.color}, ${card.color}dd)`,
        }}
      >
        <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/15 blur-xl pointer-events-none" />
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/20 backdrop-blur-xs text-white/95">
              {category.label}
            </span>
            <h3 className="mt-2 text-lg font-bold tracking-tight truncate text-white">
              {card.name}
            </h3>
            {card.memberTier ? (
              <p className="text-xs text-white/85 font-medium truncate">{card.memberTier}</p>
            ) : (
              <p className="text-xs text-white/75 font-mono truncate mt-0.5">
                {hasBarcode ? card.barcodeNumber : 'Tap to view card'}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(card);
            }}
            className="p-2 rounded-full bg-black/15 hover:bg-black/25 text-white transition-colors cursor-pointer flex-shrink-0"
            title={card.isFavorite ? 'Remove from favorites' : 'Favorite card'}
            aria-label={card.isFavorite ? 'Remove from favorites' : 'Favorite card'}
          >
            <Star
              className={`w-4 h-4 ${card.isFavorite ? 'fill-amber-300 text-amber-300' : 'text-white/90'}`}
            />
          </button>
        </div>
      </div>

      {/* Card Body Preview: Photo or Generated Barcode */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        {showPhotoAsMain && card.photoDataUrl ? (
          <div className="relative w-full h-28 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-[#26282a] bg-slate-50 dark:bg-[#202123]">
            <img
              src={card.photoDataUrl}
              alt={`${card.name} card`}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-white text-[10px] font-semibold flex items-center gap-1">
              <ImageIcon className="w-3 h-3" /> Photo
            </span>
          </div>
        ) : hasBarcode ? (
          <BarcodeDisplay value={card.barcodeNumber} format={card.barcodeFormat} compact />
        ) : (
          <div className="h-24 rounded-2xl border border-dashed border-slate-200 dark:border-[#383a3d] bg-slate-50/70 dark:bg-[#202123]/50 flex flex-col items-center justify-center text-slate-400 dark:text-[#8e9196] gap-1">
            <CreditCard className="w-5 h-5 opacity-70" />
            <span className="text-[11px] font-medium">Tap to add barcode or photo</span>
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[#8e9196] pt-1">
          <span className="font-mono truncate max-w-[65%]">
            {hasBarcode ? card.barcodeNumber : card.notes || 'Ready to use'}
          </span>
          <span className="font-semibold text-blue-600 dark:text-[#8ab4f8] group-hover:underline flex-shrink-0">
            Tap to scan
          </span>
        </div>
      </div>
    </div>
  );
};
