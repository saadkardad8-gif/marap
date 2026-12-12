// Brand + external links. Put your real handles here before going live.
export const BRAND = { name: 'Bladi Bars', tagline: 'Moroccan Rap Games' };
export const SOCIAL = [
  { name: 'Instagram', href: 'https://www.instagram.com/' },
  { name: 'TikTok', href: 'https://www.tiktok.com/' },
  { name: 'YouTube', href: 'https://www.youtube.com/' },
  { name: 'X', href: 'https://x.com/' },
];

// GitHub Pages build: no server, games run in the browser and progress stays on this device.
export const STATIC = import.meta.env.VITE_STATIC === '1';
