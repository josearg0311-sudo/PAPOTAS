// Qué conviene hoy: equilibra zonas musculares y alterna tipos de sesión. Puro y sin React.
import { volumenPorZona, ZONAS_EQUILIBRIO } from './progreso';
import type { Enfoque, Objetivo, SesionRegistrada } from './types';

export interface Recomendacion {
  objetivo: Objetivo;
  enfoque: Enfoque;
  minutos: number;
  motivo: string;
}

const NOMBRE: Record<string, string> = {
  pecho: 'pecho', espalda: 'espalda', hombros: 'hombros', brazos: 'brazos', piernas: 'piernas', gluteos: 'glúteos', core: 'abdomen',
};

export function recomendar(sesiones: SesionRegistrada[], minutos = 20, ahora = Date.now()): Recomendacion {
  const ordenadas = [...sesiones].sort((a, b) => b.fecha - a.fecha);
  const ultima = ordenadas[0];
  const hoy = new Date(ahora).toDateString();
  if (ultima && new Date(ultima.fecha).toDateString() === hoy) {
    return { objetivo: 'movilidad', enfoque: 'cuerpo completo', minutos: 10, motivo: 'Ya entrenaste hoy. Si quieres más, que sea movilidad suave.' };
  }
  if (!ultima) {
    return { objetivo: 'mixto', enfoque: 'cuerpo completo', minutos, motivo: 'Para empezar: cuerpo completo con fuerza y un toque de HIIT.' };
  }
  // Zona menos trabajada en los últimos 7 días (sin repetir la de la última sesión).
  const vol = volumenPorZona(sesiones, 7, ahora);
  const zonas = ZONAS_EQUILIBRIO.filter((z) => z !== ultima.enfoque).sort((a, b) => (vol[a] ?? 0) - (vol[b] ?? 0));
  const zona = zonas[0] ?? 'cuerpo completo';
  // Tipo de sesión: tras dos de fuerza seguidas, HIIT; tras HIIT/cardio, fuerza.
  const ult2 = ordenadas.slice(0, 2).map((s) => s.objetivo);
  const intensas = new Set<Objetivo>(['hiit', 'cardio']);
  let objetivo: Objetivo;
  let enfoque: Enfoque = zona;
  if (intensas.has(ult2[0] ?? 'fuerza')) objetivo = 'fuerza';
  else if (ult2.length === 2 && ult2.every((o) => !intensas.has(o) && o !== 'movilidad')) {
    objetivo = 'hiit';
    enfoque = zona === 'core' ? 'core' : 'cuerpo completo';
  } else objetivo = zona === 'brazos' || zona === 'hombros' ? 'hipertrofia' : 'fuerza';
  const motivo =
    objetivo === 'hiit'
      ? 'Llevas dos sesiones de fuerza: hoy toca subir pulsaciones.'
      : `Es la zona que menos trabajaste esta semana: ${NOMBRE[zona] ?? zona}.`;
  return { objetivo, enfoque, minutos, motivo };
}
