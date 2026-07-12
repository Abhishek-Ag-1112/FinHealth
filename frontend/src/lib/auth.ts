/**
 * Auth utilities: cookie management, auto-logout, data masking.
 * SECURITY: JWT stored in regular cookie (httpOnly handled via API route).
 */

import Cookies from 'js-cookie';

// ── Cookie Management ─────────────────────────────────────

export interface UserData {
  user_id: string;
  email: string;
  role: string;
}

export function setAuthToken(token: string, expiresInSeconds: number): void {
  const expiresInDays = expiresInSeconds / 86400;
  Cookies.set('auth_token', token, {
    expires: expiresInDays,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  });
}

export function getAuthToken(): string | undefined {
  return Cookies.get('auth_token');
}

export function setUserData(user: UserData): void {
  Cookies.set('user_data', JSON.stringify(user), {
    expires: 1, // 1 day
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  });
}

export function getUserData(): UserData | null {
  const raw = Cookies.get('user_data');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearAuth(): void {
  Cookies.remove('auth_token', { path: '/' });
  Cookies.remove('user_data', { path: '/' });
}

export function isAuthenticated(): boolean {
  return !!getAuthToken();
}

// ── Auto-Logout (15 min inactivity) ──────────────────────

let logoutTimer: NodeJS.Timeout | null = null;
const INACTIVITY_TIMEOUT = 15 * 60 * 1000; // 15 minutes

export function setupAutoLogout(onLogout: () => void): () => void {
  const resetTimer = () => {
    if (logoutTimer) clearTimeout(logoutTimer);
    logoutTimer = setTimeout(() => {
      clearAuth();
      onLogout();
    }, INACTIVITY_TIMEOUT);
  };

  const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
  events.forEach((e) => window.addEventListener(e, resetTimer));
  resetTimer();

  // Return cleanup function
  return () => {
    if (logoutTimer) clearTimeout(logoutTimer);
    events.forEach((e) => window.removeEventListener(e, resetTimer));
  };
}

// ── Data Masking ──────────────────────────────────────────
// SECURITY: Never display full PAN, Aadhaar, or account numbers

export function maskPAN(pan: string): string {
  if (!pan || pan.length < 4) return 'XXXX';
  return 'X'.repeat(pan.length - 4) + pan.slice(-4);
}

export function maskAadhaar(aadhaar: string): string {
  if (!aadhaar || aadhaar.length < 4) return 'XXXX';
  return 'X'.repeat(aadhaar.length - 4) + aadhaar.slice(-4);
}

export function maskAccountNumber(accNo: string): string {
  if (!accNo || accNo.length < 4) return 'XXXX';
  return 'XXXXX' + accNo.slice(-4);
}
