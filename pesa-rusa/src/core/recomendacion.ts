// Qué conviene hoy según el gym, el fútbol y lo hecho en la semana. Puro y sin React.
import type { DiaGym, Futbol, Objetivo, SesionRegistrada } from './types';
import { inicioSemana } from './progreso';

export interface Recomendacion {
  objetivo: Objetivo;
  minutos: number;
  motivo: string;
  rutinasFijas: string[];
}

export function recomendar(diaGym: DiaGym, futbol: Futbol, sesiones: SesionRegistrada[], ahora = Date.now()): Recomendacion {
  const semana = sesiones.filter((s) => s.fecha >= inicioSemana(ahora));
  const yaHoy = sesiones.some((s) => new Date(s.fecha).toDateString() === new Date(ahora).toDateString());
  const objetivosSemana = new Set(semana.map((s) => s.objetivo));

  if (yaHoy) {
    return { objetivo: 'movilidad', minutos: 10, motivo: 'Ya entrenaste hoy. Si quieres algo más, que sea movilidad suave.', rutinasFijas: ['post-futbol'] };
  }
  if (futbol === 'hoy-o-ayer') {
    return diaGym === 'ninguno'
      ? { objetivo: 'movilidad', minutos: 15, motivo: 'Jugaste fútbol hace poco: hoy toca recuperar caderas y espalda.', rutinasFijas: ['post-futbol', 'core-post-gym'] }
      : { objetivo: 'core', minutos: 15, motivo: 'Gym + fútbol reciente: core corto y sin cargar piernas.', rutinasFijas: ['core-post-gym', 'post-futbol'] };
  }
  if (futbol === 'manana') {
    return diaGym === 'ninguno'
      ? { objetivo: 'core', minutos: 15, motivo: 'Mañana juegas: core y activación, nada que te deje las piernas pesadas.', rutinasFijas: ['pre-futbol', 'core-post-gym'] }
      : { objetivo: 'core', minutos: 12, motivo: 'Ya fuiste al gym y mañana juegas: un core corto es suficiente.', rutinasFijas: ['core-post-gym', 'pre-futbol'] };
  }
  switch (diaGym) {
    case 'pecho-hombros':
      return { objetivo: 'completo', minutos: 20, motivo: 'Después de empujar: tracción, bisagra (swings) y core para equilibrar.', rutinasFijas: ['post-pecho', 'core-post-gym'] };
    case 'espalda-biceps':
      return { objetivo: 'hipertrofia', minutos: 20, motivo: 'Después de tirar: hombros y tríceps con tempo, poco agarre.', rutinasFijas: ['post-espalda', 'hipertrofia-superior'] };
    case 'piernas':
      return { objetivo: 'fuerza', minutos: 20, motivo: 'Día de pierna hecho: tren superior y core, cero impacto en piernas.', rutinasFijas: ['post-piernas', 'getup-practica'] };
    case 'ninguno': {
      // Día libre: alterna lo que menos se hizo esta semana.
      const orden: Objetivo[] = ['completo', 'potencia', 'acondicionamiento', 'fuerza'];
      const objetivo = orden.find((o) => !objetivosSemana.has(o)) ?? 'completo';
      return { objetivo, minutos: 25, motivo: 'Día sin gym: aprovecha para una sesión completa con la pesa.', rutinasFijas: ['completo-30', 'swing-emom-10', 'acond-40-20'] };
    }
  }
}
