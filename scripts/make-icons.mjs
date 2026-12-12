import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

// Same artwork as src/components/Logo.tsx. `pad` shrinks the art for maskable icons.
const svg = ({ rounded, pad = 0 }) => {
  const s = 1 - pad * 2;
  const t = 64 * pad;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF4D6"/><stop offset="1" stop-color="#F7C873"/></linearGradient>
    <radialGradient id="sun" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#F4845F"/><stop offset="1" stop-color="#E24B2A"/></radialGradient>
  </defs>
  <rect width="64" height="64" ${rounded ? 'rx="16"' : ''} fill="url(#sky)"/>
  <g transform="translate(${t} ${t}) scale(${s})">
    <circle cx="32" cy="38" r="15" fill="url(#sun)"/>
    <g stroke="#E24B2A" stroke-width="2.6" stroke-linecap="round"><path d="M32 13v5M17 19l3 3.5M47 19l-3 3.5M10 32h5M49 32h5"/></g>
  </g>
  <path d="M0 44C14 38 24 40 34 45S54 47 64 42V64H0Z" fill="#7FA37A"/>
  <path d="M0 52C16 47 30 50 42 53S58 53 64 51V64H0Z" fill="#556F59"/>
</svg>`;
};

writeFileSync('public/favicon.svg', svg({ rounded: true }));
const out = [
  ['public/icon-192.png', 192, { rounded: false }],
  ['public/icon-512.png', 512, { rounded: false }],
  ['public/icon-maskable-512.png', 512, { rounded: false, pad: 0.1 }],
  ['public/apple-touch-icon.png', 180, { rounded: false }],
];
for (const [file, size, opts] of out) {
  await sharp(Buffer.from(svg(opts))).resize(size, size).png().toFile(file);
}
console.log('icons done');
