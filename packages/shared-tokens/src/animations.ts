export const EASING = {
  easeOut: [0.16, 1, 0.3, 1] as const,
  easeIn: [0.7, 0, 0.84, 0] as const,
  easeInOut: [0.65, 0, 0.35, 1] as const,
  linear: [0, 0, 1, 1] as const,
} as const;

export const DURATIONS = {
  buttonHover: 150,
  cardHover: 150,
  modalOpen: 200,
  modalClose: 150,
  toastEnter: 200,
  toastExit: 150,
  tooltipEnter: 150,
  toggleKnob: 220,
  categoryBars: 400,
  heatmapCellDrawIn: 500,
  heatmapColumnStagger: 56,
  honestLinkedInOut: 150,
  honestLinkedInIn: 200,
  honestLinkedInDelay: 100,
  routeTransition: 200,
  dropdownOpen: 150,
} as const;
