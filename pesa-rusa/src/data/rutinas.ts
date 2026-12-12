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
  x('alrededor-mundo', 30, { descanso: 5 }),
  x('halo', 5, { descanso: 5 }),
  x('peso-muerto-pr', 8, { descanso: 5 }),
  x('sentadilla-apertura', 30),
]);

const CAL_SUPERIOR = b('Calentamiento', 'calentamiento', 'circuito', 1, 0, [
  x('arm-bar', 30, { descanso: 5 }),
  x('halo', 5, { descanso: 5 }),
  x('pullover', 8, { descanso: 5 }),
  x('bird-dog', 5),
]);

const CAL_PIERNAS = b('Calentamiento', 'calentamiento', 'circuito', 1, 0, [
  x('peso-muerto-pr', 10, { descanso: 5 }),
  x('sentadilla-goblet', 10, { descanso: 5 }),
  x('puente-gluteo-pesa', 10, { descanso: 5 }),
  x('sentadilla-apertura', 30),
]);

const CAL_CARDIO = b('Calentamiento', 'calentamiento', 'circuito', 1, 0, [
  x('marcha-rodillas', 40, { descanso: 5 }),
  x('arm-bar', 30, { descanso: 5 }),
  x('sentadilla-goblet', 10, { descanso: 5 }),
  x('mejor-estiramiento', 4),
]);

const ENF_GENERAL = b('Vuelta a la calma', 'enfriamiento', 'circuito', 1, 0, [
  x('postura-nino', 40, { descanso: 5 }),
  x('flexor-cadera', 30, { descanso: 5 }),
  x('arm-bar', 30),
]);

const ENF_PIERNAS = b('Vuelta a la calma', 'enfriamiento', 'circuito', 1, 0, [
  x('estiramiento-isquios', 30, { descanso: 5 }),
  x('flexor-cadera', 30, { descanso: 5 }),
  x('cadera-90-90', 30),
]);

