import { NextRequest, NextResponse } from "next/server";
import type { TMDBMovieData, TMDBSeasonData } from "@/lib/types";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w500";
const TMDB_BACKDROP_BASE = "https://image.tmdb.org/t/p/original";

function getApiKey(): string {
  return process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || "";
}

function cleanHtml(raw: string = ""): string {
  return raw.replace(/<[^>]*>/g, "").trim();
}

/**
 * GET /api/tmdb/details?id=<id>&type=movie|tv&title=<title>
 *
 * Server-side details lookup with automatic TVmaze fallback for TV shows
 * when TMDB is blocked or when using a fallback search ID (>= 90000000).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const idParam = searchParams.get("id");
  const mediaType = (searchParams.get("type") === "tv" ? "tv" : "movie") as "movie" | "tv";
  const title = (searchParams.get("title") || "").trim();

  const tmdbId = idParam ? parseInt(idParam, 10) : NaN;
  if (isNaN(tmdbId)) {
    return NextResponse.json({ error: "Invalid id parameter" }, { status: 400 });
  }

  const isFallbackId = tmdbId >= 90000000;
  const apiKey = getApiKey();

  // 1. Try TMDB API if this is a real TMDB ID and API key is configured
  if (!isFallbackId && apiKey) {
    try {
      const endpoint = mediaType === "movie" ? `/movie/${tmdbId}` : `/tv/${tmdbId}`;
      const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
      url.searchParams.set("api_key", apiKey);
      url.searchParams.set("append_to_response", "credits,videos");
      url.searchParams.set("language", "en-US");

      const res = await fetch(url.toString(), {
        signal: AbortSignal.timeout(4000),
      });

      if (res.ok) {
        const data = await res.json();
        const director =
          data.credits?.crew?.find(
            (p: any) =>
              p.job === "Director" ||
              p.job === "Creator" ||
              p.job === "Executive Producer"
          )?.name ?? "Unknown";

        const trailer =
          data.videos?.results?.find(
            (v: any) =>
              v.site === "YouTube" &&
              (v.type === "Trailer" || v.type === "Teaser") &&
              v.key
          ) || data.videos?.results?.find((v: any) => v.site === "YouTube" && v.key);

        const cast = data.credits?.cast?.slice(0, 8).map((c: any) => ({
          id: c.id,
          name: c.name,
          character: c.character || "Cast",
          profileUrl: c.profile_path ? `${TMDB_IMAGE_BASE}${c.profile_path}` : null,
        }));

        let runtime = 0;
        if (mediaType === "movie") {
          runtime = data.runtime ?? 0;
        } else if (data.episode_run_time?.length > 0) {
          runtime = Math.round(
            data.episode_run_time.reduce((sum: number, r: number) => sum + r, 0) /
              data.episode_run_time.length
          );
        } else {
          runtime = data.runtime || 45;
        }

        let seasons: TMDBSeasonData[] | undefined;
        let totalEpisodes: number | undefined;
        let totalSeasons: number | undefined;

        if (mediaType === "tv") {
          totalEpisodes = data.number_of_episodes || 0;
          totalSeasons =
            data.number_of_seasons ||
            (data.seasons ? data.seasons.filter((s: any) => s.season_number > 0).length : 1);

          if (data.seasons?.length > 0) {
            seasons = data.seasons
              .filter((s: any) => s.season_number > 0)
              .map((s: any) => ({
                seasonNumber: s.season_number,
                name: s.name || `Season ${s.season_number}`,
                episodeCount: s.episode_count || 10,
                posterUrl: s.poster_path ? `${TMDB_IMAGE_BASE}${s.poster_path}` : null,
                overview: s.overview || "",
                episodes: Array.from({ length: s.episode_count || 10 }, (_, i) => ({
                  seasonNumber: s.season_number,
                  episodeNumber: i + 1,
                  title: `Episode ${i + 1}`,
                  runtime: runtime || 45,
                })),
              }));
          }
        }

        const result: TMDBMovieData = {
          tmdbId: data.id,
          title: data.title ?? data.name ?? "Unknown Title",
          posterUrl: data.poster_path ? `${TMDB_IMAGE_BASE}${data.poster_path}` : null,
          backdropUrl: data.backdrop_path ? `${TMDB_BACKDROP_BASE}${data.backdrop_path}` : null,
          releaseYear: (data.release_date ?? data.first_air_date ?? "").slice(0, 4) || "N/A",
          runtime,
          genres: (data.genres || []).map((g: any) => g.name),
          director,
          overview: data.overview || "No overview available.",
          mediaType,
          totalEpisodes,
          totalSeasons,
          seasons,
          trailerKey: trailer?.key || null,
          cast,
        };

        return NextResponse.json({ details: result, source: "tmdb" });
      }
    } catch (err) {
      console.warn(`TMDB details failed for ${mediaType}/${tmdbId}:`, err);
    }
  }

  // 2. Fallback for TV shows via TVmaze (gives real seasons, episode counts, runtime, genres)
  if (mediaType === "tv" && title) {
    try {
      const url = `https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(title)}&embed=episodes`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });

      if (res.ok) {
        const show = await res.json();
        const allEpisodes: any[] = show._embedded?.episodes || [];
        const seasonMap = new Map<number, any[]>();
        for (const ep of allEpisodes) {
          if (!ep.season || ep.season <= 0) continue;
          const list = seasonMap.get(ep.season) || [];
          list.push(ep);
          seasonMap.set(ep.season, list);
        }

        const defaultRuntime = show.averageRuntime || show.runtime || 45;
        const seasons: TMDBSeasonData[] = Array.from(seasonMap.entries())
          .sort(([a], [b]) => a - b)
          .map(([seasonNumber, eps]) => ({
            seasonNumber,
            name: `Season ${seasonNumber}`,
            episodeCount: eps.length,
            posterUrl: show.image?.original || show.image?.medium || null,
            overview: "",
            episodes: eps.map((ep) => ({
              seasonNumber: ep.season,
              episodeNumber: ep.number,
              title: ep.name?.trim() || `Episode ${ep.number}`,
              runtime: ep.runtime || defaultRuntime,
              overview: cleanHtml(ep.summary),
              airDate: ep.airdate,
            })),
          }));

        const result: TMDBMovieData = {
          tmdbId,
          title: show.name || title,
          posterUrl: show.image?.original || show.image?.medium || null,
          backdropUrl: null,
          releaseYear: show.premiered ? show.premiered.slice(0, 4) : "N/A",
          runtime: defaultRuntime,
          genres: Array.isArray(show.genres) ? show.genres : [],
          director: show.network?.name || show.webChannel?.name || "",
          overview: cleanHtml(show.summary) || "No overview available.",
          mediaType: "tv",
          totalEpisodes: allEpisodes.length || undefined,
          totalSeasons: seasons.length || 1,
          seasons: seasons.length > 0 ? seasons : undefined,
        };

        return NextResponse.json({ details: result, source: "tvmaze" });
      }
    } catch (err) {
      console.warn(`TVmaze details fallback failed for "${title}":`, err);
    }
  }

  return NextResponse.json({ details: null, source: "none" });
}
