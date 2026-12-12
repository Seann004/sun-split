import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';

export function Segmented<T extends string>(props: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={`inset-3d flex rounded-2xl p-1 ${props.className ?? ''}`}>
      {props.options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={props.value === o.value}
          onClick={() => props.onChange(o.value)}
          className={`min-h-9 flex-1 rounded-xl px-2 text-sm font-semibold transition-all duration-200 ${
            props.value === o.value ? 'btn-3d bg-pill text-ink' : 'text-muted'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PrimaryButton({ className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className={`btn-primary min-h-13 w-full rounded-2xl px-4 text-base font-bold tracking-wide disabled:opacity-40 disabled:saturate-50 ${className}`}
    />
  );
}

export function SecondaryButton({ className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className={`btn-3d min-h-11 rounded-2xl bg-card px-4 text-sm font-semibold text-ink disabled:opacity-40 ${className}`}
    />
  );
}

export function Field(props: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-bold tracking-[0.08em] text-muted uppercase">{props.label}</span>
      {props.children}
      {props.hint && <span className="mt-1.5 block text-xs text-muted">{props.hint}</span>}
    </label>
  );
}

export const inputCls =
  'inset-3d w-full min-h-12 rounded-2xl border border-transparent px-3.5 outline-none transition focus:border-primary/60 focus:bg-card';

export function Card(props: { children: ReactNode; className?: string; delay?: number; style?: CSSProperties }) {
  return (
    <div
      className={`card-3d rise p-4 ${props.className ?? ''}`}
      style={{ ['--d' as string]: `${props.delay ?? 0}ms`, ...props.style }}
    >
      {props.children}
    </div>
  );
}

export function SectionTitle(props: { children: ReactNode; aside?: ReactNode; note?: string }) {
  return (
    <div className={`mb-3 flex justify-between gap-2 ${props.note ? "items-end" : "items-center"}`}>
      <div>
        <h2 className="text-lg leading-tight font-semibold">{props.children}</h2>
        {props.note && <p className="font-hand text-base leading-none text-sage">{props.note}</p>}
      </div>
      {props.aside}
    </div>
  );
}

export function Chip(props: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={props.onClick}
      className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap transition ${
        props.active ? 'btn-primary' : 'btn-3d bg-card text-ink'
      }`}
    >
      {props.children}
    </button>
  );
}

/** Coloured 3D tile used for category icons. */
export function IconTile(props: { color: string; light: string; children: ReactNode; size?: number }) {
  const s = props.size ?? 42;
  return (
    <span
      className="relative flex shrink-0 items-center justify-center rounded-[14px]"
      style={{
        width: s,
        height: s,
        fontSize: s * 0.5,
        background: `linear-gradient(145deg, ${props.light}55, ${props.color}30)`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,.6), inset 0 -2px 0 ${props.color}25, 0 4px 10px -4px ${props.color}80`,
      }}
    >
      {props.children}
    </span>
  );
}
