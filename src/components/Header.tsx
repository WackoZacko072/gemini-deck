import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  X,
  LayoutGrid,
  List,
  Sun,
  Moon,
  Settings,
  LogOut,
  Cloud,
  CloudOff,
  Download,
  Upload,
  Plus,
  User as UserIcon,
  Check,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { SyncState } from '../utils/cardService';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  viewMode: 'grid' | 'list';
  onToggleViewMode: (mode: 'grid' | 'list') => void;
  onOpenAddCard: () => void;
  syncState: SyncState;
  onExportCards: () => void;
  onImportCards: (file: File) => void;
  cardCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  viewMode,
  onToggleViewMode,
  onOpenAddCard,
  syncState,
  onExportCards,
  onImportCards,
  cardCount,
}) => {
  const { user, savedAccounts, isConfigured, signInWithGoogle, switchAccount, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const settingsRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (settingsRef.current && !settingsRef.current.contains(target)) {
        setIsSettingsOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setIsUserMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSettingsOpen(false);
        setIsUserMenuOpen(false);
        setIsMobileSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    if (isMobileSearchOpen) {
      setTimeout(() => mobileInputRef.current?.focus(), 40);
    }
  }, [isMobileSearchOpen]);

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-[var(--header-bg)] border-b border-slate-200/80 dark:border-[#26282a] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left: Gemini Deck Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/logo.svg"
            alt="Gemini Deck logo"
            className="w-9 h-9 rounded-xl shadow-xs flex-shrink-0"
          />
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-lg sm:text-[19px] font-bold tracking-tight text-slate-900 dark:text-[#f8f9fa] truncate">
              Gemini <span className="text-[#2563EB] dark:text-[#8ab4f8]">Deck</span>
            </span>
          </div>
        </div>

        {/* Right: Search, Add, Layout Toggle, Theme, Settings, Google Account */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
          {/* Mobile Search Icon */}
          <button
            type="button"
            onClick={() => setIsMobileSearchOpen((prev) => !prev)}
            className="sm:hidden p-2 rounded-full text-slate-600 dark:text-[#9aa0a6] hover:bg-slate-100 dark:hover:bg-[#18191b] cursor-pointer"
            aria-label="Search cards"
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Desktop Search Pill (Gradebook Style) */}
          <div className="hidden sm:flex relative items-center">
            <Search className="w-4 h-4 text-slate-400 dark:text-[#9aa0a6] absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search cards..."
              className="w-48 md:w-64 lg:w-72 h-10 pl-9 pr-8 text-sm bg-slate-100/90 dark:bg-[#18191b] hover:dark:bg-[#202123] text-slate-900 dark:text-[#f8f9fa] placeholder-slate-400 dark:placeholder-[#9aa0a6] rounded-full border border-slate-200/80 dark:border-[#26282a] focus:outline-none focus:ring-2 focus:ring-blue-500/40 dark:focus:ring-[#8ab4f8]/40 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-[#e8eaed] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Grid / List Toggle Pill */}
          <div className="hidden sm:flex items-center bg-slate-100/90 dark:bg-[#18191b] border border-slate-200/80 dark:border-[#26282a] rounded-full p-1">
            <button
              type="button"
              onClick={() => onToggleViewMode('grid')}
              className={`p-1.5 rounded-full transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-[#26282a] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-400 dark:text-[#9aa0a6] hover:text-slate-700 dark:hover:text-[#e8eaed]'
              }`}
              title="Grid view"
              aria-label="Grid view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onToggleViewMode('list')}
              className={`p-1.5 rounded-full transition-all cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-[#26282a] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-400 dark:text-[#9aa0a6] hover:text-slate-700 dark:hover:text-[#e8eaed]'
              }`}
              title="List view"
              aria-label="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Add Button */}
          <button
            type="button"
            onClick={onOpenAddCard}
            className="inline-flex items-center gap-1.5 h-9 sm:h-10 px-3.5 sm:px-4 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold shadow-xs transition-all cursor-pointer google-btn-press"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span className="hidden xs:inline">Add Card</span>
          </button>

          {/* Settings Menu */}
          <div className="relative" ref={settingsRef}>
            <button
              type="button"
              onClick={() => {
                setIsSettingsOpen((prev) => !prev);
                setIsUserMenuOpen(false);
              }}
              className="p-2 rounded-full text-slate-600 dark:text-[#9aa0a6] hover:text-slate-900 dark:hover:text-[#e8eaed] hover:bg-slate-100 dark:hover:bg-[#18191b] transition-colors cursor-pointer"
              title="Settings"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5 stroke-[1.8]" />
            </button>

            {isSettingsOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-[#18191b] rounded-2xl border border-slate-200/90 dark:border-[#26282a] shadow-2xl p-2 z-50 animate-fade-scale">
                <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8e9196]">
                  Preferences & Backup
                </div>

                <button
                  type="button"
                  onClick={toggleTheme}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-[#e8eaed] hover:bg-slate-100 dark:hover:bg-[#202123] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-500" />}
                    {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                  </span>
                  <span className="text-[11px] text-slate-400 font-semibold uppercase">
                    {theme}
                  </span>
                </button>

                <div className="my-1.5 border-t border-slate-100 dark:border-[#26282a]" />

                <button
                  type="button"
                  onClick={() => {
                    onExportCards();
                    setIsSettingsOpen(false);
                  }}
                  disabled={cardCount === 0}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-[#e8eaed] hover:bg-slate-100 dark:hover:bg-[#202123] disabled:opacity-45 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-blue-600 dark:text-[#8ab4f8]" />
                  Export Deck (.json)
                </button>

                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onImportCards(file);
                      setIsSettingsOpen(false);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-[#e8eaed] hover:bg-slate-100 dark:hover:bg-[#202123] cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Import Deck (.json)
                </button>
              </div>
            )}
          </div>

          {/* Google Account Avatar / Sign In */}
          <div className="relative" ref={userMenuRef}>
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setIsUserMenuOpen((prev) => !prev);
                  setIsSettingsOpen(false);
                }}
                className="relative flex items-center justify-center w-9 h-9 rounded-full ring-2 ring-slate-200 dark:ring-[#383a3d] hover:ring-blue-500 dark:hover:ring-[#8ab4f8] transition-all overflow-hidden cursor-pointer"
                title={user.email || 'Account'}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full bg-[#2563EB] text-white flex items-center justify-center text-sm font-bold">
                    {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                  </div>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-2 h-9 sm:h-10 px-3 sm:px-3.5 rounded-full bg-white dark:bg-[#18191b] hover:bg-slate-50 dark:hover:bg-[#202123] border border-slate-200 dark:border-[#383a3d] text-xs sm:text-sm font-semibold text-slate-700 dark:text-[#f8f9fa] shadow-2xs transition-all cursor-pointer google-btn-press"
              >
                <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span className="hidden md:inline">Sign in</span>
              </button>
            )}

            {/* User Account Popover */}
            {isUserMenuOpen && user && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-[#18191b] rounded-3xl border border-slate-200/90 dark:border-[#26282a] shadow-2xl p-3 z-50 animate-fade-scale">
                <div className="flex items-center gap-3 p-2">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User'}
                      className="w-11 h-11 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-[#2563EB] text-white flex items-center justify-center font-bold">
                      <UserIcon className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm text-slate-900 dark:text-[#f8f9fa] truncate">
                      {user.displayName || 'Google User'}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-[#9aa0a6] truncate">
                      {user.email}
                    </div>
                  </div>
                </div>

                {/* Cloud Sync Status Pill */}
                <div className="mt-1 px-3 py-2 rounded-2xl bg-slate-50 dark:bg-[#202123] flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-medium text-slate-600 dark:text-[#c4c7c5]">
                    {syncState === 'synced' ? (
                      <>
                        <Cloud className="w-4 h-4 text-emerald-500" /> Cloud Sync Active
                      </>
                    ) : syncState === 'syncing' ? (
                      <>
                        <Cloud className="w-4 h-4 text-blue-500 animate-pulse" /> Syncing...
                      </>
                    ) : syncState === 'error' ? (
                      <>
                        <AlertCircle className="w-4 h-4 text-amber-500" /> Sync Error
                      </>
                    ) : (
                      <>
                        <CloudOff className="w-4 h-4 text-slate-400" /> Local Only
                      </>
                    )}
                  </span>
                  {syncState === 'synced' && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                </div>

                {/* Switch Saved Accounts */}
                {savedAccounts.length > 1 && (
                  <div className="mt-2 pt-2 border-t border-slate-100 dark:border-[#26282a] space-y-1">
                    <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Switch Account
                    </div>
                    {savedAccounts
                      .filter((a) => a.uid !== user.uid)
                      .map((acc) => (
                        <button
                          key={acc.uid}
                          type="button"
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            void switchAccount(acc.email);
                          }}
                          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-[#202123] text-left cursor-pointer"
                        >
                          <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-[#26282a] flex items-center justify-center text-xs font-bold">
                            {acc.email.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-slate-800 dark:text-[#e8eaed] truncate">
                              {acc.displayName || acc.email}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">{acc.email}</div>
                          </div>
                        </button>
                      ))}
                  </div>
                )}

                {!isConfigured && (
                  <p className="mt-2 px-2 text-[11px] text-amber-600 dark:text-amber-400">
                    Connect Firebase in .env.local to sync across devices.
                  </p>
                )}

                <div className="mt-2 pt-2 border-t border-slate-100 dark:border-[#26282a]">
                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      void logout();
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-[#e8eaed] hover:bg-slate-100 dark:hover:bg-[#202123] cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Expandable Search Bar */}
      {isMobileSearchOpen && (
        <div className="sm:hidden px-4 pb-3 animate-slide-up">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              ref={mobileInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search cards by name, number, or notes..."
              className="w-full h-10 pl-9 pr-9 text-sm bg-slate-100 dark:bg-[#18191b] text-slate-900 dark:text-[#f8f9fa] rounded-full border border-slate-200 dark:border-[#26282a] focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-3 p-0.5 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
