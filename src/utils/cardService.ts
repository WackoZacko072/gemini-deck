import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { MembershipCard } from '../types/card';

const GUEST_CARDS_KEY = 'gemini_deck_guest_cards_v1';
const USER_CARDS_CACHE_PREFIX = 'gemini_deck_user_cards_cache_v1_';

export type SyncState = 'local' | 'syncing' | 'synced' | 'error';

export function loadCachedUserCards(uid: string): MembershipCard[] | null {
  try {
    const raw = localStorage.getItem(`${USER_CARDS_CACHE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCachedUserCards(uid: string, cards: MembershipCard[]): void {
  try {
    localStorage.setItem(`${USER_CARDS_CACHE_PREFIX}${uid}`, JSON.stringify(cards));
  } catch {
    // ignore quota errors
  }
}

export function loadGuestCards(): MembershipCard[] {
  try {
    const raw = localStorage.getItem(GUEST_CARDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGuestCards(cards: MembershipCard[]): void {
  try {
    localStorage.setItem(GUEST_CARDS_KEY, JSON.stringify(cards));
  } catch (err) {
    console.error('Failed to save guest cards to localStorage:', err);
  }
}

export function clearGuestCards(): void {
  try {
    localStorage.removeItem(GUEST_CARDS_KEY);
  } catch {
    // ignore
  }
}

export function subscribeToUserCards(
  uid: string,
  onCards: (cards: MembershipCard[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db) {
    onCards([]);
    return () => {};
  }

  const cardsRef = collection(db, 'users', uid, 'cards');
  return onSnapshot(
    cardsRef,
    (snapshot) => {
      const items: MembershipCard[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as MembershipCard;
        items.push({ ...data, id: docSnap.id });
      });
      onCards(items);
    },
    (error) => {
      console.error('Firestore cards subscription error:', error);
      onError?.(error);
    }
  );
}

export async function saveCloudCard(uid: string, card: MembershipCard): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized');
  const cardRef = doc(db, 'users', uid, 'cards', card.id);
  await setDoc(cardRef, {
    id: card.id,
    name: card.name,
    displayMode: card.displayMode,
    barcodeNumber: card.barcodeNumber || '',
    barcodeFormat: card.barcodeFormat || 'AUTO',
    photoDataUrl: card.photoDataUrl ?? null,
    backPhotoDataUrl: card.backPhotoDataUrl ?? null,
    color: card.color,
    category: card.category,
    memberTier: card.memberTier ?? null,
    notes: card.notes ?? null,
    expirationDate: card.expirationDate ?? null,
    isFavorite: Boolean(card.isFavorite),
    useCount: Number(card.useCount) || 0,
    lastUsedAt: Number(card.lastUsedAt) || Date.now(),
    createdAt: Number(card.createdAt) || Date.now(),
    updatedAt: Date.now(),
  });
}

export async function deleteCloudCard(uid: string, cardId: string): Promise<void> {
  if (!db) throw new Error('Firestore is not initialized');
  const cardRef = doc(db, 'users', uid, 'cards', cardId);
  await deleteDoc(cardRef);
}

export async function importCardsToCloud(uid: string, cards: MembershipCard[]): Promise<void> {
  if (!db || cards.length === 0) return;
  const batch = writeBatch(db);
  for (const card of cards) {
    const cardRef = doc(db, 'users', uid, 'cards', card.id);
    batch.set(cardRef, {
      id: card.id,
      name: card.name,
      displayMode: card.displayMode,
      barcodeNumber: card.barcodeNumber || '',
      barcodeFormat: card.barcodeFormat || 'AUTO',
      photoDataUrl: card.photoDataUrl ?? null,
      backPhotoDataUrl: card.backPhotoDataUrl ?? null,
      color: card.color,
      category: card.category,
      memberTier: card.memberTier ?? null,
      notes: card.notes ?? null,
      expirationDate: card.expirationDate ?? null,
      isFavorite: Boolean(card.isFavorite),
      useCount: Number(card.useCount) || 0,
      lastUsedAt: Number(card.lastUsedAt) || Date.now(),
      createdAt: Number(card.createdAt) || Date.now(),
      updatedAt: Date.now(),
    });
  }
  await batch.commit();
}

export function createCardId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `card_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
