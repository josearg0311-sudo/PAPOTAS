import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { OpcionesGenerador, Rutina } from '../core/types';
import { db } from '../db/db';
import { equipoDisponible, situacionHoy, useAjustes } from '../store/ajustes';
import { useSesion } from '../store/sesion';

/** Niveles de progresión por ejercicio (en vivo desde IndexedDB). */
export function useNiveles(): Record<string, number> {
  return (
    useLiveQuery(async () => {
      const todos = await db.progresion.toArray();
      return Object.fromEntries(todos.map((p) => [p.ejercicioId, p.nivel]));
    }, []) ?? {}
  );
}

/** Opciones del generador a partir de los ajustes, la situación de hoy y la progresión. */
export function useOpcionesBase(): Omit<OpcionesGenerador, 'semilla'> {
  const a = useAjustes();
  const niveles = useNiveles();
  const hoy = situacionHoy(a);
  return {
    minutos: a.minutos,
    objetivo: a.objetivo,
    nivel: a.nivel,
    diaGym: hoy.diaGym,
    futbol: hoy.futbol,
    equipo: equipoDisponible(a),
    excluidos: a.excluidos,
    progresion: niveles,
  };
}

/** Navega al reproductor con la rutina dada. */
export function useEntrenar(): (r: Rutina) => void {
  const encolar = useSesion((s) => s.encolar);
  const navegar = useNavigate();
  return useCallback(
    (r: Rutina) => {
      encolar(r);
      navegar('/entrenar');
    },
    [encolar, navegar],
  );
}

export const nuevaSemilla = (): number => (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
