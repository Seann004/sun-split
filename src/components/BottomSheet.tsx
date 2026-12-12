import { useEffect, useState, type ReactNode } from 'react';

/** Height hidden by the on-screen keyboard (iOS overlays it instead of resizing). */
function useKeyboardInset() {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setInset(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);
  return inset;
}

export function BottomSheet(props: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  headerRight?: ReactNode;
}) {
  const keyboard = useKeyboardInset();
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') props.onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-x-0 top-0 z-40 flex items-end justify-center" style={{ bottom: keyboard }}>
      <div className="animate-fade absolute inset-0 bg-[#1a0f05]/45 backdrop-blur-[2px]" onClick={props.onClose} />
      <div
        role="dialog"
        aria-label={props.title}
        style={keyboard ? { maxHeight: `calc(100% - 1rem)` } : undefined}
        className="animate-sheet relative flex max-h-[92dvh] w-full max-w-[480px] flex-col rounded-t-[2rem] bg-card shadow-[0_-12px_40px_-12px_rgba(60,30,5,.45),inset_0_1px_0_rgba(255,255,255,.7)]"
      >
        <div className="absolute top-2 left-1/2 h-1.5 w-11 -translate-x-1/2 rounded-full bg-line" />
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <button onClick={props.onClose} className="-ml-2 min-h-11 px-2 font-medium text-muted">
            Cancel
          </button>
          <h2 className="text-lg font-semibold">{props.title}</h2>
          <div className="min-w-14 text-right">{props.headerRight}</div>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-4">{props.children}</div>
        {props.footer && <div className={`border-t border-line/70 px-5 pt-3 ${keyboard ? 'pb-3' : 'pb-sheet'}`}>{props.footer}</div>}
      </div>
    </div>
  );
}
