/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        darkBg: '#090a0f',
        glassBg: 'rgba(17, 24, 39, 0.7)',
        glassBorder: 'rgba(255, 255, 255, 0.08)',
        neonGreen: '#10b981',
        neonYellow: '#f59e0b',
        neonRed: '#ef4444',
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
