import type { Config } from 'tailwindcss';

export default {
  content: [
    './src/**/*.{ts,tsx,html}',
    '../../apps/web-dashboard/src/**/*.{ts,tsx,html}',
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          base: 'var(--color-bg-base)',
          elevated: 'var(--color-bg-elevated)',
          overlay: 'var(--color-bg-overlay)',
          sunken: 'var(--color-bg-sunken)',
          surface: 'var(--color-bg-surface)',
        },
        surface: {
          DEFAULT: 'var(--color-surface)',
          hover: 'var(--color-surface-hover)',
          pressed: 'var(--color-surface-pressed)',
        },
        border: {
          subtle: 'var(--color-border-subtle)',
          DEFAULT: 'var(--color-border-default)',
          strong: 'var(--color-border-strong)',
        },
        text: {
          primary: 'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
          tertiary: 'var(--color-text-tertiary)',
          disabled: 'var(--color-text-disabled)',
          inverse: 'var(--color-text-inverse)',
          muted: 'var(--color-text-muted)',
        },
        accent: {
          DEFAULT: 'var(--color-accent)',
          hover: 'var(--color-accent-hover)',
          pressed: 'var(--color-accent-pressed)',
          muted: 'var(--color-accent-muted)',
          glow: 'var(--color-accent-glow)',
          mint: 'var(--color-accent-mint)',
        },
        status: {
          error: 'var(--color-status-error)',
          success: 'var(--color-status-success)',
        },
        window: {
          morning: 'var(--color-window-morning)',
          afternoon: 'var(--color-window-afternoon)',
          evening: 'var(--color-window-evening)',
          night: 'var(--color-window-night)',
        },
        category: {
          productive: 'var(--color-category-productive)',
          exploratory: 'var(--color-category-exploratory)',
          escapist: 'var(--color-category-escapist)',
          'productive-bg': 'var(--color-category-productive-bg)',
          'exploratory-bg': 'var(--color-category-exploratory-bg)',
          'escapist-bg': 'var(--color-category-escapist-bg)',
        },
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        danger: 'var(--color-danger)',
        info: 'var(--color-info)',
        linkedin: 'var(--color-linkedin-blue)',
        scrim: 'var(--color-scrim)',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        xs: '4px',
        sm: '6px',
        md: '8px',
        lg: '12px',
        full: '9999px',
      },
    },
  },
  plugins: [],
} satisfies Config;