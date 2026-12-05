import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

import en from './locales/en.json';
import hi from './locales/hi.json';
import hinglish from './locales/hinglish.json';
import mr from './locales/mr.json';
import gu from './locales/gu.json';

export const LANGUAGE_STORAGE_KEY = 'community_hero_language';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English', shortCode: 'EN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', shortCode: 'HI' },
  { code: 'hinglish', label: 'Hinglish', nativeLabel: 'Hinglish', shortCode: 'HG' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', shortCode: 'MR' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી', shortCode: 'GU' },
] as const;

export type SupportedLanguageCode = (typeof SUPPORTED_LANGUAGES)[number]['code'];

const resources = {
  en: { translation: en },
  hi: { translation: hi },
  hinglish: { translation: hinglish },
  mr: { translation: mr },
  gu: { translation: gu },
};

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources,
    lng: 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
    returnNull: false,
    returnEmptyString: false,
  });
}

export async function hydrateSavedLanguage(): Promise<SupportedLanguageCode> {
  try {
    const saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (
      saved === 'en' ||
      saved === 'hi' ||
      saved === 'hinglish' ||
      saved === 'mr' ||
      saved === 'gu'
    ) {
      if (i18n.language !== saved) {
        await i18n.changeLanguage(saved);
      }
      return saved;
    }
  } catch {
    // Fallback cleanly to default English
  }
  return 'en';
}

export async function setAppLanguage(code: SupportedLanguageCode): Promise<void> {
  await i18n.changeLanguage(code);
  try {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, code);
  } catch {
    // Non-fatal persistence failure
  }
}

export default i18n;
