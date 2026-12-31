/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Cinzel"', '"Cormorant Garamond"', 'Georgia', 'serif'],
        romantic: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        midnight: '#040611',
        champagne: '#f7e6c4',
        rosegold: '#f4a4b8',
      },
    },
  },
  plugins: [],
};
