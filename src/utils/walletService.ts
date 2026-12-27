import { doc, onSnapshot, setDoc, type Unsubscribe } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { WalletState } from '../types/wallet';

const GUEST_WALLET_KEY = 'gemini_deck_guest_wallet_v1';
const USER_WALLET_CACHE_PREFIX = 'gemini_deck_user_wallet_cache_v1_';

export const DEFAULT_WALLET_STATE: WalletState = {
  startingBalance: 0,
  transactions: [],
  updatedAt: 0,
};

export function loadGuestWallet(): WalletState {
  try {
    const raw = localStorage.getItem(GUEST_WALLET_KEY);
    if (!raw) return DEFAULT_WALLET_STATE;
    const parsed = JSON.parse(raw) as Partial<WalletState>;
    return {
      startingBalance: Number(parsed.startingBalance) || 0,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      updatedAt: Number(parsed.updatedAt) || 0,
    };
  } catch {
    return DEFAULT_WALLET_STATE;
  }
}

export function saveGuestWallet(state: WalletState): void {
  try {
    localStorage.setItem(GUEST_WALLET_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function loadCachedUserWallet(uid: string): WalletState | null {
  try {
    const raw = localStorage.getItem(`${USER_WALLET_CACHE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WalletState>;
    return {
      startingBalance: Number(parsed.startingBalance) || 0,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      updatedAt: Number(parsed.updatedAt) || 0,
    };
  } catch {
    return null;
  }
}

export function saveCachedUserWallet(uid: string, state: WalletState): void {
  try {
    localStorage.setItem(`${USER_WALLET_CACHE_PREFIX}${uid}`, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function subscribeToUserWallet(
  uid: string,
  onWallet: (state: WalletState) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db) {
    return () => {};
  }

  const walletRef = doc(db, 'users', uid, 'wallet', 'main');
  return onSnapshot(
    walletRef,
    (snap) => {
      if (!snap.exists()) {
        onWallet(DEFAULT_WALLET_STATE);
        return;
      }
      const data = snap.data() as Partial<WalletState>;
      onWallet({
        startingBalance: Number(data.startingBalance) || 0,
        transactions: Array.isArray(data.transactions) ? data.transactions : [],
        updatedAt: Number(data.updatedAt) || Date.now(),
      });
    },
    (error) => {
      console.error('Firestore wallet subscription error:', error);
      onError?.(error);
    }
  );
}

export async function saveCloudWallet(uid: string, state: WalletState): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized');
  const walletRef = doc(db, 'users', uid, 'wallet', 'main');
  await setDoc(walletRef, {
    startingBalance: Number(state.startingBalance) || 0,
    transactions: state.transactions.slice(0, 500).map((tx) => ({
      id: tx.id,
      type: tx.type,
      amount: Number(tx.amount) || 0,
      title: tx.title,
      note: tx.note ?? null,
      linkedCardName: tx.linkedCardName ?? null,
      createdAt: Number(tx.createdAt) || Date.now(),
    })),
    updatedAt: Date.now(),
  });
}

export function createTransactionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
