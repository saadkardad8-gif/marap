// Short listening extracts for the battles, from Deezer's official 30-second track previews.
// Nothing is hosted here: the track and its preview URL are fetched from Deezer when needed
// (preview URLs are signed and expire, so they can't be stored), and every extract links back to Deezer.
import { useCallback, useEffect, useRef, useState } from 'react';

export const CLIP_SECONDS = 15;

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

const TRACKS_TTL = 10 * 60e3; // preview URLs are signed for ~15 minutes
const trackCache = new Map(); // deezerId -> { at, promise }

/**
 * The artist's most played tracks on which they are the lead artist (guest features left out),
 * each with its 30 s preview, album cover and Deezer link. Kept in memory only, because previews expire.
 */
export function artistTracks(deezerId, limit = 25) {
  if (!deezerId) return Promise.resolve([]);
  const hit = trackCache.get(deezerId);
  if (hit && Date.now() - hit.at < TRACKS_TTL) return hit.promise;
  const promise = jsonp(`https://api.deezer.com/artist/${deezerId}/top?limit=${limit}`)
    .then((res) => {
      const seen = new Set();
      return (res?.data ?? [])
        .filter((t) => t.preview && t.artist?.id === deezerId)
        .map((t) => ({
          id: t.id, title: t.title_short || t.title, preview: t.preview, link: t.link,
          cover: t.album?.cover_medium, coverBig: t.album?.cover_xl || t.album?.cover_big, album: t.album?.title,
        }))
        .filter((t) => { const k = t.title.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
    })
    .catch(() => { trackCache.delete(deezerId); return []; });
  trackCache.set(deezerId, { at: Date.now(), promise });
  return promise;
}

/** The artist's most played track as lead artist, or null. */
export async function topTrack(deezerId) {
  const tracks = await artistTracks(deezerId);
  return tracks[0] ?? null;
}

const ALBUMS_KEY = 'marap_dz_albums_v1';
const ALBUMS_TTL = 24 * 3600e3;
const albumCache = new Map();

/**
 * Albums and EPs (instrumental editions and duplicates left out), newest first, with year and cover.
 * Covers and titles don't expire, so they are kept on the device for a day.
 */
export function artistAlbums(deezerId) {
  if (!deezerId) return Promise.resolve([]);
  if (albumCache.has(deezerId)) return albumCache.get(deezerId);
  let stored = {};
  try { stored = JSON.parse(localStorage.getItem(ALBUMS_KEY)) || {}; } catch { /* corrupted cache: refetch */ }
  const s = stored[deezerId];
  if (s && Date.now() - s.at < ALBUMS_TTL) { const p = Promise.resolve(s.albums); albumCache.set(deezerId, p); return p; }
  const p = jsonp(`https://api.deezer.com/artist/${deezerId}/albums?limit=60`)
    .then((res) => {
      const seen = new Set();
      const albums = (res?.data ?? [])
        .filter((a) => (a.record_type === 'album' || a.record_type === 'ep') && !/instrumental/i.test(a.title))
        .map((a) => ({ id: a.id, title: a.title, year: Number((a.release_date || '').slice(0, 4)) || null, type: a.record_type, cover: a.cover_medium, coverBig: a.cover_xl || a.cover_big, link: a.link }))
        .filter((a) => { const k = a.title.replace(/\s*\(.*\)\s*$/, '').toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
      try { localStorage.setItem(ALBUMS_KEY, JSON.stringify({ ...stored, [deezerId]: { at: Date.now(), albums } })); } catch { /* storage full: keep in memory */ }
      return albums;
    })
    .catch(() => { albumCache.delete(deezerId); return []; });
  albumCache.set(deezerId, p);
  return p;
}

const albumTrackCache = new Map(); // albumId -> { at, promise }

/** The most played track of an album (by Deezer rank) with its preview, or null. In memory only. */
export function albumBestTrack(albumId) {
  if (!albumId) return Promise.resolve(null);
  const hit = albumTrackCache.get(albumId);
  if (hit && Date.now() - hit.at < TRACKS_TTL) return hit.promise;
  const promise = jsonp(`https://api.deezer.com/album/${albumId}/tracks?limit=50`)
    .then((res) => {
      const best = (res?.data ?? []).filter((x) => x.preview).sort((x, y) => (y.rank ?? 0) - (x.rank ?? 0))[0];
      return best ? { id: best.id, title: best.title_short || best.title, preview: best.preview, link: best.link } : null;
    })
    .catch(() => { albumTrackCache.delete(albumId); return null; });
  albumTrackCache.set(albumId, { at: Date.now(), promise });
  return promise;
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
