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

function getApiKey(): string {
  return process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || "";
}

/**
 * GET /api/tmdb/recommendations?tmdbId=<id>&type=movie|tv&page=<n>
 *
 * Fetches live TMDB recommendations when TMDB is reachable.
 * Returns empty results cleanly when TMDB is blocked so the client
 * uses genre-scored curated recommendations without irrelevant title-search noise.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tmdbIdParam = searchParams.get("tmdbId");
  const mediaType = searchParams.get("type") === "tv" ? "tv" : "movie";
  const pageParam = parseInt(searchParams.get("page") || "1", 10);
  const page = !isNaN(pageParam) && pageParam > 0 ? Math.min(pageParam, 3) : 1;

  const tmdbId = tmdbIdParam ? parseInt(tmdbIdParam, 10) : NaN;
  const apiKey = getApiKey();

  if (!isNaN(tmdbId) && tmdbId < 90000000 && apiKey) {
    try {
      const endpoint = `${TMDB_BASE_URL}/${mediaType}/${tmdbId}/recommendations?api_key=${apiKey}&language=en-US&page=${page}`;
      const res = await fetch(endpoint, {
        signal: AbortSignal.timeout(2500),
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
    } catch {
      // TMDB unreachable; client falls back to genre-scored curated catalog
    }
  }

  return NextResponse.json({ results: [], source: "none" });
}
