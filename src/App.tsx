import { useEffect, useState } from 'react';
import type { Tab } from './components/TabBar';
import { DEMO_ID, DEMO_UID } from './data/memoryStore';
import { ensureUid, firebaseConfigured } from './firebase';
import { navigate, useHashRoute } from './hooks/useHashRoute';
import { savedTripId } from './lib/util';
import { Onboarding } from './pages/Onboarding';
import { TripApp } from './pages/TripApp';

function useAnonUid() {
  const [uid, setUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!firebaseConfigured) return;
    ensureUid()
      .then(setUid)
      .catch((e) =>
        setError(
          navigator.onLine
            ? `Sign in failed: ${e.message}. Is Anonymous auth enabled in Firebase?`
            : 'You need internet the first time you open the app.',
        ),
      );
  }, []);
  return { uid, error };
}

export default function App() {
  const { path, query } = useHashRoute();
  const { uid, error } = useAnonUid();

  const atRoot = path[0] !== 't' || !path[1];
  // "#/" reopens the last trip; "#/trips" always shows the trip list.
  const showList = path[0] === 'trips';
  useEffect(() => {
    const saved = savedTripId();
    if (atRoot && !showList && saved) navigate(`/t/${saved}`, true);
  }, [atRoot, showList]);

  if (atRoot) return <Onboarding uid={uid} authError={error} />;

  const tripId = path[1];
  const tab: Tab = path[2] === 'activity' || path[2] === 'settings' ? path[2] : 'home';

  if (tripId === DEMO_ID) return <TripApp tripId={tripId} tab={tab} uid={DEMO_UID} query={query} />;
  if (!firebaseConfigured) return <Onboarding uid={null} authError="This app isn't connected to Firebase yet." />;
  if (error) return <Onboarding uid={null} authError={error} />;
  if (!uid) return <div className="flex min-h-dvh items-center justify-center text-muted">Starting…</div>;
  return <TripApp key={tripId} tripId={tripId} tab={tab} uid={uid} query={query} />;
}
