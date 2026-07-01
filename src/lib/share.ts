// ─── Shareable State (URL + localStorage) ────────────────────────────────────

const STORAGE_KEY = 'cipherforge:last-source';

function encode(code: string): string {
  return btoa(unescape(encodeURIComponent(code)));
}
function decode(raw: string): string | null {
  try { return decodeURIComponent(escape(atob(raw))); } catch { return null; }
}

export function readInitialSource(fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const hash = window.location.hash.replace(/^#src=/, '');
  if (hash) {
    const fromHash = decode(hash);
    if (fromHash) return fromHash;
  }
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const fromStorage = decode(stored);
      if (fromStorage) return fromStorage;
    }
  } catch { /* storage unavailable */ }
  return fallback;
}

export function persistSource(code: string): void {
  if (typeof window === 'undefined') return;
  try { localStorage.setItem(STORAGE_KEY, encode(code)); } catch { /* noop */ }
}

export function buildShareUrl(code: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#src=${encode(code)}`;
}
