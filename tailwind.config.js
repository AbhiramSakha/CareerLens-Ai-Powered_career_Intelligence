/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: {
          50: '#f0f4fa',
          100: '#dce7f5',
          200: '#c0d4ed',
          300: '#94b8e2',
          400: '#6195d6',
          500: '#3d74c4',
          600: '#2d5ab0',
          700: '#26488f',
          800: '#223d76',
          900: '#1d3262',
          950: '#0d1b3e',
        },
        electric: {
          50: '#eef6ff',
          100: '#d9ecff',
          200: '#bcdfff',
          300: '#8ecdff',
          400: '#59b3ff',
          500: '#3393ff',
          600: '#0b74f5',
          700: '#015ded',
          800: '#064ce0',
          900: '#0a41c3',
        },
        teal: {
          450: '#14b8a6',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(13,27,62,0.05), 0 8px 24px -12px rgba(13,27,62,0.12)',
        'card-dark': '0 1px 2px rgba(0,0,0,0.4), 0 8px 24px -12px rgba(0,0,0,0.5)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.35s ease-out',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [],
};
