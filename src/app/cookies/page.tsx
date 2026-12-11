"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Cookie, ShieldCheck, Trash2, Check } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import {
  clearOptionalMediaCaches,
  getCookieConsent,
  saveCookieConsent,
} from "@/lib/cookie-consent";

export default function CookiesPolicyPage() {
  const [functionalCache, setFunctionalCache] = useState(true);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    const existing = getCookieConsent();
    if (existing) {
      const frame = requestAnimationFrame(() =>
        setFunctionalCache(existing.functionalCache)
      );
      return () => cancelAnimationFrame(frame);
    }
  }, []);

  const handleSave = (nextFunctional: boolean) => {
    setFunctionalCache(nextFunctional);
    saveCookieConsent(nextFunctional);
    setSavedNotice(
      nextFunctional
        ? "Saved: Essential storage and optional media caching enabled."
        : "Saved: Essential storage only."
    );
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleClearCaches = () => {
    const cleared = clearOptionalMediaCaches();
    setSavedNotice(
      cleared > 0
        ? `Cleared ${cleared} cached media ${cleared === 1 ? "entry" : "entries"}.`
        : "No optional media caches were stored."
    );
    setTimeout(() => setSavedNotice(null), 3000);
  };

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-foreground)] flex flex-col font-sans">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--color-midnight-border)] bg-[var(--color-background)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-midnight-muted)] hover:text-[var(--color-foreground)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to journal</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/privacy"
              className="text-xs font-medium text-[var(--color-midnight-muted)] hover:text-[#D97706] transition-colors"
            >
              Privacy policy
            </Link>
            <ThemeToggle variant="button" />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-8">
        <div className="space-y-3 border-b border-[var(--color-midnight-border)] pb-6">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#D97706]">
            <Cookie className="w-4 h-4" />
            <span>Effective December 2026</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-foreground)]">
            Cookies &amp; Storage Policy
          </h1>
          <p className="text-sm text-[var(--color-midnight-muted)] leading-relaxed max-w-2xl">
            Couch Critics does not use advertising or cross-site tracking cookies. Below is a transparent breakdown of the essential browser storage and optional caches used to run your cinema journal.
          </p>
        </div>

        {/* Interactive Preferences Card */}
        <section className="rounded-2xl bg-[var(--color-midnight-card)] border border-[var(--color-midnight-border)] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--color-foreground)]">
                Storage Preferences
              </h2>
              <p className="text-xs text-[var(--color-midnight-muted)] mt-1">
                Manage optional performance caches stored in your browser.
              </p>
            </div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-500">
                <Check className="w-3.5 h-3.5" />
                {savedNotice}
              </span>
            )}
          </div>

          <div className="space-y-3">
            {/* Essential */}
            <div className="p-4 rounded-xl bg-[var(--color-background)] border border-[var(--color-midnight-border)] flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[var(--color-foreground)]">
                    Essential Storage &amp; Auth Cookies
                  </span>
                  <span className="text-[11px] font-mono text-[#D97706]">Always active</span>
                </div>
                <p className="text-xs text-[var(--color-midnight-muted)] leading-relaxed">
                  Stores your Dark/Light theme choice, local journal shelves, custom collections, profile fallback, and Supabase login session.
                </p>
              </div>
              <input
                type="checkbox"
                checked
                disabled
                aria-label="Essential storage always enabled"
                className="mt-1 accent-[#D97706]"
              />
            </div>

            {/* Optional functional cache */}
            <label className="p-4 rounded-xl bg-[var(--color-background)] border border-[var(--color-midnight-border)] flex items-start justify-between gap-4 cursor-pointer">
              <div className="space-y-1">
                <span className="text-sm font-medium text-[var(--color-foreground)] block">
                  Optional Media &amp; Streaming Cache
                </span>
                <p className="text-xs text-[var(--color-midnight-muted)] leading-relaxed">
                  Caches TMDB episode lists and regional watch-provider lookups in{" "}
                  <code className="font-mono text-[11px]">localStorage</code> and{" "}
                  <code className="font-mono text-[11px]">sessionStorage</code> to make shelf browsing faster.
                </p>
              </div>
              <input
                type="checkbox"
                checked={functionalCache}
                onChange={(e) => handleSave(e.target.checked)}
                className="mt-1 w-4 h-4 accent-[#D97706] cursor-pointer"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--color-midnight-border)]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleSave(true)}
                className="px-4 py-2 rounded-xl bg-[#D97706] hover:bg-[#F59E0B] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Accept all
              </button>
              <button
                type="button"
                onClick={() => handleSave(false)}
                className="px-4 py-2 rounded-xl bg-[var(--color-background)] hover:bg-black/5 dark:hover:bg-white/5 border border-[var(--color-midnight-border)] text-[var(--color-foreground)] text-xs font-medium transition-colors cursor-pointer"
              >
                Essential only
              </button>
            </div>

            <button
              type="button"
              onClick={handleClearCaches}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--color-midnight-border)] text-xs font-medium text-[var(--color-midnight-muted)] hover:text-[var(--color-foreground)] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear cached media data</span>
            </button>
          </div>
        </section>

        {/* Storage Inventory Table */}
        <section className="rounded-2xl bg-[var(--color-midnight-card)] border border-[var(--color-midnight-border)] overflow-hidden">
          <div className="p-5 border-b border-[var(--color-midnight-border)]">
            <h2 className="text-base font-semibold text-[var(--color-foreground)]">
              Browser Storage &amp; Cookie Inventory
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--color-midnight-border)] text-[var(--color-midnight-muted)] font-mono">
                  <th className="py-3 px-4 font-medium">Key / Provider</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-midnight-border)] text-[var(--color-midnight-muted)]">
                <tr>
                  <td className="py-3 px-4 font-mono text-[var(--color-foreground)]">
                    couch_critics_theme
                  </td>
                  <td className="py-3 px-4">Essential</td>
                  <td className="py-3 px-4">Remembers Dark or Light theme without flash on reload.</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono text-[var(--color-foreground)]">
                    couch-critics-guest-entries / -entries-*
                  </td>
                  <td className="py-3 px-4">Essential</td>
                  <td className="py-3 px-4">Stores guest journal entries or isolated per-user local cache.</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono text-[var(--color-foreground)]">
                    couch-critics-custom-lists
                  </td>
                  <td className="py-3 px-4">Essential</td>
                  <td className="py-3 px-4">Saves your custom film and series collections.</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono text-[var(--color-foreground)]">
                    couch_critics_user_profile
                  </td>
                  <td className="py-3 px-4">Essential</td>
                  <td className="py-3 px-4">Stores guest profile handle, bio, and display name.</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono text-[var(--color-foreground)]">
                    Supabase Auth session
                  </td>
                  <td className="py-3 px-4">Essential</td>
                  <td className="py-3 px-4">Keeps signed-in users authenticated for cloud journal sync.</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono text-[var(--color-foreground)]">
                    couch_critics_cookie_consent
                  </td>
                  <td className="py-3 px-4">Essential</td>
                  <td className="py-3 px-4">Records your storage preference choices.</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-mono text-[var(--color-foreground)]">
                    couch-wtw-* / TMDB season cache
                  </td>
                  <td className="py-3 px-4">Functional</td>
                  <td className="py-3 px-4">Caches watch-provider availability and TV episode guides.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--color-midnight-border)] py-6 px-4 sm:px-6 text-xs text-[var(--color-midnight-muted)]">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <span>Couch Critics • Personal Cinema Journal</span>
          <div className="flex items-center gap-4">
            <Link
              href="/privacy"
              className="inline-flex items-center gap-1.5 hover:text-[var(--color-foreground)] transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#D97706]" />
              <span>Privacy Policy</span>
            </Link>
            <Link href="/login" className="hover:text-[var(--color-foreground)] transition-colors">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
