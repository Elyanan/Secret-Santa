"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export function CopyButton({ value, label, className }: { value: string; label: string; className?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed"); // e.g. blocked by the browser: the text is selectable
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2000);
  };

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void copy();
      }}
      aria-label={`Copy ${label}`}
      className={cn(
        "relative z-10 inline-flex min-h-11 min-w-[6.25rem] items-center justify-center gap-1.5 rounded-full border-2 px-4 text-sm font-semibold transition duration-200 active:scale-95",
        state === "copied"
          ? "border-forest-light bg-forest-light text-white"
          : "border-forest/30 bg-white text-forest hover:border-forest",
        className,
      )}
    >
      {state === "copied" ? <Check className="pop h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Select it" : "Copy"}</span>
    </button>
  );
}
