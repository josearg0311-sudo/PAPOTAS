// Progresión con UNA sola pesa de 16 kg: en vez de subir el peso, se suben otras palancas
// en este orden (escalera de progresión):
//   0 base → 1 +reps → 2 +más reps → 3 tempo lento (3-1-1) → 4 pausa isométrica →
//   5 densidad (−25 % de descanso) → 6 pasar a la variante más difícil.
// Los balísticos no se hacen lentos: suben reps y densidad.
import { ejercicio } from '../data/ejercicios';
import { T } from '../data/ejercicios';
import type { Ejercicio, Objetivo, Prescripcion, SesionRegistrada, Sensacion, GrupoMuscular } from './types';

export const NIVEL_MAX = 6;

export interface EstadoProgresion {
  ejercicioId: string;
  nivel: number; // 0..NIVEL_MAX
  /** Sesiones seguidas calificadas como "justo" (3) sin subir. */
  justos: number;
  actualizado: number;
}

export const DESCRIPCION_NIVEL: readonly string[] = [
  'Base',
  'Más repeticiones',
  'Aún más repeticiones',
  'Tempo lento 3-1-1',
  'Pausa isométrica de 2 s',
  'Menos descanso (densidad)',
  'Listo para la variante difícil',
];

const esBalistico = (e: Ejercicio) => e.patron === 'balistico';

/** Repeticiones/segundos base según el objetivo de la sesión. */
export function cantidadBase(e: Ejercicio, objetivo: Objetivo): number {
  if (e.modo === 'tiempo') {
    const f: Record<Objetivo, number> = { fuerza: 1, hipertrofia: 1, potencia: 0.8, acondicionamiento: 0.8, core: 1, movilidad: 1, completo: 1 };
    return Math.round((e.base * f[objetivo]) / 5) * 5 || 5;
  }
  if (e.tempo === T.getup || e.base <= 3) return e.base;
  const f: Record<Objetivo, number> = { fuerza: 0.7, hipertrofia: 1.15, potencia: 0.8, acondicionamiento: 1, core: 1, movilidad: 1, completo: 1 };
  return Math.max(3, Math.round(e.base * f[objetivo]));
}

/** Descanso base (s) entre series según objetivo. */
export function descansoBase(objetivo: Objetivo): number {
  const d: Record<Objetivo, number> = { fuerza: 75, hipertrofia: 50, potencia: 60, acondicionamiento: 20, core: 20, movilidad: 5, completo: 45 };
  return d[objetivo];
}

/** Prescripción final de un ejercicio aplicando su nivel de progresión. */
export function prescribir(e: Ejercicio, objetivo: Objetivo, nivel = 0, descanso = descansoBase(objetivo)): Prescripcion {
  const n = Math.max(0, Math.min(NIVEL_MAX, Math.round(nivel)));
  let cantidad = cantidadBase(e, objetivo);
  let tempo = e.tempo;
  let isometrico = 0;
  let desc = descanso;
  const notas: string[] = [];

  if (e.modo === 'tiempo') {
    cantidad += 5 * Math.min(n, 5);
    if (n >= 5) desc = Math.round(desc * 0.75);
  } else if (esBalistico(e) || e.tempo === T.getup || e.base <= 3) {
    // Balísticos y get-ups: más volumen y densidad, nunca tempo lento.
    const paso = e.base <= 3 ? 0 : Math.max(1, Math.round(cantidad * 0.15));
    cantidad += paso * Math.min(n, 4);
    if (e.base <= 3 && n >= 3) cantidad += 1;
    if (n >= 5) desc = Math.round(desc * 0.75);
  } else {
    const paso = Math.max(1, Math.round(cantidad * 0.15));
    if (n === 1) cantidad += paso;
    if (n === 2) cantidad += paso * 2;
    if (n >= 3) {
      cantidad += paso;
      tempo = [Math.max(3, e.tempo[0]), Math.max(1, e.tempo[1]), Math.min(1, e.tempo[2]), e.tempo[3]];
      notas.push('Tempo 3-1-1: baja en 3, pausa 1, sube en 1.');
    }
    if (n >= 4) {
      isometrico = 2;
      notas.push('Pausa de 2 s en la posición más difícil.');
    }
    if (n >= 5) desc = Math.round(desc * 0.75);
  }
  if (n >= 5) notas.push('Descanso reducido.');
  if (n >= NIVEL_MAX && e.progresion) {
    const sig = ejercicio(e.progresion);
    if (sig) notas.push(`Ya puedes probar: ${sig.nombre}.`);
  }
  return { ejercicioId: e.id, cantidad, modo: e.modo, tempo, isometrico, descanso: Math.max(0, desc), nota: notas.join(' ') || undefined };
}

