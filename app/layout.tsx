import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { CartProvider } from "@/components/cart/cart-context";

// Self-hosted (no network dependency at build or runtime). These are the
// Google Fonts "latin" variable subsets, bundled under public/fonts.
const fraunces = localFont({
  src: "../public/fonts/fraunces-latin.woff2",
  variable: "--font-serif",
  display: "swap",
  weight: "300 500",
});

const inter = localFont({
  src: "../public/fonts/inter-latin.woff2",
  variable: "--font-sans",
  display: "swap",
  weight: "400 600",
});

export const metadata: Metadata = {
  title: "Secret Santa — Yeneta Academy",
  description:
    "A premium Christmas gift boutique by Yeneta Academy's Technology Club, in support of the Humanitarian Club's fundraising. The perfect gift, a greater purpose.",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
