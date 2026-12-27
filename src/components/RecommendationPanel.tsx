"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import {
  Play,
  BookmarkPlus,
  RefreshCw,
  Film,
  Tv,
  ChevronDown,
  ChevronUp,
  Check,
} from "lucide-react";
import { useJournal } from "@/lib/journal-context";
import { getMovieDetails } from "@/lib/tmdb";
import type { TMDBMovieData, Shelf } from "@/lib/types";
import {
  buildTasteProfile,
  getBacklogRecommendations,
  getShowcaseFallbackRecommendations,
  type RecommendationItem,
} from "@/lib/recommendations";
import { MovieImage } from "./common/MovieImage";

type FilterMode = "all" | "backlog" | "movie" | "tv";

export function RecommendationPanel() {
  const { entries, addEntry, moveToShelf } = useJournal();
  const [filter, setFilter] = useState<FilterMode>("all");
  const [seedIndex, setSeedIndex] = useState(0);
  const [refreshCount, setRefreshCount] = useState(0);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [discoverItems, setDiscoverItems] = useState<RecommendationItem[]>([]);
  const [isLoadingDiscover, setIsLoadingDiscover] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [addedFeedback, setAddedFeedback] = useState<Record<string, Shelf>>({});

  const profile = useMemo(() => buildTasteProfile(entries), [entries]);
  const backlogPicks = useMemo(
    () => getBacklogRecommendations(entries, profile),
    [entries, profile]
  );
  const showcaseFallback = useMemo(
    () => getShowcaseFallbackRecommendations(entries, profile, refreshCount),
    [entries, profile, refreshCount]
  );

  const existingIds = useMemo(
    () => new Set(entries.map((e) => e.tmdb.tmdbId)),
    [entries]
  );
  const existingTitles = useMemo(
    () => new Set(entries.map((e) => e.tmdb.title.trim().toLowerCase())),
    [entries]
  );

  const activeSeed =
    profile.seedEntries.length > 0
      ? profile.seedEntries[seedIndex % profile.seedEntries.length]
      : null;

  const fetchDiscoverPicks = useCallback(async () => {
    const params = new URLSearchParams();
    if (activeSeed) {
      params.set("tmdbId", String(activeSeed.tmdb.tmdbId));
      params.set("type", activeSeed.tmdb.mediaType);
      params.set("seedTitle", activeSeed.tmdb.title);
    }
    if (profile.topGenres.length > 0) {
      params.set("genres", profile.topGenres.join(","));
    }

    const res = await fetch(`/api/tmdb/recommendations?${params.toString()}`);
    if (!res.ok) throw new Error("Recommendations fetch failed");
    const data = await res.json();
    const raw: TMDBMovieData[] = data.results || [];

    return raw
      .filter(
        (item) =>
          !existingIds.has(item.tmdbId) &&
          !existingTitles.has(item.title.trim().toLowerCase())
      )
      .map(
        (tmdb): RecommendationItem => ({
          id: `api-${tmdb.tmdbId}`,
          tmdb,
          reason: activeSeed
            ? `Because you watched ${activeSeed.tmdb.title}`
            : profile.topGenres[0]
            ? `Matches your ${profile.topGenres[0]} taste`
            : "Suggested for your next watch",
          source: data.source === "tmdb" ? "tmdb" : "discover",
          highAffinity: Boolean(activeSeed || profile.topGenres.length > 0),
        })
      );
  }, [activeSeed, profile.topGenres, existingIds, existingTitles]);

  useEffect(() => {
    let cancelled = false;
    fetchDiscoverPicks()
      .then((items) => {
        if (!cancelled) setDiscoverItems(items);
      })
      .catch(() => {
        if (!cancelled) setDiscoverItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchDiscoverPicks]);

  const combinedPicks = useMemo(() => {
    const discoverPool =
      discoverItems.length > 0 ? discoverItems : showcaseFallback;

    let pool: RecommendationItem[];
    if (filter === "backlog") {
      pool = backlogPicks;
    } else if (filter === "movie") {
      pool = [...backlogPicks, ...discoverPool].filter(
        (item) => item.tmdb.mediaType === "movie"
      );
    } else if (filter === "tv") {
      pool = [...backlogPicks, ...discoverPool].filter(
        (item) => item.tmdb.mediaType === "tv"
      );
    } else {
      // Interleave backlog and new discoveries so both are represented
      pool = [...backlogPicks.slice(0, 4), ...discoverPool];
    }

    // Deduplicate by title
    const seen = new Set<string>();
    return pool
      .filter((item) => {
        const key = item.tmdb.title.trim().toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 8);
  }, [filter, backlogPicks, discoverItems, showcaseFallback]);

  async function handleAction(item: RecommendationItem, targetShelf: Shelf) {
    setBusyId(item.id);
    try {
      if (item.existingEntryId) {
        moveToShelf(item.existingEntryId, targetShelf);
        setAddedFeedback((prev) => ({ ...prev, [item.id]: targetShelf }));
        return;
      }

      const fullDetails = await getMovieDetails(
        item.tmdb.tmdbId,
        item.tmdb.mediaType,
        item.tmdb
      );

      addEntry({
        id: crypto.randomUUID(),
        shelf: targetShelf,
        tmdb: fullDetails,
        addedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...(targetShelf === "watching"
          ? {
              progress:
                fullDetails.mediaType === "tv"
                  ? {
                      currentSeason: 1,
                      totalSeasons: fullDetails.totalSeasons || 1,
                      currentEpisode: 1,
                      totalEpisodes: fullDetails.totalEpisodes || 10,
                      watchedEpisodes: ["S1E1"],
                      minutesWatched: fullDetails.runtime || 45,
                      totalMinutes:
                        (fullDetails.totalEpisodes || 10) *
                        (fullDetails.runtime || 45),
                    }
                  : {
                      minutesWatched: 0,
                      totalMinutes: fullDetails.runtime,
                    },
            }
          : {}),
      });

      setAddedFeedback((prev) => ({ ...prev, [item.id]: targetShelf }));
    } finally {
      setBusyId(null);
    }
  }

  async function handleRefresh() {
    setRefreshCount((prev) => prev + 1);
    if (profile.seedEntries.length > 1) {
      setSeedIndex((prev) => (prev + 1) % profile.seedEntries.length);
      return;
    }
    setIsLoadingDiscover(true);
    try {
      const items = await fetchDiscoverPicks();
      setDiscoverItems(items);
    } catch {
      setDiscoverItems([]);
    } finally {
      setIsLoadingDiscover(false);
    }
  }

  const subtitle =
    profile.topGenres.length > 0
      ? `Based on your ${profile.topGenres.slice(0, 2).join(" and ")} ratings`
      : backlogPicks.length > 0
      ? "Picked from your To Watch backlog"
      : "Curated titles to start your next watch";

  return (
    <section
      aria-label="What to watch next"
      className="bg-[#15151C] border border-[#292932] rounded-2xl p-5"
    >
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-medium text-[#F5F5F5]">
                What to watch next
              </h2>
              <span className="text-xs text-[#A1A1AA] tabular-nums">
                {combinedPicks.length}
              </span>
            </div>
            <p className="text-xs text-[#A1A1AA] mt-0.5">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Filter pills */}
          {!isCollapsed && (
            <div className="hidden sm:flex items-center gap-1 bg-[#0B0B0F] border border-[#292932] rounded-lg p-1">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "backlog", label: `Backlog (${backlogPicks.length})` },
                  { id: "movie", label: "Movies" },
                  { id: "tv", label: "TV series" },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-[#20202B] text-[#F5F5F5] border border-[#292932]"
                        : "text-[#A1A1AA] hover:text-[#F5F5F5] border border-transparent"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          {!isCollapsed && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoadingDiscover}
              title="Refresh suggestions"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0B0B0F] hover:bg-[#20202B] border border-[#292932] text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingDiscover ? "animate-spin" : ""}`}
                strokeWidth={1.5}
              />
              <span>Refresh</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            aria-expanded={!isCollapsed}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#0B0B0F] hover:bg-[#20202B] border border-[#292932] text-[#A1A1AA] hover:text-[#F5F5F5] transition-colors cursor-pointer"
            title={isCollapsed ? "Show recommendations" : "Hide recommendations"}
          >
            {isCollapsed ? (
              <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <ChevronUp className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile filter strip */}
      {!isCollapsed && (
        <div className="flex sm:hidden items-center gap-1.5 mt-3 overflow-x-auto pb-1">
          {(
            [
              { id: "all", label: "All" },
              { id: "backlog", label: `Backlog (${backlogPicks.length})` },
              { id: "movie", label: "Movies" },
              { id: "tv", label: "TV series" },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? "bg-[#20202B] text-[#F5F5F5] border border-[#292932]"
                    : "bg-[#0B0B0F] text-[#A1A1AA] border border-[#292932]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Picks Grid */}
      {!isCollapsed && (
        <div className="mt-4">
          {combinedPicks.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-[#292932] rounded-xl">
              <p className="text-sm text-[#A1A1AA]">
                {filter === "backlog"
                  ? "Your To Watch backlog is empty"
                  : "No matching recommendations right now"}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {combinedPicks.map((item) => {
                const isBusy = busyId === item.id;
                const feedbackShelf = addedFeedback[item.id];
                const isTv = item.tmdb.mediaType === "tv";

                return (
                  <article
                    key={item.id}
                    className="flex gap-3 p-3 rounded-xl bg-[#0B0B0F] border border-[#292932] hover:border-[#3D3D4C] transition-colors"
                  >
                    {/* Poster */}
                    <div className="w-16 h-24 shrink-0 rounded-lg overflow-hidden bg-[#15151C] border border-[#292932]">
                      <MovieImage
                        src={item.tmdb.posterUrl}
                        alt={item.tmdb.title}
                        title={item.tmdb.title}
                        mediaType={item.tmdb.mediaType}
                        size="w185"
                        className="w-full h-full object-cover"
                        fallbackIconClassName="w-5 h-5 text-[#A1A1AA]"
                      />
                    </div>

                    {/* Content */}
                    <div className="flex flex-col justify-between min-w-0 flex-1">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-medium text-[#F5F5F5] truncate">
                            {item.tmdb.title}
                          </h3>
                          {item.highAffinity && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#D97706] shrink-0 mt-1.5"
                              title="High taste match"
                            />
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-[#A1A1AA] mt-0.5 tabular-nums">
                          {isTv ? (
                            <Tv className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                          ) : (
                            <Film className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                          )}
                          <span>{isTv ? "TV" : "Film"}</span>
                          {item.tmdb.releaseYear && item.tmdb.releaseYear !== "N/A" && (
                            <>
                              <span>·</span>
                              <span>{item.tmdb.releaseYear}</span>
                            </>
                          )}
                        </div>

                        <p className="text-xs text-[#A1A1AA] mt-1.5 line-clamp-1">
                          {item.reason}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 mt-2">
                        {feedbackShelf ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#D97706]">
                            <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                            {feedbackShelf === "watching" ? "Watching" : "Queued"}
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleAction(item, "watching")}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#D97706] hover:bg-[#F59E0B] text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Play className="w-3 h-3" strokeWidth={1.5} />
                              <span>Watch</span>
                            </button>

                            {item.source !== "backlog" && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleAction(item, "toWatch")}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#15151C] hover:bg-[#20202B] border border-[#292932] text-[#A1A1AA] hover:text-[#F5F5F5] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                                title="Add to To Watch"
                              >
                                <BookmarkPlus className="w-3.5 h-3.5" strokeWidth={1.5} />
                                <span>Queue</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
