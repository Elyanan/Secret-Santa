import Link from "next/link";
import { cn } from "@/lib/utils";

/** The academy's official seal beside the shop's name. */
export function Wordmark({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const light = tone === "light";
  return (
    <Link
      href="/"
      className={cn("group inline-flex min-h-11 items-center gap-2.5 leading-none", className)}
    >
      <img
        src="/brand/yeneta-logo.webp"
        alt=""
        width={192}
        height={192}
        className="h-11 w-11 shrink-0 rounded-full transition-transform duration-500 ease-settle group-hover:-rotate-6 sm:h-12 sm:w-12"
      />
      <span>
        <span className={cn("block whitespace-nowrap font-serif text-[1.35rem] sm:text-2xl", light ? "text-white" : "text-cranberry")}>
          Secret Santa
        </span>
        <span className={cn("mt-1 block whitespace-nowrap text-xs sm:text-sm", light ? "text-champagne-light" : "text-forest")}>
          Yeneta Academy
        </span>
      </span>
    </Link>
  );
}
