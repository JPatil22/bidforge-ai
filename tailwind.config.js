/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        apple: {
          bg: '#000000',
          surface: '#0a0a0c',
          card: '#141416',
          cardHover: '#1c1c1f',
          border: 'rgba(255, 255, 255, 0.08)',
          borderHover: 'rgba(255, 255, 255, 0.16)',
          blue: '#2997ff',
          blueHover: '#147ce5',
          indigo: '#5e5ce6',
          purple: '#bf5af2',
          emerald: '#30d158',
          amber: '#ffd60a',
          rose: '#ff453a',
          textPrimary: '#f5f5f7',
          textSecondary: '#a1a1a6',
          textTertiary: '#6e6e73',
          textQuaternary: '#48484a',
        }
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"SF Pro Text"',
          '"Plus Jakarta Sans"',
          'system-ui',
          'sans-serif'
        ],
        mono: [
          '"SF Mono"',
          'ui-monospace',
          '"JetBrains Mono"',
          'Menlo',
          'Monaco',
          'monospace'
        ]
      },
      boxShadow: {
        'apple-card': '0 0 0 1px rgba(255, 255, 255, 0.06), 0 20px 40px -15px rgba(0, 0, 0, 0.7)',
        'apple-glow': '0 0 50px -10px rgba(41, 151, 255, 0.15)',
        'apple-button': '0 1px 2px rgba(0, 0, 0, 0.3), inset 0 1px 1px rgba(255, 255, 255, 0.15)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slide-down': 'slideDown 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translate(-50%, -16px) scale(0.96)' },
          '100%': { opacity: '1', transform: 'translate(-50%, 0) scale(1)' },
        }
      }
    },
  },
  plugins: [],
}
