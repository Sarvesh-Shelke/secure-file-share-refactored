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
        surface: {
          DEFAULT: "#0f1115",
          raised: "#161a21",
          overlay: "#1c212b",
        },
        border: {
          DEFAULT: "#2a303c",
          subtle: "#232830",
        },
        ink: {
          DEFAULT: "#e8eaed",
          muted: "#9aa0a6",
          faint: "#6b7280",
        },
        accent: {
          DEFAULT: "#3d8b7a",
          hover: "#347a6b",
          muted: "#2a5f54",
        },
        danger: {
          DEFAULT: "#c45c5c",
          hover: "#b04f4f",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      maxWidth: {
        content: "42rem",
      },
    },
  },
  plugins: [],
};

export default config;
