import { prefersReducedMotion } from "@/lib/hooks";

/**
 * Purely decorative: a copy of the product picture arcs into the cart icon.
 * The cart itself is updated before this is called, so nothing here can delay
 * or lose an item. Every failure path simply skips the flourish.
 */
const MAX_IN_FLIGHT = 4;
let inFlight = 0;

export function flyToCart(source: Element | null | undefined) {
  const target = document.querySelector("[data-cart-target]");
  if (!target) return;
  // With several photos, the one on screen flies.
  const img = source?.querySelector<HTMLImageElement>("[data-current] img") ?? source?.querySelector("img") ?? null;
  if (
    !img ||
    !img.complete ||
    typeof img.animate !== "function" ||
    prefersReducedMotion() ||
    inFlight >= MAX_IN_FLIGHT
  ) {
    catchInCart(target);
    return;
  }

  const from = img.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (!from.width || !to.width) return;

  const size = Math.min(from.width, 150);
  const x0 = from.left + from.width / 2;
  const y0 = Math.min(Math.max(from.top + from.height / 2, 60), window.innerHeight - 60);
  const x1 = to.left + to.width / 2;
  const y1 = to.top + to.height / 2;
  // Control point above both ends gives a tossed, not dragged, feel.
  const cx = (x0 + x1) / 2 + (x1 > x0 ? -60 : 60);
  const cy = Math.min(y0, y1) - 70;

  const ghost = document.createElement("img");
  ghost.src = img.currentSrc || img.src;
  ghost.alt = "";
  ghost.setAttribute("aria-hidden", "true");
  Object.assign(ghost.style, {
    position: "fixed",
    left: "0",
    top: "0",
    width: `${size}px`,
    height: `${size}px`,
    objectFit: "cover",
    borderRadius: "22px",
    border: "3px solid #fff",
    boxShadow: "0 18px 34px -14px rgba(74,32,20,.55)",
    pointerEvents: "none",
    zIndex: "70",
    willChange: "transform, opacity",
  });
  document.body.appendChild(ghost);
  inFlight++;

  const steps = 14;
  const frames: Keyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1 - size / 2;
    const y = u * u * y0 + 2 * u * t * cy + t * t * y1 - size / 2;
    frames.push({
      transform: `translate(${x}px, ${y}px) rotate(${t * 26}deg) scale(${1 - 0.84 * t})`,
      opacity: t > 0.85 ? 1 - (t - 0.85) * 4 : 1,
    });
  }

  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    inFlight--;
    ghost.remove();
    catchInCart(target);
  };
  const animation = ghost.animate(frames, { duration: 720, easing: "cubic-bezier(.4,.1,.6,1)" });
  animation.onfinish = done;
  animation.oncancel = done;
  window.setTimeout(done, 1200);
}

function catchInCart(target: Element) {
  target.classList.remove("cart-catch");
  // Restart the bounce when gifts land in quick succession.
  void (target as HTMLElement).offsetWidth;
  target.classList.add("cart-catch");
}
