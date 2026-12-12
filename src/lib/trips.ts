/** Trips this device has opened, newest first. Kept in localStorage. */
export interface SavedTrip {
  id: string;
  name: string;
  openedAt: number;
}

const KEY = 'sunsplit.trips';

export function listTrips(): SavedTrip[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as SavedTrip[];
    return list.sort((a, b) => b.openedAt - a.openedAt);
  } catch {
    return [];
  }
}

export function rememberTrip(id: string, name: string) {
  const list = listTrips().filter((t) => t.id !== id);
  list.unshift({ id, name, openedAt: Date.now() });
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, 30)));
}

export function forgetTrip(id: string) {
  localStorage.setItem(KEY, JSON.stringify(listTrips().filter((t) => t.id !== id)));
}