export const RUTINAS: Rutina[] = [
  // ───────── Por zona ─────────
  {
    id: 'pecho-triceps',
    nombre: 'Pecho y tríceps',
    descripcion: 'Press de suelo, flexiones y tríceps en superseries. Todo con una pesa rusa y el suelo.',
    objetivo: 'hipertrofia', nivel: 'intermedio', minutos: 25, enfoque: 'pecho', etiquetas: ['pecho', 'tríceps'],
    bloques: [
      CAL_SUPERIOR,
      b('Superserie A', 'principal', 'circuito', 3, 60, [x('press-suelo', 10, { descanso: 10 }), x('flexion', 10)]),
      b('Superserie B', 'principal', 'circuito', 3, 60, [x('press-suelo-puente', 10, { descanso: 10 }), x('flexion-mano-pesa', 8)]),
      b('Tríceps', 'principal', 'circuito', 2, 45, [x('rompecraneos', 12, { descanso: 10 }), x('extension-triceps', 12)]),
      ENF_GENERAL,
    ],
  },
  {
    id: 'espalda-biceps',
    nombre: 'Espalda y bíceps',
    descripcion: 'Remos, pullover y curls. Espalda ancha y brazos fuertes con la pesa rusa.',
    objetivo: 'hipertrofia', nivel: 'intermedio', minutos: 25, enfoque: 'espalda', etiquetas: ['espalda', 'bíceps'],
    bloques: [
      CAL_SUPERIOR,
      b('Superserie A', 'principal', 'circuito', 3, 60, [x('remo-una-mano', 10, { descanso: 10 }), x('pullover', 10)]),
      b('Superserie B', 'principal', 'circuito', 3, 60, [x('remo-sin-apoyo', 8, { descanso: 10 }), x('superman', 30)]),
      b('Bíceps', 'principal', 'circuito', 2, 45, [x('curl-pesa', 10, { descanso: 10 }), x('curl-martillo-pesa', 10)]),
      ENF_GENERAL,
    ],
  },
  {
    id: 'piernas-gluteos',
    nombre: 'Piernas y glúteos',
    descripcion: 'Sentadilla copa, peso muerto a una pierna, zancadas e hip thrust. Piernas de verdad en casa.',
    objetivo: 'fuerza', nivel: 'intermedio', minutos: 30, enfoque: 'tren inferior', etiquetas: ['piernas', 'glúteos'],
    bloques: [
      CAL_PIERNAS,
      b('Fuerza', 'principal', 'series', 3, 60, [
        x('sentadilla-goblet', 10, { descanso: 60, tempo: [3, 1, 1, 0] }),
        x('peso-muerto-una-pierna', 8, { descanso: 45 }),
      ]),
      b('Circuito', 'principal', 'circuito', 3, 60, [x('zancada-atras', 8, { descanso: 10 }), x('hip-thrust-pesa', 12, { descanso: 10 }), x('sentadilla-sumo', 12)]),
      ENF_PIERNAS,
    ],
  },
  {
    id: 'gluteos-pesa',
    nombre: 'Glúteos de acero',
    descripcion: 'Swings, hip thrust, zancada cruzada y puente: glúteo mayor y medio.',
    objetivo: 'hipertrofia', nivel: 'basico', minutos: 20, enfoque: 'gluteos', etiquetas: ['glúteos'],
    bloques: [
      CAL_PIERNAS,
      b('Circuito de glúteo', 'principal', 'circuito', 3, 45, [
        x('swing-ruso', 15, { descanso: 15 }),
        x('hip-thrust-pesa', 12, { descanso: 10 }),
        x('zancada-reverencia', 8, { descanso: 10 }),
        x('puente-una-pierna', 10),
      ]),
      ENF_PIERNAS,
    ],
  },
  {
    id: 'hombros-redondos',
    nombre: 'Hombros 3D',
    descripcion: 'Press, halos, tirón alto y elevaciones. Hombros fuertes y estables.',
    objetivo: 'hipertrofia', nivel: 'intermedio', minutos: 22, enfoque: 'hombros', etiquetas: ['hombros'],
    bloques: [
      CAL_SUPERIOR,
      b('Fuerza de hombro', 'principal', 'series', 3, 60, [x('press-militar', 8, { descanso: 60 })]),
      b('Superserie', 'principal', 'circuito', 3, 45, [
        x('tiron-sumo', 12, { descanso: 10 }),
        x('elevacion-frontal-pesa', 10, { descanso: 10 }),
        x('pajaro-pesa', 10),
      ]),
      ENF_GENERAL,
    ],
  },
  {
    id: 'brazos',
    nombre: 'Brazos: bíceps y tríceps',
    descripcion: 'Curls con la pesa rusa y tríceps sobre la cabeza y en el suelo.',
    objetivo: 'hipertrofia', nivel: 'basico', minutos: 18, enfoque: 'brazos', etiquetas: ['brazos'],
    bloques: [
      CAL_SUPERIOR,
      b('Superserie A', 'principal', 'circuito', 3, 45, [x('curl-pesa', 10, { descanso: 10 }), x('extension-triceps', 10)]),
      b('Superserie B', 'principal', 'circuito', 3, 45, [x('curl-martillo-pesa', 10, { descanso: 10 }), x('flexion-diamante', 8)]),
      ENF_GENERAL,
    ],
  },
  {
    id: 'core-acero',
    nombre: 'Abdomen y core',
    descripcion: 'Antirrotación, planchas y giros: un core que aguanta cargas, no solo abdominales.',
    objetivo: 'hipertrofia', nivel: 'basico', minutos: 15, enfoque: 'core', etiquetas: ['abdomen', 'core'],
    bloques: [
      b('Circuito de core', 'principal', 'circuito', 3, 40, [
        x('plancha-arrastre', 8, { descanso: 15 }),
        x('deadbug-pesa', 8, { descanso: 15 }),
        x('giro-ruso-pesa', 16, { descanso: 15 }),
        x('paseo-maleta', 30),
      ]),
      ENF_GENERAL,
    ],
  },
  // ───────── Cuerpo completo ─────────
  {
    id: 'cuerpo-completo-fuerza',
    nombre: 'Cuerpo completo · fuerza',
    descripcion: 'Los cinco básicos de la pesa rusa: swing, sentadilla, press, remo y get-up.',
    objetivo: 'fuerza', nivel: 'intermedio', minutos: 30, enfoque: 'cuerpo completo', etiquetas: ['cuerpo completo'],
    bloques: [
      CAL_GENERAL,
      b('Fuerza', 'principal', 'series', 3, 75, [
        x('sentadilla-goblet', 8, { descanso: 60 }),
        x('press-militar', 6, { descanso: 60 }),
        x('remo-una-mano', 8, { descanso: 60 }),
      ]),
      b('Swings', 'principal', 'series', 5, 0, [x('swing-ruso', 15, { descanso: 30 })]),
      b('Get-up', 'principal', 'series', 2, 0, [x('getup', 1, { descanso: 30 })]),
      ENF_GENERAL,
    ],
  },
  {
    id: 'complejo-total',
    nombre: 'Complejo total',
    descripcion: 'Swing, cargada, sentadilla y press encadenados: todo el cuerpo trabajando a la vez.',
    objetivo: 'mixto', nivel: 'intermedio', minutos: 25, enfoque: 'cuerpo completo', etiquetas: ['compuestos', 'cuerpo completo'],
    bloques: [
      CAL_GENERAL,
      b('Compuestos', 'principal', 'circuito', 4, 60, [
        x('clean-sentadilla-press', 5, { descanso: 15 }),
        x('swing-sentadilla', 8, { descanso: 15 }),
        x('flexion-remo', 6, { descanso: 15 }),
        x('burpee-peso-muerto', 8),
      ]),
      ENF_GENERAL,
    ],
  },
  // ───────── HIIT y cardio ─────────
  {
    id: 'hiit-20',
    nombre: 'HIIT pesa rusa 20',
    descripcion: '40 s de trabajo, 20 s de pausa. Swings, thrusters y escaladores para quemar.',
    objetivo: 'hiit', nivel: 'intermedio', minutos: 20, enfoque: 'cuerpo completo', etiquetas: ['HIIT', 'quema'],
    bloques: [
      CAL_CARDIO,
      b('HIIT 40/20', 'principal', 'intervalos', 3, 60, [
        x('swing-ruso', 40, { modo: 'tiempo', descanso: 20 }),
        x('sentadilla-press-copa', 40, { modo: 'tiempo', descanso: 20 }),
        x('escaladores', 40, { descanso: 20 }),
        x('tiron-sumo', 40, { modo: 'tiempo', descanso: 20 }),
        x('rodillas-altas', 40, { descanso: 20 }),
      ]),
      ENF_GENERAL,
    ],
  },
  {
    id: 'tabata',
    nombre: 'Tabata express',
    descripcion: 'Dos Tabatas de 4 minutos: 20 s a tope, 10 s de pausa. Corto y brutal.',
    objetivo: 'hiit', nivel: 'avanzado', minutos: 12, enfoque: 'cuerpo completo', etiquetas: ['Tabata', 'HIIT'],
    bloques: [
      CAL_CARDIO,
      b('Tabata 1', 'principal', 'intervalos', 4, 0, [
        x('swing-ruso', 20, { modo: 'tiempo', descanso: 10 }),
        x('sentadilla-salto', 20, { modo: 'tiempo', descanso: 10 }),
      ]),
      b('Tabata 2', 'principal', 'intervalos', 4, 0, [
        x('thruster', 20, { modo: 'tiempo', descanso: 10 }),
        x('escalador-cruzado', 20, { descanso: 10 }),
      ]),
    ],
  },
  {
    id: 'cardio-sin-saltos',
    nombre: 'Cardio sin saltos',
    descripcion: 'Pulsaciones arriba sin un solo salto: perfecto para departamento.',
    objetivo: 'cardio', nivel: 'basico', minutos: 20, enfoque: 'cuerpo completo', etiquetas: ['cardio', 'sin saltos'],
    bloques: [
      CAL_CARDIO,
      b('Cardio 45/15', 'principal', 'intervalos', 3, 45, [
        x('marcha-rodillas', 45, { descanso: 15 }),
        x('swing-ruso', 45, { modo: 'tiempo', descanso: 15 }),
        x('patinador-paso', 45, { descanso: 15 }),
        x('tiron-sumo', 45, { modo: 'tiempo', descanso: 15 }),
        x('squat-thrust', 45, { modo: 'tiempo', descanso: 15 }),
      ]),
      ENF_GENERAL,
    ],
  },
  {
    id: 'amrap-15',
    nombre: 'AMRAP 15',
    descripcion: 'Tantas rondas como puedas en 15 minutos. Anota tus rondas y supérate la próxima.',
    objetivo: 'cardio', nivel: 'intermedio', minutos: 20, enfoque: 'cuerpo completo', etiquetas: ['AMRAP'],
    bloques: [
      CAL_GENERAL,
      b('AMRAP 15 min', 'principal', 'amrap', 1, 0, [
        x('swing-ruso', 15),
        x('sentadilla-goblet', 10),
        x('flexion', 8),
        x('remo-renegado', 6),
      ], 900),
    ],
  },
  {
    id: 'swing-emom-10',
    nombre: 'EMOM swings 10',
    descripcion: 'Cada minuto, 15 swings de calidad. Lo que sobra del minuto es descanso. Potencia de cadera pura.',
    objetivo: 'potencia', nivel: 'basico', minutos: 14, enfoque: 'cuerpo completo', etiquetas: ['swing', 'EMOM'],
    bloques: [
      CAL_GENERAL,
      b('EMOM 10 min', 'principal', 'emom', 10, 0, [x('swing-ruso', 15)], 60),
    ],
  },
  {
    id: 'express-7',
    nombre: 'Express 7 minutos',
    descripcion: 'Sin excusas: siete minutos de cuerpo completo, 30 s por ejercicio.',
    objetivo: 'hiit', nivel: 'basico', minutos: 7, enfoque: 'cuerpo completo', etiquetas: ['express'],
    bloques: [
      b('Circuito 30/10', 'principal', 'intervalos', 1, 0, [
        x('marcha-rodillas', 30, { descanso: 10 }),
        x('sentadilla-goblet', 30, { modo: 'tiempo', descanso: 10 }),
        x('flexion', 30, { modo: 'tiempo', descanso: 10 }),
        x('swing-ruso', 30, { modo: 'tiempo', descanso: 10 }),
        x('plancha', 30, { descanso: 10 }),
        x('zancada-atras', 30, { modo: 'tiempo', descanso: 10 }),
        x('remo-una-mano', 30, { modo: 'tiempo', descanso: 10 }),
        x('escaladores', 30, { descanso: 10 }),
        x('plancha-lateral', 30, { descanso: 10 }),
        x('rodillas-altas', 30),
      ]),
    ],
  },
  // ───────── Técnica y movilidad ─────────
  {
    id: 'getup-practica',
    nombre: 'Práctica de get-up',
    descripcion: 'El ejercicio más completo de la pesa rusa, paso a paso y sin prisa.',
    objetivo: 'fuerza', nivel: 'intermedio', minutos: 15, enfoque: 'core', etiquetas: ['técnica', 'get-up'],
    bloques: [
      CAL_SUPERIOR,
      b('Media get-up', 'principal', 'series', 2, 0, [x('media-getup', 3, { descanso: 20 })]),
      b('Get-up completo', 'principal', 'series', 3, 0, [x('getup', 1, { descanso: 30 })]),
      b('Molino', 'principal', 'series', 2, 0, [x('molino', 4, { descanso: 30 })]),
    ],
  },
  {
    id: 'estiramientos',
    nombre: 'Estiramientos completos',
    descripcion: 'Caderas, espalda, pecho e isquios. Para los días de descanso o después de entrenar.',
    objetivo: 'movilidad', nivel: 'basico', minutos: 12, enfoque: 'cuerpo completo', etiquetas: ['movilidad', 'recuperación'],
    bloques: [
      b('Movilidad', 'principal', 'circuito', 1, 0, [
        x('alrededor-mundo', 40, { descanso: 5 }),
        x('mejor-estiramiento', 5, { descanso: 5 }),
        x('cadera-90-90', 40, { descanso: 5 }),
        x('halo', 8, { descanso: 5 }),
        x('flexor-cadera', 40, { descanso: 5 }),
        x('estiramiento-isquios', 40, { descanso: 5 }),
        x('arm-bar', 40, { descanso: 5 }),
        x('postura-nino', 60),
      ]),
    ],
  },
];

export function rutinaFija(id: string): Rutina | undefined {
  return RUTINAS.find((r) => r.id === id);
}
