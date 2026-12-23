import type { Order } from "@/lib/types";

/**
 * Confirmation-page bridge. After the server accepts an order, the checkout
 * stores the server-confirmed summary (authoritative reference and totals)
 * in this tab's sessionStorage so the confirmation page can show it.
 *
 * This is deliberate: guests have no read access to orders at all (RLS), so
 * nobody can look up another student's order by guessing a reference. The
 * data never leaves the purchaser's own browser tab.
 */
const KEY = "ss-last-order";

export function saveLastOrder(order: Order): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(order));
  } catch {
    // ignore
  }
}

export function getLastOrder(): Order | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Order) : null;
  } catch {
    return null;
  }
}

/**
 * One checkout attempt. The key makes the server treat repeats as the same
 * order; it survives a page reload, so if the connection drops after the order
 * was saved, trying again returns that order instead of creating a second one.
 */
const ATTEMPT_KEY = "ss-checkout-attempt";

export interface CheckoutAttempt {
  key: string;
  /** What was sent, kept while we don't know whether the server saved it. */
  unconfirmed?: Order;
}

function newKey(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

export function getAttempt(): CheckoutAttempt {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(ATTEMPT_KEY) ?? "null") as CheckoutAttempt | null;
    if (saved?.key) return saved;
  } catch {
    // fall through to a new attempt
  }
  return { key: newKey() };
}

export function saveAttempt(attempt: CheckoutAttempt | null): void {
  try {
    if (attempt) window.sessionStorage.setItem(ATTEMPT_KEY, JSON.stringify(attempt));
    else window.sessionStorage.removeItem(ATTEMPT_KEY);
  } catch {
    // ignore
  }
}
