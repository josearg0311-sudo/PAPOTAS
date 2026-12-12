// Textos y formatos para la interfaz (es-PE).
import type { DiaGym, Ejercicio, Equipo, Formato, Futbol, GrupoMuscular, Impacto, Nivel, Objetivo, Patron, Prescripcion, Tempo } from '../core/types';
import { ejercicio } from '../data/ejercicios';

export function mmss(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function minutosTexto(seg: number): string {
  const m = Math.round(seg / 60);
  return m < 1 ? `${Math.round(seg)} s` : `${m} min`;
}

export function fecha(t: number): string {
  return new Date(t).toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function fechaHora(t: number): string {
  return new Date(t).toLocaleString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}

export const TXT_OBJETIVO: Record<Objetivo, string> = {
  fuerza: 'Fuerza', hipertrofia: 'Hipertrofia', potencia: 'Potencia', acondicionamiento: 'Cardio / acondicionamiento',
  core: 'Core', movilidad: 'Movilidad', completo: 'Completo',
};
export const DESC_OBJETIVO: Record<Objetivo, string> = {
  fuerza: 'Pocas reps, técnica impecable, descansos largos.',
  hipertrofia: 'Superseries con tempo lento y pausas.',
  potencia: 'EMOM de balísticos: explosivo y fresco.',
  acondicionamiento: 'Intervalos o AMRAP para el fondo físico.',
  core: 'Antirrotación, cargas y estabilidad.',
  movilidad: 'Suave: recuperar caderas, espalda y hombros.',
  completo: 'Fuerza + bloque metabólico.',
};
export const TXT_DIA: Record<DiaGym, string> = {
  ninguno: 'Sin gym', 'pecho-hombros': 'Pecho y hombros', 'espalda-biceps': 'Espalda y bíceps', piernas: 'Piernas',
};
export const TXT_FUTBOL: Record<Futbol, string> = { no: 'Sin fútbol cerca', 'hoy-o-ayer': 'Jugué hoy o ayer', manana: 'Juego mañana' };
export const TXT_NIVEL: Record<Nivel, string> = { basico: 'Básico', intermedio: 'Intermedio', avanzado: 'Avanzado' };
export const TXT_IMPACTO: Record<Impacto, string> = { bajo: 'Bajo', medio: 'Medio', alto: 'Alto' };
export const TXT_EQUIPO: Record<Equipo, string> = {
  'pesa rusa': 'Pesa rusa', 'peso corporal': 'Peso corporal', mancuernas: 'Mancuernas', 'balon medicinal': 'Balón medicinal',
};
export const TXT_PATRON: Record<Patron, string> = {
  bisagra: 'Bisagra', sentadilla: 'Sentadilla', 'empuje horizontal': 'Empuje horizontal', 'empuje vertical': 'Empuje vertical',
  'traccion horizontal': 'Tracción horizontal', 'traccion vertical': 'Tracción vertical',
  'rotacion/antirrotacion': 'Rotación / antirrotación', carga: 'Carga', balistico: 'Balístico', movilidad: 'Movilidad',
};
export const TXT_GRUPO: Record<GrupoMuscular, string> = {
  pecho: 'Pecho', hombros: 'Hombros', espalda: 'Espalda', biceps: 'Bíceps', triceps: 'Tríceps', antebrazo: 'Antebrazo',
  core: 'Core', oblicuos: 'Oblicuos', gluteos: 'Glúteos', isquios: 'Isquiotibiales', cuadriceps: 'Cuádriceps',
  pantorrillas: 'Pantorrillas', aductores: 'Aductores', 'cuerpo completo': 'Cuerpo completo', cardio: 'Cardio',
};
export const TXT_FORMATO: Record<Formato, string> = {
  series: 'Series', circuito: 'Circuito', emom: 'EMOM', amrap: 'AMRAP', intervalos: 'Intervalos', escalera: 'Escalera',
};
export const DESC_FORMATO: Record<Formato, string> = {
  series: 'Todas las series de un ejercicio antes de pasar al siguiente.',
  circuito: 'Un ejercicio tras otro; descanso al terminar la ronda.',
  emom: 'Cada minuto empiezas una serie; lo que sobra del minuto es descanso.',
  amrap: 'Tantas rondas como puedas en el tiempo marcado.',
  intervalos: 'Trabajo y descanso por tiempo.',
  escalera: 'Las repeticiones suben en cada peldaño (1×, 2×, 3×…).',
};

export function tempoTexto(t: Tempo): string {
  const f = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1).replace('.', ','));
  return `${f(t[0])}-${f(t[1])}-${f(t[2])}`;
}

export function cantidadTexto(p: Pick<Prescripcion, 'cantidad' | 'modo' | 'ejercicioId'>): string {
  const e = ejercicio(p.ejercicioId);
  const lado = e?.unilateral ? ' por lado' : '';
  return p.modo === 'tiempo' ? `${p.cantidad} s${lado}` : `${p.cantidad} reps${lado}`;
}

export function nombreCompleto(e: Ejercicio | undefined): string {
  return e ? e.nombre : 'Ejercicio';
}