/**
 * Actualiza la progresión de los ejercicios de una sesión según la sensación (1–5).
 * 1 muy fácil: +2 · 2 fácil: +1 · 3 justo: +1 cada dos sesiones · 4 duro: se mantiene · 5 al límite: −1.
 * Si la sesión no se completó, no se sube.
 */
export function actualizarProgresion(
  previos: Record<string, EstadoProgresion>,
  ejercicioIds: string[],
  sensacion: Sensacion,
  completada: boolean,
  ahora = Date.now(),
): EstadoProgresion[] {
  const unicos = [...new Set(ejercicioIds)];
  return unicos.map((id) => {
    const p = previos[id] ?? { ejercicioId: id, nivel: 0, justos: 0, actualizado: 0 };
    let { nivel, justos } = p;
    if (sensacion === 5) {
      nivel -= 1;
      justos = 0;
    } else if (!completada || sensacion === 4) {
      justos = 0;
    } else if (sensacion === 1) {
      nivel += 2;
      justos = 0;
    } else if (sensacion === 2) {
      nivel += 1;
      justos = 0;
    } else {
      justos += 1;
      if (justos >= 2) {
        nivel += 1;
        justos = 0;
      }
    }
    return { ejercicioId: id, nivel: Math.max(0, Math.min(NIVEL_MAX, nivel)), justos, actualizado: ahora };
  });
}

// ───────────── Estadísticas ─────────────

const DIA = 86_400_000;

/** Lunes 00:00 (hora local) de la semana de `t`. */
export function inicioSemana(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  const dia = (d.getDay() + 6) % 7; // 0 = lunes
  d.setDate(d.getDate() - dia);
  return d.getTime();
}

export interface ResumenSemana {
  inicio: number;
  sesiones: number;
  minutos: number;
  reps: number;
}

export function resumenSemanas(sesiones: SesionRegistrada[], semanas = 8, ahora = Date.now()): ResumenSemana[] {
  const actual = inicioSemana(ahora);
  const res: ResumenSemana[] = [];
  for (let i = semanas - 1; i >= 0; i--) {
    const d = new Date(actual);
    d.setDate(d.getDate() - 7 * i);
    res.push({ inicio: d.getTime(), sesiones: 0, minutos: 0, reps: 0 });
  }
  for (const s of sesiones) {
    const ini = inicioSemana(s.fecha);
    const sem = res.find((r) => r.inicio === ini);
    if (!sem) continue;
    sem.sesiones++;
    sem.minutos += s.segundos / 60;
    sem.reps += s.repsTotales;
  }
  res.forEach((r) => (r.minutos = Math.round(r.minutos)));
  return res;
}

/** Semanas consecutivas (hasta la actual o la anterior) con al menos una sesión. */
export function rachaSemanas(sesiones: SesionRegistrada[], ahora = Date.now()): number {
  const semanas = new Set(sesiones.map((s) => inicioSemana(s.fecha)));
  let cursor = inicioSemana(ahora);
  if (!semanas.has(cursor)) cursor = inicioSemana(cursor - DIA); // la semana actual aún puede estar en curso
  let n = 0;
  while (semanas.has(cursor)) {
    n++;
    cursor = inicioSemana(cursor - DIA);
  }
  return n;
}

/** Volumen relativo por grupo muscular (principal 1, secundarios 0.5) en los últimos `dias`. */
export function volumenPorGrupo(sesiones: SesionRegistrada[], dias = 28, ahora = Date.now()): Partial<Record<GrupoMuscular, number>> {
  const desde = ahora - dias * DIA;
  const vol: Partial<Record<GrupoMuscular, number>> = {};
  for (const s of sesiones) {
    if (s.fecha < desde) continue;
    for (const [id, cant] of Object.entries(s.porEjercicio)) {
      const e = ejercicio(id);
      if (!e) continue;
      const unidades = e.modo === 'tiempo' ? cant / 3 : cant; // 3 s ≈ 1 rep
      vol[e.principal] = (vol[e.principal] ?? 0) + unidades;
      for (const g of e.secundarios) vol[g] = (vol[g] ?? 0) + unidades * 0.5;
    }
  }
  return vol;
}

/** Récord por ejercicio: lo máximo hecho en una sesión. */
export function mejoresMarcas(sesiones: SesionRegistrada[]): Record<string, { cantidad: number; fecha: number }> {
  const m: Record<string, { cantidad: number; fecha: number }> = {};
  for (const s of sesiones) {
    for (const [id, cant] of Object.entries(s.porEjercicio)) {
      if (!m[id] || cant > m[id].cantidad) m[id] = { cantidad: cant, fecha: s.fecha };
    }
  }
  return m;
}
