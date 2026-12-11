/**
 * =============================================================================
 * Cookie Banner — Quiet Midnight Cinema Consent Notice
 * =============================================================================
 */

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cookie, X } from "lucide-react";
import { getCookieConsent, saveCookieConsent } from "@/lib/cookie-consent";

export function CookieBanner() {
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const existing = getCookieConsent();
    if (!existing) {
      const frame = requestAnimationFrame(() => setIsVisible(true));
      return () => cancelAnimationFrame(frame);
    }
  }, []);

  if (!isVisible || pathname === "/cookies" || pathname === "/privacy") {
    return null;
  }

  const handleChoice = (functionalCache: boolean) => {
    saveCookieConsent(functionalCache);
    setIsVisible(false);
  };

  return (
    <aside
      role="region"
      aria-label="Cookie and storage notice"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 rounded-2xl bg-[var(--color-midnight-card)] border border-[var(--color-midnight-border)] p-4 sm:p-5 shadow-2xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.65)]"
    >
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-[#D97706]/10 border border-[#D97706]/25 text-[#D97706] shrink-0">
          <Cookie className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--color-foreground)]">
              Cookies &amp; local storage
            </h2>
            <button
              type="button"
              onClick={() => handleChoice(false)}
              className="p-1 rounded-lg text-[var(--color-midnight-muted)] hover:text-[var(--color-foreground)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              aria-label="Accept essential storage only and dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-[var(--color-midnight-muted)] leading-relaxed">
            Couch Critics uses essential browser storage for your theme, journal, and sign-in session, plus optional media caching to speed up TMDB lookups.{" "}
            <Link
              href="/cookies"
              className="text-[#D97706] hover:text-[#F59E0B] font-medium underline underline-offset-2"
            >
              Cookie policy
            </Link>{" "}
            ·{" "}
            <Link
              href="/privacy"
              className="text-[#D97706] hover:text-[#F59E0B] font-medium underline underline-offset-2"
            >
              Privacy policy
            </Link>
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleChoice(true)}
              className="px-3.5 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#F59E0B] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Accept all
            </button>
            <button
              type="button"
              onClick={() => handleChoice(false)}
              className="px-3.5 py-1.5 rounded-lg bg-[var(--color-background)] hover:bg-black/5 dark:hover:bg-white/5 border border-[var(--color-midnight-border)] text-[var(--color-foreground)] text-xs font-medium transition-colors cursor-pointer"
            >
              Essential only
            </button>
            <Link
              href="/cookies"
              className="px-2.5 py-1.5 text-xs font-medium text-[var(--color-midnight-muted)] hover:text-[var(--color-foreground)] transition-colors"
            >
              Preferences
            </Link>
          </div>
        </div>
      </div>
    </aside>
  );
}
