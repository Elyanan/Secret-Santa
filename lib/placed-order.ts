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
