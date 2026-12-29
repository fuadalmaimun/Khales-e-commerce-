import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        deep: "#065f2e",
        leaf: "#0a7a3d",
        mint: "#e7f4ec",
        cream: "#fffaf0",
        mustard: "#f5b301",
      },
      fontFamily: {
        sans: ["'Hind Siliguri'", "'Noto Sans Bengali'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
