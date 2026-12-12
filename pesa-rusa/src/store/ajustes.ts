import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { db } from '../db/db';
import type { DiaGym, Equipo, Futbol, Nivel, Objetivo } from '../core/types';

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
  mancuernas: boolean;
  balon: boolean;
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
  /** Situación del día; se olvida al cambiar de fecha. */
  hoy: { fecha: string; diaGym: DiaGym; futbol: Futbol };
}

interface AccionesAjustes {
  cambiar: <K extends keyof Ajustes>(clave: K, valor: Ajustes[K]) => void;
  alternarExcluido: (id: string) => void;
  setHoy: (p: Partial<Pick<Ajustes['hoy'], 'diaGym' | 'futbol'>>) => void;
  restablecer: () => void;
}

export const fechaHoy = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

export const AJUSTES_INICIALES: Ajustes = {
  nivel: 'intermedio',
  mancuernas: false,
  balon: false,
  minutos: 20,
  objetivo: 'completo',
  sonido: true,
  sonidoRep: false,
  voz: true,
  vibracion: true,
  repsManual: false,
  preparacion: 10,
  descansoExtra: 0,
  tema: 'auto',
  excluidos: [],
  hoy: { fecha: '', diaGym: 'ninguno', futbol: 'no' },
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
      setHoy: (p) => set({ hoy: { ...situacionHoy(get()), ...p, fecha: fechaHoy() } }),
      restablecer: () => set({ ...AJUSTES_INICIALES }),
    }),
    {
      name: 'ajustes',
      version: 1,
      storage: createJSONStorage(() => almacenDexie),
      partialize: ({ cambiar: _c, alternarExcluido: _a, setHoy: _s, restablecer: _r, ...datos }) => datos,
      merge: (guardado, actual) => ({ ...actual, ...(guardado as Partial<Ajustes>) }),
    },
  ),
);

/** La situación de hoy (si es de otro día, vuelve a "nada"). */
export function situacionHoy(a: Pick<Ajustes, 'hoy'>): Ajustes['hoy'] {
  return a.hoy.fecha === fechaHoy() ? a.hoy : { fecha: fechaHoy(), diaGym: 'ninguno', futbol: 'no' };
}

export function equipoDisponible(a: Pick<Ajustes, 'mancuernas' | 'balon'>): Equipo[] {
  const eq: Equipo[] = ['pesa rusa', 'peso corporal'];
  if (a.mancuernas) eq.push('mancuernas');
  if (a.balon) eq.push('balon medicinal');
  return eq;
}
