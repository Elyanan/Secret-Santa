/**
 * Monetary helpers. All amounts are integer minor units (ETB santim).
 * Never do arithmetic on decimal ETB values directly — convert via these.
 */

const MINOR_PER_MAJOR = 100;

/** Convert a major-unit ETB value (e.g. 249.5) to integer santim (24950). */
export function toMinor(major: number): number {
  return Math.round(major * MINOR_PER_MAJOR);
}

/** Convert integer santim to a major-unit number. */
export function toMajor(minor: number): number {
  return minor / MINOR_PER_MAJOR;
}

/**
 * Format an integer-minor-unit amount as an ETB price string.
 * e.g. 24950 -> "ETB 249.50"
 */
export function formatETB(minor: number, options?: { withDecimals?: boolean }): string {
  const withDecimals = options?.withDecimals ?? true;
  const major = toMajor(minor);
  const formatted = new Intl.NumberFormat("en-ET", {
    minimumFractionDigits: withDecimals ? 2 : 0,
    maximumFractionDigits: withDecimals ? 2 : 0,
  }).format(major);
  return `ETB ${formatted}`;
}

/** Sum line totals for a set of cart items (minor units). */
export function lineTotal(unitPriceMinor: number, quantity: number): number {
  return unitPriceMinor * quantity;
}
