import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { generarRutina } from '../core/generador';
import { describir, opcionesSesionPlan } from '../core/planes';
import type { OpcionesGenerador, Rutina } from '../core/types';
import type { Plan } from '../data/planes';
import { db } from '../db/db';
import { equipoDisponible, useAjustes } from '../store/ajustes';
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

/** Opciones del generador a partir de los ajustes y la progresión. */
export function useOpcionesBase(): Omit<OpcionesGenerador, 'semilla'> {
  const a = useAjustes();
  const niveles = useNiveles();
  return {
    minutos: a.minutos,
    objetivo: a.objetivo,
    nivel: a.nivel,
    enfoque: a.enfoque,
    sinSaltos: a.sinSaltos,
    equipo: equipoDisponible(),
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

/**
 * Genera una rutina con los ajustes del usuario (más los cambios dados) y la deja lista:
 * `empezar` la reproduce de inmediato; si no, abre la pantalla de generar para revisarla.
 */
export function useGenerar() {
  const opBase = useOpcionesBase();
  const setGenerada = useSesion((s) => s.setGenerada);
  const entrenar = useEntrenar();
  const navegar = useNavigate();
  return useCallback(
    (cambios: Partial<OpcionesGenerador> = {}, empezar = false) => {
      const op: OpcionesGenerador = { ...opBase, ...cambios, semilla: cambios.semilla ?? nuevaSemilla() };
      const r = generarRutina(op);
      setGenerada(r, op);
      if (empezar) entrenar(r);
      else navegar('/generar');
      return r;
    },
    [opBase, setGenerada, entrenar, navegar],
  );
}

/** Rutina de una sesión de plan (estable: misma semilla cada vez). */
export function useRutinaPlan() {
  const opBase = useOpcionesBase();
  return useCallback(
    (plan: Plan, indice: number): Rutina => {
      const op = opcionesSesionPlan(plan, indice, opBase);
      const r = generarRutina(op);
      const d = describir(plan, indice);
      return {
        ...r,
        id: `plan-${plan.id}-${indice}`,
        nombre: d.sesion.titulo,
        descripcion: `${plan.nombre} · semana ${d.semana}, día ${d.dia}. ${r.descripcion}`,
        planId: plan.id,
        planSesion: indice,
      };
    },
    [opBase],
  );
}
