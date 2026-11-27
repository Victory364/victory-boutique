/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        boutique: {
          50: '#fbf8f5',
          100: '#f5efe8',
          200: '#ebded0',
          300: '#dcbeac',
          400: '#c59b7e',
          500: '#b87d5c',
          600: '#a36449',
          700: '#844d3a',
          800: '#6d4033',
          900: '#5c362d',
          gold: '#cda250',
          dark: '#141416'
        }
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
