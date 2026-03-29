/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  // Avoid conflicting with our legacy `.agri-page` layout class (was `.container`)
  corePlugins: {
    container: false,
  },
  theme: {
    extend: {
      colors: {
        agri: {
          50: '#ecfdf3',
          100: '#d1fae0',
          200: '#a7f3c8',
          300: '#6ee7a0',
          400: '#34d399',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#052e14',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 23, 42, 0.06), 0 8px 24px rgba(15, 23, 42, 0.06)',
        'card-hover': '0 4px 12px rgba(15, 23, 42, 0.08), 0 16px 40px rgba(22, 101, 52, 0.08)',
        cta: '0 8px 32px rgba(22, 101, 52, 0.35)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.25rem',
      },
      animation: {
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
      },
      keyframes: {
        'pulse-soft': {
          '0%, 100%': { boxShadow: '0 8px 32px rgba(22, 101, 52, 0.25)' },
          '50%': { boxShadow: '0 12px 40px rgba(22, 101, 52, 0.45)' },
        },
      },
    },
  },
  plugins: [],
};
