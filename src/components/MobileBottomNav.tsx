import React from 'react';
import { Wallet, CreditCard, ScanBarcode, Plus } from 'lucide-react';

interface MobileBottomNavProps {
  activeTab: 'wallet' | 'cards';
  cardCount: number;
  onSelectTab: (tab: 'wallet' | 'cards') => void;
  onOpenScanner: () => void;
  onPrimaryAdd: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  cardCount,
  onSelectTab,
  onOpenScanner,
  onPrimaryAdd,
}) => {
  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#f0f4f9]/98 dark:bg-[#1e1f20]/98 backdrop-blur-md border-t border-slate-200/60 dark:border-white/10 shadow-lg px-2 pt-1.5 pb-[max(0.6rem,env(safe-area-inset-bottom))] flex items-center justify-around select-none"
    >
      {/* 1. Wallet (Balance Tracker) */}
      <button
        type="button"
        onClick={() => onSelectTab('wallet')}
        className="flex flex-col items-center justify-center flex-1 cursor-pointer transition-all"
      >
        <div
          className={`w-14 h-8 rounded-full flex items-center justify-center transition-all ${
            activeTab === 'wallet'
              ? 'bg-[#c2e7ff] dark:bg-[#004a77] text-[#001d35] dark:text-[#c2e7ff]'
              : 'text-slate-600 dark:text-[#9aa0a6] hover:bg-slate-200/50 dark:hover:bg-white/5'
          }`}
        >
          <Wallet className="w-5 h-5 stroke-[2]" />
        </div>
        <span
          className={`text-[11px] mt-0.5 tracking-tight ${
            activeTab === 'wallet'
              ? 'font-semibold text-slate-900 dark:text-white'
              : 'font-normal text-slate-600 dark:text-[#9aa0a6]'
          }`}
        >
          Wallet
        </span>
      </button>

      {/* 2. Cards (Moved to replace Favorites) */}
      <button
        type="button"
        onClick={() => onSelectTab('cards')}
        className="flex flex-col items-center justify-center flex-1 cursor-pointer transition-all"
      >
        <div
          className={`w-14 h-8 rounded-full flex items-center justify-center relative transition-all ${
            activeTab === 'cards'
              ? 'bg-[#c2e7ff] dark:bg-[#004a77] text-[#001d35] dark:text-[#c2e7ff]'
              : 'text-slate-600 dark:text-[#9aa0a6] hover:bg-slate-200/50 dark:hover:bg-white/5'
          }`}
        >
          <CreditCard className="w-5 h-5 stroke-[2]" />
          {cardCount > 0 && (
            <span className="absolute top-0.5 right-2 px-1 text-[9px] font-bold bg-blue-600 dark:bg-blue-400 text-white dark:text-black rounded-full leading-tight">
              {cardCount}
            </span>
          )}
        </div>
        <span
          className={`text-[11px] mt-0.5 tracking-tight ${
            activeTab === 'cards'
              ? 'font-semibold text-slate-900 dark:text-white'
              : 'font-normal text-slate-600 dark:text-[#9aa0a6]'
          }`}
        >
          Cards
        </span>
      </button>

      {/* 3. Scan Card */}
      <button
        type="button"
        onClick={onOpenScanner}
        className="flex flex-col items-center justify-center flex-1 cursor-pointer transition-all"
      >
        <div className="w-14 h-8 rounded-full flex items-center justify-center text-slate-600 dark:text-[#9aa0a6] hover:bg-slate-200/50 dark:hover:bg-white/5 transition-all">
          <ScanBarcode className="w-5 h-5 stroke-[2]" />
        </div>
        <span className="text-[11px] mt-0.5 tracking-tight font-normal text-slate-600 dark:text-[#9aa0a6]">
          Scan
        </span>
      </button>

      {/* 4. Add (Context-aware: Log Purchase on Wallet / Add Card on Cards) */}
      <button
        type="button"
        onClick={onPrimaryAdd}
        className="flex flex-col items-center justify-center flex-1 cursor-pointer transition-all"
      >
        <div className="w-14 h-8 rounded-full flex items-center justify-center text-slate-600 dark:text-[#9aa0a6] hover:bg-slate-200/50 dark:hover:bg-white/5 transition-all">
          <Plus className="w-5 h-5 stroke-[2.2]" />
        </div>
        <span className="text-[11px] mt-0.5 tracking-tight font-normal text-slate-600 dark:text-[#9aa0a6]">
          Add
        </span>
      </button>
    </nav>
  );
};
