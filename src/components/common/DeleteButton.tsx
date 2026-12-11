/*
 * From Uiverse.io by aaronross1 - https://uiverse.io/aaronross1/swift-seahorse-12
 * MIT License, Copyright (c) aaronross1, aaronross1, aaronross1
 */

"use client";

import type { ButtonHTMLAttributes } from "react";
import styles from "./DeleteButton.module.css";

export type DeleteButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;

export function DeleteButton({
  className,
  type = "button",
  "aria-label": ariaLabel = "Delete",
  ...props
}: DeleteButtonProps) {
  const combinedClassName = className
    ? `${styles.deleteButton} ${className}`
    : styles.deleteButton;

  return (
    <button
      type={type}
      aria-label={ariaLabel}
      className={combinedClassName}
      {...props}
    >
      <svg
        className={styles.deleteSvgIcon}
        viewBox="0 0 448 512"
        aria-hidden="true"
      >
        <path d="M135.2 17.7L128 32H32C14.3 32 0 46.3 0 64S14.3 96 32 96H416c17.7 0 32-14.3 32-32s-14.3-32-32-32H320l-7.2-14.3C307.4 6.8 296.3 0 284.2 0H163.8c-12.1 0-23.2 6.8-28.6 17.7zM416 128H32L53.2 467c1.6 25.3 22.6 45 47.9 45H346.9c25.3 0 46.3-19.7 47.9-45L416 128z" />
      </svg>
    </button>
  );
}
