import { cn } from "@/lib/utils";

type Tone =
  | "neutral"
  | "forest"
  | "champagne"
  | "cranberry"
  | "success"
  | "warning"
  | "muted";

const tones: Record<Tone, string> = {
  neutral: "bg-charcoal/8 text-charcoal",
  forest: "bg-forest/10 text-forest",
  champagne: "bg-champagne/20 text-champagne-dark",
  cranberry: "bg-cranberry/10 text-cranberry",
  success: "bg-emerald-600/12 text-emerald-800",
  warning: "bg-amber-500/15 text-amber-800",
  muted: "bg-charcoal/5 text-charcoal/75",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
