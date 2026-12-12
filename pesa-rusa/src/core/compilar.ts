// Convierte una Rutina (bloques, formatos) en la lista lineal de pasos que reproduce el temporizador.
import { ejercicio } from '../data/ejercicios';
import type { Bloque, Paso, Prescripcion, Rutina, Tempo } from './types';

export interface OpcionesCompilar {
  /** Segundos de "Prepárate" al empezar. */
  preparacion: number;
  /** Segundos para cambiar de lado en unilaterales. */
  cambioLado: number;
  /** true: en ejercicios por reps, espera a que el usuario toque "Hecho". */
  repsManual: boolean;
  /** Segundos extra en cada descanso (ajuste del usuario). */
  descansoExtra: number;
}

export const OPCIONES_COMPILAR: OpcionesCompilar = { preparacion: 10, cambioLado: 5, repsManual: false, descansoExtra: 0 };

export const duracionRep = (tempo: Tempo, isometrico = 0): number =>
  Math.max(0.5, tempo[0] + tempo[1] + tempo[2] + tempo[3] + isometrico);

/** Duración en ms del trabajo de una prescripción (un lado). */
export function duracionTrabajo(p: Pick<Prescripcion, 'cantidad' | 'modo' | 'tempo' | 'isometrico'>): number {
  return p.modo === 'tiempo' ? p.cantidad * 1000 : Math.round(p.cantidad * duracionRep(p.tempo, p.isometrico) * 1000);
}

function nombreDe(id: string): string {
  return ejercicio(id)?.nombre ?? id;
}

/** Pasos de trabajo de una prescripción (dos si es unilateral, con cambio de lado en medio). */
function pasosTrabajo(p: Prescripcion, bloque: Bloque, ronda: number, op: OpcionesCompilar, reps?: number): Paso[] {
  const ej = ejercicio(p.ejercicioId);
  const cantidad = reps ?? p.cantidad;
  const pres = { ...p, cantidad };
  const base: Paso = {
    tipo: 'trabajo',
    duracion: duracionTrabajo(pres),
    titulo: nombreDe(p.ejercicioId),
    bloque: bloque.titulo,
    ejercicioId: p.ejercicioId,
    tempo: p.tempo,
    isometrico: p.isometrico,
    ronda,
    rondas: bloque.rondas,
  };
  if (p.modo === 'reps') {
    base.reps = cantidad;
    base.esperarAlFinal = op.repsManual && bloque.formato !== 'emom';
  }
  if (!ej?.unilateral) return [base];
  return [
    { ...base, lado: 'derecho' },
    { tipo: 'cambio', duracion: op.cambioLado * 1000, titulo: 'Cambia de lado', bloque: bloque.titulo, ejercicioId: p.ejercicioId, ronda, rondas: bloque.rondas },
    { ...base, lado: 'izquierdo' },
  ];
}

function descanso(seg: number, bloque: Bloque, op: OpcionesCompilar, ronda?: number): Paso[] {
  const total = seg > 0 ? seg + op.descansoExtra : 0;
  if (total <= 0) return [];
  return [{ tipo: 'descanso', duracion: total * 1000, titulo: 'Descanso', bloque: bloque.titulo, ronda, rondas: bloque.rondas }];
}

