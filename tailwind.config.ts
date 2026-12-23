import type { Config } from "tailwindcss";

/**
 * Christmas palette.
 *   cranberry  deep Christmas red — calls to action, Santa's colour
 *   forest     fir green — night scenes, trust, confirmation
 *   champagne  warm gold — light and trim; `dark` is the only shade for text
 *   ivory      candle-lit cream backgrounds
 *   charcoal   warm near-black text (use /70 or stronger for small text)
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: "#12482F", deep: "#0A2E1E", light: "#1F6B47" },
        ivory: { DEFAULT: "#FDF8EE", warm: "#F6EBD8" },
        cranberry: { DEFAULT: "#A5121F", light: "#C42B36", deep: "#700A15" },
        champagne: { DEFAULT: "#DDAA48", light: "#F4D895", dark: "#80590E" },
        charcoal: { DEFAULT: "#241A18", light: "#3F3230" },
      },
      opacity: { 8: "0.08", 12: "0.12" },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      letterSpacing: { tightish: "-0.01em", wideish: "0.03em", widest2: "0.06em" },
      maxWidth: { site: "1240px" },
      boxShadow: {
        soft: "0 1px 2px rgba(74, 32, 20, 0.05), 0 10px 26px -18px rgba(74, 32, 20, 0.35)",
        lift: "0 2px 6px rgba(74, 32, 20, 0.06), 0 26px 48px -26px rgba(74, 32, 20, 0.45)",
      },
      transitionTimingFunction: { settle: "cubic-bezier(0.2, 0.9, 0.25, 1)" },
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "none" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.3s ease both",
        "fade-up": "fade-up 0.45s cubic-bezier(0.2, 0.9, 0.25, 1) both",
      },
    },
  },
  plugins: [],
};

export default config;
