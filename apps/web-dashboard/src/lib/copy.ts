export const copy = {
  dashboard: {
    nav: {
      shadowSchedule: 'Shadow Schedule',
      domains: 'Domains',
      settings: 'Settings',
      import: 'Import Data',
    },
    shadow: {
      hero: 'Your Shadow Schedule',
      daySelf: 'Your Day Self',
      nightSelf: 'Your Night Self',
      loading: 'Loading your week…',
      empty: {
        title: 'No data yet',
        body: 'Browse some sites and come back to see your pattern emerge.',
      },
    },
    honest: {
      title: 'Honest vs. LinkedIn',
      honest: 'Honest',
      linkedIn: 'LinkedIn',
    },
    report: {
      title: 'Weekly Report',
      categorySplit: 'Category Split',
      topDomains: 'Top Domains',
      timeWindows: 'Time Windows',
      dayNight: 'Day / Night',
    },
    domains: {
      title: 'All Domains',
      search: 'Search domains…',
      noResults: 'No domains found.',
    },
    settings: {
      title: 'Settings',
      data: 'Data Control',
      export: 'Export all data',
      delete: 'Delete all data',
      retention: 'Retention',
      retentionDesc: 'Visits older than 90 days are automatically purged.',
      privacy: 'Privacy',
      privacyDesc: 'NightOwl never sends data anywhere. Everything stays on your device.',
      sync: 'Sync',
      syncDesc: 'Sync is not available in this version.',
      about: 'About',
      aboutDesc: 'NightOwl v1.0.0 — A private mirror for the two people who share your browser.',
    },
    import: {
      title: 'Import Data',
      dropzone: 'Drag & drop your NightOwl export JSON here, or click to browse.',
      success: 'Import complete!',
      error: 'Invalid file format.',
    },
    toast: {
      exportError: 'Export failed. Please try again.',
      deleteError: 'Delete failed. Please try again.',
    },
    footer: {
      tagline: 'Your data. Your device. Your business.',
      privacy: 'Privacy',
      source: 'Source',
    },
    vercelBanner: 'Demo mode — install the extension to track your real browsing.',
  },
} as const;