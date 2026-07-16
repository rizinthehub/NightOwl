import type { Manifest } from 'vite-plugin-web-extension';

const manifest: Manifest = {
  manifest_version: 3,
  name: 'NightOwl',
  short_name: 'NightOwl',
  version: '1.0.0',
  description: 'A private mirror for the two people who share your browser. Tracks browsing patterns locally. No data ever leaves your device.',
  permissions: ['tabs', 'storage', 'alarms', 'unlimitedStorage'],
  host_permissions: [],
  background: {
    service_worker: 'src/background/index.ts',
    type: 'module',
  },
  action: {
    default_title: 'NightOwl',
    default_popup: 'src/popup/index.html',
    default_icon: {
      '16': 'icons/icon-16.png',
      '32': 'icons/icon-32.png',
      '48': 'icons/icon-48.png',
    },
  },
  icons: {
    '16': 'icons/icon-16.png',
    '32': 'icons/icon-32.png',
    '48': 'icons/icon-48.png',
    '128': 'icons/icon-128.png',
  },
  web_accessible_resources: [
    {
      resources: ['src/extension-dashboard/index.html', 'assets/*'],
      matches: ['<all_urls>'],
    },
  ],
  content_security_policy: {
    extension_pages: "script-src 'self'; object-src 'self'; base-uri 'self'; frame-ancestors 'none';",
  },
  browser_specific_settings: {
    gecko: {
      id: 'nightowl@nightowl.local',
      strict_min_version: '115.0',
    },
  },
};

export default manifest;
