// Brand artwork drawn in SVG/CSS so the site looks finished even without photo assets.

export function Crown({ className = '', color = 'currentColor', stroke = '#e11d2e' }) {
  return (
    <svg viewBox="0 0 64 44" className={className} aria-hidden="true">
      <path d="M4 40 8 10l14 14L32 4l10 20 14-14 4 30z" fill={color} stroke={stroke} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="8" cy="9" r="3.5" fill={color} stroke={stroke} strokeWidth="2" />
      <circle cx="32" cy="4" r="3.5" fill={color} stroke={stroke} strokeWidth="2" />
      <circle cx="56" cy="9" r="3.5" fill={color} stroke={stroke} strokeWidth="2" />
      <path d="M8 34h48" stroke={stroke} strokeWidth="2.5" />
    </svg>
  );
}

/** Pentagram from the Moroccan flag, drawn as an interlaced outline. */
export function MoroccoStar({ className = '', color = '#0f7b3e', width = 4 }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <path d="M50 8 74.7 84 10 37h80L25.3 84z" fill="none" stroke={color} strokeWidth={width} strokeLinejoin="miter" />
    </svg>
  );
}

/** The mark: an eight-point Moroccan star (two overlapping squares) holding three equaliser bars ("bars"). */
export function LogoMark({ className = '' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <g fill="none" stroke="#f5b301" strokeWidth="3.2" strokeLinejoin="round">
        <rect x="12" y="12" width="40" height="40" rx="1.5" />
        <rect x="12" y="12" width="40" height="40" rx="1.5" transform="rotate(45 32 32)" />
      </g>
      <g fill="#fff">
        <rect x="22.5" y="26" width="5" height="12" rx="2.5" />
        <rect x="29.5" y="19" width="5" height="26" rx="2.5" fill="#f5b301" />
        <rect x="36.5" y="23" width="5" height="18" rx="2.5" />
      </g>
    </svg>
  );
}

export function Logo({ size = 'md' }) {
  const s = { sm: 'text-2xl', md: 'text-[1.9rem]', lg: 'text-6xl' }[size];
  const mark = { sm: 'size-7', md: 'size-9', lg: 'size-16' }[size];
  return (
    <span className="inline-flex select-none items-center gap-2" dir="ltr">
      <LogoMark className={`${mark} shrink-0 drop-shadow-[0_0_8px_rgba(245,179,1,.45)]`} />
      <span className={`display leading-none ${s}`}><span className="chrome">BLADI</span> <span className="gold-text">BARS</span></span>
    </span>
  );
}

export function Koutoubia({ className = '' }) {
  return (
    <svg viewBox="0 0 120 400" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="kt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb45a" /><stop offset=".5" stopColor="#c2410c" /><stop offset="1" stopColor="#3b0a07" />
        </linearGradient>
      </defs>
      <path d="M58 2h4v14h-4z M54 16h12l2 8H52z M48 24h24v46H48z M22 78h76v322H22z" fill="url(#kt)" />
      <path d="M18 70h84v10H18z" fill="#7c2d12" />
      {[100, 150, 200, 250, 300].map((y) => (
        <g key={y} fill="#2a0603" opacity=".85">
          <path d={`M38 ${y + 30}v-18a8 8 0 0 1 16 0v18z`} /><path d={`M66 ${y + 30}v-18a8 8 0 0 1 16 0v18z`} />
        </g>
      ))}
      <path d="M22 90h76M22 340h76" stroke="#fde68a" strokeOpacity=".35" strokeWidth="2" strokeDasharray="4 4" />
      <circle cx="60" cy="40" r="5" fill="#fde68a" opacity=".7" />
    </svg>
  );
}

export function Palms({ className = '' }) {
  const palm = (x, h, s = 1) => (
    <g transform={`translate(${x} 0) scale(${s} 1)`} key={x}>
      <path d={`M0 300 C4 ${300 - h * .5} 2 ${300 - h * .8} 6 ${300 - h}`} stroke="#120507" strokeWidth="5" fill="none" />
      {[-60, -25, 15, 50, 85, 130].map((a) => (
        <path key={a} d={`M6 ${300 - h} q ${Math.cos((a * Math.PI) / 180) * 30} ${-10 + Math.abs(a) / 6} ${Math.cos((a * Math.PI) / 180) * 56} ${25}`} stroke="#120507" strokeWidth="5" fill="none" strokeLinecap="round" />
      ))}
    </g>
  );
  return <svg viewBox="0 0 200 300" className={className} aria-hidden="true">{[palm(40, 190), palm(130, 150, -1), palm(170, 120)]}</svg>;
}

/** Concert crowd silhouette with raised hands. */
export function Crowd({ className = '' }) {
  const heads = Array.from({ length: 34 }, (_, i) => {
    const x = i * 36 + (i % 2) * 10;
    const y = 70 + ((i * 37) % 22);
    const hand = i % 3 === 0;
    return (
      <g key={i}>
        <circle cx={x} cy={y} r="13" />
        <path d={`M${x - 22} 160 Q${x - 18} ${y + 14} ${x} ${y + 12} Q${x + 18} ${y + 14} ${x + 22} 160z`} />
        {hand && <path d={`M${x + 10} ${y + 6} L${x + 26} ${y - 46}`} stroke="#000" strokeWidth="8" strokeLinecap="round" />}
      </g>
    );
  });
  return <svg viewBox="0 0 1220 160" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true"><g fill="#000">{heads}</g></svg>;
}

/** Waving Moroccan flag drawn with SVG + CSS animation. */
export function Flag({ className = '' }) {
  return (
    <svg viewBox="0 0 300 200" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="fl" x1="0" x2="1">
          <stop offset="0" stopColor="#b10f1d" /><stop offset=".35" stopColor="#e11d2e" /><stop offset=".6" stopColor="#8f0b17" /><stop offset="1" stopColor="#d01426" />
        </linearGradient>
      </defs>
      <path d="M0 10 C80 -10 150 40 300 10 V190 C150 220 80 170 0 190z" fill="url(#fl)">
        <animate attributeName="d" dur="6s" repeatCount="indefinite" values="M0 10 C80 -10 150 40 300 10 V190 C150 220 80 170 0 190z;M0 14 C90 30 160 -8 300 14 V194 C160 172 90 214 0 194z;M0 10 C80 -10 150 40 300 10 V190 C150 220 80 170 0 190z" />
      </path>
      <path d="M150 52 170.6 115.4 116.7 76.2h66.6L129.4 115.4z" fill="none" stroke="#0f7b3e" strokeWidth="6" strokeLinejoin="miter" />
    </svg>
  );
}
