/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#0d7a55', light: '#e6f5f0', dark: '#0a5e41' },
      },
    },
  },
  plugins: [],
}

