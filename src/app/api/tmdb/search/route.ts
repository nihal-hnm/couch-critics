import { NextRequest, NextResponse } from "next/server";
import type { TMDBMovieData } from "@/lib/types";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w500";
const TMDB_BACKDROP_BASE = "https://image.tmdb.org/t/p/original";

const GENRE_MAP: Record<number, string> = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western",
  10759: "Action & Adventure",
  10762: "Kids",
  10763: "News",
  10764: "Reality",
  10765: "Sci-Fi & Fantasy",
  10766: "Soap",
  10767: "Talk",
  10768: "War & Politics",
};

function getApiKey(): string {
  return process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || "";
}

function cleanHtml(raw: string = ""): string {
  return raw.replace(/<[^>]*>/g, "").trim();
}

function toSafeFallbackId(raw: string | number, offset = 90000000): number {
  const num = typeof raw === "number" ? raw : parseInt(String(raw).replace(/\D/g, ""), 10) || 1;
  return offset + (Math.abs(num) % 900000000);
}

/**
 * GET /api/tmdb/search?q=<query>
 *
 * Server-side multi-search with automatic fallback:
 * 1. TMDB /search/multi (4s timeout)
 * 2. IMDb suggestion + TVmaze search (when TMDB is blocked/unreachable)
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim();

  if (!query) {
    return NextResponse.json({ results: [], source: "none" });
  }

  // 1. Try TMDB API first
  const apiKey = getApiKey();
  if (apiKey) {
    try {
      const url = new URL(`${TMDB_BASE_URL}/search/multi`);
      url.searchParams.set("api_key", apiKey);
      url.searchParams.set("query", query);
      url.searchParams.set("include_adult", "false");
      url.searchParams.set("language", "en-US");
      url.searchParams.set("page", "1");

      const res = await fetch(url.toString(), {
        signal: AbortSignal.timeout(4000),
      });

      if (res.ok) {
        const data = await res.json();
        const results: TMDBMovieData[] = (data.results || [])
          .filter(
            (r: any) => r.media_type === "movie" || r.media_type === "tv"
          )
          .map((r: any) => ({
            tmdbId: r.id,
            title: r.title ?? r.name ?? "Unknown Title",
            posterUrl: r.poster_path ? `${TMDB_IMAGE_BASE}${r.poster_path}` : null,
            backdropUrl: r.backdrop_path ? `${TMDB_BACKDROP_BASE}${r.backdrop_path}` : null,
            releaseYear: (r.release_date ?? r.first_air_date ?? "").slice(0, 4) || "N/A",
            runtime: 0,
            genres: (r.genre_ids || []).map((id: number) => GENRE_MAP[id]).filter(Boolean),
            director: "",
            overview: r.overview || "No overview available.",
            mediaType: r.media_type as "movie" | "tv",
          }));

        return NextResponse.json({ results, source: "tmdb" });
      }
    } catch (err) {
      console.warn("TMDB search failed, using fallback providers:", err);
    }
  }

  // 2. Fallback: query IMDb suggestion (movies + TV) and TVmaze (rich TV metadata) in parallel
  const [imdbResults, tvmazeResults] = await Promise.all([
    fetchImdbFallback(query),
    fetchTvmazeFallback(query),
  ]);

  // Merge: prefer TVmaze for TV shows (has genres, runtime, overview) and keep IMDb for movies & extra TV
  const seen = new Set<string>();
  const merged: TMDBMovieData[] = [];

  for (const item of imdbResults) {
    if (item.mediaType === "tv") {
      const tvMatch = tvmazeResults.find(
        (t) => t.title.toLowerCase() === item.title.toLowerCase()
      );
      if (tvMatch) {
        const key = `${tvMatch.title.toLowerCase()}|tv`;
        if (!seen.has(key)) {
          seen.add(key);
          merged.push({
            ...tvMatch,
            posterUrl: tvMatch.posterUrl || item.posterUrl,
          });
        }
        continue;
      }
    }
    const key = `${item.title.toLowerCase()}|${item.mediaType}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  }

  for (const tv of tvmazeResults) {
    const key = `${tv.title.toLowerCase()}|tv`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(tv);
    }
  }

  return NextResponse.json({
    results: merged,
    source: merged.length > 0 ? "fallback" : "none",
  });
}

async function fetchImdbFallback(query: string): Promise<TMDBMovieData[]> {
  try {
    const url = `https://v3.sg.media-imdb.com/suggestion/x/${encodeURIComponent(query)}.json`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return [];

    const data = await res.json();
    const items: any[] = data.d || [];

    return items
      .filter((item) => item.qid === "movie" || item.qid === "tvSeries" || item.qid === "tvMiniSeries")
      .map((item) => {
        const mediaType: "movie" | "tv" = item.qid === "movie" ? "movie" : "tv";
        const rawPoster: string | null = item.i?.imageUrl || null;
        // Resize Amazon CDN poster to a crisp 500px width if applicable
        const posterUrl = rawPoster
          ? rawPoster.replace(/\._V1_\..*$/, "._V1_UX500_.jpg")
          : null;

        return {
          tmdbId: toSafeFallbackId(item.id, 90000000),
          title: item.l || "Unknown Title",
          posterUrl,
          backdropUrl: null,
          releaseYear: item.y ? String(item.y) : "N/A",
          runtime: 0,
          genres: [],
          director: item.s || "",
          overview: item.s ? `Featuring ${item.s}.` : "No overview available.",
          mediaType,
        };
      });
  } catch {
    return [];
  }
}

async function fetchTvmazeFallback(query: string): Promise<TMDBMovieData[]> {
  try {
    const url = `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return [];

    const items: any[] = await res.json();
    return items.slice(0, 10).map(({ show }) => ({
      tmdbId: toSafeFallbackId(show.id, 800000000),
      title: show.name || "Unknown Title",
      posterUrl: show.image?.original || show.image?.medium || null,
      backdropUrl: null,
      releaseYear: show.premiered ? show.premiered.slice(0, 4) : "N/A",
      runtime: show.averageRuntime || show.runtime || 45,
      genres: Array.isArray(show.genres) ? show.genres : [],
      director: show.network?.name || show.webChannel?.name || "",
      overview: cleanHtml(show.summary) || "No overview available.",
      mediaType: "tv" as const,
    }));
  } catch {
    return [];
  }
}
