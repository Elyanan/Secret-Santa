import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Text-based brand identity for Secret Santa. Intentionally typographic —
 * no invented logo. The small line identifies the organising school without
 * implying an official Yeneta Academy emblem.
 */
export function Wordmark({
  className,
  showAcademy = true,
  tone = "dark",
}: {
  className?: string;
  showAcademy?: boolean;
  tone?: "dark" | "light";
}) {
  const primary = tone === "light" ? "text-ivory" : "text-forest-deep";
  const secondary = tone === "light" ? "text-ivory/60" : "text-charcoal/50";

  return (
    <Link
      href="/"
      className={cn("group inline-flex flex-col leading-none", className)}
      aria-label="Secret Santa — Yeneta Academy, home"
    >
      <span className="flex items-baseline gap-1.5">
        <span
          className={cn(
            "font-serif text-xl font-light tracking-tightish sm:text-2xl",
            primary,
          )}
        >
          Secret Santa
        </span>
        <span
          aria-hidden
          className="h-1.5 w-1.5 translate-y-[-1px] rounded-full bg-cranberry"
        />
      </span>
      {showAcademy && (
        <span
          className={cn(
            "mt-1 text-[0.6rem] uppercase tracking-widest2",
            secondary,
          )}
        >
          Yeneta Academy
        </span>
      )}
    </Link>
  );
}
