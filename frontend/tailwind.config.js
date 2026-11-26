/** @type {import('tailwindcss').Config} */
// Palette inspired by the green + gold of Egypt's national banking identity.
const nbe = {
  50: '#f1f8f2', 100: '#dcefdf', 200: '#b9dfbf', 300: '#8bc795', 400: '#4fa35c',
  500: '#0f7511', 600: '#0c640f', 700: '#0a520d', 800: '#08410b', 900: '#06300a',
}
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        nbe,
        emerald: nbe, // every "ok / online / delivered" green now uses the bank green
        gold: { 300: '#fbd95c', 400: '#f9c60e', 500: '#e0b000', 600: '#b48a00' },
      },
    },
  },
  plugins: [],
}
