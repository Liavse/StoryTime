/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        heebo: ['Heebo', 'Arial', 'sans-serif'],
        fredoka: ['Fredoka One', 'cursive'],
      },
      colors: {
        magic: {
          purple: '#a78bfa',
          gold: '#f59e0b',
          bg: '#0d0a1e',
          surface: '#1a1535',
        },
      },
    },
  },
  plugins: [],
};
