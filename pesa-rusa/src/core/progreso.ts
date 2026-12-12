// Progresión sin depender de comprar pesas más pesadas: en vez de subir el peso, se suben
// otras palancas en este orden (escalera de progresión):
//   0 base → 1 +reps → 2 +más reps → 3 tempo lento (3-1-1) → 4 pausa isométrica →
//   5 densidad (−25 % de descanso) → 6 pasar a la variante más difícil.
// Los balísticos no se hacen lentos: suben reps y densidad.
import { ejercicio } from '../data/ejercicios';
import { T } from '../data/ejercicios';
import type { Ejercicio, Enfoque, Objetivo, Prescripcion, SesionRegistrada, Sensacion, GrupoMuscular } from './types';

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
    const f: Record<Objetivo, number> = { fuerza: 1, hipertrofia: 1, potencia: 0.8, hiit: 0.8, cardio: 1, mixto: 1, movilidad: 1 };
    return Math.round((e.base * f[objetivo]) / 5) * 5 || 5;
  }
  if (e.tempo === T.getup || e.base <= 3) return e.base;
  const f: Record<Objetivo, number> = { fuerza: 0.7, hipertrofia: 1.15, potencia: 0.8, hiit: 1, cardio: 1.2, mixto: 1, movilidad: 1 };
  return Math.max(3, Math.round(e.base * f[objetivo]));
}

/** Descanso base (s) entre series según objetivo. */
export function descansoBase(objetivo: Objetivo): number {
  const d: Record<Objetivo, number> = { fuerza: 75, hipertrofia: 50, potencia: 60, hiit: 20, cardio: 15, mixto: 45, movilidad: 5 };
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

// ───────────── Calorías ─────────────

/** MET aproximados por tipo de sesión (Compendium of Physical Activities, valores redondeados). */
export const MET_OBJETIVO: Record<Objetivo, number> = {
  fuerza: 5,
  hipertrofia: 5,
  potencia: 6,
  mixto: 6.5,
  cardio: 7,
  hiit: 8,
  movilidad: 2.5,
};

/** kcal estimadas = MET × kg × horas. Es una estimación, no una medición. */
export function kcalEstimadas(objetivo: Objetivo | undefined, segundos: number, pesoCorporal: number): number {
  const met = MET_OBJETIVO[objetivo ?? 'mixto'];
  return Math.round(met * Math.max(30, pesoCorporal) * (segundos / 3600));
}

export function kcalSemana(sesiones: SesionRegistrada[], ahora = Date.now()): number {
  const ini = inicioSemana(ahora);
  return sesiones.filter((s) => s.fecha >= ini).reduce((t, s) => t + (s.kcal ?? 0), 0);
}

// ───────────── Peso de la pesa ─────────────

type Carga = 'pesada' | 'media' | 'ligera';

const LIGEROS = new Set([
  'getup', 'media-getup', 'molino', 'press-inclinado', 'halo', 'alrededor-mundo', 'press-bottoms-up', 'paseo-bottoms-up', 'curl-bottoms-up',
  'snatch', 'medio-snatch', 'paseo-camarero', 'abdominal-turco', 'sentadilla-overhead', 'elevacion-frontal-pesa', 'pajaro-pesa',
  'triceps-tumbado-pesa', 'pullover', 'pullover-abdominal', 'giro-ruso-pesa', 'complejo-pesa',
]);
const PESADOS = new Set(['peso-muerto-pr', 'peso-muerto-sumo', 'swing-ruso', 'swing-desde-suelo', 'sentadilla-goblet', 'sentadilla-sumo', 'paseo-maleta', 'hip-thrust-pesa', 'buenos-dias', 'encogimiento-pesa', 'puente-gluteo-pesa']);

/** Categoría de carga según el ejercicio: el criterio de un entrenador para elegir pesa. */
export function cargaDe(e: Ejercicio): Carga {
  if (LIGEROS.has(e.id)) return 'ligera';
  if (PESADOS.has(e.id)) return 'pesada';
  if (e.patron === 'empuje vertical' || e.principal === 'biceps' || e.principal === 'triceps' || e.principal === 'hombros') return 'ligera';
  if ((e.patron === 'bisagra' || e.patron === 'sentadilla') && !e.unilateral) return 'pesada';
  if (e.patron === 'balistico' && !e.unilateral) return 'pesada';
  return 'media';
}

/**
 * Pesa sugerida (kg) entre las que tiene el usuario. Con una sola pesa, siempre esa.
 * Con varias: pesada → la más pesada, ligera → la más ligera, media → la del medio.
 * Al tope de la escalera (nivel 6) se sugiere subir a la siguiente pesa, si existe.
 */
export function pesaSugerida(e: Ejercicio, pesas: number[], nivel = 0): number | undefined {
  if (e.equipo !== 'pesa rusa') return undefined;
  const orden = [...new Set(pesas.filter((x) => x > 0))].sort((a, b) => a - b);
  if (orden.length === 0) return undefined;
  const carga = cargaDe(e);
  let i = carga === 'pesada' ? orden.length - 1 : carga === 'ligera' ? 0 : Math.floor((orden.length - 1) / 2);
  if (nivel >= NIVEL_MAX && i < orden.length - 1) i++;
  return orden[i];
}

// ───────────── Equilibrio por zonas ─────────────

/** Grupos musculares que cuentan para cada enfoque. */
export const GRUPOS_ENFOQUE: Record<Enfoque, GrupoMuscular[]> = {
  'cuerpo completo': ['cuerpo completo'],
  'tren superior': ['pecho', 'espalda', 'hombros', 'biceps', 'triceps', 'antebrazo'],
  'tren inferior': ['cuadriceps', 'isquios', 'gluteos', 'pantorrillas', 'aductores'],
  pecho: ['pecho'],
  espalda: ['espalda'],
  hombros: ['hombros'],
  brazos: ['biceps', 'triceps', 'antebrazo'],
  piernas: ['cuadriceps', 'isquios', 'pantorrillas', 'aductores'],
  gluteos: ['gluteos'],
  core: ['core', 'oblicuos'],
};

/** Zonas que se usan para equilibrar la semana (sin solapes entre ellas). */
export const ZONAS_EQUILIBRIO: Enfoque[] = ['pecho', 'espalda', 'hombros', 'brazos', 'piernas', 'gluteos', 'core'];

/** Volumen por zona en los últimos `dias`, a partir del volumen por grupo. */
export function volumenPorZona(sesiones: SesionRegistrada[], dias = 7, ahora = Date.now()): Record<string, number> {
  const vol = volumenPorGrupo(sesiones, dias, ahora);
  const res: Record<string, number> = {};
  for (const z of ZONAS_EQUILIBRIO) res[z] = GRUPOS_ENFOQUE[z].reduce((t, g) => t + (vol[g] ?? 0), 0);
  return res;
}
