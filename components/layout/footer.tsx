import Link from "next/link";
import { Wordmark } from "./wordmark";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 border-t border-ivory/10 bg-forest-deep text-ivory">
      <div className="site-container py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Wordmark tone="light" />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-ivory/60">
              A seasonal gift boutique run by students, for students — with all
              profits supporting the Humanitarian Club&apos;s Christmas
              fundraising.
            </p>
            <p className="mt-5 text-xs uppercase tracking-widest2 text-champagne">
              Technology Club × Humanitarian Club
            </p>
          </div>

          <nav aria-label="Footer navigation">
            <h3 className="mb-4 text-xs uppercase tracking-widest2 text-ivory/50">
              Explore
            </h3>
            <ul className="space-y-3 text-sm text-ivory/75">
              <li>
                <Link href="/" className="hover:text-champagne">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/#gifts" className="hover:text-champagne">
                  Shop Gifts
                </Link>
              </li>
              <li>
                <Link href="/#cause" className="hover:text-champagne">
                  Our Cause
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-champagne">
                  Checkout
                </Link>
              </li>
            </ul>
          </nav>

          <div>
            <h3 className="mb-4 text-xs uppercase tracking-widest2 text-ivory/50">
              Ordering &amp; Payment
            </h3>
            <ul className="space-y-3 text-sm text-ivory/75">
              <li>Guest checkout — no account needed</li>
              <li>Pay via Telebirr or CBE transfer</li>
              <li>Upload your payment receipt at checkout</li>
              <li>Hand-delivered within the school — no shipping fees</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-ivory/10 pt-6 text-xs text-ivory/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Secret Santa · Yeneta Academy. For students, by students.</p>
          <p>Gifts delivered after payment verification.</p>
        </div>
      </div>
    </footer>
  );
}
