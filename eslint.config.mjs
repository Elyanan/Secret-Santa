import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextVitals,
  {
    rules: {
      // Pictures are pre-sized static files; see `images` in next.config.mjs.
      "@next/next/no-img-element": "off",
      // New in eslint-plugin-react-hooks 7. The places it flags restore the
      // saved cart after hydration or reset a dialog as it opens, on purpose.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  globalIgnores([".next/**", ".next-local*/**", "next-env.d.ts"]),
]);
