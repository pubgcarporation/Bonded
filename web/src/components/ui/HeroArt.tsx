export function HeroArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 160" fill="none" className={className} aria-hidden>
  <defs>
    <linearGradient id="hl1" x1="40" y1="30" x2="130" y2="100" gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#e4dcff"/>
      <stop offset="1" stopColor="#9d7bff"/>
    </linearGradient>
    <linearGradient id="hl2" x1="70" y1="60" x2="160" y2="130" gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#9d7bff"/>
      <stop offset="1" stopColor="#5b21b6"/>
    </linearGradient>
  </defs>
  <ellipse cx="100" cy="82" rx="92" ry="30" transform="rotate(-18 100 82)" stroke="#c4b5fd" strokeOpacity="0.5" strokeWidth="1.2"/>
  <g transform="rotate(38 100 80)" className="float-slow" style={{ transformOrigin: "100px 80px" }}>
    <rect x="52" y="52" width="72" height="42" rx="21" stroke="url(#hl1)" strokeWidth="15"/>
    <rect x="76" y="66" width="72" height="42" rx="21" stroke="#0c0824" strokeWidth="22"/>
    <rect x="76" y="66" width="72" height="42" rx="21" stroke="url(#hl2)" strokeWidth="15"/>
  </g>
  <path className="twinkle" d="M30 30l2.2 6.3 6.3 2.2-6.3 2.2L30 47l-2.2-6.3-6.3-2.2 6.3-2.2z" fill="#c4b5fd"/>
  <path className="twinkle" style={{ animationDelay: "0.8s" }} d="M176 38l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" fill="#e4dcff"/>
  <path className="twinkle" style={{ animationDelay: "1.6s" }} d="M160 128l1.4 3.8 3.8 1.4-3.8 1.4-1.4 3.8-1.4-3.8-3.8-1.4 3.8-1.4z" fill="#a78bfa"/>
    </svg>
  );
}
