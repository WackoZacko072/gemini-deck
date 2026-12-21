import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  type User,
  GoogleAuthProvider,
  browserLocalPersistence,
  setPersistence,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../lib/firebase';

export interface SavedAccount {
  uid: string;
  displayName: string | null;
  email: string;
  photoURL: string | null;
  lastUsedAt: number;
}

const SAVED_ACCOUNTS_KEY = 'gemini_deck_saved_accounts_v1';
const LAST_ACTIVE_USER_KEY = 'gemini_deck_last_active_user_v1';

export interface CachedUserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

function loadLastActiveUser(): CachedUserProfile | null {
  try {
    const raw = localStorage.getItem(LAST_ACTIVE_USER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.uid === 'string') return parsed as CachedUserProfile;
    }
  } catch {
    // ignore
  }
  return null;
}

function persistLastActiveUser(profile: CachedUserProfile | null): void {
  try {
    if (profile) {
      localStorage.setItem(LAST_ACTIVE_USER_KEY, JSON.stringify(profile));
    } else {
      localStorage.removeItem(LAST_ACTIVE_USER_KEY);
    }
  } catch {
    // ignore
  }
}

function loadSavedAccounts(): SavedAccount[] {
  try {
    const raw = localStorage.getItem(SAVED_ACCOUNTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function persistSavedAccounts(accounts: SavedAccount[]): void {
  try {
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore
  }
}

interface AuthContextType {
  user: User | null;
  cachedUser: CachedUserProfile | null;
  savedAccounts: SavedAccount[];
  loading: boolean;
  isConfigured: boolean;
  signInWithGoogle: () => Promise<void>;
  switchAccount: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  authError: string | null;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [cachedUser, setCachedUser] = useState<CachedUserProfile | null>(() => loadLastActiveUser());
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>(() => loadSavedAccounts());
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const configured = isFirebaseConfigured();

  useEffect(() => {
    if (!configured || !auth) {
      setUser(null);
      setLoading(false);
      return;
    }

    setPersistence(auth, browserLocalPersistence).catch(() => {
      // ignore if browser restricts persistence
    });

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const profile: CachedUserProfile = {
          uid: currentUser.uid,
          displayName: currentUser.displayName,
          email: currentUser.email,
          photoURL: currentUser.photoURL,
        };
        setCachedUser(profile);
        persistLastActiveUser(profile);
      } else {
        setCachedUser(null);
        persistLastActiveUser(null);
      }
      if (currentUser && currentUser.email) {
        setSavedAccounts((prev) => {
          const entry: SavedAccount = {
            uid: currentUser.uid,
            displayName: currentUser.displayName,
            email: currentUser.email!,
            photoURL: currentUser.photoURL,
            lastUsedAt: Date.now(),
          };
          const others = prev.filter(
            (a) => a.uid !== currentUser.uid && a.email.toLowerCase() !== currentUser.email!.toLowerCase()
          );
          const next = [entry, ...others];
          persistSavedAccounts(next);
          return next;
        });
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [configured]);

  const handleSignInError = (error: unknown) => {
    const err = error as { code?: string; message?: string };
    console.error('Google Sign-in failed:', err);
    if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
      return;
    }
    if (err?.code === 'auth/popup-blocked') {
      setAuthError(
        'Your browser blocked the Google Sign-In popup. Click the blocked-popup icon in your browser address bar, allow popups for this site, and click Sign in again.'
      );
    } else if (err?.code === 'auth/unauthorized-domain') {
      setAuthError(
        'Unauthorized domain: Add this domain (e.g. localhost or your Vercel URL) in Firebase Console → Authentication → Settings → Authorized domains.'
      );
    } else if (err?.code === 'auth/operation-not-allowed') {
      setAuthError(
        'Google Sign-In is not enabled yet. Turn it on in Firebase Console → Authentication → Sign-in method → Google.'
      );
    } else {
      setAuthError(err?.message || 'Failed to sign in with Google. Please try again.');
    }
  };

  const signInWithGoogle = async () => {
    if (!configured || !auth) {
      setAuthError(
        'Firebase is not connected yet. Add your VITE_FIREBASE_* keys to .env.local (or Vercel) to enable Google Sign-In.'
      );
      return;
    }

    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      handleSignInError(error);
    }
  };

  const switchAccount = async (email: string) => {
    if (!configured || !auth) {
      setAuthError('Firebase is not connected yet.');
      return;
    }

    setAuthError(null);
    const hintProvider = new GoogleAuthProvider();
    hintProvider.setCustomParameters({ login_hint: email });
    try {
      await signInWithPopup(auth, hintProvider);
    } catch (error: unknown) {
      handleSignInError(error);
    }
  };

  const logout = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      setUser(null);
      setCachedUser(null);
      persistLastActiveUser(null);
      setSavedAccounts([]);
      persistSavedAccounts([]);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const clearAuthError = () => setAuthError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        cachedUser,
        savedAccounts,
        loading,
        isConfigured: configured,
        signInWithGoogle,
        switchAccount,
        logout,
        authError,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
