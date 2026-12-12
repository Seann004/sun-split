import { useState } from 'react';
import { AVATAR_COLORS, AVATAR_SHAPES, COLOR_NAMES } from '../constants/avatars';
import { useTilt } from '../hooks/useTilt';
import { useTripData } from '../hooks/useTripData';
import { sphereVars } from '../lib/color';
import { Avatar } from './Avatar';
import { BottomSheet } from './BottomSheet';
import { useToast } from './Toast';
import { Field, PrimaryButton, inputCls } from './ui';

export function ProfileSheet({ memberId, onClose }: { memberId: string; onClose: () => void }) {
  const { trip, me, store, expenses, settlements } = useTripData();
  const toast = useToast();
  const member = trip.members.find((m) => m.id === memberId)!;
  const [name, setName] = useState(member.name);
  const [shape, setShape] = useState(member.avatar?.shape ?? AVATAR_SHAPES[0]);
  const [color, setColor] = useState(member.avatar?.color ?? AVATAR_COLORS[0]);
  const tilt = useTilt<HTMLDivElement>(14);
  const isMe = memberId === me.id;
  // Only someone with no expenses or payments can be removed, so balances never change underneath.
  const involved =
    expenses.some((e) => e.paidBy === memberId || (e.shares[memberId] ?? 0) > 0 || e.splitAmong?.includes(memberId)) ||
    settlements.some((s) => s.from === memberId || s.to === memberId);
  const canRemove = !isMe && trip.members.length > 2 && !involved;
  const remove = () => {
    store.updateTrip({
      members: trip.members.filter((m) => m.id !== memberId),
      memberUids: trip.memberUids.filter((u) => !member.uids.includes(u)),
    });
    toast(`${member.name} removed`);
    onClose();
  };

  const save = () => {
    const members = trip.members.map((m) => (m.id === memberId ? { ...m, name: name.trim() || m.name, avatar: { shape, color } } : m));
    store.updateTrip({ members });
    toast('Profile saved');
    onClose();
  };

  return (
    <BottomSheet
      title={isMe ? 'Your profile' : `${member.name}'s profile`}
      onClose={onClose}
      footer={
        <PrimaryButton onClick={save} disabled={!name.trim()}>
          Save profile
        </PrimaryButton>
      }
    >
      <div
        ref={tilt}
        className="tilt relative mx-auto mt-2 flex h-48 items-center justify-center overflow-hidden rounded-[1.75rem]"
        style={{ background: 'radial-gradient(120% 90% at 50% 110%, #F2B544 0%, #F7D9A0 45%, #FFF4D6 100%)' }}
      >
        <div className="absolute bottom-0 h-10 w-full bg-gradient-to-t from-[#7FA37A]/50 to-transparent" />
        <div className="float" style={{ transform: 'translateZ(40px)' }}>
          <Avatar avatar={{ shape, color }} size={128} animated title={`Preview: ${shape}`} />
        </div>
      </div>
      <p className="mt-2 text-center font-hand text-xl text-sage">{name.trim() || 'Your name'}</p>

      <div className="mt-3">
        <Field label="Name">
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} maxLength={24} />
        </Field>
      </div>

      <h3 className="mt-5 mb-2 font-sans text-[11px] font-bold tracking-[0.08em] text-muted uppercase">Shape</h3>
      <div className="grid grid-cols-5 gap-2">
        {AVATAR_SHAPES.map((s) => (
          <button
            key={s}
            type="button"
            aria-label={`Shape: ${s}`}
            aria-pressed={shape === s}
            onClick={() => setShape(s)}
            className={`flex aspect-square items-center justify-center rounded-2xl transition ${
              shape === s ? 'bg-sage-soft ring-2 ring-sage' : 'btn-3d bg-card'
            }`}
          >
            <Avatar avatar={{ shape: s, color }} size={40} animated={shape === s} />
          </button>
        ))}
      </div>

      <h3 className="mt-5 mb-2 font-sans text-[11px] font-bold tracking-[0.08em] text-muted uppercase">Colour</h3>
      <div className="grid grid-cols-5 gap-3 pb-2">
        {AVATAR_COLORS.map((c, i) => (
          <button
            key={c}
            type="button"
            aria-label={`Colour ${COLOR_NAMES[i]}`}
            aria-pressed={color === c}
            onClick={() => setColor(c)}
            className={`flex aspect-square items-center justify-center rounded-2xl transition ${color === c ? 'bg-sage-soft ring-2 ring-sage' : ''}`}
          >
            <span className={`sphere block h-9 w-9 rounded-full transition-transform ${color === c ? 'scale-110' : ''}`} style={sphereVars(c)} />
          </button>
        ))}
      </div>
      {canRemove && (
        <button onClick={remove} className="mt-3 min-h-11 w-full text-sm font-bold text-primary">
          Remove {member.name} from this trip
        </button>
      )}
    </BottomSheet>
  );
}
