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

export async function fetchCloudSession(): Promise<SessionStatus> {
  try {
    const res = await fetch('/api/auth', { method: 'GET', credentials: 'same-origin' });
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
    const res = await fetch('/api/auth', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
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
    const res = await fetch('/api/auth', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'login', username, password }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || 'Invalid username or password.' };
    return { ok: true, user: data.user, progress: data.progress ?? null };
  } catch {
    return { ok: false, error: 'Network error reaching Save Progress server.' };
  }
}

export async function logoutCloudAccount(): Promise<void> {
  try {
    await fetch('/api/auth', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
  } catch {
    // Ignore offline errors on logout
  }
}

export async function deleteCloudAccount(
  password: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', password }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || 'Could not delete account.' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error reaching Save Progress server.' };
  }
}

export async function syncProgressToCloud(progress: PlayerProgress): Promise<boolean> {
  try {
    const res = await fetch('/api/progress', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ progress }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data.saved);
  } catch {
    return false;
  }
}
