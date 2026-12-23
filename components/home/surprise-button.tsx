"use client";

import { useEffect, useState } from "react";
import { WandSparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Floating "Surprise Me". Present only while the shop section is on screen,
 * and out of the way whenever a dialog, the cart or the menu is open.
 */
export function SurpriseButton({ onClick, hidden }: { onClick: () => void; hidden: boolean }) {
  const [inShop, setInShop] = useState(false);

  useEffect(() => {
    const shop = document.getElementById("gifts");
    if (!shop || typeof IntersectionObserver === "undefined") return;
    // "In the shop" = the section covers the middle of the screen.
    const io = new IntersectionObserver(([e]) => setInShop(e.isIntersecting), {
      rootMargin: "-45% 0px -45% 0px",
    });
    io.observe(shop);
    return () => io.disconnect();
  }, []);

  const visible = inShop && !hidden;

  // On phones the label folds away after a moment, so the button never rests
  // on top of a card's add button. It returns with each visit to the shop.
  const [folded, setFolded] = useState(false);
  useEffect(() => {
    setFolded(false);
    if (!inShop) return;
    const t = window.setTimeout(() => setFolded(true), 5000);
    return () => window.clearTimeout(t);
  }, [inShop]);

  return (
    <button
      type="button"
      onClick={onClick}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      aria-label="Surprise Me: show a random gift"
      className={cn(
        "group fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-30 flex min-h-[3.25rem] items-center rounded-full border-2 border-champagne bg-forest p-1.5 font-semibold text-white shadow-lift transition duration-300 ease-settle hover:bg-forest-light active:scale-95 sm:bottom-6 sm:left-6",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-24 opacity-0",
      )}
    >
      <span
        data-idle={!visible}
        className="wiggle flex h-10 w-10 items-center justify-center rounded-full bg-champagne text-forest-deep"
      >
        <WandSparkles className="h-5 w-5" aria-hidden />
      </span>
      <span
        className={cn(
          "overflow-hidden whitespace-nowrap transition-[max-width,padding] duration-300 ease-settle sm:max-w-[9rem] sm:px-3",
          folded ? "max-w-0 px-0" : "max-w-[9rem] px-3",
        )}
      >
        Surprise Me
      </span>
    </button>
  );
}
