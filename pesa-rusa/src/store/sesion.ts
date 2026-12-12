// Rutina "en cola" para el reproductor y la última rutina generada.
// Se guarda en sessionStorage para sobrevivir a una recarga accidental.
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { OpcionesGenerador, Rutina } from '../core/types';

interface EstadoSesion {
  /** Rutina que se va a reproducir. */
  enCola: Rutina | null;
  /** Última rutina generada y las opciones con que se generó (para "otra parecida"). */
  generada: Rutina | null;
  opcionesGeneradas: OpcionesGenerador | null;
  encolar: (r: Rutina) => void;
  setGenerada: (r: Rutina | null, op?: OpcionesGenerador) => void;
  limpiarCola: () => void;
}

export const useSesion = create<EstadoSesion>()(
  persist(
    (set) => ({
      enCola: null,
      generada: null,
      opcionesGeneradas: null,
      encolar: (r) => set({ enCola: r }),
      setGenerada: (r, op) => set((s) => ({ generada: r, opcionesGeneradas: op ?? s.opcionesGeneradas })),
      limpiarCola: () => set({ enCola: null }),
    }),
    { name: 'pesa-rusa-sesion', storage: createJSONStorage(() => sessionStorage) },
  ),
);
