import React from 'react';
import { Star, CreditCard } from 'lucide-react';
import type { MembershipCard } from '../types/card';
import { BarcodeDisplay } from './BarcodeDisplay';
import { getBannerStyle } from '../utils/bannerPresets';

interface CardTileProps {
  card: MembershipCard;
  onOpen: (card: MembershipCard) => void;
  onToggleFavorite: (card: MembershipCard) => void;
}

export const CardTile: React.FC<CardTileProps> = ({
  card,
  onOpen,
  onToggleFavorite,
}) => {
  const hasBarcode = card.barcodeNumber.trim().length > 0;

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
      {/* Branded Card Header (Banner Image / Preset / Solid Color) */}
      <div
        className="relative px-5 pt-4 pb-4 text-white overflow-hidden"
        style={getBannerStyle(card.photoDataUrl, card.color)}
      >
        <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/15 blur-xl pointer-events-none" />
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold tracking-tight truncate text-white">
              {card.name}
            </h3>
            {card.memberTier ? (
              <p className="text-xs text-white/85 font-medium truncate mt-0.5">{card.memberTier}</p>
            ) : (
              <p className="text-xs text-white/75 font-mono truncate mt-0.5">
                {hasBarcode ? card.barcodeNumber : 'Tap to add barcode'}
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

      {/* Generated Barcode Preview */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        {hasBarcode ? (
          <BarcodeDisplay value={card.barcodeNumber} format={card.barcodeFormat} compact />
        ) : (
          <div className="h-20 rounded-2xl border border-dashed border-slate-200 dark:border-[#383a3d] bg-slate-50/70 dark:bg-[#202123]/50 flex flex-col items-center justify-center text-slate-400 dark:text-[#8e9196] gap-1">
            <CreditCard className="w-5 h-5 opacity-70" />
            <span className="text-[11px] font-medium">Tap to add barcode</span>
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[#8e9196] pt-0.5">
          <span className="font-mono truncate max-w-[65%]">
            {hasBarcode ? card.barcodeNumber : card.notes || 'Ready to edit'}
          </span>
          <span className="font-semibold text-blue-600 dark:text-[#8ab4f8] group-hover:underline flex-shrink-0">
            Tap to scan
          </span>
        </div>
      </div>
    </div>
  );
};
