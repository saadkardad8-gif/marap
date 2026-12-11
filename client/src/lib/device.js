// Short, human label for a device from its user agent ("Windows · Edge", "iPhone · Safari").
// Only this label is stored in the sign-in history, never the full user agent or an IP address.

const OS = [
  [/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/CrOS/, 'ChromeOS'],
  [/Windows/, 'Windows'], [/Mac OS X|Macintosh/, 'macOS'], [/Linux/, 'Linux'],
];
// Order matters: Edge, Opera and Samsung Internet also say "Chrome"; Chrome also says "Safari".
const BROWSER = [
  [/Edg(e|A|iOS)?\//, 'Edge'], [/OPR\/|Opera/, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'], [/Firefox|FxiOS/, 'Firefox'],
  [/CriOS|Chrome/, 'Chrome'], [/Safari/, 'Safari'],
];

export function describeDevice(ua = typeof navigator === 'undefined' ? '' : navigator.userAgent) {
  const os = OS.find(([re]) => re.test(ua))?.[1] || 'Appareil';
  const browser = BROWSER.find(([re]) => re.test(ua))?.[1] || 'Navigateur';
  const app = typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches ? ' · app' : '';
  return `${os} · ${browser}${app}`.slice(0, 80);
}
