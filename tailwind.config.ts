import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "var(--brand-primary)",
          accent: "var(--brand-accent)",
        },
        surface: {
          dark: "var(--surface-dark)",
          elevated: "var(--surface-elevated)",
        },
        content: {
          light: "var(--text-light)",
          muted: "var(--text-muted)",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      aspectRatio: {
        "hero-mobile": "1080 / 900",
        "banner-wide": "1080 / 608",
      },
    },
  },
  plugins: [],
};

export default config;
