/**
 * =============================================================================
 * Cookie & Browser Storage Preferences Helper
 * =============================================================================
 * Manages user consent for optional functional caching (TMDB metadata and
 * watch-provider lookups). Essential storage (theme preference, local journal
 * data, and Supabase authentication tokens) is always required for core usage.
 */

export const COOKIE_CONSENT_STORAGE_KEY = "couch_critics_cookie_consent";

export interface CookieConsentState {
  essential: true;
  functionalCache: boolean;
  updatedAt: string;
}

export function getCookieConsent(): CookieConsentState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    if (typeof parsed.functionalCache !== "boolean") return null;
    return {
      essential: true,
      functionalCache: parsed.functionalCache,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveCookieConsent(functionalCache: boolean): CookieConsentState {
  const next: CookieConsentState = {
    essential: true,
    functionalCache,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota or restricted iframe errors
    }
  }

  return next;
}

/**
 * Clears optional cached TMDB season/search data and watch-provider lookups
 * without touching the user's journal entries, collections, profile, or auth.
 */
export function clearOptionalMediaCaches(): number {
  if (typeof window === "undefined") return 0;
  let removedCount = 0;

  try {
    const localKeysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        key &&
        (key.startsWith("tmdb-") ||
          key.startsWith("couch_critics_tv_") ||
          key.startsWith("tv-seasons-"))
      ) {
        localKeysToRemove.push(key);
      }
    }
    localKeysToRemove.forEach((key) => {
      localStorage.removeItem(key);
      removedCount++;
    });
  } catch {
    // Ignore localStorage access errors
  }

  try {
    const sessionKeysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith("couch-wtw-")) {
        sessionKeysToRemove.push(key);
      }
    }
    sessionKeysToRemove.forEach((key) => {
      sessionStorage.removeItem(key);
      removedCount++;
    });
  } catch {
    // Ignore sessionStorage access errors
  }

  return removedCount;
}
