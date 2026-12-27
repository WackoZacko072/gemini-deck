import React, { useState, useEffect, useMemo } from 'react';
import { AlertTriangle, CloudUpload, X } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { WalletView } from './components/WalletView';
import { AddEditCardModal } from './components/AddEditCardModal';
import { CardDetailModal } from './components/CardDetailModal';
import { BarcodeScannerModal } from './components/BarcodeScannerModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import {
  clearGuestCards,
  deleteCloudCard,
  importCardsToCloud,
  loadCachedUserCards,
  loadGuestCards,
  saveCachedUserCards,
  saveCloudCard,
  saveGuestCards,
  subscribeToUserCards,
  type SyncState,
} from './utils/cardService';
import {
  loadCachedUserWallet,
  loadGuestWallet,
  saveCachedUserWallet,
  saveCloudWallet,
  saveGuestWallet,
  subscribeToUserWallet,
} from './utils/walletService';
import type { BarcodeFormat, MembershipCard, SortOption } from './types/card';
import type { WalletState } from './types/wallet';

export const App: React.FC = () => {
  const { user, cachedUser, loading: authLoading, authError, clearAuthError } = useAuth();

  // Top-level navigation: Wallet (first) | Cards (second)
  const [activeTab, setActiveTab] = useState<'wallet' | 'cards'>(() => {
    const saved = localStorage.getItem('gemini_deck_active_tab');
    return saved === 'cards' ? 'cards' : 'wallet';
  });

  const handleChangeTab = (tab: 'wallet' | 'cards') => {
    setActiveTab(tab);
    localStorage.setItem('gemini_deck_active_tab', tab);
    setSearchQuery('');
  };

  // Membership Cards state (instant cached hydration)
  const [cards, setCards] = useState<MembershipCard[]>(() => {
    if (cachedUser?.uid) {
      const cached = loadCachedUserCards(cachedUser.uid);
      if (cached) return cached;
    }
    return loadGuestCards();
  });

  // Wallet Balance Tracker state (instant cached hydration)
  const [wallet, setWallet] = useState<WalletState>(() => {
    if (cachedUser?.uid) {
      const cached = loadCachedUserWallet(cachedUser.uid);
      if (cached) return cached;
    }
    return loadGuestWallet();
  });

  const [syncState, setSyncState] = useState<SyncState>('local');
  const [pendingGuestCards, setPendingGuestCards] = useState<MembershipCard[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'favorites'>('all');
  const [sortBy, setSortBy] = useState<SortOption>(() => {
    return (localStorage.getItem('gemini_deck_sort_by') as SortOption) || 'recent';
  });
  const [mobileWalletStack, setMobileWalletStack] = useState<boolean>(() => {
    return localStorage.getItem('gemini_deck_mobile_wallet_stack') === 'true';
  });

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannedPrefill, setScannedPrefill] = useState<{
    number: string;
    format: BarcodeFormat;
  } | null>(null);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [walletAddFocusSignal, setWalletAddFocusSignal] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  // Ordered cards matching Dashboard for popup swipe navigation
  const orderedCards = useMemo(() => {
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

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  // Subscribe to Firestore cards & wallet when signed in, or load local guest data
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setCards(loadGuestCards());
      setWallet(loadGuestWallet());
      setSyncState('local');
      setPendingGuestCards([]);
      return;
    }

    const guestCards = loadGuestCards();
    if (guestCards.length > 0) {
      setPendingGuestCards(guestCards);
    }

    const cachedCards = loadCachedUserCards(user.uid);
    if (cachedCards) setCards(cachedCards);

    const cachedWallet = loadCachedUserWallet(user.uid);
    if (cachedWallet) setWallet(cachedWallet);

    setSyncState('syncing');
    const unsubCards = subscribeToUserCards(
      user.uid,
      (cloudCards) => {
        setCards(cloudCards);
        saveCachedUserCards(user.uid, cloudCards);
        setSyncState('synced');
      },
      () => {
        setSyncState('error');
      }
    );

    const unsubWallet = subscribeToUserWallet(
      user.uid,
      (cloudWallet) => {
        // Only overwrite local cache if cloud has newer data or local is empty
        setWallet((prev) => {
          const next =
            cloudWallet.updatedAt >= prev.updatedAt || prev.updatedAt === 0
              ? cloudWallet
              : prev;
          saveCachedUserWallet(user.uid, next);
          return next;
        });
      },
      () => {
        // Keep local wallet working smoothly even before updated Firestore rules are published
      }
    );

    return () => {
      unsubCards();
      unsubWallet();
    };
  }, [user, authLoading]);

  const handleToggleMobileWalletStack = () => {
    setMobileWalletStack((prev) => {
      const next = !prev;
      localStorage.setItem('gemini_deck_mobile_wallet_stack', String(next));
      return next;
    });
  };

  const handleChangeSort = (sort: SortOption) => {
    setSortBy(sort);
    localStorage.setItem('gemini_deck_sort_by', sort);
  };

  const handleUpdateWallet = (nextWallet: WalletState, toastMsg?: string) => {
    setWallet(nextWallet);
    if (user) {
      saveCachedUserWallet(user.uid, nextWallet);
      void saveCloudWallet(user.uid, nextWallet).catch((err) => {
        console.warn('Wallet cloud sync skipped (check Firestore rules):', err);
      });
    } else {
      saveGuestWallet(nextWallet);
    }
    if (toastMsg) showToast(toastMsg);
  };

  const handleSaveCard = async (card: MembershipCard, silent = false) => {
    const exists = cards.some((c) => c.id === card.id);
    if (user) {
      setSyncState('syncing');
      await saveCloudCard(user.uid, card);
      setSyncState('synced');
    } else {
      setCards((prev) => {
        const next = prev.some((c) => c.id === card.id)
          ? prev.map((c) => (c.id === card.id ? card : c))
          : [card, ...prev];
        saveGuestCards(next);
        return next;
      });
    }
    if (!silent) {
      showToast(exists ? `Saved "${card.name}"` : `Added "${card.name}"`);
    }
  };

  const handleDeleteCard = async (cardId: string) => {
    const target = cards.find((c) => c.id === cardId);
    setActiveCardId(null);

    if (user) {
      setSyncState('syncing');
      await deleteCloudCard(user.uid, cardId);
      setSyncState('synced');
    } else {
      setCards((prev) => {
        const next = prev.filter((c) => c.id !== cardId);
        saveGuestCards(next);
        return next;
      });
    }
    if (target) showToast(`Deleted "${target.name}"`);
  };

  const handleToggleFavorite = async (card: MembershipCard) => {
    const updated: MembershipCard = {
      ...card,
      isFavorite: !card.isFavorite,
      updatedAt: Date.now(),
    };
    await handleSaveCard(updated, true);
  };

  const handleOpenCard = (card: MembershipCard) => {
    setActiveCardId(card.id);
    const touched: MembershipCard = {
      ...card,
      useCount: (card.useCount || 0) + 1,
      lastUsedAt: Date.now(),
      updatedAt: Date.now(),
    };
    void handleSaveCard(touched, true);
  };

  const handleBarcodeDetected = (value: string, format: BarcodeFormat) => {
    setIsScannerOpen(false);
    setScannedPrefill({ number: value, format });
    handleChangeTab('cards');
    setIsAddModalOpen(true);
    showToast('Barcode scanned! Give your card a name.');
  };

  const handlePrimaryAdd = () => {
    if (activeTab === 'wallet') {
      setWalletAddFocusSignal((n) => n + 1);
    } else {
      setScannedPrefill(null);
      setIsAddModalOpen(true);
    }
  };

  const handleMergeGuestCards = async () => {
    if (!user || pendingGuestCards.length === 0) return;
    try {
      setSyncState('syncing');
      await importCardsToCloud(user.uid, pendingGuestCards);
      clearGuestCards();
      setPendingGuestCards([]);
      setSyncState('synced');
      showToast(`Synced ${pendingGuestCards.length} local card(s) to your Google account`);
    } catch {
      setSyncState('error');
      showToast('Failed to sync local cards');
    }
  };

  const handleExportCards = () => {
    const blob = new Blob([JSON.stringify(cards, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gemini-deck-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${cards.length} card(s)`);
  };

  const handleImportCards = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        showToast('Invalid backup file format');
        return;
      }
      const validCards: MembershipCard[] = parsed.filter(
        (item) => item && typeof item.id === 'string' && typeof item.name === 'string'
      );
      if (validCards.length === 0) {
        showToast('No valid cards found in file');
        return;
      }

      if (user) {
        setSyncState('syncing');
        await importCardsToCloud(user.uid, validCards);
        setSyncState('synced');
      } else {
        setCards((prev) => {
          const map = new Map(prev.map((c) => [c.id, c]));
          for (const c of validCards) map.set(c.id, c);
          const merged = Array.from(map.values());
          saveGuestCards(merged);
          return merged;
        });
      }
      showToast(`Imported ${validCards.length} card(s)`);
    } catch {
      showToast('Could not read JSON backup file');
    }
  };

  const activeCardIndex = activeCardId
    ? orderedCards.findIndex((c) => c.id === activeCardId)
    : -1;
  const activeCard =
    activeCardIndex >= 0
      ? orderedCards[activeCardIndex]
      : activeCardId
      ? cards.find((c) => c.id === activeCardId) ?? null
      : null;

  const handleNavigateCard = (direction: 'prev' | 'next') => {
    if (orderedCards.length <= 1 || activeCardIndex < 0) return;
    const nextIdx =
      direction === 'next'
        ? (activeCardIndex + 1) % orderedCards.length
        : (activeCardIndex - 1 + orderedCards.length) % orderedCards.length;
    setActiveCardId(orderedCards[nextIdx].id);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-app)] text-[var(--text-primary)]">
      <Header
        activeTab={activeTab}
        onChangeTab={handleChangeTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onPrimaryAdd={handlePrimaryAdd}
        onOpenScanner={() => setIsScannerOpen(true)}
        mobileWalletStack={mobileWalletStack}
        onToggleMobileWalletStack={handleToggleMobileWalletStack}
        syncState={syncState}
        onExportCards={handleExportCards}
        onImportCards={handleImportCards}
        cardCount={cards.length}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-10 space-y-5">
        {/* Auth Error Banner */}
        {authError && (
          <div className="flex items-start justify-between gap-3 px-4 py-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-amber-900 dark:text-amber-200 text-xs sm:text-sm animate-slide-up">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{authError}</span>
            </div>
            <button
              type="button"
              onClick={clearAuthError}
              className="p-1 rounded-full hover:bg-amber-200/50 dark:hover:bg-amber-900/50 cursor-pointer"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Guest Card Merge Banner */}
        {user && pendingGuestCards.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/50 text-blue-900 dark:text-blue-200 text-xs sm:text-sm animate-slide-up">
            <div className="flex items-center gap-2.5">
              <CloudUpload className="w-4 h-4 flex-shrink-0 text-blue-600 dark:text-[#8ab4f8]" />
              <span>
                You have <strong>{pendingGuestCards.length}</strong> local card
                {pendingGuestCards.length === 1 ? '' : 's'} saved on this browser. Sync them to your Google account?
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleMergeGuestCards}
                className="px-3.5 py-1.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
              >
                Sync Now
              </button>
              <button
                type="button"
                onClick={() => {
                  clearGuestCards();
                  setPendingGuestCards([]);
                }}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/40 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {activeTab === 'wallet' ? (
          <WalletView
            wallet={wallet}
            cards={cards}
            searchQuery={searchQuery}
            focusAddSignal={walletAddFocusSignal}
            onUpdateWallet={handleUpdateWallet}
          />
        ) : (
          <Dashboard
            cards={cards}
            searchQuery={searchQuery}
            activeFilter={activeFilter}
            onSelectFilter={setActiveFilter}
            sortBy={sortBy}
            onChangeSort={handleChangeSort}
            mobileWalletStack={mobileWalletStack}
            onOpenCard={handleOpenCard}
            onUpdateCard={(updated) => handleSaveCard(updated)}
            onDeleteCard={handleDeleteCard}
            onOpenAddCard={() => {
              setScannedPrefill(null);
              setIsAddModalOpen(true);
            }}
            onOpenScanner={() => setIsScannerOpen(true)}
            onToggleFavorite={handleToggleFavorite}
          />
        )}
      </main>

      {/* Mobile Bottom Taskbar: Wallet | Cards | Scan | Add */}
      <MobileBottomNav
        activeTab={activeTab}
        cardCount={cards.length}
        onSelectTab={handleChangeTab}
        onOpenScanner={() => setIsScannerOpen(true)}
        onPrimaryAdd={handlePrimaryAdd}
      />

      {/* Add Card Modal */}
      {isAddModalOpen && (
        <AddEditCardModal
          initialBarcodeNumber={scannedPrefill?.number || ''}
          initialBarcodeFormat={scannedPrefill?.format || 'AUTO'}
          onSave={(card) => handleSaveCard(card)}
          onRequestScan={() => {
            setIsAddModalOpen(false);
            setIsScannerOpen(true);
          }}
          onClose={() => {
            setIsAddModalOpen(false);
            setScannedPrefill(null);
          }}
        />
      )}

      {/* Camera Barcode Scanner Modal */}
      {isScannerOpen && (
        <BarcodeScannerModal
          onDetected={handleBarcodeDetected}
          onClose={() => setIsScannerOpen(false)}
        />
      )}

      {/* Card Scan & Inline Edit Modal */}
      {activeCard && (
        <CardDetailModal
          card={activeCard}
          cardIndex={activeCardIndex >= 0 ? activeCardIndex : 0}
          totalCards={orderedCards.length}
          onNavigate={handleNavigateCard}
          onClose={() => setActiveCardId(null)}
          onUpdateCard={(updated) => handleSaveCard(updated)}
          onDelete={handleDeleteCard}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-slate-900 dark:bg-[#f8f9fa] text-white dark:text-slate-900 text-xs sm:text-sm font-semibold shadow-xl animate-slide-up">
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
