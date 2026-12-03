import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#F4EFE4",
        paper: "#FFFBF4",
        ink: "#1A2E24",
        moss: "#1E6B45",
        leaf: "#3E8F62",
        sprout: "#7DAB6E",
        clay: "#B8613A",
        gold: "#C4A35A",
        line: "#E4D9C6",
      },
      fontFamily: {
        serif: ["Iowan Old Style", "Palatino Linotype", "Palatino", "Georgia", "serif"],
        sans: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        card: "0 10px 30px rgba(26, 46, 36, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
