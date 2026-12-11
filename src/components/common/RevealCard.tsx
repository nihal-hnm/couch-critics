/*
 * From Uiverse.io by gharsh11032000 - https://uiverse.io/gharsh11032000/tricky-cheetah-78
 * MIT License, Copyright (c) gharsh11032000 (Harsh Gupta)
 */

"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { MovieImage } from "./MovieImage";
import styles from "./RevealCard.module.css";

export interface RevealCardProps {
  title: string;
  description?: string;
  subtitle?: string;
  posterUrl?: string | null;
  mediaType?: "movie" | "tv";
  size?: "landscape" | "poster";
  frontOverlay?: ReactNode;
  footer?: ReactNode;
  onClick?: () => void;
  className?: string;
}

export function RevealCard({
  title,
  description,
  subtitle,
  posterUrl,
  mediaType = "movie",
  size = "landscape",
  frontOverlay,
  footer,
  onClick,
  className,
}: RevealCardProps) {
  const wrapClassName = [
    styles.cardWrap,
    size === "poster" ? styles.cardWrapPoster : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const cardClassName = [
    styles.card,
    size === "poster" ? styles.cardPoster : "",
  ]
    .filter(Boolean)
    .join(" ");

  const displayDescription =
    description && description.trim().length > 0
      ? description
      : "No overview available for this title.";

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!onClick) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div className={wrapClassName}>
      <div
        className={cardClassName}
        onClick={onClick}
        onKeyDown={handleKeyDown}
        role={onClick ? "button" : undefined}
        tabIndex={onClick ? 0 : undefined}
        aria-label={title}
      >
        <div
          className={`${styles.cardFront} ${posterUrl ? styles.cardFrontWithPoster : ""}`}
        >
          {posterUrl ? (
            <MovieImage
              src={posterUrl}
              alt={title}
              title={title}
              mediaType={mediaType}
              className="w-full h-full object-cover"
            />
          ) : (
            <>
              <svg
                className={styles.cardFallbackSvg}
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path d="M20 5H4V19L13.2923 9.70649C13.6828 9.31595 14.3159 9.31591 14.7065 9.70641L20 15.0104V5ZM2 3.9934C2 3.44476 2.45531 3 2.9918 3H21.0082C21.556 3 22 3.44495 22 3.9934V20.0066C22 20.5552 21.5447 21 21.0082 21H2.9918C2.44405 21 2 20.5551 2 20.0066V3.9934ZM8 11C6.89543 11 6 10.1046 6 9C6 7.89543 6.89543 7 8 7C9.10457 7 10 7.89543 10 9C10 10.1046 9.10457 11 8 11Z" />
              </svg>
              <p className={styles.cardFrontLabel}>{title}</p>
            </>
          )}
          {frontOverlay}
        </div>

        <div className={styles.cardContent}>
          <p className={styles.cardTitle}>{title}</p>
          {subtitle && <p className={styles.cardMeta}>{subtitle}</p>}
          <p className={styles.cardDescription}>{displayDescription}</p>
          {footer && (
            <div className={styles.cardFooter} onClick={(e) => e.stopPropagation()}>
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export { styles as revealCardStyles };
