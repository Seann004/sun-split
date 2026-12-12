import type { CategoryId } from '../types';

/** 3D category artwork (Fluent Emoji 3D, MIT, Microsoft). Decorative: the label sits next to it. */
export function CategoryIcon(props: { id: CategoryId | string; size?: number; className?: string }) {
  const s = props.size ?? 24;
  return (
    <img
      src={`/categories/${props.id}.webp`}
      alt=""
      aria-hidden
      width={s}
      height={s}
      draggable={false}
      decoding="async"
      className={`pointer-events-none shrink-0 select-none drop-shadow-[0_3px_3px_rgba(60,30,5,0.28)] ${props.className ?? ''}`}
      style={{ width: s, height: s }}
    />
  );
}
