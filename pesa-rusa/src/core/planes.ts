// Avance de un plan: qué sesión toca y cuánto falta. Puro, sin React.
import type { Plan, SesionPlan } from '../data/planes';
import type { OpcionesGenerador, SesionRegistrada } from './types';

export interface SiguienteSesion {
  indice: number;
  semana: number; // 1..semanas
  dia: number; // 1..diasPorSemana
  sesion: SesionPlan;
}

/** Índices de sesiones del plan ya hechas (completadas). */
export function hechasDelPlan(plan: Plan, sesiones: SesionRegistrada[]): Set<number> {
  return new Set(sesiones.filter((s) => s.planId === plan.id && s.completada && s.planSesion !== undefined).map((s) => s.planSesion as number));
}

export function siguienteSesion(plan: Plan, sesiones: SesionRegistrada[]): SiguienteSesion | null {
  const hechas = hechasDelPlan(plan, sesiones);
  const indice = plan.sesiones.findIndex((_, i) => !hechas.has(i));
  if (indice < 0) return null;
  return describir(plan, indice);
}

export function describir(plan: Plan, indice: number): SiguienteSesion {
  const sesion = plan.sesiones[indice] ?? plan.sesiones[0]!;
  return { indice, semana: Math.floor(indice / plan.diasPorSemana) + 1, dia: (indice % plan.diasPorSemana) + 1, sesion };
}

export function progresoPlan(plan: Plan, sesiones: SesionRegistrada[]): { hechas: number; total: number; porcentaje: number } {
  const hechas = hechasDelPlan(plan, sesiones).size;
  const total = plan.sesiones.length;
  return { hechas, total, porcentaje: total ? Math.round((hechas / total) * 100) : 0 };
}

/** Semilla estable por plan y sesión (FNV-1a). */
export function semillaPlan(planId: string, indice: number): number {
  let h = 0x811c9dc5;
  for (const c of `${planId}#${indice}`) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Opciones del generador para una sesión del plan, partiendo de las del usuario (equipo, excluidos…). */
export function opcionesSesionPlan(plan: Plan, indice: number, base: Omit<OpcionesGenerador, 'semilla'>): OpcionesGenerador {
  const { sesion } = describir(plan, indice);
  const ordenNivel = { basico: 0, intermedio: 1, avanzado: 2 } as const;
  return {
    ...base,
    objetivo: sesion.objetivo,
    enfoque: sesion.enfoque,
    minutos: sesion.minutos,
    // El plan no sube al usuario de nivel, pero sí lo baja si el plan es más fácil.
    nivel: ordenNivel[plan.nivel] < ordenNivel[base.nivel] ? plan.nivel : base.nivel,
    sinSaltos: base.sinSaltos || !!plan.sinSaltos,
    semilla: semillaPlan(plan.id, indice),
  };
}
