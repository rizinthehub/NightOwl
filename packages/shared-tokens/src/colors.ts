// NightOwl Color Tokens — canonical hex values (UI/UX Doc §2.1)

export const COLORS = {
  bg: {
    base: '#0A0B10',
    elevated: '#11131B',
    overlay: '#171A24',
    sunken: '#06070C',
  },
  surface: {
    DEFAULT: '#1A1D28',
    hover: '#232735',
    pressed: '#2D3244',
  },
  border: {
    subtle: '#1E212C',
    DEFAULT: '#2A2E3C',
    strong: '#3A4055',
  },
  text: {
    primary: '#ECEEF2',
    secondary: '#A8ADBB',
    tertiary: '#6D7385',
    disabled: '#454A5A',
    inverse: '#0A0B10',
  },
  accent: {
    DEFAULT: '#5EEAD4',
    hover: '#4FD9C3',
    pressed: '#3AC0AA',
    muted: '#5EEAD41F',
    glow: '#5EEAD440',
  },
  window: {
    morning: '#F5B74C',
    afternoon: '#6BA5F5',
    evening: '#F58C4C',
    night: '#8B7CF6',
  },
  category: {
    productive: '#4ADE80',
    exploratory: '#60A5FA',
    escapist: '#F472B6',
    productiveBg: '#4ADE801F',
    exploratoryBg: '#60A5FA1F',
    escapistBg: '#F472B61F',
  },
  feedback: {
    success: '#4ADE80',
    successBg: '#4ADE801F',
    warning: '#F5B74C',
    warningBg: '#F5B74C1F',
    danger: '#F87171',
    dangerBg: '#F871711F',
    info: '#60A5FA',
    infoBg: '#60A5FA1F',
  },
  linkedin: {
    blue: '#0A66C2',
    bg: '#0A66C21F',
  },
  scrim: '#0A0B10CC',
  heat: {
    0: '#11131B',
    1: '#1F2534',
    2: '#2E3852',
    3: '#3D4B72',
    4: '#4C6094',
    5: '#5B75B6',
  },
} as const;
