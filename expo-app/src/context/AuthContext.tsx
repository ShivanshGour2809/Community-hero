import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, getFirestore, setDoc } from 'firebase/firestore';
import {
  getFirebaseApp,
  getFirebaseAuth,
  USE_FIREBASE_CLIENT_SDK,
} from '../config/firebase';
import { apiRequest, setApiTokenResolver, TOKEN_STORAGE_KEY } from '../services/apiClient';
import { CivicUser } from '../types/civic';

const USER_STORAGE_KEY = 'community_hero_user';

interface RegisterPayload {
  name: string;
  email: string;
  mobile: string;
  password: string;
}

interface LoginPayload {
  email: string;
  password: string;
}

interface AuthContextValue {
  user: CivicUser | null;
  token: string;
  loading: boolean;
  registerCitizen: (payload: RegisterPayload) => Promise<CivicUser>;
  loginUser: (payload: LoginPayload) => Promise<CivicUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<CivicUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseAuthError(err: unknown): Error {
  const anyErr = err as { code?: string; message?: string };
  const code = anyErr?.code || '';
  const map: Record<string, string> = {
    'auth/operation-not-allowed':
      'Firebase Email/Password sign-in is disabled in Firebase Console.',
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/invalid-credential': 'Invalid email or password.',
    'auth/wrong-password': 'Invalid email or password.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  };
  return new Error(map[code] || anyErr?.message || 'Authentication failed.');
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CivicUser | null>(null);
  const [token, setToken] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  const persistSession = useCallback(async (nextUser: CivicUser | null, nextToken: string) => {
    setUser(nextUser);
    setToken(nextToken);
    try {
      if (nextUser) {
        await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      } else {
        await AsyncStorage.removeItem(USER_STORAGE_KEY);
      }
      if (nextToken) {
        await AsyncStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
      } else {
        await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch {
      // Non-fatal storage issue
    }
  }, []);

  const fetchBackendOrFirestoreProfile = useCallback(
    async (uid: string, fallbackEmail: string, fallbackName: string, idToken: string): Promise<CivicUser> => {
      try {
        const res = await apiRequest<{ user: CivicUser }>('/api/auth/me', { token: idToken });
        return res.user;
      } catch {
        try {
          const db = getFirestore(getFirebaseApp());
          const snap = await getDoc(doc(db, 'users', uid));
          if (snap.exists()) {
            return snap.data() as CivicUser;
          }
        } catch {
          // ignore Firestore fallback failure
        }
        return {
          userId: uid,
          name: fallbackName || fallbackEmail,
          email: fallbackEmail,
          mobile: '',
          role: 'citizen',
        };
      }
    },
    []
  );

  useEffect(() => {
    setApiTokenResolver(async () => {
      if (USE_FIREBASE_CLIENT_SDK) {
        const auth = getFirebaseAuth();
        if (auth.currentUser) {
          const fresh = await auth.currentUser.getIdToken();
          await AsyncStorage.setItem(TOKEN_STORAGE_KEY, fresh);
          return fresh;
        }
      }
      return (await AsyncStorage.getItem(TOKEN_STORAGE_KEY)) || '';
    });
  }, []);

  useEffect(() => {
    let mounted = true;

    const hydrate = async () => {
      try {
        const [storedUserRaw, storedToken] = await Promise.all([
          AsyncStorage.getItem(USER_STORAGE_KEY),
          AsyncStorage.getItem(TOKEN_STORAGE_KEY),
        ]);
        if (mounted && storedUserRaw) {
          setUser(JSON.parse(storedUserRaw));
          if (storedToken) setToken(storedToken);
        }
      } catch {
        // ignore parse errors
      }
    };

    hydrate();

    if (!USE_FIREBASE_CLIENT_SDK) {
      setLoading(false);
      return;
    }

    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!mounted) return;
      if (fbUser) {
        try {
          const freshToken = await fbUser.getIdToken();
          const profile = await fetchBackendOrFirestoreProfile(
            fbUser.uid,
            fbUser.email || '',
            fbUser.displayName || '',
            freshToken
          );
          if (mounted) {
            await persistSession(profile, freshToken);
          }
        } catch {
          // keep cached session if transient error
        }
      } else {
        // Preserve session only if it was a local backend HMAC token
        const storedToken = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
        if (!storedToken) {
          if (mounted) await persistSession(null, '');
        }
      }
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, [fetchBackendOrFirestoreProfile, persistSession]);

  const registerCitizen = useCallback(
    async ({ name, email, mobile, password }: RegisterPayload): Promise<CivicUser> => {
      if (USE_FIREBASE_CLIENT_SDK) {
        try {
          const auth = getFirebaseAuth();
          const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
          await updateProfile(cred.user, { displayName: name.trim() });

          const newUser: CivicUser = {
            userId: cred.user.uid,
            name: name.trim(),
            email: email.trim().toLowerCase(),
            mobile: mobile.trim(),
            role: 'citizen',
            createdAt: new Date().toISOString(),
          };
          const db = getFirestore(getFirebaseApp());
          await setDoc(doc(db, 'users', cred.user.uid), newUser);

          const freshToken = await cred.user.getIdToken();
          await persistSession(newUser, freshToken);
          return newUser;
        } catch (err) {
          throw mapFirebaseAuthError(err);
        }
      }

      const res = await apiRequest<{ user: CivicUser; token: string }>('/api/auth/register', {
        method: 'POST',
        body: { name, email, mobile, password },
      });
      await persistSession(res.user, res.token);
      return res.user;
    },
    [persistSession]
  );

  const loginUser = useCallback(
    async ({ email, password }: LoginPayload): Promise<CivicUser> => {
      if (USE_FIREBASE_CLIENT_SDK) {
        try {
          const auth = getFirebaseAuth();
          const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
          const freshToken = await cred.user.getIdToken();
          const profile = await fetchBackendOrFirestoreProfile(
            cred.user.uid,
            cred.user.email || email.trim(),
            cred.user.displayName || '',
            freshToken
          );
          await persistSession(profile, freshToken);
          return profile;
        } catch (fbErr) {
          // If seeded municipal test accounts aren't provisioned in Firebase Auth yet, check backend auth
          try {
            const res = await apiRequest<{ user: CivicUser; token: string }>('/api/auth/login', {
              method: 'POST',
              body: { email: email.trim(), password },
            });
            await persistSession(res.user, res.token);
            return res.user;
          } catch {
            throw mapFirebaseAuthError(fbErr);
          }
        }
      }

      const res = await apiRequest<{ user: CivicUser; token: string }>('/api/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      await persistSession(res.user, res.token);
      return res.user;
    },
    [fetchBackendOrFirestoreProfile, persistSession]
  );

  const logout = useCallback(async () => {
    try {
      const auth = getFirebaseAuth();
      if (auth.currentUser) {
        await firebaseSignOut(auth);
      }
    } catch {
      // ignore
    }
    await persistSession(null, '');
  }, [persistSession]);

  const refreshUser = useCallback(async (): Promise<CivicUser | null> => {
    const auth = getFirebaseAuth();
    if (auth.currentUser) {
      const freshToken = await auth.currentUser.getIdToken(true);
      const profile = await fetchBackendOrFirestoreProfile(
        auth.currentUser.uid,
        auth.currentUser.email || '',
        auth.currentUser.displayName || '',
        freshToken
      );
      await persistSession(profile, freshToken);
      return profile;
    }
    if (!token) return null;
    try {
      const res = await apiRequest<{ user: CivicUser }>('/api/auth/me', { token });
      await persistSession(res.user, token);
      return res.user;
    } catch {
      await persistSession(null, '');
      return null;
    }
  }, [fetchBackendOrFirestoreProfile, persistSession, token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      registerCitizen,
      loginUser,
      logout,
      refreshUser,
    }),
    [user, token, loading, registerCitizen, loginUser, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
