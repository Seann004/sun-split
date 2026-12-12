/** Sunrise over hills. Also the source for the app icons (scripts/make-icons.mjs). */
export function Logo({ size = 72 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden className="drop-shadow-[0_10px_14px_rgba(196,70,30,.35)]">
      <defs>
        <linearGradient id="logo-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF4D6" />
          <stop offset="1" stopColor="#F7C873" />
        </linearGradient>
        <radialGradient id="logo-sun" cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#F4845F" />
          <stop offset="1" stopColor="#E24B2A" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#logo-sky)" />
      <circle cx="32" cy="38" r="15" fill="url(#logo-sun)" />
      <g stroke="#E24B2A" strokeWidth="2.6" strokeLinecap="round">
        <path d="M32 13v5M17 19l3 3.5M47 19l-3 3.5M10 32h5M49 32h5" />
      </g>
      <path d="M0 44C14 38 24 40 34 45S54 47 64 42V64H0Z" fill="#7FA37A" />
      <path d="M0 52C16 47 30 50 42 53S58 53 64 51V64H0Z" fill="#556F59" />
    </svg>
  );
}
