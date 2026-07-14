/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Modern Premium Pastel Palette
        pastel: {
          blue: {
            light: '#F0F7FF',
            DEFAULT: '#D0E7FF',
            dark: '#85C1E9',
          },
          green: {
            light: '#F3FCF5',
            DEFAULT: '#D1F2D9',
            dark: '#82E0AA',
          },
          red: {
            light: '#FFF6F6',
            DEFAULT: '#FFD6D6',
            dark: '#F1948A',
          },
          purple: {
            light: '#FAF6FF',
            DEFAULT: '#EAD6FF',
            dark: '#BB8FCE',
          },
          yellow: {
            light: '#FFFEF2',
            DEFAULT: '#FFF2CC',
            dark: '#F7DC6F',
          },
          pink: {
            light: '#FFF2F6',
            DEFAULT: '#FFD6E7',
            dark: '#F5B041', // warm gold accent
          },
          orange: {
            light: '#FFF8F2',
            DEFAULT: '#FFE6CC',
            dark: '#F5B041',
          },
          gray: {
            light: '#FAFBFC',
            DEFAULT: '#EAEDED',
            dark: '#BDC3C7',
          },
          slate: {
            light: '#F8F9FA',
            DEFAULT: '#E5E7E9',
            dark: '#979A9A',
          }
        }
      }
    },
  },
  plugins: [],
}
