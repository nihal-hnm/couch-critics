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

interface TMDBRecRaw {
  id: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  overview?: string;
}

interface TVmazeSearchItem {
  show: {
    id: number;
    name?: string;
    image?: { original?: string; medium?: string };
    premiered?: string;
    averageRuntime?: number;
    runtime?: number;
    genres?: string[];
    network?: { name?: string };
    webChannel?: { name?: string };
    summary?: string;
  };
}

interface IMDbSuggestionItem {
  id: string;
  l?: string;
  qid?: string;
  y?: number;
  s?: string;
  i?: { imageUrl?: string };
}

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
 * GET /api/tmdb/recommendations?tmdbId=<id>&type=movie|tv&genres=<csv>&seedTitle=<title>
 *
 * Returns recommended movies/shows with automatic fallback when TMDB is unreachable:
 * 1. TMDB /{type}/{id}/recommendations (4s timeout)
 * 2. TVmaze / IMDb suggestions seeded by genre or seed title
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tmdbIdParam = searchParams.get("tmdbId");
  const mediaType = searchParams.get("type") === "tv" ? "tv" : "movie";
  const genresParam = (searchParams.get("genres") || "").trim();
  const seedTitle = (searchParams.get("seedTitle") || "").trim();

  const tmdbId = tmdbIdParam ? parseInt(tmdbIdParam, 10) : NaN;
  const apiKey = getApiKey();

  // 1. Try TMDB recommendations endpoint if we have a real TMDB ID and API key
  if (!isNaN(tmdbId) && tmdbId < 90000000 && apiKey) {
    try {
      const endpoint = `${TMDB_BASE_URL}/${mediaType}/${tmdbId}/recommendations?api_key=${apiKey}&language=en-US&page=1`;
      const res = await fetch(endpoint, {
        signal: AbortSignal.timeout(4000),
        next: { revalidate: 3600 },
      });

      if (res.ok) {
        const data = await res.json();
        const results: TMDBMovieData[] = ((data.results || []) as TMDBRecRaw[])
          .slice(0, 12)
          .map((r) => ({
            tmdbId: r.id,
            title: r.title ?? r.name ?? "Unknown Title",
            posterUrl: r.poster_path ? `${TMDB_IMAGE_BASE}${r.poster_path}` : null,
            backdropUrl: r.backdrop_path ? `${TMDB_BACKDROP_BASE}${r.backdrop_path}` : null,
            releaseYear: (r.release_date ?? r.first_air_date ?? "").slice(0, 4) || "N/A",
            runtime: mediaType === "tv" ? 45 : 0,
            genres: (r.genre_ids || []).map((id: number) => GENRE_MAP[id]).filter(Boolean),
            director: "",
            overview: r.overview || "No overview available.",
            mediaType,
          }));

        if (results.length > 0) {
          return NextResponse.json({ results, source: "tmdb" });
        }
      }
    } catch (err) {
      console.warn("TMDB recommendations failed, using fallback:", err);
    }
  }

  // 2. Fallback: query TVmaze & IMDb by primary genre or seed word
  const primaryGenre = genresParam.split(",")[0]?.trim() || "";
  const fallbackQuery = primaryGenre || seedTitle.split(" ")[0] || "thriller";

  const [tvmazePicks, imdbPicks] = await Promise.all([
    fetchTvmazeGenrePicks(fallbackQuery),
    fetchImdbPicks(fallbackQuery),
  ]);

  const combined: TMDBMovieData[] = [];
  const seen = new Set<string>();

  for (const item of [...imdbPicks, ...tvmazePicks]) {
    const key = `${item.title.toLowerCase()}|${item.mediaType}`;
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(item);
    }
  }

  return NextResponse.json({
    results: combined.slice(0, 12),
    source: combined.length > 0 ? "fallback" : "none",
  });
}

async function fetchTvmazeGenrePicks(query: string): Promise<TMDBMovieData[]> {
  try {
    const res = await fetch(
      `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return [];
    const items = (await res.json()) as TVmazeSearchItem[];
    return items.slice(0, 6).map(({ show }) => ({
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

async function fetchImdbPicks(query: string): Promise<TMDBMovieData[]> {
  try {
    const res = await fetch(
      `https://v3.sg.media-imdb.com/suggestion/x/${encodeURIComponent(query)}.json`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return ((data.d || []) as IMDbSuggestionItem[])
      .filter((item) => item.qid === "movie" || item.qid === "tvSeries")
      .slice(0, 6)
      .map((item) => ({
        tmdbId: toSafeFallbackId(item.id, 90000000),
        title: item.l || "Unknown Title",
        posterUrl: item.i?.imageUrl
          ? String(item.i.imageUrl).replace(/\._V1_\..*$/, "._V1_UX500_.jpg")
          : null,
        backdropUrl: null,
        releaseYear: item.y ? String(item.y) : "N/A",
        runtime: 0,
        genres: [],
        director: item.s || "",
        overview: item.s ? `Featuring ${item.s}.` : "No overview available.",
        mediaType: (item.qid === "movie" ? "movie" : "tv") as "movie" | "tv",
      }));
  } catch {
    return [];
  }
}
