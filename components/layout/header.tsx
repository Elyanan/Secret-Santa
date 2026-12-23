"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShoppingBag, X } from "lucide-react";
import { Wordmark } from "./wordmark";
import { useCart } from "@/components/cart/cart-context";
import { Snowflake } from "@/components/festive/decor";
import { useFocusTrap, useMounted, useScrollLock } from "@/lib/hooks";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "Home", href: "/" },
  { label: "Gifts", href: "/#gifts" },
  { label: "Our Cause", href: "/our-cause" },
];

export function Header() {
  const { count, openCart, hydrated } = useCart();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const { mounted, state } = useMounted(menuOpen, 300);
  useScrollLock(menuOpen);
  useFocusTrap(menuOpen, panel, () => setMenuOpen(false));

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <header className={cn("sticky top-0 z-40 bg-ivory transition-shadow duration-300", scrolled && "shadow-lift")}>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-forest focus:px-5 focus:py-3 focus:text-white"
      >
        Skip to content
      </a>
      <div aria-hidden className="candy-stripe h-1.5" />
      <div className="site-container flex h-16 items-center justify-between gap-3 sm:h-[4.75rem]">
        <Wordmark />

        <nav className="hidden items-center gap-2 md:flex" aria-label="Primary">
          {NAV.map((item) => {
            const active = item.href === pathname;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex min-h-11 items-center px-4 font-semibold transition-colors",
                  active ? "text-cranberry" : "text-charcoal/80 hover:text-cranberry",
                )}
              >
                {item.label}
                <span
                  aria-hidden
                  className={cn(
                    "candy-stripe absolute inset-x-4 bottom-1.5 h-1 origin-left rounded-full transition-transform duration-300 ease-settle",
                    active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
                  )}
                />
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={openCart}
            aria-label={hydrated && count > 0 ? `Open cart, ${count} ${count === 1 ? "item" : "items"}` : "Open cart"}
            className="flex h-12 w-12 items-center justify-center rounded-full text-forest-deep transition-colors hover:bg-forest/8 active:bg-forest/12"
          >
            <span data-cart-target className="relative block">
              <ShoppingBag className="h-6 w-6" aria-hidden />
              {hydrated && count > 0 && (
                <span
                  key={count}
                  className="pop absolute -right-2.5 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-cranberry px-1 text-xs font-bold leading-none text-white ring-2 ring-ivory"
                >
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            className="-mr-2 flex h-12 w-12 items-center justify-center rounded-full text-forest-deep transition-colors hover:bg-forest/8 active:bg-forest/12 md:hidden"
          >
            <Menu className="h-6 w-6" aria-hidden />
          </button>
        </div>
      </div>

      {mounted &&
        createPortal(
          <div data-state={state} className="fixed inset-0 z-50 overflow-hidden md:hidden">
            <div className="overlay absolute inset-0 bg-forest-deep/70" onClick={() => setMenuOpen(false)} aria-hidden />
            <div
              ref={panel}
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              tabIndex={-1}
              className="night on-dark panel panel-side absolute right-0 top-0 flex h-[100dvh] w-[84%] max-w-xs flex-col overflow-hidden p-5 text-ivory outline-none"
            >
              <Snowflake className="absolute -bottom-10 -right-10 h-52 w-52 text-white/10" />
              <div className="flex items-center justify-between">
                <Wordmark tone="light" />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>
              <nav className="mt-10 flex flex-col" aria-label="Mobile">
                {NAV.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={item.href === pathname ? "page" : undefined}
                    className="border-b border-white/15 py-4 font-serif text-3xl transition-colors hover:text-champagne-light aria-[current=page]:text-champagne-light"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <p className="mt-auto text-sm text-ivory/85">Technology Club and Humanitarian Club</p>
            </div>
          </div>,
          document.body,
        )}
    </header>
  );
}
