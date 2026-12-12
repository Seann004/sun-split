import { useId, type ReactNode } from 'react';
import { defaultAvatar } from '../constants/avatars';
import { darken, lighten } from '../lib/color';
import type { Avatar as AvatarT } from '../types';

function starPoints(cx: number, cy: number, outer: number, inner: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

/** Each shape: body drawn with `fill`, and where its eyes sit. */
function shape(name: string, fill: string, edge: string): { body: ReactNode; eyeY: number } {
  switch (name) {
    case 'clover':
      return {
        eyeY: 50,
        body: (
          <g fill={fill}>
            <circle cx="50" cy="30" r="20" />
            <circle cx="70" cy="50" r="20" />
            <circle cx="50" cy="70" r="20" />
            <circle cx="30" cy="50" r="20" />
            <circle cx="50" cy="50" r="24" />
          </g>
        ),
      };
    case 'flower':
      return {
        eyeY: 52,
        body: (
          <g fill={fill}>
            {[0, 1, 2, 3, 4].map((k) => {
              const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
              return <circle key={k} cx={50 + 22 * Math.cos(a)} cy={52 + 22 * Math.sin(a)} r="17" />;
            })}
            <circle cx="50" cy="52" r="25" />
          </g>
        ),
      };
    case 'triangle':
      return {
        eyeY: 62,
        body: <polygon points="50,20 84,78 16,78" fill={fill} stroke={fill} strokeWidth="14" strokeLinejoin="round" />,
      };
    case 'square':
      return { eyeY: 50, body: <rect x="16" y="16" width="68" height="68" rx="22" fill={fill} /> };
    case 'pebble':
      return {
        eyeY: 50,
        body: <path d="M50 18C78 18 90 38 88 58C86 80 66 88 48 86C26 84 12 70 14 50C16 30 28 18 50 18Z" fill={fill} />,
      };
    case 'ghost':
      return {
        eyeY: 48,
        body: <path d="M20 50A30 30 0 0 1 80 50V84Q72.5 76 65 84Q57.5 92 50 84Q42.5 76 35 84Q27.5 92 20 84Z" fill={fill} />,
      };
    case 'drop':
      return {
        eyeY: 62,
        body: <path d="M50 10C62 30 80 44 80 63A30 30 0 0 1 20 63C20 44 38 30 50 10Z" fill={fill} />,
      };
    case 'star':
      return {
        eyeY: 56,
        body: <polygon points={starPoints(50, 55, 38, 19)} fill={fill} stroke={fill} strokeWidth="9" strokeLinejoin="round" />,
      };
    case 'robot':
      return {
        eyeY: 54,
        body: (
          <g>
            <line x1="50" y1="12" x2="50" y2="26" stroke={edge} strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="50" cy="11" r="5.5" fill={fill} />
            <rect x="10" y="44" width="10" height="20" rx="4" fill={edge} />
            <rect x="80" y="44" width="10" height="20" rx="4" fill={edge} />
            <rect x="17" y="24" width="66" height="60" rx="18" fill={fill} />
          </g>
        ),
      };
    case 'round':
    default:
      return { eyeY: 52, body: <circle cx="50" cy="52" r="34" fill={fill} /> };
  }
}

export function Avatar(props: { avatar?: AvatarT; size?: number; animated?: boolean; className?: string; title?: string }) {
  const { size = 40, animated = false } = props;
  const avatar = props.avatar ?? defaultAvatar(0);
  const raw = useId().replace(/[^a-zA-Z0-9]/g, '');
  const body = `av-b-${raw}`;
  const hi = `av-h-${raw}`;
  const blur = `av-f-${raw}`;
  const light = lighten(avatar.color, 0.45);
  const dark = darken(avatar.color, 0.35);
  const { body: shapeEl, eyeY } = shape(avatar.shape, `url(#${body})`, dark);

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={props.className}
      // Decorative next to a visible name; announced only when given a title.
      role={props.title ? 'img' : undefined}
      aria-label={props.title}
      aria-hidden={props.title ? undefined : true}
      style={{ overflow: 'visible' }}
    >
      <defs>
        <radialGradient id={body} cx="38" cy="30" r="72" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={light} />
          <stop offset="0.5" stopColor={avatar.color} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
        <radialGradient id={hi} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <filter id={blur} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
      </defs>
      <ellipse cx="50" cy="95" rx="27" ry="4.5" fill="#3a2410" opacity="0.22" filter={`url(#${blur})`} />
      <g className={animated ? 'bob' : undefined}>
        {shapeEl}
        <ellipse cx="37" cy="31" rx="13" ry="7.5" fill={`url(#${hi})`} transform="rotate(-28 37 31)" />
        <g className={animated ? 'blink' : undefined}>
          <ellipse cx="42" cy={eyeY} rx="3.8" ry="5.6" fill="#fffdf4" />
          <ellipse cx="58" cy={eyeY} rx="3.8" ry="5.6" fill="#fffdf4" />
        </g>
      </g>
    </svg>
  );
}
