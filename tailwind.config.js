/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{svelte,ts,js}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Cossette Texte"', 'Nunito', 'system-ui', 'sans-serif'],
        display: ['"Cossette Texte"', 'Nunito', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        'fiction-sm': '10px',
        'fiction-md': '16px',
        'fiction-lg': '24px',
      },
    },
  },
  plugins: [],
};
