// Short listening extracts for the battles, from Deezer's official 30-second track previews.
// Nothing is hosted here: the track and its preview URL are fetched from Deezer when needed
// (preview URLs are signed and expire, so they can't be stored), and every extract links back to Deezer.
import { useCallback, useEffect, useRef, useState } from 'react';

export const CLIP_SECONDS = 15;
const cache = new Map(); // deezerId -> Promise<track|null>

/** Deezer's API has no CORS headers, but it supports JSONP. */
function jsonp(url, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const cb = `__dz${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
    const script = document.createElement('script');
    const done = () => { delete window[cb]; script.remove(); clearTimeout(timer); };
    const timer = setTimeout(() => { done(); reject(new Error('timeout')); }, timeoutMs);
    window[cb] = (data) => { done(); resolve(data); };
    script.onerror = () => { done(); reject(new Error('network')); };
    script.src = `${url}${url.includes('?') ? '&' : '?'}output=jsonp&callback=${cb}`;
    document.head.appendChild(script);
  });
}

/** The artist's most played track on which they are the lead artist (not a guest feature). */
export function topTrack(deezerId) {
  if (!deezerId) return Promise.resolve(null);
  if (!cache.has(deezerId)) {
    const p = jsonp(`https://api.deezer.com/artist/${deezerId}/top?limit=15`)
      .then((res) => {
        const tracks = (res?.data ?? []).filter((t) => t.preview);
        const own = tracks.find((t) => t.artist?.id === deezerId) ?? tracks[0];
        return own ? { title: own.title_short || own.title, preview: own.preview, link: own.link, cover: own.album?.cover_medium } : null;
      })
      .catch(() => { cache.delete(deezerId); return null; });
    cache.set(deezerId, p);
  }
  return cache.get(deezerId);
}

/**
 * One shared player: playing a clip stops the previous one. Each clip lasts CLIP_SECONDS,
 * starting a few seconds into the preview to skip quiet intros.
 */
export function usePreviewPlayer() {
  const audio = useRef(null);
  const timer = useRef(null);
  const [playing, setPlaying] = useState(null); // key of the clip playing
  const [progress, setProgress] = useState(0); // 0..1
  const onEnd = useRef(null);

  const stop = useCallback(() => {
    clearInterval(timer.current);
    audio.current?.pause();
    setPlaying(null); setProgress(0);
  }, []);

  const play = useCallback(async (key, url, then) => {
    stop();
    if (!url) return false;
    if (!audio.current) audio.current = new Audio();
    const a = audio.current;
    a.src = url; a.volume = 0.9;
    onEnd.current = then ?? null;
    try {
      await new Promise((res, rej) => { a.onloadedmetadata = res; a.onerror = rej; a.load(); });
      a.currentTime = Math.min(5, Math.max(0, (a.duration || 30) - CLIP_SECONDS));
      await a.play();
    } catch { stop(); return false; }
    const start = a.currentTime;
    setPlaying(key);
    timer.current = setInterval(() => {
      const p = (a.currentTime - start) / CLIP_SECONDS;
      setProgress(Math.min(1, p));
      if (p >= 1 || a.ended) { const next = onEnd.current; stop(); next?.(); }
    }, 100);
    return true;
  }, [stop]);

  useEffect(() => () => { clearInterval(timer.current); audio.current?.pause(); }, []);
  return { play, stop, playing, progress };
}
