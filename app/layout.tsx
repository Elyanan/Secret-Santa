import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted, no network dependency at build or runtime (both SIL OFL).
const display = localFont({
  src: "../public/fonts/gloock-latin-400-normal.woff2",
  variable: "--font-serif",
  display: "swap",
  weight: "400",
});

const inter = localFont({
  src: "../public/fonts/inter-latin.woff2",
  variable: "--font-sans",
  display: "swap",
  weight: "400 700",
});

const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

const description =
  "Choose a Christmas gift for your Yeneta Academy Secret Santa. Hand-delivered at school, with all profits helping people in need through the Humanitarian Club.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Secret Santa | Yeneta Academy", template: "%s | Secret Santa" },
  description,
  applicationName: "Secret Santa",
  openGraph: {
    type: "website",
    siteName: "Secret Santa, Yeneta Academy",
    title: "Secret Santa | Yeneta Academy",
    description,
    images: [{ url: "/images/scenes/share.jpg", width: 1200, height: 630, alt: "Secret Santa at Yeneta Academy" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#A5121F",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
