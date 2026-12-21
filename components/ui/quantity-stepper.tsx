"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  size = "md",
  ariaLabel = "Quantity",
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: "sm" | "md";
  ariaLabel?: string;
}) {
  const dim = size === "sm" ? "h-8 w-8" : "h-10 w-10";
  const text = size === "sm" ? "text-sm w-8" : "text-base w-10";

  return (
    <div
      className="inline-flex items-center rounded-full border border-charcoal/15 bg-white/70"
      role="group"
      aria-label={ariaLabel}
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label="Decrease quantity"
        className={cn(
          "flex items-center justify-center rounded-full text-charcoal transition-colors hover:bg-charcoal/5 disabled:opacity-40",
          dim,
        )}
      >
        <Minus className="h-4 w-4" aria-hidden />
      </button>
      <span
        className={cn("text-center font-medium tabular-nums", text)}
        aria-live="polite"
      >
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label="Increase quantity"
        className={cn(
          "flex items-center justify-center rounded-full text-charcoal transition-colors hover:bg-charcoal/5 disabled:opacity-40",
          dim,
        )}
      >
        <Plus className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
