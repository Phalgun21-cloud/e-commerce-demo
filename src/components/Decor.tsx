// Original decorative SVG: hand-drawn underline, brush-stroke divider, rotating text badge.

export function Underline({ className = "", color = "var(--color-accent)" }: { className?: string; color?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 300 24" preserveAspectRatio="none" className={`draw-line pointer-events-none absolute -bottom-2 left-0 h-[0.32em] w-full ${className}`}>
      <path d="M3 15c38-7 84-11 131-9 44 2 92 3 163-4M18 20c60-5 133-7 210-4" fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" style={{ ["--len" as string]: 620 }} />
    </svg>
  );
}

export function BrushDivider({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1200 28" preserveAspectRatio="none" className={`h-5 w-full text-clay ${className}`}>
      <path d="M0 16c120-9 230 6 350-2s210-10 330-2 260 9 380-3c60-6 100-4 140-1v8c-80 3-160 9-260 6-110-3-200-7-330-1S320 31 190 24C110 20 50 22 0 24z" fill="currentColor" />
    </svg>
  );
}

export function RotatingBadge({ text = "Checkout Clothing Store · Your Style. Your Statement. ·", className = "", center = "AK" }: { text?: string; className?: string; center?: string }) {
  return (
    <div className={`h-28 w-28 ${className.includes("absolute") ? "" : "relative "}${className}`} aria-hidden="true">
      <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full animate-spin-slow">
        <defs><path id="badge-circle" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" /></defs>
        <circle cx="60" cy="60" r="58" fill="var(--color-paper)" />
        <text fontSize="10.4" letterSpacing="2.4" fill="var(--color-ink)" fontFamily="var(--font-sans)" style={{ textTransform: "uppercase" }}>
          <textPath href="#badge-circle" textLength="282" lengthAdjust="spacing">{text}</textPath>
        </text>
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-display text-2xl italic text-accent-dark">{center}</span>
    </div>
  );
}

export function Stars({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex gap-0.5 ${className}`} role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
          <defs><linearGradient id={`s${i}-${Math.round(value * 10)}`}><stop offset={`${Math.max(0, Math.min(1, value - i + 1)) * 100}%`} stopColor="currentColor" /><stop offset="0" stopColor="transparent" /></linearGradient></defs>
          <path d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z" fill={`url(#s${i}-${Math.round(value * 10)})`} stroke="currentColor" strokeWidth="1.1" />
        </svg>
      ))}
    </span>
  );
}
