/** @type {import('tailwindcss').Config} */
const themed = (name) => `rgb(var(${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        emerald: {
          DEFAULT: themed('--emerald-600'),
          50: themed('--emerald-50'),
          100: themed('--emerald-100'),
          200: themed('--emerald-200'),
          300: themed('--emerald-300'),
          400: themed('--emerald-400'),
          500: themed('--emerald-500'),
          600: themed('--emerald-600'),
          700: themed('--emerald-700'),
          800: themed('--emerald-800'),
          900: themed('--emerald-900'),
          950: themed('--emerald-950'),
        },
        forest: themed('--forest'),
        gold: {
          DEFAULT: themed('--gold-500'),
          50: themed('--gold-50'),
          100: themed('--gold-100'),
          200: themed('--gold-200'),
          300: themed('--gold-300'),
          400: themed('--gold-400'),
          500: themed('--gold-500'),
          600: themed('--gold-600'),
          700: themed('--gold-700'),
          800: themed('--gold-800'),
          900: themed('--gold-900'),
        },
        cream: themed('--cream'),
        ink: themed('--ink'),
        muted: themed('--muted'),
        primary: {
          DEFAULT: themed('--primary'),
          dark: themed('--primary-dark'),
          light: themed('--primary-light'),
          navy: themed('--navy'),
          secondary: themed('--secondary'),
          accent: themed('--accent'),
        },
        success: {
          DEFAULT: themed('--success'),
          dark: themed('--success-dark'),
          bg: themed('--success-bg'),
          'bg-dark': themed('--success-bg-dark'),
        },
        warning: {
          DEFAULT: themed('--warning'),
          dark: themed('--warning-dark'),
          bg: themed('--warning-bg'),
          accent: themed('--warning-accent'),
          'accent-bg': themed('--warning-accent-bg'),
        },
        error: {
          DEFAULT: themed('--error'),
          accent: themed('--error-accent'),
          bg: themed('--error-bg'),
          'accent-bg': themed('--error-accent-bg'),
        },
        info: {
          DEFAULT: themed('--info'),
          bg: themed('--info-bg'),
        },
        surface: {
          DEFAULT: themed('--surface'),
          app: themed('--bg-app'),
          page: themed('--bg-page'),
          input: themed('--input-bg'),
        },
        outline: themed('--border'),
      },
      fontFamily: {
        display: ['"Poppins"', '"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        sans: ['"Poppins"', '"Plus Jakarta Sans"', '"Inter"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgb(15 23 42 / 0.06)',
        '2xs': '0 1px 2px 0 rgb(15 23 42 / 0.04)',
        soft: '0 18px 50px -24px rgb(var(--shadow-rgb) / 0.28)',
        card: '0 12px 34px -18px rgb(var(--shadow-rgb) / 0.22)',
        lift: '0 28px 60px -28px rgb(var(--shadow-rgb) / 0.38)',
      },
      dropShadow: {
        xs: '0 1px 1px rgb(15 23 42 / 0.08)',
      },
      backdropBlur: {
        xs: '2px',
      },
      maxWidth: {
        '8xl': '88rem',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '50%': { transform: 'translateY(-14px) rotate(2deg)' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.8', transform: 'scale(1.06)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
        'float': 'float 5s ease-in-out infinite',
        'float-slow': 'float-slow 8s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
