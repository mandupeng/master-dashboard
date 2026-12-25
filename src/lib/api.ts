import { API_PATHS, STORAGE_KEYS } from '../../shared/constants';
import type { DashboardState, MutationAction } from '../../shared/types';

export function getSavedDeviceToken(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.DEVICE_TOKEN) || '';
  } catch {
    return '';
  }
}

export function saveDeviceToken(token: string): void {
  try {
    if (token) {
      window.localStorage.setItem(STORAGE_KEYS.DEVICE_TOKEN, token);
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.DEVICE_TOKEN);
    }
  } catch {
    // Ignore storage unavailability in private browsing
  }
}

async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const token = getSavedDeviceToken();
  const headers = new Headers(init.headers || {});
  if (token) {
    headers.set('X-Dashboard-Token', token);
  }
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const resp = await fetch(url, {
    ...init,
    headers,
    credentials: 'same-origin',
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const err = new Error(data?.error || `요청 실패 (${resp.status})`) as Error & { status?: number };
    err.status = resp.status;
    throw err;
  }
  return data as T;
}

export async function fetchAuthStatus(): Promise<{ initialized: boolean; authenticated: boolean }> {
  return apiFetch(API_PATHS.authStatus);
}

export async function verifyPin(pin: string): Promise<{ ok: boolean; token: string }> {
  const res = await apiFetch<{ ok: boolean; token: string }>(API_PATHS.authVerify, {
    method: 'POST',
    body: JSON.stringify({ pin }),
  });
  if (res.token) saveDeviceToken(res.token);
  return res;
}

export async function changePin(
  currentPin: string,
  newPin: string
): Promise<{ ok: boolean; token: string }> {
  const res = await apiFetch<{ ok: boolean; token: string }>(API_PATHS.authChangePin, {
    method: 'POST',
    body: JSON.stringify({ currentPin, newPin }),
  });
  if (res.token) saveDeviceToken(res.token);
  return res;
}

export async function logoutDevice(): Promise<void> {
  saveDeviceToken('');
  await apiFetch(API_PATHS.authLogout, { method: 'POST' }).catch(() => {});
}

export async function fetchDashboard(): Promise<{ state: DashboardState }> {
  return apiFetch(API_PATHS.dashboard);
}

export async function mutateDashboard(action: MutationAction): Promise<{ state: DashboardState }> {
  return apiFetch(API_PATHS.dashboardMutate, {
    method: 'POST',
    body: JSON.stringify(action),
  });
}

export async function importDashboardJson(text: string): Promise<{ state: DashboardState }> {
  return apiFetch(API_PATHS.dashboardImport, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

export async function resetDashboard(): Promise<{ state: DashboardState }> {
  return apiFetch(API_PATHS.dashboardReset, { method: 'POST' });
}

export function createDashboardEventSource(): EventSource {
  const token = getSavedDeviceToken();
  const url = token
    ? `${API_PATHS.dashboardStream}?token=${encodeURIComponent(token)}`
    : API_PATHS.dashboardStream;
  return new EventSource(url, { withCredentials: true });
}
