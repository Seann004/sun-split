import { navigate } from '../hooks/useHashRoute';

export type Tab = 'home' | 'activity' | 'settings';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z' },
  { id: 'activity', label: 'Activity', icon: 'M4 6h16M4 12h16M4 18h10' },
  {
    id: 'settings',
    label: 'Settings',
    icon: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.6 7.6 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.6 7.6 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z',
  },
];

export function TabBar({ tripId, active }: { tripId: string; active: Tab }) {
  return (
    <nav
      className="fixed inset-x-0 z-30 flex justify-center px-4"
      style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div className="card-3d flex w-full max-w-[360px] gap-1 !rounded-[1.75rem] p-1.5 backdrop-blur">
        {TABS.map((t) => {
          const on = active === t.id;
          return (
            <button
              key={t.id}
              onClick={() => navigate(`/t/${tripId}${t.id === 'home' ? '' : `/${t.id}`}`, true)}
              aria-label={t.label}
              aria-current={on ? 'page' : undefined}
              className={`flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-[1.3rem] text-xs font-bold transition-all duration-300 ${
                on ? 'btn-primary' : 'text-muted'
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d={t.icon} />
              </svg>
              {on && <span>{t.label}</span>}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function Fab({ onClick }: { onClick: () => void }) {
  return (
    <button
      aria-label="Add expense"
      onClick={onClick}
      style={{
        right: 'max(1.25rem, calc(50% - 240px + 1.25rem))',
        bottom: 'calc(max(0.75rem, env(safe-area-inset-bottom)) + 4.75rem)',
      }}
      className="btn-primary glow fixed z-30 flex h-16 w-16 items-center justify-center rounded-full"
    >
      <svg viewBox="0 0 24 24" className="h-8 w-8" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  );
}

export function OfflinePill({ online, pending }: { online: boolean; pending: boolean }) {
  if (online && !pending) return null;
  const text = !online ? (pending ? 'Offline, will sync' : 'Offline') : 'Syncing…';
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex justify-center pt-safe">
      <div className="rise mt-2 flex items-center gap-1.5 rounded-full bg-ink/90 px-3 py-1 text-xs font-semibold text-card shadow-lg">
        <span className={`h-1.5 w-1.5 rounded-full ${online ? 'bg-sun' : 'bg-primary'}`} />
        {text}
      </div>
    </div>
  );
}
