"use client";

import { formatETB } from "@/lib/money";
import { cn } from "@/lib/utils";

/** The optional Christmas wrapping, offered in the cart and at checkout. */
export function GiftWrapOption({
  fee,
  checked,
  onChange,
  compact = false,
}: {
  /** Flat fee per order, minor units. */
  fee: number;
  checked: boolean;
  onChange: (on: boolean) => void;
  compact?: boolean;
}) {
  const price = fee > 0 ? formatETB(fee, { withDecimals: fee % 100 !== 0 }) : "Free";
  return (
    <label
      className={cn(
        "group relative grid cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-x-3 overflow-hidden rounded-2xl border-2 bg-white transition-colors duration-200",
        checked ? "border-cranberry" : "border-champagne/50 hover:border-champagne",
        compact ? "p-3 pl-4" : "p-4 pl-5 sm:gap-x-5 sm:p-5 sm:pl-6",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "candy-stripe absolute inset-y-0 left-0 w-1.5 origin-top transition-transform duration-300 ease-settle",
          checked ? "scale-y-100" : "scale-y-0",
        )}
      />
      <img
        src="/images/scenes/wrap-box-160.webp"
        alt=""
        width={160}
        height={160}
        loading="lazy"
        className={cn(
          "h-14 w-14 transition-transform duration-300 ease-settle",
          checked ? "-rotate-3 scale-105" : "group-hover:-rotate-3",
          !compact && "sm:row-span-2 sm:h-24 sm:w-24",
        )}
      />
      <span
        className={cn(
          "min-w-0 leading-snug",
          compact ? "font-semibold" : "font-serif text-xl text-forest-deep sm:self-end",
        )}
      >
        {compact ? "Add Christmas gift wrapping" : "Make your gift extra special!"}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={`Christmas gift wrapping, ${price}`}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cn(
          "relative h-7 w-12 rounded-full bg-charcoal/40 transition-colors duration-200 after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform after:duration-200 peer-checked:bg-cranberry peer-checked:after:translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-champagne-dark",
          !compact && "sm:row-span-2",
        )}
      />
      <span className={cn("col-span-3 mt-2 text-sm text-charcoal/80", !compact && "sm:col-span-1 sm:mt-1 sm:self-start")}>
        {compact
          ? "Paper, ribbon and a bow for the whole order. "
          : `Add beautiful Christmas gift wrapping for only ${price}. One fee covers the whole order. `}
        <strong className="whitespace-nowrap tabular-nums text-cranberry">+ {price}</strong>
      </span>
    </label>
  );
}
