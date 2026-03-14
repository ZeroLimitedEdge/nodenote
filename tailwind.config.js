/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0a0a0a',
        surface: '#111111',
        'surface-highlight': '#1a1a1a',
        border: '#262626',
        foreground: '#fafafa',
        'foreground-muted': '#a3a3a3',
      },
      backdropBlur: {
        'glass': '12px',
      },
    },
  },
  plugins: [],
}
