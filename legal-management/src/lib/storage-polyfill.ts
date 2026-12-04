// Si el navegador bloquea localStorage (p. ej., en un visor embebido), usa memoria.
function memory(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; },
    clear: () => m.clear(),
    getItem: (k) => (m.has(k) ? m.get(k)! : null),
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}
for (const name of ['localStorage', 'sessionStorage'] as const) {
  try {
    const s = window[name];
    s.setItem('__lm', '1');
    s.removeItem('__lm');
  } catch {
    Object.defineProperty(window, name, { value: memory(), configurable: true });
  }
}
export const PREVIEW = import.meta.env.VITE_PREVIEW === '1';
