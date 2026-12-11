// 3D tilt: the element rotates in perspective toward the pointer, with a light glare that follows it.
// One rAF per frame, transforms only (GPU), no library. Off on touch screens and with "reduce motion".
import { useEffect, useRef } from 'react';

const canTilt = () =>
  typeof window !== 'undefined'
  && window.matchMedia('(hover: hover) and (pointer: fine)').matches
  && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Wrap anything: <Tilt max={10}><Card /></Tilt>.
 * max: strongest rotation in degrees; scale: lift on hover; glare: show the moving highlight.
 */
export default function Tilt({ children, max = 8, scale = 1.02, glare = true, className = '', as: Tag = 'div', ...rest }) {
  const el = useRef(null);
  const shine = useRef(null);

  useEffect(() => {
    const node = el.current;
    if (!node || !canTilt()) return undefined;
    let raf = 0;
    let target = { rx: 0, ry: 0, gx: 50, gy: 50, s: 1, o: 0 };
    const cur = { ...target };

    const paint = () => {
      // Ease toward the target so the motion feels physical rather than jumpy.
      let moving = false;
      for (const k of Object.keys(cur)) {
        const d = target[k] - cur[k];
        if (Math.abs(d) > 0.01) { cur[k] += d * 0.18; moving = true; } else cur[k] = target[k];
      }
      node.style.transform = `perspective(900px) rotateX(${cur.rx}deg) rotateY(${cur.ry}deg) scale(${cur.s})`;
      if (shine.current) {
        shine.current.style.opacity = String(cur.o);
        shine.current.style.background = `radial-gradient(circle at ${cur.gx}% ${cur.gy}%, rgba(255,255,255,.28), rgba(255,255,255,0) 55%)`;
      }
      raf = moving ? requestAnimationFrame(paint) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(paint); };

    const onMove = (e) => {
      const r = node.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width; // 0..1
      const y = (e.clientY - r.top) / r.height;
      target = { rx: (0.5 - y) * 2 * max, ry: (x - 0.5) * 2 * max, gx: x * 100, gy: y * 100, s: scale, o: glare ? 1 : 0 };
      kick();
    };
    const onLeave = () => { target = { rx: 0, ry: 0, gx: 50, gy: 50, s: 1, o: 0 }; kick(); };

    node.addEventListener('pointermove', onMove);
    node.addEventListener('pointerleave', onLeave);
    return () => {
      node.removeEventListener('pointermove', onMove);
      node.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
      node.style.transform = '';
    };
  }, [max, scale, glare]);

  return (
    <Tag ref={el} className={`relative [transform-style:preserve-3d] will-change-transform ${className}`} {...rest}>
      {children}
      {glare && <span ref={shine} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] opacity-0 mix-blend-soft-light" />}
    </Tag>
  );
}
