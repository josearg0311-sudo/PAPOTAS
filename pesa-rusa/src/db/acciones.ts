// Operaciones de datos que combinan varias tablas.
import { actualizarProgresion, type EstadoProgresion } from '../core/progreso';
import type { Rutina, SesionRegistrada, Sensacion } from '../core/types';
import { db, type RutinaGuardada } from './db';

export async function mapaProgresion(): Promise<Record<string, EstadoProgresion>> {
  const todos = await db.progresion.toArray();
  return Object.fromEntries(todos.map((p) => [p.ejercicioId, p]));
}

export async function nivelesProgresion(): Promise<Record<string, number>> {
  const m = await mapaProgresion();
  return Object.fromEntries(Object.values(m).map((p) => [p.ejercicioId, p.nivel]));
}

/** Guarda la sesión y, si hay sensación, actualiza la progresión de sus ejercicios. */
export async function guardarSesion(s: SesionRegistrada): Promise<number> {
  return db.transaction('rw', [db.sesiones, db.progresion], async () => {
    const id = await db.sesiones.add(s);
    if (s.sensacion) {
      const previos = await mapaProgresion();
      const nuevos = actualizarProgresion(previos, Object.keys(s.porEjercicio), s.sensacion as Sensacion, s.completada, s.fecha);
      await db.progresion.bulkPut(nuevos);
    }
    return id;
  });
}

/** Guarda en "Mis rutinas". Si la rutina ya es mía (id "mia-…") la actualiza; si no, crea una copia. */
export async function guardarRutina(r: Rutina, nombre?: string): Promise<RutinaGuardada> {
  const ahora = Date.now();
  const id = r.id.startsWith('mia-') ? r.id : `mia-${ahora.toString(36)}`;
  const existente = await db.rutinas.get(id);
  const copia = JSON.parse(JSON.stringify(r)) as Rutina;
  const g: RutinaGuardada = {
    ...copia,
    id,
    nombre: nombre ?? r.nombre,
    generada: false,
    creada: existente?.creada ?? ahora,
    actualizada: ahora,
  };
  await db.rutinas.put(g);
  return g;
}

export async function ajustarNivel(ejercicioId: string, nivel: number): Promise<void> {
  await db.progresion.put({ ejercicioId, nivel: Math.max(0, Math.min(6, nivel)), justos: 0, actualizado: Date.now() });
}
