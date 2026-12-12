import type { Bloque, Formato, Prescripcion, Rutina, Tempo } from '../core/types';
import { ejercicio } from './ejercicios';

/**
 * RUTINAS FIJAS
 *
 * Para añadir una: copia una entrada del arreglo RUTINAS.
 * - `x(id, cantidad, opciones)` crea una prescripción: toma el modo (reps/tiempo) y el tempo del ejercicio.
 *   `cantidad` son reps (o segundos si el ejercicio es por tiempo; o si pones { modo: 'tiempo' }).
 *   Si el ejercicio es unilateral, la cantidad es por lado.
 * - `b(titulo, tipo, formato, rondas, descansoRonda, ejercicios, ventana?)` crea un bloque.
 * La duración (`minutos`) se recalcula sola al mostrarla; el valor de aquí es orientativo.
 */

interface OpX {
  descanso?: number;
  tempo?: Tempo;
  isometrico?: number;
  modo?: 'reps' | 'tiempo';
  nota?: string;
}

function x(id: string, cantidad: number, o: OpX = {}): Prescripcion {
  const e = ejercicio(id);
  if (!e) throw new Error(`Rutina con ejercicio inexistente: ${id}`);
  return {
    ejercicioId: id,
    cantidad,
    modo: o.modo ?? e.modo,
    tempo: o.tempo ?? e.tempo,
    isometrico: o.isometrico ?? 0,
    descanso: o.descanso ?? 0,
    nota: o.nota,
  };
}

let n = 0;
function b(titulo: string, tipo: Bloque['tipo'], formato: Formato, rondas: number, descansoRonda: number, ejercicios: Prescripcion[], ventana?: number): Bloque {
  return { id: `f${++n}`, titulo, tipo, formato, rondas, descansoRonda, ejercicios, ventana };
}

const CAL_GENERAL = b('Calentamiento', 'calentamiento', 'circuito', 1, 0, [
  x('gato-camello', 30, { descanso: 5 }),
  x('halo', 5, { descanso: 5 }),
  x('peso-muerto-pr', 8, { descanso: 5 }),
  x('sentadilla-apertura', 30),
]);

const CAL_SUPERIOR = b('Calentamiento', 'calentamiento', 'circuito', 1, 0, [
  x('circulos-brazos', 30, { descanso: 5 }),
  x('halo', 5, { descanso: 5 }),
  x('yt-prono', 8, { descanso: 5 }),
  x('bird-dog', 5),
]);

const ENF_GENERAL = b('Vuelta a la calma', 'enfriamiento', 'circuito', 1, 0, [
  x('postura-nino', 40, { descanso: 5 }),
  x('flexor-cadera', 30, { descanso: 5 }),
  x('estiramiento-pecho', 30),
]);

