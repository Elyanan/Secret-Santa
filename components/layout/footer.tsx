import Link from "next/link";
import { FirWood, Snowfall } from "@/components/festive/decor";
import { Ambient } from "@/components/festive/motion";
import { Wordmark } from "./wordmark";

const LINKS = [
  ["Home", "/"],
  ["Gifts", "/#gifts"],
  ["Our Cause", "/our-cause"],
  ["Checkout", "/checkout"],
] as const;

export function Footer() {
  return (
    <Ambient className="relative mt-16 sm:mt-24">
      <div className="relative">
        <FirWood />
      </div>
      <footer className="on-dark relative -mt-px overflow-hidden bg-forest-deep text-ivory">
        <Snowfall count={8} />
        <div className="site-container relative pb-10 pt-6">
          <div className="grid gap-10 md:grid-cols-[1.4fr_0.8fr_1.2fr]">
            <div>
              <Wordmark tone="light" />
              <p className="mt-5 max-w-sm leading-relaxed text-ivory/85">
                A Christmas gift shop run by students, for students. All profits support the
                Humanitarian Club’s Christmas fundraising.
              </p>
            </div>
            <nav aria-label="Footer">
              <h2 className="font-serif text-xl text-champagne-light">Explore</h2>
              <ul className="mt-2">
                {LINKS.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-champagne-light hover:underline">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div>
              <h2 className="font-serif text-xl text-champagne-light">Ordering and payment</h2>
              <ul className="mt-4 space-y-3 text-ivory/85">
                <li>No account needed</li>
                <li>Pay by Telebirr or CBE transfer</li>
                <li>Upload your payment receipt at checkout</li>
                <li>Hand-delivered within the school, no shipping fees</li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col gap-2 border-t border-white/15 pt-6 text-sm text-ivory/85 sm:flex-row sm:justify-between">
            <p>© 2026 Secret Santa, Yeneta Academy</p>
            <p>By the Technology Club with the Humanitarian Club</p>
          </div>
        </div>
      </footer>
    </Ambient>
  );
}