export function compilarBloque(b: Bloque, op: OpcionesCompilar = OPCIONES_COMPILAR): Paso[] {
  const pasos: Paso[] = [];
  const ejs = b.ejercicios;
  if (ejs.length === 0 || b.rondas <= 0) return pasos;

  switch (b.formato) {
    case 'series': {
      // Series seguidas de cada ejercicio; descanso entre series y descansoRonda al cambiar de ejercicio.
      ejs.forEach((p, i) => {
        for (let r = 1; r <= b.rondas; r++) {
          pasos.push(...pasosTrabajo(p, b, r, op));
          if (r < b.rondas) pasos.push(...descanso(p.descanso, b, op, r));
        }
        if (i < ejs.length - 1) pasos.push(...descanso(b.descansoRonda, b, op));
      });
      break;
    }
    case 'circuito':
    case 'intervalos': {
      for (let r = 1; r <= b.rondas; r++) {
        ejs.forEach((p, i) => {
          pasos.push(...pasosTrabajo(p, b, r, op));
          const ultimo = i === ejs.length - 1;
          if (!ultimo) pasos.push(...descanso(p.descanso, b, op, r));
        });
        if (r < b.rondas) pasos.push(...descanso(b.descansoRonda, b, op, r));
      }
      break;
    }
    case 'emom': {
      // Cada ventana (normalmente 60 s): un ejercicio y lo que sobra es descanso.
      const ventana = (b.ventana ?? 60) * 1000;
      let minuto = 0;
      for (let r = 1; r <= b.rondas; r++) {
        for (const p of ejs) {
          minuto++;
          const trabajo = pasosTrabajo(p, b, r, { ...op, cambioLado: 2 });
          const usado = trabajo.reduce((s, x) => s + x.duracion, 0);
          trabajo.forEach((x) => {
            if (x.tipo === 'trabajo') x.titulo = `${x.titulo} · min ${minuto}`;
          });
          pasos.push(...trabajo);
          const resto = ventana - usado;
          if (resto > 0) pasos.push({ tipo: 'descanso', duracion: resto, titulo: 'Descanso hasta el siguiente minuto', bloque: b.titulo, ronda: r, rondas: b.rondas });
        }
      }
      break;
    }
    case 'amrap': {
      const dur = (b.ventana ?? 600) * 1000;
      pasos.push({
        tipo: 'trabajo',
        duracion: dur,
        titulo: 'AMRAP: tantas rondas como puedas',
        bloque: b.titulo,
        ejercicioId: ejs[0]?.ejercicioId,
        tempo: ejs[0]?.tempo,
        amrap: ejs.map((p) => ({ ejercicioId: p.ejercicioId, reps: p.cantidad })),
      });
      break;
    }
    case 'escalera': {
      // Peldaños: 1×, 2×, 3×… la cantidad base; descansoRonda entre peldaños.
      for (let r = 1; r <= b.rondas; r++) {
        ejs.forEach((p, i) => {
          const reps = p.modo === 'reps' ? p.cantidad * r : p.cantidad;
          pasos.push(...pasosTrabajo(p, b, r, op, reps));
          if (i < ejs.length - 1) pasos.push(...descanso(p.descanso, b, op, r));
        });
        if (r < b.rondas) pasos.push(...descanso(b.descansoRonda, b, op, r));
      }
      break;
    }
  }
  return pasos;
}

export function compilarRutina(r: Rutina, op: OpcionesCompilar = OPCIONES_COMPILAR): Paso[] {
  const pasos: Paso[] = [];
  if (op.preparacion > 0) {
    pasos.push({ tipo: 'preparacion', duracion: op.preparacion * 1000, titulo: 'Prepárate', bloque: r.bloques[0]?.titulo ?? '' });
  }
  r.bloques.forEach((b, i) => {
    const bp = compilarBloque(b, op);
    if (bp.length === 0) return;
    // Transición corta entre bloques.
    if (i > 0 && pasos.length > 0 && pasos[pasos.length - 1]?.tipo !== 'descanso') {
      pasos.push({ tipo: 'descanso', duracion: (b.tipo === 'enfriamiento' ? 15 : 30) * 1000 + op.descansoExtra * 1000, titulo: 'Transición', bloque: b.titulo });
    }
    pasos.push(...bp);
  });
  // Nunca terminar en descanso.
  while (pasos.length > 0 && pasos[pasos.length - 1]?.tipo === 'descanso') pasos.pop();
  // Rellenar "siguiente".
  for (let i = 0; i < pasos.length; i++) {
    const actual = pasos[i];
    if (!actual) continue;
    const sig = pasos.slice(i + 1).find((p) => p.tipo === 'trabajo');
    if (sig) actual.siguiente = sig.lado ? `${sig.titulo} (${sig.lado})` : sig.titulo;
  }
  return pasos;
}

export const duracionPasos = (pasos: Paso[]): number => pasos.reduce((s, p) => s + p.duracion, 0);

/** Duración estimada en segundos de una rutina con opciones por defecto. */
export function duracionRutina(r: Rutina, op: OpcionesCompilar = OPCIONES_COMPILAR): number {
  return Math.round(duracionPasos(compilarRutina(r, op)) / 1000);
}

export function duracionBloque(b: Bloque, op: OpcionesCompilar = OPCIONES_COMPILAR): number {
  return Math.round(duracionPasos(compilarBloque(b, op)) / 1000);
}
