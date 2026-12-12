import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

interface ToastAction {
  label: string;
  onClick: () => void;
}
type Show = (msg: string, action?: ToastAction) => void;

const Ctx = createContext<Show>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ msg: string; action?: ToastAction; key: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const show = useCallback<Show>((msg, action) => {
    setToast({ msg, action, key: Date.now() });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), action ? 6000 : 2200);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-4 pt-safe">
          <div
            key={toast.key}
            role="status"
            className="rise pointer-events-auto mt-3 flex items-center gap-3 rounded-full bg-ink py-2 pr-2 pl-4 text-sm font-semibold text-card shadow-[0_10px_24px_-8px_rgba(0,0,0,.5)]"
          >
            <span className="py-0.5">{toast.msg}</span>
            {toast.action ? (
              <button
                onClick={() => {
                  toast.action!.onClick();
                  setToast(null);
                }}
                className="btn-primary min-h-9 rounded-full px-3.5 text-sm font-bold"
              >
                {toast.action.label}
              </button>
            ) : (
              <span className="w-2" />
            )}
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
