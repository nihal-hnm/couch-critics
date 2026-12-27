import type { MovieEntry, TMDBMovieData } from "./types";
import { SHOWCASE_MEDIA_ITEMS } from "./showcase-media";

export interface RecommendationItem {
  id: string;
  tmdb: TMDBMovieData;
  reason: string;
  source: "backlog" | "tmdb" | "discover";
  /** True when the item matches the user's top genres or favorite directors */
  highAffinity: boolean;
  /** Existing journal entry ID if this pick is from the user's To Watch backlog */
  existingEntryId?: string;
}

export interface TasteProfile {
  topGenres: string[];
  topDirectors: string[];
  seedEntries: MovieEntry[];
}

/**
 * Analyze the user's watched (and high-rated) entries to build a taste profile.
 */
export function buildTasteProfile(entries: MovieEntry[]): TasteProfile {
  const genreWeights = new Map<string, number>();
  const directorWeights = new Map<string, number>();

  const ratedOrWatched = entries.filter(
    (e) => e.shelf === "watched" || e.shelf === "watching"
  );

  for (const entry of ratedOrWatched) {
    const rating = entry.review?.rating ?? 7;
    const weight = rating >= 8 ? 3 : rating >= 6 ? 1.5 : 0.5;

    for (const genre of entry.tmdb.genres || []) {
      genreWeights.set(genre, (genreWeights.get(genre) || 0) + weight);
    }

    const dir = entry.tmdb.director?.trim();
    if (dir && dir !== "Unknown") {
      directorWeights.set(dir, (directorWeights.get(dir) || 0) + weight);
    }
  }

  const topGenres = Array.from(genreWeights.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([g]) => g);

  const topDirectors = Array.from(directorWeights.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([d]) => d);

  const seedEntries = [...ratedOrWatched]
    .sort((a, b) => (b.review?.rating ?? 7) - (a.review?.rating ?? 7))
    .slice(0, 5);

  return { topGenres, topDirectors, seedEntries };
}

/**
 * Score and rank titles from the user's "To Watch" backlog.
 */
export function getBacklogRecommendations(
  entries: MovieEntry[],
  profile: TasteProfile
): RecommendationItem[] {
  const toWatch = entries.filter((e) => e.shelf === "toWatch");
  if (toWatch.length === 0) return [];

  const topGenreSet = new Set(profile.topGenres);
  const topDirectorSet = new Set(profile.topDirectors);

  return toWatch
    .map((entry) => {
      const matchedGenres = (entry.tmdb.genres || []).filter((g) =>
        topGenreSet.has(g)
      );
      const matchedDirector =
        entry.tmdb.director && topDirectorSet.has(entry.tmdb.director);

      const score = matchedGenres.length * 2 + (matchedDirector ? 3 : 0);

      let reason = "From your To Watch backlog";
      if (matchedDirector) {
        reason = `Directed by ${entry.tmdb.director}`;
      } else if (matchedGenres.length > 0) {
        reason = `Matches your ${matchedGenres.slice(0, 2).join(" & ")} taste`;
      }

      return {
        score,
        item: {
          id: `backlog-${entry.id}`,
          tmdb: entry.tmdb,
          reason,
          source: "backlog" as const,
          highAffinity: score >= 2,
          existingEntryId: entry.id,
        },
      };
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);
}

/**
 * Parse numeric TMDB ID from showcase item IDs (e.g. "showcase-1396" -> 1396).
 */
function parseShowcaseTmdbId(id: string): number {
  const num = parseInt(id.replace(/\D/g, ""), 10);
  return !isNaN(num) && num > 0 ? num : 900001;
}

/**
 * Curated local fallback picks excluding anything already in the user's journal.
 */
export function getShowcaseFallbackRecommendations(
  entries: MovieEntry[],
  profile: TasteProfile
): RecommendationItem[] {
  const existingTitles = new Set(
    entries.map((e) => e.tmdb.title.trim().toLowerCase())
  );
  const existingIds = new Set(entries.map((e) => e.tmdb.tmdbId));

  const seedTitle = profile.seedEntries[0]?.tmdb.title;

  return SHOWCASE_MEDIA_ITEMS.filter((item) => {
    const tmdbId = parseShowcaseTmdbId(item.id);
    return (
      !existingIds.has(tmdbId) &&
      !existingTitles.has(item.title.trim().toLowerCase())
    );
  })
    .slice(0, 12)
    .map((item) => {
      const tmdbId = parseShowcaseTmdbId(item.id);
      return {
        id: `discover-${tmdbId}`,
        tmdb: {
          tmdbId,
          title: item.title,
          posterUrl: item.posterUrl,
          backdropUrl: null,
          releaseYear: item.releaseYear,
          runtime: item.mediaType === "tv" ? 45 : 120,
          genres: [],
          director: "",
          overview: "",
          mediaType: item.mediaType,
        },
        reason: seedTitle
          ? `Curated pick alongside ${seedTitle}`
          : "Curated cinema pick",
        source: "discover" as const,
        highAffinity: false,
      };
    });
}
