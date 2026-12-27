/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: '#14171f',
        muted: '#565e6c',
        line: { DEFAULT: '#e4e7ec', strong: '#c3c9d4' },
        surface: '#f5f6f8',
        accent: { DEFAULT: '#2a4bf2', dark: '#1d38c9', soft: '#edf0ff' },
        good: { DEFAULT: '#0a7340', soft: '#e7f6ee' },
        warn: { DEFAULT: '#8a5600', soft: '#fff4dc' },
        bad: { DEFAULT: '#bb2920', soft: '#fdeeec' }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif']
      },
      transitionTimingFunction: {
        settle: 'cubic-bezier(0.2, 0.8, 0.2, 1)'
      },
      animation: {
        rise: 'rise 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) both',
        pop: 'pop 0.3s cubic-bezier(0.2, 0.8, 0.2, 1) both',
        grow: 'grow 0.9s cubic-bezier(0.2, 0.8, 0.2, 1) both'
      },
      keyframes: {
        rise: { from: { opacity: '0', transform: 'translateY(12px)' } },
        pop: { from: { opacity: '0', transform: 'scale(0.6)' } },
        grow: { from: { transform: 'scaleX(0)' } }
      }
    },
  },
  plugins: [],
}
