// Original, generated product artwork (no third-party photography).
export function ProductArt({ hue, kind, view = 0, label, className = "" }: { hue: number; kind: string; view?: number; label: string; className?: string }) {
  const bg = `hsl(${hue} 32% 89%)`;
  const light = `hsl(${hue} 45% 96%)`;
  const mid = `hsl(${hue} 42% 66%)`;
  const deep = `hsl(${hue} 52% 38%)`;
  const accent = `hsl(${(hue + 160) % 360} 38% 52%)`;
  const vb = view === 1 ? "60 90 280 350" : view === 2 ? "120 160 160 200" : "0 0 400 500";
  return (
    <svg viewBox={vb} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} className={className} preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <rect width="400" height="500" fill={bg} />
      <rect x="0" y="390" width="400" height="110" fill={`hsl(${hue} 28% 82%)`} />
      <ellipse cx="200" cy="400" rx="120" ry="12" fill="#000" opacity=".08" />
      {kind === "palette" && (<g>
        <path d="M110 250c0-70 60-110 120-100 60 10 80 70 50 110-20 28-50 10-62 30-12 22-60 44-90 10-12-14-18-30-18-50z" fill={light} stroke={deep} strokeWidth="3" />
        <circle cx="160" cy="215" r="20" fill={deep} /><circle cx="210" cy="190" r="20" fill={mid} /><circle cx="255" cy="215" r="20" fill={accent} />
        <circle cx="150" cy="268" r="16" fill={mid} /><circle cx="195" cy="285" r="14" fill={deep} />
        <circle cx="228" cy="262" r="10" fill={light} stroke={deep} strokeWidth="2" />
      </g>)}
      {kind === "brush" && (<g>
        {[0, 1, 2].map((i) => (<g key={i} transform={`rotate(${-18 + i * 18} 200 400)`}>
          <rect x={188 + (i - 1) * 6} y="130" width="24" height="230" rx="10" fill={i === 1 ? deep : mid} />
          <rect x={188 + (i - 1) * 6} y="214" width="24" height="26" fill="#b8b3aa" />
          <path d={`M${188 + (i - 1) * 6} 130c0-40 12-70 12-70s12 30 12 70z`} fill={accent} />
        </g>))}
      </g>)}
      {kind === "canvas" && (<g>
        <rect x="95" y="115" width="220" height="270" fill="#000" opacity=".1" transform="translate(8 8)" />
        <rect x="95" y="115" width="220" height="270" fill={light} stroke={deep} strokeWidth="3" />
        <path d="M110 330c50-60 90 10 130-40s50-40 60-50" stroke={deep} strokeWidth="14" fill="none" strokeLinecap="round" />
        <path d="M110 355c60-30 100 20 190-30" stroke={accent} strokeWidth="10" fill="none" strokeLinecap="round" />
        <circle cx="240" cy="180" r="34" fill={mid} />
      </g>)}
      {kind === "frame" && (<g>
        <rect x="90" y="110" width="230" height="280" fill={deep} />
        <rect x="108" y="128" width="194" height="244" fill={light} />
        <rect x="132" y="152" width="146" height="196" fill={mid} opacity=".55" />
        <path d="M132 330l50-70 36 40 24-26 36 56z" fill={deep} opacity=".6" /><circle cx="236" cy="200" r="16" fill={light} />
      </g>)}
      {kind === "resin" && (<g>
        <circle cx="200" cy="250" r="115" fill={light} stroke={deep} strokeWidth="3" />
        {[95, 78, 60, 42, 24].map((r, i) => (<circle key={r} cx="200" cy="250" r={r} fill="none" stroke={i % 2 ? accent : mid} strokeWidth="9" opacity={0.85 - i * 0.08} />))}
        <circle cx="200" cy="250" r="10" fill={deep} /><path d="M120 190c20-36 60-52 96-48" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity=".7" />
      </g>)}
      {kind === "kit" && (<g>
        <rect x="95" y="230" width="220" height="150" fill={deep} />
        <rect x="85" y="200" width="240" height="46" fill={mid} />
        <rect x="190" y="200" width="20" height="180" fill={light} opacity=".85" />
        <path d="M200 200c-40-50-86-20-52 6zM200 200c40-50 86-20 52 6z" fill="none" stroke={light} strokeWidth="9" strokeLinecap="round" />
        <circle cx="140" cy="290" r="10" fill={light} opacity=".5" /><circle cx="270" cy="320" r="12" fill={light} opacity=".5" />
      </g>)}
    </svg>
  );
}
