import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { API_BASE_URL, getFirebaseAuth } from '../config/firebase';

export const TOKEN_STORAGE_KEY = 'community_hero_session_token';

type TokenResolver = () => Promise<string>;
let externalTokenResolver: TokenResolver | null = null;

export function setApiTokenResolver(resolver: TokenResolver) {
  externalTokenResolver = resolver;
}

export async function resolveAuthToken(explicitToken?: string): Promise<string> {
  if (explicitToken) return explicitToken;
  if (externalTokenResolver) {
    try {
      const token = await externalTokenResolver();
      if (token) return token;
    } catch {
      // fall through
    }
  }
  const fbAuth = getFirebaseAuth();
  if (fbAuth.currentUser) {
    try {
      const fresh = await fbAuth.currentUser.getIdToken();
      if (fresh) {
        await AsyncStorage.setItem(TOKEN_STORAGE_KEY, fresh);
        return fresh;
      }
    } catch {
      // fall through
    }
  }
  return (await AsyncStorage.getItem(TOKEN_STORAGE_KEY)) || '';
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  formData?: FormData;
  token?: string;
  headers?: Record<string, string>;
}

export async function apiRequest<T = any>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
  const token = await resolveAuthToken(options.token);

  const headers: Record<string, string> = {
    ...(options.headers || {}),
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  let bodyPayload: BodyInit | undefined;
  if (options.formData) {
    bodyPayload = options.formData;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    bodyPayload = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
  }

  const response = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: bodyPayload,
  });

  const text = await response.text();
  let parsed: any = {};
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text };
    }
  }

  if (!response.ok) {
    const detail = parsed?.detail || parsed?.message || `HTTP ${response.status}`;
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }

  return parsed as T;
}

export function resolveMediaUrl(imageUrl?: string | null): string | null {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://') || imageUrl.startsWith('data:')) {
    return imageUrl;
  }
  return `${API_BASE_URL}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
}

export interface PickedImageAsset {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  file?: File;
}

/**
 * Attaches an image asset cleanly across React Native Web and iOS/Android native runtimes.
 */
export async function appendImageToFormData(
  formData: FormData,
  fieldName: string,
  asset: PickedImageAsset
): Promise<void> {
  const name = asset.fileName || `civic_${Date.now()}.jpg`;
  const type = asset.mimeType || 'image/jpeg';

  if (Platform.OS === 'web') {
    if (asset.file) {
      formData.append(fieldName, asset.file, name);
      return;
    }
    const res = await fetch(asset.uri);
    const blob = await res.blob();
    formData.append(fieldName, blob, name);
    return;
  }

  formData.append(fieldName, {
    uri: asset.uri,
    name,
    type,
  } as unknown as Blob);
}
