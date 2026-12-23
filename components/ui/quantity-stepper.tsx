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
  const dim = size === "sm" ? "h-10 w-10" : "h-11 w-11";
  const button =
    "flex items-center justify-center rounded-full text-forest transition hover:bg-forest/8 active:scale-90 disabled:opacity-40";

  return (
    <div
      className="inline-flex items-center rounded-full border border-charcoal/20 bg-white"
      role="group"
      aria-label={ariaLabel}
    >
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="Decrease quantity" className={cn(button, dim)}>
        <Minus className="h-4 w-4" aria-hidden />
      </button>
      <span className="w-7 text-center text-base font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="Increase quantity" className={cn(button, dim)}>
        <Plus className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
