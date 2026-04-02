/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      keyframes: {
        thoughtPulse: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.3' }
        },
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' }
        }
      },
      animation: {
        thoughtPulse: 'thoughtPulse 1.2s ease-in-out infinite',
        cursorBlink: 'blink 0.8s step-end infinite'
      }
    }
  },
  plugins: []
}
