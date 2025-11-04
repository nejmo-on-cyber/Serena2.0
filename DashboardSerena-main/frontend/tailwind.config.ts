import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  safelist: [
    // Accent color classes for dynamic theming
    // Purple variants
    'bg-purple-50', 'bg-purple-100', 'bg-purple-300', 'bg-purple-400', 'bg-purple-500', 'bg-purple-600', 'bg-purple-700', 'bg-purple-800', 'bg-purple-900',
    'text-purple-300', 'text-purple-400', 'text-purple-500', 'text-purple-600', 'text-purple-700', 'text-purple-800', 'text-purple-900',
    'border-purple-400', 'border-purple-500', 'border-purple-600', 'border-purple-700',
    'from-purple-50', 'focus:ring-purple-500',
    'bg-purple-900/20',
    // Blue variants
    'bg-blue-50', 'bg-blue-100', 'bg-blue-300', 'bg-blue-400', 'bg-blue-500', 'bg-blue-600', 'bg-blue-700', 'bg-blue-800', 'bg-blue-900',
    'text-blue-300', 'text-blue-400', 'text-blue-500', 'text-blue-600', 'text-blue-700', 'text-blue-800', 'text-blue-900',
    'border-blue-400', 'border-blue-500', 'border-blue-600', 'border-blue-700',
    'from-blue-50', 'focus:ring-blue-500',
    'bg-blue-900/20',
    // Indigo variants
    'bg-indigo-50', 'bg-indigo-100', 'bg-indigo-300', 'bg-indigo-400', 'bg-indigo-500', 'bg-indigo-600', 'bg-indigo-700', 'bg-indigo-800', 'bg-indigo-900',
    'text-indigo-300', 'text-indigo-400', 'text-indigo-500', 'text-indigo-600', 'text-indigo-700', 'text-indigo-800', 'text-indigo-900',
    'border-indigo-400', 'border-indigo-500', 'border-indigo-600', 'border-indigo-700',
    'from-indigo-50', 'focus:ring-indigo-500',
    'bg-indigo-900/20',
    // Pink variants
    'bg-pink-50', 'bg-pink-100', 'bg-pink-300', 'bg-pink-400', 'bg-pink-500', 'bg-pink-600', 'bg-pink-700', 'bg-pink-800', 'bg-pink-900',
    'text-pink-300', 'text-pink-400', 'text-pink-500', 'text-pink-600', 'text-pink-700', 'text-pink-800', 'text-pink-900',
    'border-pink-400', 'border-pink-500', 'border-pink-600', 'border-pink-700',
    'from-pink-50', 'focus:ring-pink-500',
    'bg-pink-900/20',
    // Rose variants
    'bg-rose-50', 'bg-rose-100', 'bg-rose-300', 'bg-rose-400', 'bg-rose-500', 'bg-rose-600', 'bg-rose-700', 'bg-rose-800', 'bg-rose-900',
    'text-rose-300', 'text-rose-400', 'text-rose-500', 'text-rose-600', 'text-rose-700', 'text-rose-800', 'text-rose-900',
    'border-rose-400', 'border-rose-500', 'border-rose-600', 'border-rose-700',
    'from-rose-50', 'focus:ring-rose-500',
    'bg-rose-900/20',
    // Green variants
    'bg-green-50', 'bg-green-100', 'bg-green-300', 'bg-green-400', 'bg-green-500', 'bg-green-600', 'bg-green-700', 'bg-green-800', 'bg-green-900',
    'text-green-300', 'text-green-400', 'text-green-500', 'text-green-600', 'text-green-700', 'text-green-800', 'text-green-900',
    'border-green-400', 'border-green-500', 'border-green-600', 'border-green-700',
    'from-green-50', 'focus:ring-green-500',
    'bg-green-900/20',
    // Emerald variants
    'bg-emerald-50', 'bg-emerald-100', 'bg-emerald-300', 'bg-emerald-400', 'bg-emerald-500', 'bg-emerald-600', 'bg-emerald-700', 'bg-emerald-800', 'bg-emerald-900',
    'text-emerald-300', 'text-emerald-400', 'text-emerald-500', 'text-emerald-600', 'text-emerald-700', 'text-emerald-800', 'text-emerald-900',
    'border-emerald-400', 'border-emerald-500', 'border-emerald-600', 'border-emerald-700',
    'from-emerald-50', 'focus:ring-emerald-500',
    'bg-emerald-900/20',
    // Teal variants
    'bg-teal-50', 'bg-teal-100', 'bg-teal-300', 'bg-teal-400', 'bg-teal-500', 'bg-teal-600', 'bg-teal-700', 'bg-teal-800', 'bg-teal-900',
    'text-teal-300', 'text-teal-400', 'text-teal-500', 'text-teal-600', 'text-teal-700', 'text-teal-800', 'text-teal-900',
    'border-teal-400', 'border-teal-500', 'border-teal-600', 'border-teal-700',
    'from-teal-50', 'focus:ring-teal-500',
    'bg-teal-900/20',
    // Cyan variants
    'bg-cyan-50', 'bg-cyan-100', 'bg-cyan-300', 'bg-cyan-400', 'bg-cyan-500', 'bg-cyan-600', 'bg-cyan-700', 'bg-cyan-800', 'bg-cyan-900',
    'text-cyan-300', 'text-cyan-400', 'text-cyan-500', 'text-cyan-600', 'text-cyan-700', 'text-cyan-800', 'text-cyan-900',
    'border-cyan-400', 'border-cyan-500', 'border-cyan-600', 'border-cyan-700',
    'from-cyan-50', 'focus:ring-cyan-500',
    'bg-cyan-900/20',
    // Orange variants
    'bg-orange-50', 'bg-orange-100', 'bg-orange-300', 'bg-orange-400', 'bg-orange-500', 'bg-orange-600', 'bg-orange-700', 'bg-orange-800', 'bg-orange-900',
    'text-orange-300', 'text-orange-400', 'text-orange-500', 'text-orange-600', 'text-orange-700', 'text-orange-800', 'text-orange-900',
    'border-orange-400', 'border-orange-500', 'border-orange-600', 'border-orange-700',
    'from-orange-50', 'focus:ring-orange-500',
    'bg-orange-900/20',
    // Amber variants
    'bg-amber-50', 'bg-amber-100', 'bg-amber-300', 'bg-amber-400', 'bg-amber-500', 'bg-amber-600', 'bg-amber-700', 'bg-amber-800', 'bg-amber-900',
    'text-amber-300', 'text-amber-400', 'text-amber-500', 'text-amber-600', 'text-amber-700', 'text-amber-800', 'text-amber-900',
    'border-amber-400', 'border-amber-500', 'border-amber-600', 'border-amber-700',
    'from-amber-50', 'focus:ring-amber-500',
    'bg-amber-900/20',
    // Red variants
    'bg-red-50', 'bg-red-100', 'bg-red-300', 'bg-red-400', 'bg-red-500', 'bg-red-600', 'bg-red-700', 'bg-red-800', 'bg-red-900',
    'text-red-300', 'text-red-400', 'text-red-500', 'text-red-600', 'text-red-700', 'text-red-800', 'text-red-900',
    'border-red-400', 'border-red-500', 'border-red-600', 'border-red-700',
    'from-red-50', 'focus:ring-red-500',
    'bg-red-900/20',
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        // Serena pastel color palette
        serena: {
          50: "#faf7ff",
          100: "#f3ecff",
          200: "#e9dcff",
          300: "#d8c0ff",
          400: "#c299ff",
          500: "#a855f7", // Main purple
          600: "#9333ea",
          700: "#7c2d12",
          800: "#581c87",
          900: "#3b0764",
        },
        // Soft pastels for cards and accents
        pastel: {
          purple: "#e9dcff",
          pink: "#fce7f3",
          blue: "#dbeafe",
          green: "#d1fae5",
          yellow: "#fef3c7",
          orange: "#fed7aa",
        },
      },
      backgroundImage: {
        "gradient-serena":
          "linear-gradient(135deg, #faf7ff 0%, #ffffff 50%, #fce7f3 100%)",
        "gradient-serena-dark":
          "linear-gradient(135deg, #1f2937 0%, #111827 50%, #0f172a 100%)",
      },
      animation: {
        "fade-in": "fadeIn 0.5s ease-in-out",
        "slide-up": "slideUp 0.3s ease-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
