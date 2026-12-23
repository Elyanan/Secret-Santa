/**
 * Decorative scenery, all original vector work and all hidden from assistive
 * technology. Wrap animated pieces in <Ambient> so they rest off-screen.
 */
import { cn } from "@/lib/utils";

/** Fixed layout (not random) so the server and browser render the same snow. */
const FLAKES = Array.from({ length: 18 }, (_, i) => {
  const r = (n: number) => ((i * 73 + n * 37) % 101) / 101;
  return {
    left: `${((i * 61) % 100) + r(1) * 3}%`,
    size: 3 + Math.round(r(2) * 5),
    duration: 11 + r(3) * 11,
    delay: -r(4) * 22,
    drift: `${Math.round((r(5) - 0.5) * 90)}px`,
    opacity: 0.45 + r(6) * 0.45,
  };
});

export function Snowfall({ count = 14, className }: { count?: number; className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {FLAKES.slice(0, count).map((f, i) => (
        <span
          key={i}
          className={cn("flake", i > 9 && "hidden sm:block")}
          style={
            {
              left: f.left,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--drift": f.drift,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

const SPAN = 120;
const STRANDS = 14;
const BULBS = ["#F4D895", "#E2404B", "#FFF6E0", "#4DB583"];

/** A string of warm bulbs. Only three grouped layers twinkle. */
export function StringLights({ className }: { className?: string }) {
  const wire = Array.from(
    { length: STRANDS },
    (_, i) => `${i === 0 ? "M0 6" : ""} Q${i * SPAN + SPAN / 2} 46 ${(i + 1) * SPAN} 6`,
  ).join(" ");
  const bulbs = Array.from({ length: STRANDS * 4 }, (_, k) => {
    const strand = Math.floor(k / 4);
    const t = 0.14 + (k % 4) * 0.24;
    return {
      x: strand * SPAN + t * SPAN,
      y: 6 * (1 - t) ** 2 + 92 * t * (1 - t) + 6 * t * t,
      color: BULBS[k % BULBS.length],
      group: k % 3,
      tilt: (t - 0.5) * 34,
    };
  });
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${SPAN * STRANDS} 56`}
      preserveAspectRatio="xMidYMin slice"
      className={cn("pointer-events-none absolute inset-x-0 top-0 h-14 w-full", className)}
    >
      <path d={wire} fill="none" stroke="#071F14" strokeWidth="2.5" />
      {["lights-a", "lights-b", "lights-c"].map((name, g) => (
        <g key={name} className={name}>
          {bulbs
            .filter((b) => b.group === g)
            .map((b) => (
              <g key={b.x} transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.tilt.toFixed(1)})`}>
                <circle cy="10" r="13" fill={b.color} opacity="0.14" />
                <rect x="-2.6" y="0" width="5.2" height="5" rx="1" fill="#3F3230" />
                <path d="M0 18.5C-5 15-5.6 9-3.4 5h6.8c2.2 4 1.6 10-3.4 13.5Z" fill={b.color} />
                <path d="M-1.8 7.5c-1 2-.9 4 .1 6" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.2" fill="none" strokeLinecap="round" />
              </g>
            ))}
        </g>
      ))}
    </svg>
  );
}

/** A glass bauble on a thread; sways from the top. */
export function HangingBauble({
  color = "red",
  thread = 90,
  size = 46,
  delay = 0,
  className,
}: {
  color?: "red" | "gold" | "snow";
  thread?: number;
  size?: number;
  delay?: number;
  className?: string;
}) {
  const [light, base, dark] = {
    red: ["#F0777C", "#B5121E", "#5E0710"],
    gold: ["#FFF0C4", "#DDAA48", "#8A5C0C"],
    snow: ["#FFFFFF", "#F1E6D6", "#BBA88F"],
  }[color];
  const id = `bauble-${color}`;
  const h = thread + 60;
  return (
    <svg
      aria-hidden
      viewBox={`0 0 48 ${h}`}
      width={size}
      height={(size * h) / 48}
      className={cn("sway pointer-events-none absolute top-0", className)}
      style={{ animationDelay: `${delay}s` }}
    >
      <defs>
        <radialGradient id={id} cx="0.34" cy="0.28" r="0.85">
          <stop offset="0" stopColor={light} />
          <stop offset="0.45" stopColor={base} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
      </defs>
      <path d={`M24 0V${thread}`} stroke="#F4D895" strokeOpacity="0.7" strokeWidth="1" />
      <rect x="19.5" y={thread} width="9" height="7" rx="1.5" fill="#DDAA48" />
      <circle cx="24" cy={thread + 27} r="21" fill={`url(#${id})`} />
      <path
        d={`M4.6 ${thread + 31}q19.4 9 38.8 0`}
        stroke="#F4D895"
        strokeOpacity="0.8"
        strokeWidth="1.6"
        fill="none"
      />
      <ellipse cx="16.5" cy={thread + 18.5} rx="4.6" ry="3" fill="#fff" opacity="0.75" transform={`rotate(-34 16.5 ${thread + 18.5})`} />
    </svg>
  );
}

