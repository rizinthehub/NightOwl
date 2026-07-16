export const FONT_FAMILIES = {
  sans: '"Inter Variable", system-ui, sans-serif',
  mono: '"JetBrains Mono Variable", ui-monospace, monospace',
} as const;

export const TYPE_SCALE = {
  xs: { px: 11, lineHeight: 14, weight: 500, tracking: '+0.03em' },
  sm: { px: 13, lineHeight: 18, weight: 400, tracking: '0' },
  base: { px: 15, lineHeight: 22, weight: 400, tracking: '0' },
  lg: { px: 17, lineHeight: 24, weight: 500, tracking: '-0.005em' },
  xl: { px: 20, lineHeight: 28, weight: 600, tracking: '-0.01em' },
  '2xl': { px: 26, lineHeight: 32, weight: 600, tracking: '-0.015em' },
  '3xl': { px: 34, lineHeight: 40, weight: 700, tracking: '-0.02em' },
  '4xl': { px: 44, lineHeight: 48, weight: 700, tracking: '-0.025em' },
} as const;
