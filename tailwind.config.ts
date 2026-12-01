import type { Config } from "tailwindcss";

const duskNeutrals = {
  50: "#F8F2E8",
  100: "#F3E9D7",
  200: "#E3D4B8",
  300: "#D9C9A8",
  400: "#AEB3E0",
  500: "#8589B2",
  600: "#6A6FC4",
  700: "#33377A",
  800: "#23265E",
  900: "#1E2150",
  950: "#12143A",
};

const duskIndigo = {
  50: "#F1F0FB",
  100: "#E4E3F6",
  200: "#C6C5E9",
  300: "#9D9FD9",
  400: "#7E82D0",
  500: "#6A6FC4",
  600: "#5359A9",
  700: "#33377A",
  800: "#2A2E6B",
  900: "#23265E",
  950: "#1E2150",
};

const duskAmber = {
  50: "#FFF6E7",
  100: "#FCE7C4",
  200: "#F8D18A",
  300: "#F5BC5E",
  400: "#F2A33A",
  500: "#E9932C",
  600: "#CC7724",
  700: "#9A4F1F",
  800: "#743A1B",
  900: "#4F291B",
  950: "#301B14",
};

export default {
  darkMode: ["class"],
  content: ["./frontend/index.html", "./frontend/src/**/*.{js,jsx,ts,tsx}", "./backend/shared/**/*.{ts,tsx}"],
  theme: {
    extend: {
      borderRadius: {
        lg: ".5625rem", /* 9px */
        md: ".375rem", /* 6px */
        sm: ".1875rem", /* 3px */
      },
      colors: {
        // Keep the existing utility class names, but use the shared dusk palette.
        slate: duskNeutrals,
        gray: duskNeutrals,
        zinc: duskNeutrals,
        stone: duskNeutrals,
        teal: duskAmber,
        orange: duskAmber,
        yellow: duskAmber,
        rose: duskAmber,
        blue: duskIndigo,
        cyan: duskIndigo,
        sky: duskIndigo,
        indigo: duskIndigo,
        violet: duskIndigo,
        purple: duskIndigo,
        pink: duskIndigo,
        fuchsia: duskIndigo,
        white: "#F3E9D7",
        black: "#12143A",
        // Flat / base colors (regular buttons)
        background: "hsl(var(--background) / <alpha-value>)",
        foreground: "hsl(var(--foreground) / <alpha-value>)",
        border: "hsl(var(--border) / <alpha-value>)",
        input: "hsl(var(--input) / <alpha-value>)",
        card: {
          DEFAULT: "hsl(var(--card) / <alpha-value>)",
          foreground: "hsl(var(--card-foreground) / <alpha-value>)",
          border: "hsl(var(--card-border) / <alpha-value>)",
        },
        popover: {
          DEFAULT: "hsl(var(--popover) / <alpha-value>)",
          foreground: "hsl(var(--popover-foreground) / <alpha-value>)",
          border: "hsl(var(--popover-border) / <alpha-value>)",
        },
        primary: {
          DEFAULT: "hsl(var(--primary) / <alpha-value>)",
          foreground: "hsl(var(--primary-foreground) / <alpha-value>)",
          border: "var(--primary-border)",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary) / <alpha-value>)",
          foreground: "hsl(var(--secondary-foreground) / <alpha-value>)",
          border: "var(--secondary-border)",
        },
        muted: {
          DEFAULT: "hsl(var(--muted) / <alpha-value>)",
          foreground: "hsl(var(--muted-foreground) / <alpha-value>)",
          border: "var(--muted-border)",
        },
        accent: {
          DEFAULT: "hsl(var(--accent) / <alpha-value>)",
          foreground: "hsl(var(--accent-foreground) / <alpha-value>)",
          border: "var(--accent-border)",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive) / <alpha-value>)",
          foreground: "hsl(var(--destructive-foreground) / <alpha-value>)",
          border: "var(--destructive-border)",
        },
        ring: "hsl(var(--ring) / <alpha-value>)",
        chart: {
          "1": "hsl(var(--chart-1) / <alpha-value>)",
          "2": "hsl(var(--chart-2) / <alpha-value>)",
          "3": "hsl(var(--chart-3) / <alpha-value>)",
          "4": "hsl(var(--chart-4) / <alpha-value>)",
          "5": "hsl(var(--chart-5) / <alpha-value>)",
        },
        sidebar: {
          ring: "hsl(var(--sidebar-ring) / <alpha-value>)",
          DEFAULT: "hsl(var(--sidebar) / <alpha-value>)",
          foreground: "hsl(var(--sidebar-foreground) / <alpha-value>)",
          border: "hsl(var(--sidebar-border) / <alpha-value>)",
        },
        "sidebar-primary": {
          DEFAULT: "hsl(var(--sidebar-primary) / <alpha-value>)",
          foreground: "hsl(var(--sidebar-primary-foreground) / <alpha-value>)",
          border: "var(--sidebar-primary-border)",
        },
        "sidebar-accent": {
          DEFAULT: "hsl(var(--sidebar-accent) / <alpha-value>)",
          foreground: "hsl(var(--sidebar-accent-foreground) / <alpha-value>)",
          border: "var(--sidebar-accent-border)"
        },
        status: {
          online: "rgb(1, 161, 54)",
          away: "rgb(245 158 11)",
          busy: "rgb(255, 0, 0)",
          offline: "rgb(147, 147, 147)",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        serif: ["var(--font-serif)"],
        mono: ["var(--font-mono)"],
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate"), require("@tailwindcss/typography")],
} satisfies Config;
