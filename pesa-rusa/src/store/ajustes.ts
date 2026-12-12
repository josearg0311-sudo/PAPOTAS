import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { db } from '../db/db';
import type { Enfoque, Equipo, Nivel, Objetivo } from '../core/types';

/** Almacenamiento de zustand sobre IndexedDB (tabla "ajustes"). */
const almacenDexie: StateStorage = {
  getItem: async (clave) => (await db.ajustes.get(clave))?.valor ?? null,
  setItem: async (clave, valor) => {
    await db.ajustes.put({ clave, valor });
  },
  removeItem: async (clave) => {
    await db.ajustes.delete(clave);
  },
};

export type Tema = 'auto' | 'claro' | 'oscuro';

export interface Ajustes {
  nivel: Nivel;
  minutos: number;
  objetivo: Objetivo;
  sonido: boolean;
  sonidoRep: boolean;
  voz: boolean;
  vibracion: boolean;
  repsManual: boolean;
  preparacion: number;
  descansoExtra: number;
  tema: Tema;
  excluidos: string[];
  enfoque: Enfoque;
  /** Sin ejercicios con saltos. */
  sinSaltos: boolean;
  /** Pesas rusas disponibles (kg). */
  pesas: number[];
  /** Peso corporal (kg) para estimar calorías. */
  pesoCorporal: number;
  /** Plan en curso. */
  planActivo: string | null;
}

interface AccionesAjustes {
  cambiar: <K extends keyof Ajustes>(clave: K, valor: Ajustes[K]) => void;
  alternarExcluido: (id: string) => void;
  restablecer: () => void;
}

export const fechaHoy = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

export const AJUSTES_INICIALES: Ajustes = {
  nivel: 'intermedio',
  minutos: 20,
  objetivo: 'mixto',
  sonido: true,
  sonidoRep: false,
  voz: true,
  vibracion: true,
  repsManual: false,
  preparacion: 10,
  descansoExtra: 0,
  tema: 'auto',
  excluidos: [],
  enfoque: 'cuerpo completo',
  sinSaltos: false,
  pesas: [12],
  pesoCorporal: 70,
  planActivo: null,
};

export const useAjustes = create<Ajustes & AccionesAjustes>()(
  persist(
    (set, get) => ({
      ...AJUSTES_INICIALES,
      cambiar: (clave, valor) => set({ [clave]: valor } as Partial<Ajustes>),
      alternarExcluido: (id) => {
        const ex = get().excluidos;
        set({ excluidos: ex.includes(id) ? ex.filter((x) => x !== id) : [...ex, id] });
      },
      restablecer: () => set({ ...AJUSTES_INICIALES }),
    }),
    {
      name: 'ajustes',
      version: 2,
      storage: createJSONStorage(() => almacenDexie),
      partialize: ({ cambiar: _c, alternarExcluido: _a, restablecer: _r, ...datos }) => datos,
      // v1 tenía objetivos y datos de gym/fútbol que ya no existen.
      migrate: (guardado) => {
        const g = { ...(guardado as Record<string, unknown>) };
        delete g.hoy;
        delete g.mancuernas;
        delete g.balon;
        const validos: Objetivo[] = ['fuerza', 'hipertrofia', 'hiit', 'cardio', 'potencia', 'mixto', 'movilidad'];
        if (!validos.includes(g.objetivo as Objetivo)) g.objetivo = 'mixto';
        return g as unknown as Ajustes;
      },
      merge: (guardado, actual) => ({ ...actual, ...(guardado as Partial<Ajustes>) }),
    },
  ),
);

/** Todo es con pesa rusa; se deja la función por si algún día hay más equipo. */
export function equipoDisponible(): Equipo[] {
  return ['pesa rusa'];
}

/** Texto corto de las pesas: "12 kg" o "8 · 12 · 16 kg". */
export function textoPesas(pesas: number[]): string {
  const o = [...new Set(pesas)].sort((a, b) => a - b);
  return o.length ? `${o.join(' · ')} kg` : 'sin pesa';
}
