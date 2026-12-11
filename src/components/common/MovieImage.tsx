"use client";

import React, { useState, useEffect, useRef } from "react";
import { Film, Tv } from "lucide-react";
import {
  getDirectTmdbUrl,
  getProxyImageUrl,
  isImageProxyPreferred,
  markImageProxyPreferred,
  type TmdbImageSize,
} from "@/lib/image-utils";
import { searchMovies } from "@/lib/tmdb";

interface MovieImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src?: string | null;
  alt: string;
  mediaType?: "movie" | "tv";
  size?: TmdbImageSize;
  fallbackIconClassName?: string;
  fallbackContainerClassName?: string;
  title?: string;
}

/**
 * High-Performance Resilient Movie / TV Cover Image Component
 *
 * Performance Features:
 *  - Rewrites oversized TMDB URLs (/w500/, /original/) down to 'w342' / 'w185'
 *  - Eagerly loads visible images without hiding progressive JPEG painting behind opacity-0
 *  - Keyed state per `src` eliminates cascading reset effects
 *  - Fast 2s fallback to `/api/image-proxy` + session-sticky switch if direct TMDB CDN stalls
 *  - Auto-heals missing covers gracefully
 */
export function MovieImage({
  src,
  alt,
  mediaType = "movie",
  size = "w342",
  className = "",
  fallbackIconClassName = "w-10 h-10 text-stone-600",
  fallbackContainerClassName = "w-full h-full bg-gradient-to-br from-stone-900 to-stone-950 flex flex-col items-center justify-center p-3 text-center",
  title,
  ...props
}: MovieImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [errorForSrc, setErrorForSrc] = useState<string | null | undefined>(undefined);
  const [proxyForSrc, setProxyForSrc] = useState<string | null | undefined>(undefined);
  const [autoHealed, setAutoHealed] = useState<{
    forSrc: string | null | undefined;
    url: string;
  } | null>(null);

  const hasError = errorForSrc === src;
  const autoHealedSrc = autoHealed && autoHealed.forSrc === src ? autoHealed.url : null;
  const useProxyFallback = proxyForSrc === src || isImageProxyPreferred();

  // Auto-heal missing or broken poster URLs via TMDB title search
  useEffect(() => {
    if (src && !hasError) return;
    if (!title || autoHealedSrc) return;

    let mounted = true;
    searchMovies(title)
      .then((results) => {
        if (!mounted || !results || results.length === 0) return;
        const matched =
          results.find((r) => r.posterUrl && (mediaType ? r.mediaType === mediaType : true)) ||
          results.find((r) => r.posterUrl);

        if (matched?.posterUrl) {
          setAutoHealed({ forSrc: src, url: matched.posterUrl });
          setErrorForSrc(undefined);
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, [src, title, mediaType, hasError, autoHealedSrc]);

  const rawActiveSrc = src || autoHealedSrc;
  const directCdnUrl = getDirectTmdbUrl(rawActiveSrc, size);
  const proxyUrl = getProxyImageUrl(rawActiveSrc, size);
  const currentSrc = useProxyFallback ? proxyUrl : directCdnUrl;

  // Fast 2s timeout fallback: if direct TMDB CDN stalls (common on throttled ISPs),
  // switch immediately to /api/image-proxy and remember for the session.
  useEffect(() => {
    if (!currentSrc || useProxyFallback || hasError) return;
    if (!directCdnUrl.includes("image.tmdb.org")) return;
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) return;

    const timer = setTimeout(() => {
      if (imgRef.current && (!imgRef.current.complete || imgRef.current.naturalWidth === 0)) {
        markImageProxyPreferred();
        setProxyForSrc(src);
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [src, currentSrc, directCdnUrl, useProxyFallback, hasError]);

  if (!rawActiveSrc || hasError) {
    return (
      <div className={fallbackContainerClassName}>
        {mediaType === "tv" ? (
          <Tv className={fallbackIconClassName} />
        ) : (
          <Film className={fallbackIconClassName} />
        )}
        {title && (
          <span className="mt-2 text-[11px] font-semibold text-stone-400 line-clamp-2 leading-tight">
            {title}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#15151C]">
      <img
        ref={imgRef}
        {...props}
        src={currentSrc || undefined}
        alt={alt}
        loading={props.loading || "eager"}
        decoding="async"
        referrerPolicy="no-referrer"
        className={className}
        onError={() => {
          if (!useProxyFallback && proxyUrl && currentSrc !== proxyUrl) {
            markImageProxyPreferred();
            setProxyForSrc(src);
          } else {
            setErrorForSrc(src);
          }
        }}
      />
    </div>
  );
}

export default MovieImage;