export const RUTINAS: Rutina[] = [
  {
    id: 'express-5',
    nombre: 'Express 5 min',
    descripcion: 'Para los días sin tiempo: swings y plancha. Mejor que nada, y mucho mejor de lo que parece.',
    objetivo: 'acondicionamiento', nivel: 'basico', minutos: 5, etiquetas: ['rápida', 'sin excusas'],
    bloques: [
      b('Express', 'principal', 'intervalos', 4, 0, [
        x('swing-ruso', 30, { modo: 'tiempo', descanso: 15 }),
        x('plancha', 20, { descanso: 10 }),
      ]),
    ],
  },
  {
    id: 'post-pecho',
    nombre: 'Después de pecho y hombros',
    descripcion: 'Complementa tu día de empuje: tracción, bisagra y core. Casi sin press para no sobrecargar el hombro.',
    objetivo: 'completo', nivel: 'basico', minutos: 20, etiquetas: ['post gym', 'pecho-hombros'],
    bloques: [
      CAL_GENERAL,
      b('Tracción y bisagra', 'principal', 'circuito', 3, 60, [
        x('remo-una-mano', 10, { descanso: 15 }),
        x('swing-ruso', 15, { descanso: 15 }),
        x('pullover', 10),
      ]),
      b('Core', 'finalizador', 'circuito', 2, 30, [
        x('paseo-maleta', 30, { descanso: 10 }),
        x('dead-bug', 10),
      ]),
      ENF_GENERAL,
    ],
  },
  {
    id: 'post-espalda',
    nombre: 'Después de espalda y bíceps',
    descripcion: 'El agarre ya está cansado: empuje vertical, piernas ligeras y core antirrotación. Pocos swings.',
    objetivo: 'completo', nivel: 'basico', minutos: 20, etiquetas: ['post gym', 'espalda-biceps'],
    bloques: [
      CAL_SUPERIOR,
      b('Empuje', 'principal', 'series', 3, 60, [
        x('press-militar', 6, { descanso: 45 }),
        x('press-suelo', 10, { descanso: 45 }),
      ]),
      b('Core y piernas ligeras', 'principal', 'circuito', 2, 45, [
        x('sentadilla-goblet', 10, { descanso: 15 }),
        x('plancha-lateral', 25, { descanso: 10 }),
        x('abdominal-press', 10),
      ]),
      ENF_GENERAL,
    ],
  },
  {
    id: 'post-piernas',
    nombre: 'Después de piernas: tren superior',
    descripcion: 'Cero impacto en piernas. Press, remo y core, la mayoría en el suelo o arrodillado.',
    objetivo: 'fuerza', nivel: 'basico', minutos: 22, etiquetas: ['post gym', 'piernas', 'bajo impacto'],
    bloques: [
      CAL_SUPERIOR,
      b('Fuerza superior', 'principal', 'series', 3, 60, [
        x('press-arrodillado', 6, { descanso: 45 }),
        x('remo-una-mano', 10, { descanso: 45 }),
        x('press-suelo', 10, { descanso: 45 }),
      ]),
      b('Core', 'finalizador', 'circuito', 2, 30, [
        x('media-getup', 3, { descanso: 10 }),
        x('hollow', 25),
      ]),
    ],
  },
  {
    id: 'swing-emom-10',
    nombre: 'EMOM de swings 10 min',
    descripcion: 'Cada minuto, 15 swings de calidad. Lo que sobra del minuto es descanso. Potencia de cadera, ideal para el fútbol.',
    objetivo: 'potencia', nivel: 'basico', minutos: 12, etiquetas: ['potencia', 'swing'],
    bloques: [
      b('Activación', 'calentamiento', 'circuito', 1, 0, [x('peso-muerto-pr', 8, { descanso: 5 }), x('swing-desde-suelo', 6)]),
      b('EMOM', 'principal', 'emom', 10, 0, [x('swing-ruso', 15)], 60),
    ],
  },
  {
    id: 'pre-futbol',
    nombre: 'Activación pre-fútbol',
    descripcion: 'Antes de jugar o el día antes: movilidad de cadera, glúteo despierto y core. Nada que deje las piernas cargadas.',
    objetivo: 'movilidad', nivel: 'basico', minutos: 10, etiquetas: ['fútbol', 'activación'],
    bloques: [
      b('Activación', 'principal', 'circuito', 2, 15, [
        x('balanceo-piernas', 10, { descanso: 5 }),
        x('mejor-estiramiento', 3, { descanso: 5 }),
        x('puente-gluteo', 12, { descanso: 5 }),
        x('bird-dog', 5, { descanso: 5 }),
        x('plancha-lateral', 20),
      ]),
    ],
  },
  {
    id: 'post-futbol',
    nombre: 'Recuperación post-fútbol',
    descripcion: 'Movilidad suave y respiración para el día después del partido.',
    objetivo: 'movilidad', nivel: 'basico', minutos: 15, etiquetas: ['fútbol', 'recuperación'],
    bloques: [
      b('Movilidad', 'principal', 'circuito', 1, 0, [
        x('gato-camello', 45, { descanso: 5 }),
        x('cadera-90-90', 8, { descanso: 5 }),
        x('rotacion-toracica', 6, { descanso: 5 }),
        x('flexor-cadera', 45, { descanso: 5 }),
        x('estiramiento-isquios', 45, { descanso: 5 }),
        x('sentadilla-apertura', 40, { descanso: 5 }),
        x('postura-nino', 60),
      ]),
    ],
  },
  {
    id: 'acond-40-20',
    nombre: 'Acondicionamiento 40/20',
    descripcion: '40 segundos de trabajo, 20 de descanso. Cuerpo completo con prioridad a tren superior.',
    objetivo: 'acondicionamiento', nivel: 'intermedio', minutos: 20, etiquetas: ['cardio', 'intervalos'],
    bloques: [
      CAL_GENERAL,
      b('Intervalos 40/20', 'principal', 'intervalos', 3, 60, [
        x('swing-ruso', 40, { modo: 'tiempo', descanso: 20 }),
        x('flexion', 40, { modo: 'tiempo', descanso: 20 }),
        x('remo-sin-apoyo', 40, { modo: 'tiempo', descanso: 20, nota: '20 s por lado.' }),
        x('escaladores', 40, { descanso: 20 }),
      ]),
    ],
  },
  {
    id: 'getup-practica',
    nombre: 'Práctica de Turkish get-up',
    descripcion: 'Lento y técnico. El get-up es el mejor ejercicio de hombro y core que existe con una pesa.',
    objetivo: 'core', nivel: 'intermedio', minutos: 15, etiquetas: ['técnica', 'hombro', 'core'],
    bloques: [
      CAL_SUPERIOR,
      b('Get-up', 'principal', 'series', 4, 0, [x('getup', 1, { descanso: 30 })]),
      b('Complemento', 'finalizador', 'circuito', 2, 30, [x('molino-bajo', 5, { descanso: 10 }), x('paseo-camarero', 25)]),
    ],
  },
  {
    id: 'completo-30',
    nombre: 'Completo 30 min',
    descripcion: 'Fuerza en circuito y un bloque metabólico. Para días sin gym.',
    objetivo: 'completo', nivel: 'intermedio', minutos: 30, etiquetas: ['cuerpo completo'],
    bloques: [
      CAL_GENERAL,
      b('Bloque A · Fuerza', 'principal', 'circuito', 3, 75, [
        x('clean-press', 5, { descanso: 20 }),
        x('sentadilla-goblet', 10, { descanso: 20 }),
        x('remo-sin-apoyo', 10),
      ]),
      b('Bloque B · Metabólico', 'principal', 'intervalos', 2, 45, [
        x('swing-ruso', 30, { modo: 'tiempo', descanso: 15 }),
        x('remo-renegado', 30, { modo: 'tiempo', descanso: 15 }),
        x('paseo-rack', 30, { descanso: 15 }),
      ]),
      ENF_GENERAL,
    ],
  },
  {
    id: 'hipertrofia-superior',
    nombre: 'Hombros y brazos con tempo',
    descripcion: 'Tempo lento y pausas: con 16 kg el estímulo viene del tiempo bajo tensión, no del peso.',
    objetivo: 'hipertrofia', nivel: 'basico', minutos: 25, etiquetas: ['hipertrofia', 'brazos', 'tempo'],
    bloques: [
      CAL_SUPERIOR,
      b('Superserie A', 'principal', 'circuito', 3, 60, [
        x('press-militar', 8, { tempo: [3, 1, 1, 0], descanso: 10 }),
        x('remo-una-mano', 12, { tempo: [3, 0, 1, 1], descanso: 10 }),
      ]),
      b('Superserie B', 'principal', 'circuito', 3, 60, [
        x('curl-pesa', 12, { tempo: [3, 0, 1, 1], descanso: 10 }),
        x('extension-triceps', 12, { tempo: [3, 1, 1, 0], descanso: 10 }),
      ]),
      b('Finalizador', 'finalizador', 'circuito', 1, 0, [x('flexion', 15, { tempo: [3, 0, 1, 0] })]),
    ],
  },
  {
    id: 'escalera-cp',
    nombre: 'Escalera de clean and press',
    descripcion: '1, 2, 3, 4, 5 repeticiones por lado subiendo. Mucho volumen de calidad sin cambiar de pesa.',
    objetivo: 'fuerza', nivel: 'intermedio', minutos: 20, etiquetas: ['escalera', 'fuerza'],
    bloques: [
      CAL_GENERAL,
      b('Escalera', 'principal', 'escalera', 5, 45, [x('clean-press', 1)]),
      b('Core', 'finalizador', 'circuito', 2, 20, [x('plancha', 40)]),
    ],
  },
  {
    id: 'amrap-15',
    nombre: 'AMRAP 15',
    descripcion: '15 minutos, tantas rondas como puedas. Anota cada ronda con el botón “+1 ronda”.',
    objetivo: 'acondicionamiento', nivel: 'intermedio', minutos: 20, etiquetas: ['amrap', 'reto'],
    bloques: [
      CAL_GENERAL,
      b('AMRAP', 'principal', 'amrap', 1, 0, [
        x('swing-ruso', 10),
        x('sentadilla-goblet', 8),
        x('flexion', 8),
        x('remo-una-mano', 6),
      ], 900),
    ],
  },
  {
    id: 'core-post-gym',
    nombre: 'Core antirrotación 15',
    descripcion: 'Después de cualquier día de gym. Core que transfiere al fútbol: resistir giros y cargar.',
    objetivo: 'core', nivel: 'basico', minutos: 15, etiquetas: ['core', 'post gym'],
    bloques: [
      b('Core', 'principal', 'circuito', 3, 45, [
        x('peso-muerto-maleta', 8, { descanso: 15 }),
        x('plancha-arrastre', 6, { descanso: 15 }),
        x('dead-bug', 10, { descanso: 15 }),
        x('paseo-maleta', 30),
      ]),
    ],
  },
  {
    id: 'fuerza-total-45',
    nombre: 'Fuerza total 45',
    descripcion: 'Sesión larga para días libres: fuerza, potencia y get-up.',
    objetivo: 'fuerza', nivel: 'intermedio', minutos: 45, etiquetas: ['larga', 'fuerza'],
    bloques: [
      CAL_GENERAL,
      b('Potencia', 'principal', 'emom', 6, 0, [x('swing-una-mano', 8), x('push-press', 6)], 60),
      b('Fuerza', 'principal', 'series', 4, 75, [
        x('press-militar', 6, { descanso: 60 }),
        x('sentadilla-rack', 6, { descanso: 60 }),
        x('remo-sin-apoyo', 8, { descanso: 60 }),
      ]),
      b('Get-up', 'principal', 'series', 3, 0, [x('getup', 1, { descanso: 30 })]),
      ENF_GENERAL,
    ],
  },
];

export function rutinaFija(id: string): Rutina | undefined {
  return RUTINAS.find((r) => r.id === id);
}
