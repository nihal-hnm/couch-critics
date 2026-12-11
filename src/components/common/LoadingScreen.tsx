/**
 * =============================================================================
 * Loading Screen — Minimal Theme-Aware Loader
 * =============================================================================
 *
 * Simple centered loading state used on page refresh, Next.js route loading
 * transitions (`app/loading.tsx`), and the shared journal viewer (`/share`).
 *
 * Respects light/dark CSS theme variables for zero-flash transitions and uses a
 * single 2px warm amber progress sweep (`#D97706`).
 */

"use client";

import { NewtonsCradle } from "./NewtonsCradle";

interface LoadingScreenProps {
  /** Short status label shown below the loader */
  statusLabel?: string;
  /** Optional secondary label (retained for caller compatibility) */
  detailLabel?: string;
  /** "full" fills the viewport; "section" centers cleanly inside an existing page */
  variant?: "full" | "section";
}

export function LoadingScreen({
  statusLabel = "Loading journal",
  variant = "full",
}: LoadingScreenProps) {
  const containerClass =
    variant === "section"
      ? "w-full py-20 flex items-center justify-center p-6"
      : "min-h-screen flex items-center justify-center p-6 bg-[var(--color-background)] text-[var(--color-foreground)]";

  return (
    <div role="status" aria-live="polite" className={containerClass}>
      <div className="flex flex-col items-center gap-4">
        <NewtonsCradle aria-hidden />

        <p className="text-xs text-[var(--color-midnight-muted)]">
          {statusLabel}
        </p>
      </div>
    </div>
  );
}
