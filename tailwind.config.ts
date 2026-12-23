import type { Config } from "tailwindcss";

const config: Config = {
  // Dark when the device is dark, unless the guest chose light on the menu;
  // or when they chose dark. The choice is a class on <html> that
  // app/layout.tsx applies before the first paint (lib/theme.ts). With no
  // choice made this behaves exactly like the old 'media' setting.
  darkMode: [
    "variant",
    // Ancestor selectors, written before the element: a condition written
    // after it would land behind pseudo-elements (dark:file:…) and break.
    [
      "@media (prefers-color-scheme: dark) { :root:not(.light):not(.site-light:has(.app)) & }",
      ".dark:not(.site-light:has(.app)) &",
      // The signed-in screens (a page holding .app) are dark on screen unless
      // light was picked with their own button (html.site-light).
      // Printing them follows the device as before. See app/globals.css.
      "@media screen { :root:not(.site-light):has(.app) & }",
    ],
  ],
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Tailwind's own greys, unless a page redefines them (app/globals.css).
        neutral: {
          50: "rgb(var(--neutral-50, 250 250 250) / <alpha-value>)",
          100: "rgb(var(--neutral-100, 245 245 245) / <alpha-value>)",
          200: "rgb(var(--neutral-200, 229 229 229) / <alpha-value>)",
          300: "rgb(var(--neutral-300, 212 212 212) / <alpha-value>)",
          400: "rgb(var(--neutral-400, 163 163 163) / <alpha-value>)",
          500: "rgb(var(--neutral-500, 115 115 115) / <alpha-value>)",
          600: "rgb(var(--neutral-600, 82 82 82) / <alpha-value>)",
          700: "rgb(var(--neutral-700, 64 64 64) / <alpha-value>)",
          800: "rgb(var(--neutral-800, 38 38 38) / <alpha-value>)",
          900: "rgb(var(--neutral-900, 23 23 23) / <alpha-value>)",
          950: "rgb(var(--neutral-950, 10 10 10) / <alpha-value>)",
        },
        brand: {
          50: "#fff7ed",
          100: "#ffedd5",
          200: "#fed7aa",
          300: "#fdba74",
          400: "#fb923c",
          500: "#f97316",
          600: "#ea580c",
          700: "#c2410c",
          800: "#9a3412",
          900: "#7c2d12",
          950: "#431407",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
