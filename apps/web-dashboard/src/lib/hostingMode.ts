export const HOSTING_MODE: 'extension' | 'vercel' =
  window.location.protocol === 'chrome-extension:' || window.location.protocol === 'moz-extension:'
    ? 'extension'
    : 'vercel';