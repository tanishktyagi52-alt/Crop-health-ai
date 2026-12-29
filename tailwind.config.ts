import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        field: {
          50: "#effcf4",
          100: "#dbf7e6",
          500: "#18a66a",
          600: "#148757",
          700: "#126d49",
          900: "#123f31",
        },
      },
      boxShadow: {
        card: "0 12px 35px rgba(24, 48, 37, 0.07)",
      },
    },
  },
  plugins: [],
};

export default config;
