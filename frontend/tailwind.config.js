/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        charcoal: {
          DEFAULT: '#1F1F1F',
          dark: '#141414',
          light: '#2E2E2E'
        },
        gold: {
          DEFAULT: '#B89B5E',
          light: '#CBB279',
          dark: '#9A7F43',
          muted: '#D8C6A5'
        },
        ivory: {
          DEFAULT: '#F7F3ED',
          warm: '#FAF7F2'
        },
        beige: {
          DEFAULT: '#EFE9DF',
          light: '#F4EFE6',
          dark: '#E0D7C9'
        },
        luxuryBorder: '#E5DED3',
        mainText: '#242424',
        subText: '#77716A'
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'luxury': '0 4px 20px -2px rgba(31, 31, 31, 0.05)',
        'luxury-hover': '0 10px 30px -4px rgba(31, 31, 31, 0.08)',
      }
    },
  },
  plugins: [],
}
