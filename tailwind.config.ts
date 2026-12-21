import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: "#173D2D",
          deep: "#102a20",
          light: "#255943",
        },
        ivory: {
          DEFAULT: "#FAF7F0",
          warm: "#F3EDE1",
        },
        cranberry: {
          DEFAULT: "#9E3039",
          light: "#B64A52",
        },
        champagne: {
          DEFAULT: "#C5A46D",
          light: "#D8BE92",
          dark: "#A98A52",
        },
        charcoal: {
          DEFAULT: "#202521",
          light: "#3A413B",
        },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      letterSpacing: {
        tightish: "-0.015em",
        wideish: "0.08em",
        widest2: "0.22em",
      },
      maxWidth: {
        site: "1280px",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(32, 37, 33, 0.04), 0 8px 24px -16px rgba(32, 37, 33, 0.18)",
        lift: "0 2px 4px rgba(32, 37, 33, 0.05), 0 18px 40px -22px rgba(32, 37, 33, 0.28)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.98)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.4s ease forwards",
        "fade-up": "fade-up 0.5s ease forwards",
        "scale-in": "scale-in 0.25s ease forwards",
      },
    },
  },
  plugins: [],
};

export default config;
