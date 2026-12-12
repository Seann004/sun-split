import { useState } from 'react';
import { Avatar } from '../components/Avatar';
import { useToast } from '../components/Toast';
import { Card } from '../components/ui';
import type { TripStore } from '../data/TripStore';
import type { Trip } from '../types';

export function Join({ trip, store, uid }: { trip: Trip; store: TripStore; uid: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const pick = async (memberId: string) => {
    setBusy(memberId);
    try {
      await store.joinAs(memberId, uid);
    } catch (e) {
      toast(navigator.onLine ? `Could not join: ${(e as Error).message}` : 'You need internet to join');
      setBusy(null);
    }
  };

  return (
    <div className="pt-safe mx-auto max-w-[480px] px-5 pt-14 pb-10">
      <p className="rise text-center font-hand text-2xl text-sage">you're invited to</p>
      <h1 className="rise mt-1 text-center text-4xl font-semibold" style={{ ['--d' as string]: '80ms' }}>
        {trip.name}
      </h1>
      <Card className="mt-8 space-y-3" delay={160}>
        <h2 className="text-center text-xl font-semibold">Which one is you?</h2>
        <div className="grid grid-cols-2 gap-3">
          {trip.members.map((m) => (
            <button
              key={m.id}
              disabled={!!busy}
              onClick={() => pick(m.id)}
              className="btn-3d flex flex-col items-center gap-1 rounded-3xl bg-card p-4 disabled:opacity-50"
            >
              <Avatar avatar={m.avatar} size={72} animated />
              <span className="text-lg font-semibold">{busy === m.id ? 'Joining…' : m.name}</span>
              {m.uids.length > 0 && busy !== m.id && <span className="text-[11px] text-muted">already on a device, adds this one</span>}
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
