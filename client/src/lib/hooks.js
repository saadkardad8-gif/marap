import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';

/** Fetch JSON with loading / error / reload. Pass null to skip. */
export function useApi(path, deps = []) {
  const [state, set] = useState({ data: null, error: null, loading: Boolean(path) });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) { set({ data: null, error: null, loading: false }); return; }
    const ctrl = new AbortController();
    set((s) => ({ ...s, loading: true, error: null }));
    api(path, { signal: ctrl.signal })
      .then((data) => set({ data, error: null, loading: false }))
      .catch((error) => { if (error.name !== 'AbortError') set({ data: null, error, loading: false }); });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, tick, ...deps]);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  return { ...state, reload, setData: (fn) => set((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn })) };
}

export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const id = setTimeout(() => setV(value), ms); return () => clearTimeout(id); }, [value, ms]);
  return v;
}

/** Countdown that reports remaining ms, driven by requestAnimationFrame. */
export function useCountdown(durationMs, running, onDone) {
  const [left, setLeft] = useState(durationMs);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    setLeft(durationMs);
    if (!running) return;
    const start = performance.now();
    let raf;
    const loop = (now) => {
      const l = Math.max(0, durationMs - (now - start));
      setLeft(l);
      if (l <= 0) done.current?.();
      else raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [durationMs, running]);
  return left;
}

export function useDocumentMeta(title, description) {
  useEffect(() => {
    document.title = title ? `${title} · Bladi Bars` : 'Bladi Bars · Moroccan Rap Games';
    if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [title, description]);
}
