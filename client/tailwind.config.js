/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        // YieldPath Brand Colors
        'yp': {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#052e16',
        },
        // Status colors
        'grade-a': '#22c55e',
        'grade-b': '#f59e0b',
        'grade-c': '#ef4444',
        // Dark theme
        'dark': {
          900: '#0a0f0d',
          800: '#111916',
          700: '#1a2420',
          600: '#243330',
          500: '#2d3d38',
        },
        // Accent
        'accent': {
          amber: '#f59e0b',
          emerald: '#10b981',
          sky: '#0ea5e9',
        },
      },
      fontFamily: {
        'sans': [
          '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto',
          'Noto Sans Devanagari', 'Noto Sans', 'sans-serif'
        ],
      },
      minHeight: {
        'touch': '56px', // WCAG 2.5.5 minimum touch target
      },
      minWidth: {
        'touch': '56px',
      },
      fontSize: {
        'rural-base': ['18px', '28px'],
        'rural-lg': ['22px', '32px'],
        'rural-xl': ['28px', '38px'],
        'rural-2xl': ['34px', '44px'],
      },
      spacing: {
        'tap': '16px',
      },
      borderRadius: {
        'rural': '16px',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-down': 'slideDown 0.3s ease-out',
        'fade-in': 'fadeIn 0.3s ease-out',
        'bounce-in': 'bounceIn 0.5s ease-out',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideDown: {
          '0%': { transform: 'translateY(-20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        bounceIn: {
          '0%': { transform: 'scale(0.9)', opacity: '0' },
          '50%': { transform: 'scale(1.02)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
