import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        neon: {
          blue: "#00d4ff",
          purple: "#7c3aed",
          pink: "#ec4899",
          green: "#10b981",
          cyan: "#06b6d4",
          indigo: "#6366f1",
        },
        dark: {
          bg: "#07070d",
          card: "#0f0f1a",
          border: "#1a1a2e",
          text: "#e2e8f0",
          muted: "#64748b",
          surface: "#12121f",
        },
        light: {
          bg: "#f8fafc",
          card: "#ffffff",
          border: "#e2e8f0",
          text: "#0f172a",
          muted: "#64748b",
          surface: "#f1f5f9",
        },
      },
      boxShadow: {
        "neon-blue": "0 0 10px rgba(0, 212, 255, 0.3), 0 0 40px rgba(0, 212, 255, 0.1)",
        "neon-purple": "0 0 10px rgba(124, 58, 237, 0.3), 0 0 40px rgba(124, 58, 237, 0.1)",
        "neon-pink": "0 0 10px rgba(236, 72, 153, 0.3), 0 0 40px rgba(236, 72, 153, 0.1)",
        "neon-green": "0 0 10px rgba(16, 185, 129, 0.3), 0 0 40px rgba(16, 185, 129, 0.1)",
        "neon-indigo": "0 0 10px rgba(99, 102, 241, 0.3), 0 0 40px rgba(99, 102, 241, 0.1)",
        glass: "0 8px 32px rgba(0, 0, 0, 0.4)",
        "glass-light": "0 8px 32px rgba(0, 0, 0, 0.08)",
      },
      backdropBlur: {
        glass: "16px",
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "float-delayed": "float 6s ease-in-out 2s infinite",
        "pulse-glow": "pulseGlow 3s ease-in-out infinite",
        "fade-in": "fadeIn 0.8s ease-out forwards",
        "fade-in-up": "fadeInUp 0.6s ease-out forwards",
        "slide-up": "slideUp 0.4s ease-out forwards",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-20px)" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "0.4", transform: "scale(1)" },
          "50%": { opacity: "0.8", transform: "scale(1.05)" },
        },
        fadeIn: {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        fadeInUp: {
          from: { opacity: "0", transform: "translateY(20px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        slideUp: {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
