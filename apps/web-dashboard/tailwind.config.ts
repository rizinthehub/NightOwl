import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'bg-elevated': 'var(--color-bg-elevated)',
        'bg-surface': 'var(--color-bg-surface)',
        'bg-sunken': 'var(--color-bg-sunken)',
        'text-primary': 'var(--color-text-primary)',
        'text-secondary': 'var(--color-text-secondary)',
        'text-muted': 'var(--color-text-muted)',
        'text-inverse': 'var(--color-text-inverse)',
        'accent': 'var(--color-accent)',
        'accent-mint': 'var(--color-accent-mint)',
        'border-default': 'var(--color-border-default)',
        'status-error': 'var(--color-status-error)',
        'status-success': 'var(--color-status-success)',
        'category-productive': 'var(--color-category-productive)',
        'category-exploratory': 'var(--color-category-exploratory)',
        'category-escapist': 'var(--color-category-escapist)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;