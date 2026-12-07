export const primaryNavigation = [
  { to: '/', label: 'Home', end: true },
  { to: '/trips', label: 'My Trips', end: false },
  { to: '/ai-planner', label: 'AI Planner', end: false },
  { to: '/map', label: 'Map', end: true },
  { to: '/shared', label: 'Shared Trips', end: true },
] as const;
