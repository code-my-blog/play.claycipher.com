import type { PlayerProgress } from '../types/game';

export interface CloudUser {
  id: string;
  username: string;
}

export interface SessionStatus {
  configured: boolean;
  user: CloudUser | null;
  progress: Partial<PlayerProgress> | null;
}

const NATIVE_TOKEN_KEY = 'astrobubby_native_session';
const LIVE_API_ORIGIN = 'https://play.claycipher.com';

function isNativeApp(): boolean {
  const capacitor = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(capacitor?.isNativePlatform?.());
}

function apiUrl(path: string): string {
  return isNativeApp() ? `${LIVE_API_ORIGIN}${path}` : path;
}

function nativeToken(): string | null {
  if (!isNativeApp()) return null;
  try {
    return window.localStorage.getItem(NATIVE_TOKEN_KEY);
  } catch {
    return null;
  }
}

function saveNativeToken(token: string | undefined): void {
  if (!isNativeApp() || !token) return;
  window.localStorage.setItem(NATIVE_TOKEN_KEY, token);
}

function clearNativeToken(): void {
  if (!isNativeApp()) return;
  window.localStorage.removeItem(NATIVE_TOKEN_KEY);
}

function apiHeaders(json = false): HeadersInit {
  const headers: Record<string, string> = {};
  if (json) headers['Content-Type'] = 'application/json';
  const token = nativeToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function apiCredentials(): RequestCredentials {
  return isNativeApp() ? 'omit' : 'same-origin';
}

export async function fetchCloudSession(): Promise<SessionStatus> {
  try {
    const res = await fetch(apiUrl('/api/auth'), {
      method: 'GET',
      credentials: apiCredentials(),
      headers: apiHeaders(),
    });
    if (!res.ok) return { configured: false, user: null, progress: null };
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return { configured: false, user: null, progress: null };
    const data = (await res.json()) as SessionStatus;
    return {
      configured: Boolean(data.configured),
      user: data.user ?? null,
      progress: data.progress ?? null,
    };
  } catch {
    return { configured: false, user: null, progress: null };
  }
}

export async function registerCloudAccount(
  username: string,
  password: string,
  initialProgress: PlayerProgress,
  parentEmail?: string
): Promise<{ ok: boolean; user?: CloudUser; error?: string }> {
  try {
    const res = await fetch(apiUrl('/api/auth'), {
      method: 'POST',
      credentials: apiCredentials(),
      headers: apiHeaders(true),
      body: JSON.stringify({
        action: 'register',
        username,
        password,
        parentEmail: parentEmail || undefined,
        initialProgress,
      }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || 'Could not create account.' };
    saveNativeToken(data.token);
    return { ok: true, user: data.user };
  } catch {
    return { ok: false, error: 'Network error reaching Save Progress server.' };
  }
}

export async function loginCloudAccount(
  username: string,
  password: string
): Promise<{ ok: boolean; user?: CloudUser; progress?: Partial<PlayerProgress> | null; error?: string }> {
  try {
    const res = await fetch(apiUrl('/api/auth'), {
      method: 'POST',
      credentials: apiCredentials(),
      headers: apiHeaders(true),
      body: JSON.stringify({ action: 'login', username, password }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || 'Invalid username or password.' };
    saveNativeToken(data.token);
    return { ok: true, user: data.user, progress: data.progress ?? null };
  } catch {
    return { ok: false, error: 'Network error reaching Save Progress server.' };
  }
}

export async function logoutCloudAccount(): Promise<void> {
  try {
    await fetch(apiUrl('/api/auth'), {
      method: 'POST',
      credentials: apiCredentials(),
      headers: apiHeaders(true),
      body: JSON.stringify({ action: 'logout' }),
    });
  } catch {
    // Ignore offline errors on logout
  } finally {
    clearNativeToken();
  }
}

export async function deleteCloudAccount(
  password: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(apiUrl('/api/auth'), {
      method: 'POST',
      credentials: apiCredentials(),
      headers: apiHeaders(true),
      body: JSON.stringify({ action: 'delete', password }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || 'Could not delete account.' };
    clearNativeToken();
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error reaching Save Progress server.' };
  }
}

export async function syncProgressToCloud(progress: PlayerProgress): Promise<boolean> {
  try {
    const res = await fetch(apiUrl('/api/progress'), {
      method: 'PUT',
      credentials: apiCredentials(),
      headers: apiHeaders(true),
      body: JSON.stringify({ progress }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data.saved);
  } catch {
    return false;
  }
}
