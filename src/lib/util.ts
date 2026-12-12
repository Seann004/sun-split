export function randomId(len = 20): string {
  const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

export async function shareOrDownload(filename: string, data: string | Blob, mime = 'text/csv') {
  const file = new File([data], filename, { type: data instanceof Blob ? data.type : mime });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Pulls a trip id out of an invite link or a bare code. */
export function extractTripId(input: string): string | null {
  const s = input.trim();
  const m = s.match(/\/t\/([A-Za-z0-9_-]{6,})/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{6,}$/.test(s) ? s : null;
}

export const inviteLink = (tripId: string) => `${location.origin}/#/t/${tripId}`;

const TRIP_KEY = 'sunsplit.tripId';
export const savedTripId = () => localStorage.getItem(TRIP_KEY) ?? localStorage.getItem('splitter.tripId');
export const saveTripId = (id: string) => localStorage.setItem(TRIP_KEY, id);
export const clearTripId = () => localStorage.removeItem(TRIP_KEY);
