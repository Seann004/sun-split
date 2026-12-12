import type { Avatar } from '../types';

export const AVATAR_SHAPES = ['clover', 'flower', 'triangle', 'square', 'pebble', 'ghost', 'round', 'drop', 'star', 'robot'] as const;
export type AvatarShape = (typeof AVATAR_SHAPES)[number];

/** Warm, natural tones to match the sunrise theme. */
export const AVATAR_COLORS = [
  '#E24B2A', // vermilion
  '#F08A3C', // tangerine
  '#F2B544', // sun
  '#7FA37A', // leaf
  '#556F59', // sage
  '#2A9D8F', // lagoon
  '#2F7FB8', // sky
  '#7357C2', // dusk
  '#C2457A', // berry
  '#8C5A3C', // earth
] as const;

export const COLOR_NAMES = ['vermilion', 'tangerine', 'sun', 'leaf', 'sage', 'lagoon', 'sky', 'dusk', 'berry', 'earth'];

export const defaultAvatar = (index: number): Avatar => ({
  shape: AVATAR_SHAPES[(index * 3) % AVATAR_SHAPES.length],
  color: AVATAR_COLORS[(index * 4 + 2) % AVATAR_COLORS.length],
});
