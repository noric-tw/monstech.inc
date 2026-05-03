import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        monster: {
          blue: "#1F63D8",
          cyan: "#49D6E5",
          ink: "#0B1020",
          navy: "#121A2B",
          mist: "#F4F7FB",
          steel: "#9AA6BC",
          orange: "#FF8A3D",
        },
      },
      boxShadow: {
        signal: "0 0 0 1px rgba(73,214,229,0.16), 0 22px 80px rgba(3,7,18,0.58)",
      },
      backgroundImage: {
        "signal-grid":
          "linear-gradient(rgba(154,166,188,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(154,166,188,0.08) 1px, transparent 1px)",
      },
      animation: {
        "pulse-slow": "pulse 4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
