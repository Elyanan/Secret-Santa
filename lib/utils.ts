import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge Tailwind classes, resolving conflicts. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Validate an Ethiopian phone number without being overly strict.
 * Accepts local (09xxxxxxxx / 07xxxxxxxx), and +251 / 251 prefixed forms,
 * tolerating spaces, dashes and parentheses.
 */
export function isValidEthiopianPhone(value: string): boolean {
  const cleaned = value.replace(/[\s\-()]/g, "");
  // +2519xxxxxxxx, 2519xxxxxxxx, 09xxxxxxxx, 07xxxxxxxx (and 9-digit w/o leading 0)
  return /^(\+?251|0)?(9|7)\d{8}$/.test(cleaned);
}

/** Format a date string for display. */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
