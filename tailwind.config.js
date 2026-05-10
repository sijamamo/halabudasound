/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Inter", "Manrope", "system-ui", "sans-serif"],
        sans: ["Inter", "Manrope", "system-ui", "sans-serif"]
      },
      colors: {
        abyss: "#050505",
        neon: "#a855f7",
        acid: "#d946ef",
        void: "#000000"
      },
      boxShadow: {
        neon: "0 0 38px rgba(168, 85, 247, 0.42)",
        "neon-strong": "0 0 70px rgba(217, 70, 239, 0.55)"
      },
      backgroundImage: {
        "radial-purple":
          "radial-gradient(circle at 50% 0%, rgba(168,85,247,0.28), transparent 38%)"
      }
    }
  },
  plugins: []
};
