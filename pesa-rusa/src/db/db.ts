// Persistencia local con IndexedDB (Dexie). Nada sale del dispositivo.
import Dexie, { type Table } from 'dexie';
import type { EstadoProgresion } from '../core/progreso';
import type { Rutina, SesionRegistrada } from '../core/types';

export interface RutinaGuardada extends Rutina {
  creada: number;
  actualizada: number;
}

export interface Ajuste {
  clave: string;
  valor: string;
}

class BaseDatos extends Dexie {
  sesiones!: Table<SesionRegistrada, number>;
  progresion!: Table<EstadoProgresion, string>;
  rutinas!: Table<RutinaGuardada, string>;
  ajustes!: Table<Ajuste, string>;

  constructor() {
    super('pesa-rusa');
    this.version(1).stores({
      sesiones: '++id, fecha, rutinaId',
      progresion: 'ejercicioId',
      rutinas: 'id, actualizada',
      ajustes: 'clave',
    });
  }
}

export const db = new BaseDatos();

// ───────── Exportar / importar ─────────

export interface Respaldo {
  app: 'pesa-rusa';
  version: 1;
  exportado: number;
  sesiones: SesionRegistrada[];
  progresion: EstadoProgresion[];
  rutinas: RutinaGuardada[];
  ajustes: Ajuste[];
}

export async function exportarTodo(): Promise<Respaldo> {
  const [sesiones, progresion, rutinas, ajustes] = await Promise.all([
    db.sesiones.toArray(),
    db.progresion.toArray(),
    db.rutinas.toArray(),
    db.ajustes.toArray(),
  ]);
  return { app: 'pesa-rusa', version: 1, exportado: Date.now(), sesiones, progresion, rutinas, ajustes };
}

export function validarRespaldo(x: unknown): x is Respaldo {
  if (!x || typeof x !== 'object') return false;
  const r = x as Partial<Respaldo>;
  return r.app === 'pesa-rusa' && Array.isArray(r.sesiones) && Array.isArray(r.progresion) && Array.isArray(r.rutinas) && Array.isArray(r.ajustes);
}

/** Reemplaza todos los datos por los del respaldo. */
export async function importarTodo(r: Respaldo): Promise<void> {
  await db.transaction('rw', [db.sesiones, db.progresion, db.rutinas, db.ajustes], async () => {
    await Promise.all([db.sesiones.clear(), db.progresion.clear(), db.rutinas.clear(), db.ajustes.clear()]);
    await db.sesiones.bulkAdd(r.sesiones.map(({ id: _id, ...s }) => s));
    await db.progresion.bulkPut(r.progresion);
    await db.rutinas.bulkPut(r.rutinas);
    await db.ajustes.bulkPut(r.ajustes);
  });
}

export async function borrarTodo(): Promise<void> {
  await db.transaction('rw', [db.sesiones, db.progresion, db.rutinas, db.ajustes], async () => {
    await Promise.all([db.sesiones.clear(), db.progresion.clear(), db.rutinas.clear(), db.ajustes.clear()]);
  });
}
