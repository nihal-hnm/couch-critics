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

const SHOWCASE_GENRES: Record<string, string[]> = {
  "Breaking Bad": ["Crime", "Drama", "Thriller"],
  "Better Call Saul": ["Crime", "Drama"],
  "Game of Thrones": ["Drama", "Action", "Adventure", "Fantasy"],
  "House of the Dragon": ["Drama", "Action", "Fantasy"],
  "Stranger Things": ["Sci-Fi", "Mystery", "Drama", "Horror"],
  "The Last of Us": ["Drama", "Action", "Sci-Fi"],
  "Succession": ["Drama"],
  "Chernobyl": ["Drama", "History"],
  "Arcane": ["Animation", "Action", "Sci-Fi", "Drama"],
  "Severance": ["Sci-Fi", "Mystery", "Drama", "Thriller"],
  "The Bear": ["Drama", "Comedy"],
  "Shōgun": ["Drama", "History", "Action"],
  "Dark": ["Sci-Fi", "Mystery", "Drama", "Thriller"],
  "Peaky Blinders": ["Crime", "Drama"],
  "True Detective": ["Crime", "Drama", "Mystery"],
  "The Boys": ["Action", "Sci-Fi", "Comedy"],
  "Fargo": ["Crime", "Drama", "Thriller"],
  "MINDHUNTER": ["Crime", "Drama", "Thriller"],
  "Sherlock": ["Crime", "Drama", "Mystery"],
  "Fleabag": ["Comedy", "Drama"],
  "Ted Lasso": ["Comedy", "Drama"],
  "The Wire": ["Crime", "Drama"],
  "The Sopranos": ["Crime", "Drama"],
  "Dexter": ["Crime", "Drama", "Mystery"],
  "Squid Game": ["Thriller", "Drama", "Action"],
  "Avatar: The Last Airbender": ["Animation", "Action", "Adventure", "Fantasy"],
  "Narcos": ["Crime", "Drama"],
  "INVINCIBLE": ["Animation", "Action", "Sci-Fi"],
  "The Queen's Gambit": ["Drama"],
  "Black Mirror": ["Sci-Fi", "Drama", "Thriller", "Mystery"],
  "The Shawshank Redemption": ["Drama", "Crime"],
  "The Godfather": ["Crime", "Drama"],
  "The Dark Knight": ["Action", "Crime", "Drama", "Thriller"],
  "Pulp Fiction": ["Crime", "Thriller"],
  "Fight Club": ["Drama", "Thriller"],
  "Inception": ["Action", "Sci-Fi", "Thriller"],
  "Interstellar": ["Adventure", "Drama", "Sci-Fi"],
  "Dune": ["Sci-Fi", "Adventure", "Drama"],
  "The Matrix": ["Action", "Sci-Fi"],
  "Gladiator": ["Action", "Drama", "Adventure"],
  "Parasite": ["Comedy", "Thriller", "Drama"],
  "Whiplash": ["Drama", "Music"],
  "Spider-Man: Into the Spider-Verse": ["Animation", "Action", "Adventure", "Sci-Fi"],
  "The Prestige": ["Drama", "Mystery", "Sci-Fi", "Thriller"],
  "Blade Runner 2049": ["Sci-Fi", "Drama", "Mystery"],
  "La La Land": ["Romance", "Drama", "Music", "Comedy"],
  "Alien": ["Horror", "Sci-Fi", "Thriller"],
  "The Batman": ["Crime", "Mystery", "Action", "Drama"],
  "Oppenheimer": ["Drama", "History"],
  "Everything Everywhere All at Once": ["Action", "Adventure", "Sci-Fi", "Comedy"],
  "GoodFellas": ["Crime", "Drama"],
  "Se7en": ["Crime", "Mystery", "Thriller"],
  "The Silence of the Lambs": ["Crime", "Drama", "Thriller"],
  "Saving Private Ryan": ["Drama", "History", "Action"],
  "Spirited Away": ["Animation", "Family", "Fantasy"],
  "Coco": ["Animation", "Family", "Music"],
  "Avengers: Infinity War": ["Action", "Adventure", "Sci-Fi"],
  "Top Gun: Maverick": ["Action", "Drama"],
  "Poor Things": ["Sci-Fi", "Romance", "Comedy", "Drama"],
  "Past Lives": ["Drama", "Romance"],
  "Jurassic Park": ["Adventure", "Sci-Fi", "Thriller"],
  "Terminator 2: Judgment Day": ["Action", "Sci-Fi", "Thriller"],
  "Dune: Part Two": ["Sci-Fi", "Adventure", "Drama"],
  "Spider-Man: Across the Spider-Verse": ["Animation", "Action", "Adventure", "Sci-Fi"],
};

