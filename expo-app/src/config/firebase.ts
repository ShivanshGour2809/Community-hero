import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';

export const USE_FIREBASE_CLIENT_SDK = true;
// Spark free plan uses Pillow-verified backend /api/upload fallback until a Storage bucket is enabled.
export const USE_FIREBASE_STORAGE =
  process.env.EXPO_PUBLIC_USE_FIREBASE_STORAGE === 'true';

export const firebaseConfig = {
  apiKey:
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY ||
    'AIzaSyDaTni624gztVFfCtKDxDWkqdUNsN5lGVo',
  authDomain:
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    'community-hero-5babe.firebaseapp.com',
  projectId:
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'community-hero-5babe',
  storageBucket:
    process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    'community-hero-5babe.firebasestorage.app',
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '289482303543',
  appId:
    process.env.EXPO_PUBLIC_FIREBASE_APP_ID ||
    '1:289482303543:web:f1e8864cd8cbfda49d37b2',
};

let cachedApp: FirebaseApp | null = null;
let cachedAuth: firebaseAuth.Auth | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (cachedApp) return cachedApp;
  cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return cachedApp;
}

export function getFirebaseAuth(): firebaseAuth.Auth {
  if (cachedAuth) return cachedAuth;
  const app = getFirebaseApp();

  if (Platform.OS !== 'web') {
    const getRnPersistence = (
      firebaseAuth as unknown as {
        getReactNativePersistence?: (storage: unknown) => firebaseAuth.Persistence;
      }
    ).getReactNativePersistence;

    if (typeof getRnPersistence === 'function') {
      try {
        cachedAuth = firebaseAuth.initializeAuth(app, {
          persistence: getRnPersistence(AsyncStorage),
        });
        return cachedAuth;
      } catch {
        // Fallback when auth was already initialized on fast refresh
      }
    }
  }

  cachedAuth = firebaseAuth.getAuth(app);
  return cachedAuth;
}

const isLocalWebHost =
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'web' && typeof window !== 'undefined' && !isLocalWebHost
    ? ''
    : 'http://127.0.0.1:8000')
).replace(/\/+$/, '');
