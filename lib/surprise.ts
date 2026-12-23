import type { Product } from "@/lib/types";

/**
 * Pick a random gift that can really be ordered. Gifts already shown are
 * skipped until every one has had a turn, and never twice in a row.
 */
export function pickSurprise(
  products: Product[],
  seen: string[],
  random: () => number = Math.random,
): { pick: Product; seen: string[] } | null {
  const eligible = products.filter((p) => p.available && p.published && !p.archivedAt);
  if (eligible.length === 0) return null;
  const last = seen[seen.length - 1];
  let history = seen;
  let pool = eligible.filter((p) => !seen.includes(p.id));
  if (pool.length === 0) {
    history = [];
    pool = eligible.length > 1 ? eligible.filter((p) => p.id !== last) : eligible;
  }
  const pick = pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
  return { pick, seen: [...history, pick.id] };
}
