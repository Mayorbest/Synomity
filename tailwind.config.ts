import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#013F31', 2: '#02674F', soft: '#BFD8CE', pale: '#D5E7DF' },
        mint: '#EAF3EF',
        page: '#F6F8F7',
        line: '#D6E2DD',
        ink: '#10251E',
        muted: '#52665E',
        danger: { DEFAULT: '#9B1C14', soft: '#FDECEA', line: '#E7B4AE' },
      },
      fontFamily: { sans: ['var(--font-dm-sans)', 'system-ui', 'sans-serif'] },
      boxShadow: { card: '0 6px 20px rgba(1,63,49,0.10)' },
    },
  },
  plugins: [],
} satisfies Config;
