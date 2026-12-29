import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        emerald: {
          tnm: '#005522',
          deep: '#003B1B',
          mint: '#E8F4E9',
        },
        gold: {
          royal: '#D6A326',
          light: '#F4D77A',
        },
        ivory: '#FFFDF5',
        surface: '#F7F8F4',
        ink: {
          primary: '#18251D',
          secondary: '#68756C',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-playfair)', 'Georgia', 'serif'],
        urdu: ['"Noto Nastaliq Urdu"', 'serif'],
      },
    },
  },
  plugins: [],
};

export default config;
