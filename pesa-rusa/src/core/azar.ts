// Generador pseudoaleatorio con semilla (mulberry32): misma semilla → misma rutina.
export type Azar = () => number;

export function crearAzar(semilla: number): Azar {
  let a = semilla >>> 0 || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Elige un elemento ponderado. Devuelve undefined si la lista está vacía o todos los pesos son 0. */
export function elegirPonderado<T>(items: readonly T[], peso: (x: T) => number, azar: Azar): T | undefined {
  const pesos = items.map((x) => Math.max(0, peso(x)));
  const total = pesos.reduce((s, w) => s + w, 0);
  if (total <= 0) return undefined;
  let r = azar() * total;
  for (let i = 0; i < items.length; i++) {
    r -= pesos[i] ?? 0;
    if (r < 0) return items[i];
  }
  return items[items.length - 1];
}

export function barajar<T>(items: readonly T[], azar: Azar): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    const tmp = a[i] as T;
    a[i] = a[j] as T;
    a[j] = tmp;
  }
  return a;
}
