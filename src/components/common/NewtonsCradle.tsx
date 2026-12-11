/*
 * From Uiverse.io by dovatgabriel - https://uiverse.io/dovatgabriel/jolly-kangaroo-36
 * MIT License, Copyright (c) dovatgabriel (Gabriel)
 */

"use client";

import type { CSSProperties } from "react";
import styles from "./NewtonsCradle.module.css";

export interface NewtonsCradleProps {
  size?: number | string;
  speed?: string;
  color?: string;
  className?: string;
  "aria-label"?: string;
  "aria-hidden"?: boolean;
}

export function NewtonsCradle({
  size,
  speed,
  color,
  className,
  "aria-label": ariaLabel = "Loading",
  "aria-hidden": ariaHidden,
}: NewtonsCradleProps) {
  const style: CSSProperties = {};
  if (size !== undefined) {
    (style as Record<string, string>)["--uib-size"] =
      typeof size === "number" ? `${size}px` : size;
  }
  if (speed !== undefined) {
    (style as Record<string, string>)["--uib-speed"] = speed;
  }
  if (color !== undefined) {
    (style as Record<string, string>)["--uib-color"] = color;
  }

  const combinedClassName = className
    ? `${styles.newtonsCradle} ${className}`
    : styles.newtonsCradle;

  return (
    <div
      className={combinedClassName}
      style={style}
      role={ariaHidden ? undefined : "status"}
      aria-label={ariaHidden ? undefined : ariaLabel}
      aria-hidden={ariaHidden}
    >
      <div className={styles.newtonsCradleDot} />
      <div className={styles.newtonsCradleDot} />
      <div className={styles.newtonsCradleDot} />
      <div className={styles.newtonsCradleDot} />
    </div>
  );
}
