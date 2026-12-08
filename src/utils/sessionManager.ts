import { UserAccount } from "../types";

/**
 * 30-minute authenticated session window.
 * Users sign in once, browse freely across page reloads, and remain
 * logged in for 30 minutes before automatic sign-out requires logging in again.
 */
export const SESSION_DURATION_MS = 30 * 60 * 1000;
export const SESSION_EXPIRES_AT_KEY = "giglizard_session_expires_at_v1";
export const ACCOUNT_STORAGE_KEY = "current_user_account_v1";
export const LEGACY_ACTIVE_USER_KEY = "giglizard_active_user";

function safeGetStorage(key: string): string | null {
  try {
    const val = localStorage.getItem(key);
    if (val !== null) return val;
  } catch {
    // localStorage may be restricted in some embedded contexts
  }
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore quota / privacy errors
  }
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

function safeRemoveStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
  try {
    sessionStorage.removeItem(key);
  } catch {
    // ignore
  }
}

/**
 * Strip any raw password field before persisting account state to browser storage.
 */
export function sanitizeAccountForStorage<T extends Record<string, any>>(account: T): T {
  if (!account || typeof account !== "object") return account;
  if (!("password" in account)) return account;
  const { password: _omitted, ...safeAccount } = account;
  return safeAccount as T;
}

/**
 * Start a fresh 30-minute session window starting now.
 */
export function startAuthSession(now: number = Date.now()): number {
  const expiresAt = now + SESSION_DURATION_MS;
  safeSetStorage(SESSION_EXPIRES_AT_KEY, String(expiresAt));
  return expiresAt;
}

/**
 * Read the stored session expiration timestamp (ms since epoch), or null if unset/invalid.
 * Clamps any abnormally far-future timestamp so the client window never exceeds 30 minutes.
 */
export function getSessionExpiresAt(now: number = Date.now()): number | null {
  const raw = safeGetStorage(SESSION_EXPIRES_AT_KEY);
  if (!raw) return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    safeRemoveStorage(SESSION_EXPIRES_AT_KEY);
    return null;
  }
  const maxAllowed = now + SESSION_DURATION_MS + 60_000;
  if (parsed > maxAllowed) {
    const clamped = now + SESSION_DURATION_MS;
    safeSetStorage(SESSION_EXPIRES_AT_KEY, String(clamped));
    return clamped;
  }
  return parsed;
}

/**
 * Returns remaining milliseconds in the current 30-minute session, or 0 if expired/unset.
 */
export function getRemainingSessionMs(now: number = Date.now()): number {
  const expiresAt = getSessionExpiresAt(now);
  if (expiresAt === null) return 0;
  return Math.max(0, expiresAt - now);
}

/**
 * True when a session expiry timestamp exists and has not yet elapsed.
 */
export function isAuthSessionActive(now: number = Date.now()): boolean {
  return getRemainingSessionMs(now) > 0;
}

/**
 * True when a session expiry timestamp was recorded and has now passed.
 */
export function isAuthSessionExpired(now: number = Date.now()): boolean {
  const expiresAt = getSessionExpiresAt(now);
  return expiresAt !== null && now >= expiresAt;
}

/**
 * Keep the existing unexpired session deadline intact across page reloads;
 * if no deadline exists yet, start a new 30-minute session.
 */
export function ensureAuthSessionStarted(now: number = Date.now()): number {
  const existing = getSessionExpiresAt(now);
  if (existing !== null && existing > now) {
    return existing;
  }
  return startAuthSession(now);
}

/**
 * Clear all persisted GigLizard auth account and session expiry keys.
 */
export function clearAuthSessionStorage(): void {
  safeRemoveStorage(SESSION_EXPIRES_AT_KEY);
  safeRemoveStorage(ACCOUNT_STORAGE_KEY);
  safeRemoveStorage(LEGACY_ACTIVE_USER_KEY);
}

/**
 * Persist the sanitized user account without resetting an active session timer.
 */
export function savePersistedAccount(account: UserAccount): void {
  const safeAccount = sanitizeAccountForStorage(account);
  safeSetStorage(ACCOUNT_STORAGE_KEY, JSON.stringify(safeAccount));
  safeRemoveStorage(LEGACY_ACTIVE_USER_KEY);
}

/**
 * Load the persisted user account ONLY if the 30-minute session has not expired.
 * If the session expired, clears stored session data and returns null.
 */
export function loadPersistedAccount(now: number = Date.now()): UserAccount | null {
  if (isAuthSessionExpired(now)) {
    clearAuthSessionStorage();
    return null;
  }

  const raw = safeGetStorage(ACCOUNT_STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed: UserAccount = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || (!parsed.contactEmail && !parsed.email)) {
      clearAuthSessionStorage();
      return null;
    }
    // If an account was persisted prior to sessionManager rollout, begin a 30-min window once
    if (getSessionExpiresAt(now) === null) {
      startAuthSession(now);
    }
    return sanitizeAccountForStorage(parsed);
  } catch {
    clearAuthSessionStorage();
    return null;
  }
}