function expandGenreTokens(genre: string): string[] {
  const g = genre.toLowerCase();
  if (g.includes("sci-fi")) return ["sci-fi"];
  if (g.includes("action") && g.includes("adventure")) return ["action", "adventure"];
  if (g.includes("war")) return ["history", "drama", "action"];
  return [g];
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

  const topGenreTokens = new Set(profile.topGenres.flatMap(expandGenreTokens));
  const topDirectorSet = new Set(profile.topDirectors);

  return toWatch
    .map((entry) => {
      const matchedGenres = (entry.tmdb.genres || []).filter((g) =>
        expandGenreTokens(g).some((t) => topGenreTokens.has(t))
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

function parseShowcaseTmdbId(id: string): number {
  const num = parseInt(id.replace(/\D/g, ""), 10);
  return !isNaN(num) && num > 0 ? num : 900001;
}

/**
 * Genre-scored curated picks excluding anything already in the user's journal.
 * Supports `rotationOffset` so Refresh cycles through relevant picks without repeats.
 */
export function getShowcaseFallbackRecommendations(
  entries: MovieEntry[],
  profile: TasteProfile,
  rotationOffset = 0
): RecommendationItem[] {
  const existingTitles = new Set(
    entries.map((e) => e.tmdb.title.trim().toLowerCase())
  );
  const existingIds = new Set(entries.map((e) => e.tmdb.tmdbId));
  const topGenreTokens = new Set(profile.topGenres.flatMap(expandGenreTokens));

  const scored = SHOWCASE_MEDIA_ITEMS.filter((item) => {
    const tmdbId = parseShowcaseTmdbId(item.id);
    return (
      !existingIds.has(tmdbId) &&
      !existingTitles.has(item.title.trim().toLowerCase())
    );
  }).map((item) => {
    const genres = SHOWCASE_GENRES[item.title] || [];
    const matched = genres.filter((g) => topGenreTokens.has(g.toLowerCase()));
    const score = matched.length * 3;
    const tmdbId = parseShowcaseTmdbId(item.id);

    const reason =
      matched.length > 0
        ? `Matches your ${matched.slice(0, 2).join(" & ")} taste`
        : genres.length > 0
        ? `${genres.slice(0, 2).join(" · ")} pick`
        : "Curated cinema pick";

    return {
      score,
      item: {
        id: `discover-${tmdbId}`,
        tmdb: {
          tmdbId,
          title: item.title,
          posterUrl: item.posterUrl,
          backdropUrl: null,
          releaseYear: item.releaseYear,
          runtime: item.mediaType === "tv" ? 45 : 120,
          genres,
          director: "",
          overview: "",
          mediaType: item.mediaType,
        },
        reason,
        source: "discover" as const,
        highAffinity: score >= 3,
      },
    };
  });

  // Sort by genre affinity descending, then rotate within the top 24 relevant pool
  scored.sort((a, b) => b.score - a.score);
  const pool = scored.slice(0, 24);
  if (pool.length === 0) return [];

  const shift = (rotationOffset * 4) % pool.length;
  const rotated = [...pool.slice(shift), ...pool.slice(0, shift)];
  return rotated.slice(0, 12).map((x) => x.item);
}
