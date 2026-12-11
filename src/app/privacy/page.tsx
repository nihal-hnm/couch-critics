import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Cookie } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export const metadata: Metadata = {
  title: "Privacy Policy — Couch Critics",
  description:
    "How Couch Critics handles your cinema journal, guest storage, cloud sync account, and third-party media lookups.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-foreground)] flex flex-col font-sans">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--color-midnight-border)] bg-[var(--color-background)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-midnight-muted)] hover:text-[var(--color-foreground)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to journal</span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/cookies"
              className="text-xs font-medium text-[var(--color-midnight-muted)] hover:text-[#D97706] transition-colors"
            >
              Cookie policy
            </Link>
            <ThemeToggle variant="button" />
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-8">
        <div className="space-y-3 border-b border-[var(--color-midnight-border)] pb-6">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#D97706]">
            <ShieldCheck className="w-4 h-4" />
            <span>Effective December 2026</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--color-foreground)]">
            Privacy Policy
          </h1>
          <p className="text-sm text-[var(--color-midnight-muted)] leading-relaxed max-w-2xl">
            Couch Critics is a personal movie and TV journal designed to keep your watchlist, episode progress, ratings, and notes under your control whether you browse as a guest or sign in for cloud sync.
          </p>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl bg-[var(--color-midnight-card)] border border-[var(--color-midnight-border)] p-6 space-y-3">
            <h2 className="text-base font-semibold text-[var(--color-foreground)]">
              1. Information you store in Couch Critics
            </h2>
            <ul className="space-y-2 text-sm text-[var(--color-midnight-muted)] leading-relaxed list-disc pl-5">
              <li>
                <strong className="text-[var(--color-foreground)] font-medium">Guest mode (local-only):</strong>{" "}
                When you use Couch Critics without signing in, your watchlist shelves, episode history, ratings, custom collections, and profile bio remain strictly in your browser&apos;s local storage and are never uploaded to our database.
              </li>
              <li>
                <strong className="text-[var(--color-foreground)] font-medium">Signed-in accounts (cloud sync):</strong>{" "}
                If you register or sign in via Supabase Authentication, we store your account email, profile details (username, display name, bio, optional avatar URL), journal entries, episode progress, and personal reviews in our database so your library stays synced across devices.
              </li>
            </ul>
          </section>

          <section className="rounded-2xl bg-[var(--color-midnight-card)] border border-[var(--color-midnight-border)] p-6 space-y-3">
            <h2 className="text-base font-semibold text-[var(--color-foreground)]">
              2. How we use your data
            </h2>
            <p className="text-sm text-[var(--color-midnight-muted)] leading-relaxed">
              Your data is used solely to operate your personal cinema journal: rendering your shelves, computing your watch-time statistics, preserving episode progress, and syncing your library when authenticated. We do not sell your viewing history, run third-party ad networks, or share personal profiles with data brokers.
            </p>
          </section>

          <section className="rounded-2xl bg-[var(--color-midnight-card)] border border-[var(--color-midnight-border)] p-6 space-y-3">
            <h2 className="text-base font-semibold text-[var(--color-foreground)]">
              3. Third-party media &amp; infrastructure services
            </h2>
            <ul className="space-y-2 text-sm text-[var(--color-midnight-muted)] leading-relaxed list-disc pl-5">
              <li>
                <strong className="text-[var(--color-foreground)] font-medium">The Movie Database (TMDB):</strong>{" "}
                Search queries and title lookups are sent to TMDB to retrieve posters, overviews, cast filmographies, and episode metadata.
              </li>
              <li>
                <strong className="text-[var(--color-foreground)] font-medium">YouTube Privacy-Enhanced Mode:</strong>{" "}
                Trailers played inside the media detail view load through{" "}
                <code className="text-xs font-mono text-[var(--color-foreground)]">youtube-nocookie.com</code>{" "}
                only when you click to play a trailer.
              </li>
              <li>
                <strong className="text-[var(--color-foreground)] font-medium">Watch providers &amp; JustWatch links:</strong>{" "}
                Regional streaming availability is fetched on demand in the detail modal without transmitting personal account identifiers.
              </li>
              <li>
                <strong className="text-[var(--color-foreground)] font-medium">Supabase:</strong>{" "}
                Provides authentication and Row-Level Security (RLS) database storage for signed-in users so only you can read or modify your synced rows.
              </li>
            </ul>
          </section>

          <section className="rounded-2xl bg-[var(--color-midnight-card)] border border-[var(--color-midnight-border)] p-6 space-y-3">
            <h2 className="text-base font-semibold text-[var(--color-foreground)]">
              4. Public shared links (/share)
            </h2>
            <p className="text-sm text-[var(--color-midnight-muted)] leading-relaxed">
              When you generate a share link or Cinema Match link, your selected shelves are compressed client-side into the URL itself. Anyone with that link can view the titles included in that snapshot, so avoid sharing links containing private review notes you do not wish others to read.
            </p>
          </section>

          <section className="rounded-2xl bg-[var(--color-midnight-card)] border border-[var(--color-midnight-border)] p-6 space-y-3">
            <h2 className="text-base font-semibold text-[var(--color-foreground)]">
              5. Your choices &amp; data control
            </h2>
            <p className="text-sm text-[var(--color-midnight-muted)] leading-relaxed">
              You can export your journal as JSON or CSV anytime via Import &amp; Export, clear cached media lookups from the{" "}
              <Link href="/cookies" className="text-[#D97706] hover:underline font-medium">
                Cookie Preferences
              </Link>{" "}
              page, or clear browser storage to wipe local guest data. For account deletion or privacy inquiries, email{" "}
              <a
                href="mailto:support@couchcritics.com"
                className="text-[#D97706] hover:underline font-medium"
              >
                support@couchcritics.com
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--color-midnight-border)] py-6 px-4 sm:px-6 text-xs text-[var(--color-midnight-muted)]">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <span>Couch Critics • Personal Cinema Journal</span>
          <div className="flex items-center gap-4">
            <Link
              href="/cookies"
              className="inline-flex items-center gap-1.5 hover:text-[var(--color-foreground)] transition-colors"
            >
              <Cookie className="w-3.5 h-3.5 text-[#D97706]" />
              <span>Cookies Policy</span>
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