/** Layered snowbanks that end a night scene and begin the section below it. */
export function Snowbank({ to = "#FDF8EE", className }: { to?: string; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      className={cn("pointer-events-none absolute inset-x-0 -bottom-px h-14 w-full sm:h-24", className)}
    >
      <path d="M0 62C180 14 330 22 520 58s350 44 540 4 270-40 380-14v72H0Z" fill="#fff" opacity="0.35" />
      <path d="M0 88C220 40 400 58 640 82s420 6 560-16 190-8 240 6v48H0Z" fill={to} />
    </svg>
  );
}

/** One fir; `i` varies height so a row reads as a wood, not a stamp. */
function Fir({ x, h, fill }: { x: number; h: number; fill: string }) {
  const w = h * 0.5;
  const tier = (top: number, bottom: number, k: number) =>
    `M${x} ${220 - h * top}L${x + (w * k) / 2} ${220 - h * bottom}Q${x} ${220 - h * bottom + 9} ${x - (w * k) / 2} ${220 - h * bottom}Z`;
  return (
    <path
      fill={fill}
      d={`${tier(1, 0.62, 0.52)}${tier(0.8, 0.34, 0.78)}${tier(0.55, 0.06, 1)}M${x - 4} 220V${220 - h * 0.1}h8V220Z`}
    />
  );
}

const NEAR = [40, 150, 208, 330, 455, 520, 690, 760, 905, 1010, 1075, 1210, 1318, 1392];
const FAR = [0, 92, 262, 390, 585, 640, 835, 960, 1140, 1262, 1440];

/** Moonlit fir wood standing in snow: the top edge of the footer. */
export function FirWood({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 220"
      preserveAspectRatio="xMidYMax slice"
      className={cn("pointer-events-none block h-32 w-full sm:h-48", className)}
    >
      {FAR.map((x, i) => (
        <Fir key={x} x={x} h={118 + ((i * 47) % 62)} fill="#B9CFBF" />
      ))}
      {NEAR.map((x, i) => (
        <Fir key={x} x={x} h={92 + ((i * 53) % 84)} fill="#1F6B47" />
      ))}
      <path d="M0 200q200-34 420-12t460-2 560 6v28H0Z" fill="#0A2E1E" />
    </svg>
  );
}

export function Snowflake({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={cn("pointer-events-none", className)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      {[0, 60, 120].map((a) => (
        <path key={a} transform={`rotate(${a} 24 24)`} d="M24 3v42M24 11l-5-5M24 11l5-5M24 18l-6-6M24 18l6-6M24 37l-5 5M24 37l5 5M24 30l-6 6M24 30l6 6" />
      ))}
    </svg>
  );
}

/** A quiet scatter of stars and flakes for cream sections. */
export function FestivePaper({ className }: { className?: string }) {
  return (
    <svg aria-hidden className={cn("pointer-events-none absolute inset-0 h-full w-full text-champagne/25", className)}>
      <defs>
        <pattern id="festive-paper" width="220" height="220" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <path d="M40 30v20M31.3 35l17.4 10M31.3 45l17.4-10" />
            <path d="M160 140v24M149.6 146l20.8 12M149.6 158l20.8-12" />
          </g>
          <g fill="currentColor">
            <path d="m140 42 2.4 6.6L149 51l-6.6 2.4L140 60l-2.4-6.6L131 51l6.6-2.4Z" />
            <path d="m62 150 2 5.4 5.4 2-5.4 2-2 5.4-2-5.4-5.4-2 5.4-2Z" />
            <circle cx="96" cy="100" r="2" />
            <circle cx="196" cy="86" r="2" />
            <circle cx="22" cy="104" r="1.6" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#festive-paper)" />
    </svg>
  );
}

/** Festive loader: a turning star. */
export function StarLoader({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={cn("spin-star h-4 w-4", className)} fill="currentColor">
      <path d="m12 1.8 2.6 6.6 7.1.5-5.5 4.5 1.8 6.9-6-3.8-6 3.8 1.8-6.9L2.3 8.9l7.1-.5Z" />
    </svg>
  );
}
