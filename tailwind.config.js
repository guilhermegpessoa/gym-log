/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Dark theme with a lime accent
        app: '#0b0d0c', // page background
        surface: {
          DEFAULT: '#151917', // cards
          2: '#1d2320', // inputs, raised elements
        },
        line: '#2a322e', // borders and dividers
        ink: '#f1f5f2', // primary text
        muted: '#a3aea8', // secondary text
        faint: '#7d8983', // hints and placeholders
        accent: {
          DEFAULT: '#a3e635', // lime
          hover: '#bef264',
          ink: '#0b0d0c', // text on top of accent
        },
      },
      // Any element with `border` and no color uses the theme line color
      borderColor: {
        DEFAULT: '#2a322e',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        grow: {
          from: { transform: 'scaleX(0)' },
          to: { transform: 'scaleX(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease-out',
        grow: 'grow 0.6s ease-out',
      },
    },
  },
  plugins: [],
};
