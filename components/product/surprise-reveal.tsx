/**
 * A gift lid lifts off the picture with a puff of stars (under a second).
 * Visual only: the product underneath is there, and readable, from the start.
 */
const STARS = [
  ["-120px", "-90px", "-60deg", "#F4D895"],
  ["110px", "-110px", "80deg", "#E2404B"],
  ["-60px", "-150px", "40deg", "#fff"],
  ["70px", "-160px", "-30deg", "#F4D895"],
  ["150px", "-30px", "120deg", "#fff"],
  ["-150px", "-20px", "-110deg", "#4DB583"],
] as const;

export function SurpriseReveal() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
      <div className="surprise-wrap absolute inset-0 bg-cranberry">
        <span className="absolute inset-y-0 left-1/2 w-12 -translate-x-1/2 bg-champagne" />
        <span className="absolute inset-x-0 top-1/2 h-12 -translate-y-1/2 bg-champagne" />
      </div>
      {STARS.map(([x, y, r, color], i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          fill={color}
          className="burst absolute left-1/2 top-1/2 h-8 w-8"
          style={{ "--x": x, "--y": y, "--r": r, animation: "burst 0.9s ease-out 0.25s both" } as React.CSSProperties}
        >
          <path d="m12 1.8 2.6 6.6 7.1.5-5.5 4.5 1.8 6.9-6-3.8-6 3.8 1.8-6.9L2.3 8.9l7.1-.5Z" />
        </svg>
      ))}
    </div>
  );
}
