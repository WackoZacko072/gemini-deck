import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { initializeFirestore, getFirestore, type Firestore } from 'firebase/firestore';

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

// Default Firebase Configuration for Gemini Deck (Project: gemini-deck)
const DEFAULT_FIREBASE_CONFIG: FirebaseConfig = {
  apiKey: 'AIzaSyCyEwdTyle8yxjGsV69Ey3Lfk3tHkRFq08',
  authDomain: 'gemini-deck.firebaseapp.com',
  projectId: 'gemini-deck',
  storageBucket: 'gemini-deck.firebasestorage.app',
  messagingSenderId: '777409706105',
  appId: '1:777409706105:web:51c59afeb72c1258a7bca8',
};

const CLIENT_STORAGE_CONFIG_KEY = 'gemini_deck_firebase_config_v1';

export function getStoredFirebaseConfig(): FirebaseConfig {
  // 1. Check Vite / Vercel environment variables
  const envKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const envProjectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  if (
    envKey &&
    envProjectId &&
    envKey !== 'your_api_key_here' &&
    envKey.trim().length > 0 &&
    envProjectId.trim().length > 0
  ) {
    return {
      apiKey: envKey.trim(),
      authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${envProjectId}.firebaseapp.com`).trim(),
      projectId: envProjectId.trim(),
      storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || `${envProjectId}.firebasestorage.app`).trim(),
      messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim(),
      appId: (import.meta.env.VITE_FIREBASE_APP_ID || '').trim(),
    };
  }

  // 2. Check optional browser localStorage override
  try {
    const raw = localStorage.getItem(CLIENT_STORAGE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.apiKey && parsed?.projectId) {
        return parsed as FirebaseConfig;
      }
    }
  } catch {
    // ignore parse errors
  }

  // 3. Fallback to Gemini Deck Firebase project configuration
  return DEFAULT_FIREBASE_CONFIG;
}

export function saveClientFirebaseConfig(config: FirebaseConfig): void {
  localStorage.setItem(CLIENT_STORAGE_CONFIG_KEY, JSON.stringify(config));
  window.location.reload();
}

export function clearClientFirebaseConfig(): void {
  localStorage.removeItem(CLIENT_STORAGE_CONFIG_KEY);
  window.location.reload();
}

const activeConfig = getStoredFirebaseConfig();

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

if (activeConfig) {
  try {
    app = getApps().length === 0 ? initializeApp(activeConfig) : getApp();
    auth = getAuth(app);
    try {
      db = initializeFirestore(app, {
        ignoreUndefinedProperties: true,
      });
    } catch {
      db = getFirestore(app);
    }
  } catch (err) {
    console.error('Failed to initialize Firebase:', err);
  }
}

export { app, auth, db, googleProvider };

export function isFirebaseConfigured(): boolean {
  return auth !== null && db !== null;
}
