/**
 * Image Utilities for TMDB & Cover Media
 *
 * Provides optimized direct TMDB CDN URLs for fast parallel loading,
 * converts oversized sizes (/original/, /w780/, /w500/) down to the requested
 * slot size, and remembers session-level proxy preference if direct CDN stalls.
 */

const TMDB_CDN_BASE = "https://image.tmdb.org/t/p";
const PROXY_PREF_KEY = "couch_prefer_image_proxy";

let sessionPreferProxy = false;

export type TmdbImageSize = "w185" | "w342" | "w500" | "w780" | "original";

export function isImageProxyPreferred(): boolean {
  if (sessionPreferProxy) return true;
  if (typeof window === "undefined") return false;
  try {
    if (sessionStorage.getItem(PROXY_PREF_KEY) === "1") {
      sessionPreferProxy = true;
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

export function markImageProxyPreferred(): void {
  sessionPreferProxy = true;
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(PROXY_PREF_KEY, "1");
  } catch {
    // ignore
  }
}

/**
 * Convert relative TMDB paths or full TMDB image URLs into an optimal CDN URL.
 * Rewrites larger TMDB size segments (/w500/, /w780/, /w1280/, /original/)
 * to the target size so poster grids don't download multi-megabyte files.
 */
export function getDirectTmdbUrl(
  url?: string | null,
  size: TmdbImageSize = "w342"
): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  // If already a data URL or local asset
  if (
    trimmed.startsWith("data:") ||
    trimmed.startsWith("/icons/") ||
    trimmed.startsWith("/favicon")
  ) {
    return trimmed;
  }

  // Relative TMDB path (e.g., "/vUHlpA5c1NXkds59reY3HMb4Abs.jpg")
  if (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("/api/") &&
    !trimmed.startsWith("/_next/")
  ) {
    if (trimmed.startsWith("/t/p/")) {
      return `https://image.tmdb.org${trimmed}`.replace(
        /\/t\/p\/(w\d+|original)\//,
        `/t/p/${size}/`
      );
    }
    return `${TMDB_CDN_BASE}/${size}${trimmed}`;
  }

  // Rewrite existing TMDB CDN size segment to optimal size
  if (trimmed.includes("image.tmdb.org/t/p/")) {
    return trimmed.replace(/\/t\/p\/(w\d+|original)\//, `/t/p/${size}/`);
  }

  return trimmed;
}

/**
 * Fallback proxy URL for environments where direct TMDB CDN is blocked or slow.
 */
export function getProxyImageUrl(
  url?: string | null,
  size: TmdbImageSize = "w342"
): string {
  if (!url || typeof url !== "string") return "";
  const direct = getDirectTmdbUrl(url, size);
  if (!direct) return "";
  if (direct.startsWith("data:") || direct.startsWith("/")) return direct;
  return `/api/image-proxy?url=${encodeURIComponent(direct)}`;
}

/**
 * Returns direct CDN URL by default, or proxy URL if direct CDN timed out/failed this session.
 */
export function getOptimizedImageUrl(
  url?: string | null,
  size: TmdbImageSize = "w342"
): string {
  if (isImageProxyPreferred()) {
    return getProxyImageUrl(url, size);
  }
  return getDirectTmdbUrl(url, size);
}
