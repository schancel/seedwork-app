import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        sand: "#F6F1E8",
        paper: "#FFFFFF",
        sage: "#E7F0E4",
        ink: "#17241C",
        leaf: "#146C38",
        moss: "#146C38",
        line: "#E4DCCE",
        clay: "#8C4A32",
        gold: "#C4A35A",
      },
      boxShadow: {
        card: "0 12px 40px rgba(23, 36, 28, 0.06)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
