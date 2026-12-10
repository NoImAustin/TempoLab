import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0A0B0D",
        surface: "#0F1114",
        raised: "#14171C",
        panel: "#181C22",
        line: "#232830",
        cream: "#F2EFE7",
        muted: "#B6BFC9",
        gold: {
          DEFAULT: "#C9A45C",
          bright: "#E4C57F",
          dim: "#8A6D3B",
        },
        positive: "#7DBA93",
        negative: "#D27C7C",
        info: "#88A8D0",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 20px 50px -25px rgba(0, 0, 0, 0.8)",
        gold: "0 0 0 1px rgba(201, 164, 92, 0.28), 0 12px 40px -20px rgba(201, 164, 92, 0.35)",
      },
      backgroundImage: {
        "hero-glow":
          "radial-gradient(ellipse 70% 55% at 50% 0%, rgba(201, 164, 92, 0.12), transparent 65%)",
        "grid-faint":
          "linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.45" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s cubic-bezier(0.2, 0.7, 0.3, 1) both",
        "fade-in": "fade-in 0.4s ease both",
        "pulse-soft": "pulseSoft 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
