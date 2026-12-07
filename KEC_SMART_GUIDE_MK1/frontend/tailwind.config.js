/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#040914',
          900: '#071024',
          800: '#0c1a36',
          700: '#13264d',
          600: '#1b3568',
        },
        electric: {
          400: '#38bdf8',
          500: '#00b4ff',
          600: '#0284c7',
        },
      },
      boxShadow: {
        glow: '0 0 24px rgba(0, 180, 255, 0.28)',
        'glow-strong': '0 0 36px rgba(0, 180, 255, 0.5)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
