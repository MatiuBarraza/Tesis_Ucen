export const queryKeys = {
  dashboard: {
    professional: (timeframe) => ['dashboard', 'professional', String(timeframe)],
    savings: (days) => ['dashboard', 'savings', Number(days) || 30],
  },
  user: {
    profile: ['user', 'profile'],
  },
  shell: {
    recommendations: ['shell', 'recommendations'],
    waterAlertsCount: ['shell', 'water-alerts-count'],
  },
  notifications: {
    list: (limit) => ['notifications', 'list', limit],
  },
  iot: {
    health: ['iot', 'lora-health'],
    inventory: ['iot', 'lora-inventory'],
  },
  analytics: {
    forecast: (params) => ['analytics', 'forecast', params],
    anomalies: (params) => ['analytics', 'anomalies', params],
    insights: ['analytics', 'insights'],
  },
  sustainability: {
    carbon: (days) => ['sustainability', 'carbon', days],
    summary: (from, to) => ['sustainability', 'summary', from, to],
    waterAlerts: (params) => ['sustainability', 'water-alerts', params],
  },
  reports: {
    list: (params) => ['reports', 'list', params],
    benchmark: (days) => ['reports', 'benchmark', days],
  },
};
