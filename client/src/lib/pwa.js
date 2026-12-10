// Web-app install and update state, shared by the navbar button and the update banner.
import { useEffect, useState } from 'react';

let deferredPrompt = null; // Chrome/Edge/Android: the browser's own install prompt, saved for our button
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; emit(); });
  window.addEventListener('appinstalled', () => { deferredPrompt = null; emit(); });
}

const isStandalone = () =>
  typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
const isIos = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;

/**
 * mode: 'installed' (already running as an app), 'prompt' (one tap installs),
 * 'ios' (Safari: Share → Add to Home Screen), or 'none' (browser can't install).
 */
export function useInstall() {
  const [, force] = useState(0);
  useEffect(() => { const fn = () => force((n) => n + 1); listeners.add(fn); return () => listeners.delete(fn); }, []);
  const mode = isStandalone() ? 'installed' : deferredPrompt ? 'prompt' : isIos() ? 'ios' : 'none';
  const install = async () => {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null; emit();
    return outcome === 'accepted';
  };
  return { mode, install };
}
