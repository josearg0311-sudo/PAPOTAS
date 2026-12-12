// Figura animada: cinemática 2D (vista lateral, mirando a la derecha).
// Sin React: devuelve coordenadas que la UI dibuja en SVG.
import type { Animacion, Tempo } from './types';

/**
 * Convención de ángulos (grados):
 * - Tronco `t`: desde la vertical hacia arriba; positivo = inclinado hacia adelante (derecha).
 *   0 de pie, 90 horizontal con la cabeza a la derecha, -90 tumbado con la cabeza a la izquierda.
 * - Extremidades: ángulo absoluto desde la vertical hacia abajo; positivo = hacia adelante.
 *   0 colgando, 90 horizontal al frente, 180 hacia arriba, -90 horizontal hacia atrás.
 *   Cada extremidad es [segmento superior, segmento inferior] (brazo/antebrazo, muslo/espinilla).
 */
export interface Pose {
  t: number;
  h: number; // inclinación de la cabeza respecto al tronco
  an: readonly [number, number]; // brazo cercano
  af: readonly [number, number]; // brazo lejano
  ln: readonly [number, number]; // pierna cercana
  lf: readonly [number, number]; // pierna lejana
  aire: number; // elevación sobre el suelo (saltos, talones)
}

/** Dónde va la pesa: en una mano, en ambas, en copa (pecho), sobre la cadera, o en el suelo junto a las manos. */
export type LugarPesa = 'n' | 'f' | 'ambas' | 'pecho' | 'cadera' | 'suelo' | 'ninguna';
/** pie: punto medio de los tobillos; pieN: tobillo de apoyo (ejercicios a una pierna); cadera. */
type Ancla = 'pie' | 'pieN' | 'cadera';

interface DefAnim {
  cuadros: Pose[];
  /** true: la repetición empieza arriba y baja primero (sentadilla). false: empieza abajo y sube (press, remo). */
  excentricaPrimero: boolean;
  pesa: LugarPesa;
  ancla: Ancla;
}

const DE_PIE: Pose = { t: 0, h: 0, an: [6, 10], af: [-4, 4], ln: [3, 0], lf: [-3, 0], aire: 0 };
const p = (o: Partial<Pose>): Pose => ({ ...DE_PIE, ...o });

// Posiciones reutilizadas
const COPA = { an: [22, 160] as const, af: [26, 156] as const };
const RACK_N = { an: [18, 168] as const };
const ARRIBA_N = { an: [178, 178] as const };
const HIKE = { t: 62, an: [-12, -26] as const, af: [-8, -22] as const, ln: [26, -6] as const, lf: [22, -6] as const };
const TUMBADO_RODILLAS = { t: -90, ln: [135, 40] as const, lf: [132, 38] as const };
const CUADRUPEDIA = { t: 90, an: [0, 0] as const, af: [0, 0] as const, ln: [0, -90] as const, lf: [0, -90] as const };
const PLANCHA_ALTA = { t: 72, an: [0, 0] as const, af: [0, 0] as const, ln: [-72, -72] as const, lf: [-72, -72] as const };

export const ANIMACIONES: Record<Animacion, DefAnim> = {
  swing: {
    cuadros: [p({ t: -3, an: [92, 92], af: [88, 88] }), p(HIKE)],
    excentricaPrimero: true, pesa: 'ambas', ancla: 'pie',
  },
  swingUna: {
    cuadros: [p({ t: -3, an: [92, 92], af: [10, 14] }), p({ ...HIKE, af: [20, 30] })],
    excentricaPrimero: true, pesa: 'n', ancla: 'pie',
  },
  sentadilla: {
    cuadros: [p(COPA), p({ ...COPA, t: 28, ln: [86, -24], lf: [82, -24] })],
    excentricaPrimero: true, pesa: 'pecho', ancla: 'pie',
  },
  pesoMuerto: {
    cuadros: [p({ t: 58, an: [2, 2], af: [-2, -2], ln: [32, -8], lf: [28, -8] }), p({ an: [2, 2], af: [-2, -2] })],
    excentricaPrimero: false, pesa: 'ambas', ancla: 'pie',
  },
  buenosDias: {
    cuadros: [p(COPA), p({ ...COPA, t: 72, ln: [14, 0], lf: [10, 0] })],
    excentricaPrimero: true, pesa: 'pecho', ancla: 'pie',
  },
  press: {
    cuadros: [p({ ...RACK_N, af: [8, 40] }), p({ ...ARRIBA_N, t: -2, af: [8, 40] })],
    excentricaPrimero: false, pesa: 'n', ancla: 'pie',
  },
  pushPress: {
    cuadros: [
      p({ ...RACK_N, af: [8, 40] }),
      p({ ...RACK_N, af: [8, 40], ln: [28, -16], lf: [25, -16] }),
      p({ ...ARRIBA_N, af: [8, 40] }),
    ],
    excentricaPrimero: false, pesa: 'n', ancla: 'pie',
  },
  remo: {
    cuadros: [
      p({ t: 62, an: [0, 0], af: [40, 30], ln: [22, -6], lf: [18, -6] }),
      p({ t: 62, an: [-62, 0], af: [40, 30], ln: [22, -6], lf: [18, -6] }),
    ],
    excentricaPrimero: false, pesa: 'n', ancla: 'pie',
  },
  clean: {
    cuadros: [p({ ...RACK_N, af: [10, 14] }), p({ ...HIKE, af: [20, 30] })],
    excentricaPrimero: true, pesa: 'n', ancla: 'pie',
  },
  snatch: {
    cuadros: [p({ ...ARRIBA_N, af: [10, 14] }), p({ an: [100, 140], af: [10, 14] }), p({ ...HIKE, af: [20, 30] })],
    excentricaPrimero: true, pesa: 'n', ancla: 'pie',
  },
  remoAlto: {
    cuadros: [p({ an: [-80, 70], af: [10, 14] }), p({ ...HIKE, af: [20, 30] })],
    excentricaPrimero: true, pesa: 'n', ancla: 'pie',
  },
  zancada: {
    cuadros: [p({ ...COPA, ln: [24, 0], lf: [-24, -26] }), p({ ...COPA, ln: [86, 2], lf: [-4, -86] })],
    excentricaPrimero: true, pesa: 'pecho', ancla: 'pie',
  },
  zancadaAtras: {
    cuadros: [p(COPA), p({ ...COPA, ln: [86, 2], lf: [-4, -86] })],
    excentricaPrimero: true, pesa: 'pecho', ancla: 'pie',
  },
  aperturaCadera: {
    cuadros: [p({ ...COPA, ln: [14, 0], lf: [-14, 0] }), p({ ...COPA, t: 30, ln: [88, -28], lf: [60, 60] })],
    excentricaPrimero: true, pesa: 'pecho', ancla: 'pie',
  },
  thruster: {
    cuadros: [p({ ...ARRIBA_N, af: [8, 40] }), p({ ...RACK_N, af: [8, 40] }), p({ ...RACK_N, af: [8, 40], t: 26, ln: [86, -24], lf: [82, -24] })],
    excentricaPrimero: true, pesa: 'n', ancla: 'pie',
  },
  getup: {
    cuadros: [
      p({ t: -90, an: [180, 180], af: [-70, -70], ln: [135, 45], lf: [90, 90] }),
      p({ t: -58, an: [180, 180], af: [-40, -95], ln: [135, 45], lf: [90, 90] }),
      p({ t: -30, an: [180, 180], af: [-30, -30], ln: [120, 30], lf: [90, 90] }),
      p({ t: 0, an: [180, 180], af: [10, 10], ln: [90, 0], lf: [0, -90] }),
      p({ t: 0, an: [180, 180], af: [6, 10] }),
    ],
    excentricaPrimero: false, pesa: 'n', ancla: 'pie',
  },
  plancha: {
    cuadros: [
      p({ t: 82, an: [0, 92], af: [0, 92], ln: [-82, -82], lf: [-82, -82] }),
      p({ t: 80, an: [0, 92], af: [0, 92], ln: [-80, -80], lf: [-80, -80] }),
    ],
    excentricaPrimero: true, pesa: 'suelo', ancla: 'pie',
  },
  planchaLateral: {
    cuadros: [
      p({ t: 76, an: [180, 180], af: [0, 92], ln: [-76, -76], lf: [-76, -76] }),
      p({ t: 72, an: [176, 176], af: [0, 92], ln: [-72, -72], lf: [-72, -72] }),
    ],
    excentricaPrimero: true, pesa: 'n', ancla: 'pie',
  },
  flexion: {
    cuadros: [p(PLANCHA_ALTA), p({ t: 88, an: [-48, 18], af: [-48, 18], ln: [-88, -88], lf: [-88, -88] })],
    excentricaPrimero: true, pesa: 'suelo', ancla: 'pie',
  },
  halo: {
    cuadros: [p({ an: [100, 150], af: [104, 150] }), p({ an: [168, 230], af: [168, 232] })],
    excentricaPrimero: true, pesa: 'ambas', ancla: 'pie',
  },
  molino: {
    cuadros: [p({ an: [180, 180], ln: [0, 0], lf: [16, 0] }), p({ t: 72, an: [180, 180], af: [0, 0], ln: [0, 0], lf: [16, 0] })],
    excentricaPrimero: true, pesa: 'n', ancla: 'pie',
  },
  caminar: {
    cuadros: [p({ an: [0, 0], af: [14, 18], ln: [24, 2], lf: [-20, -34] }), p({ an: [0, 0], af: [-14, -6], ln: [-20, -34], lf: [24, 2] })],
    excentricaPrimero: true, pesa: 'n', ancla: 'cadera',
  },
  pressSuelo: {
    cuadros: [p({ ...TUMBADO_RODILLAS, an: [0, 180], af: [-80, -80] }), p({ ...TUMBADO_RODILLAS, an: [180, 180], af: [-80, -80] })],
    excentricaPrimero: false, pesa: 'n', ancla: 'pie',
  },
  pullover: {
    cuadros: [p({ ...TUMBADO_RODILLAS, an: [180, 180], af: [180, 180] }), p({ ...TUMBADO_RODILLAS, an: [-100, -100], af: [-100, -100] })],
    excentricaPrimero: true, pesa: 'ambas', ancla: 'pie',
  },
  curl: {
    cuadros: [p({ an: [2, 2], af: [-2, -2] }), p({ an: [8, 158], af: [4, 154] })],
    excentricaPrimero: false, pesa: 'ambas', ancla: 'pie',
  },
  crunch: {
    cuadros: [p({ ...TUMBADO_RODILLAS, an: [160, 160], af: [160, 160] }), p({ ...TUMBADO_RODILLAS, t: -42, an: [120, 120], af: [120, 120] })],
    excentricaPrimero: false, pesa: 'ambas', ancla: 'pie',
  },
  giroRuso: {
    cuadros: [
      p({ t: -32, an: [64, 96], af: [60, 92], ln: [118, 30], lf: [114, 30] }),
      p({ t: -28, an: [24, 64], af: [28, 70], ln: [118, 30], lf: [114, 30] }),
    ],
    excentricaPrimero: true, pesa: 'ambas', ancla: 'pie',
  },
  deadbug: {
    cuadros: [
      p({ t: -90, an: [180, 180], af: [180, 180], ln: [180, 90], lf: [180, 90] }),
      p({ t: -90, an: [-100, -100], af: [180, 180], ln: [180, 90], lf: [100, 100] }),
    ],
    excentricaPrimero: false, pesa: 'ambas', ancla: 'cadera',
  },
  puente: {
    cuadros: [p({ ...TUMBADO_RODILLAS, an: [0, -80], af: [0, -80] }), p({ t: -112, an: [-20, -80], af: [-20, -80], ln: [118, 10], lf: [115, 10] })],
    excentricaPrimero: false, pesa: 'cadera', ancla: 'pie',
  },
  birdDog: {
    cuadros: [p(CUADRUPEDIA), p({ ...CUADRUPEDIA, an: [100, 100], lf: [-94, -94] })],
    excentricaPrimero: false, pesa: 'suelo', ancla: 'cadera',
  },
  gatoCamello: {
    cuadros: [p({ ...CUADRUPEDIA, t: 96, h: 18 }), p({ ...CUADRUPEDIA, t: 82, h: -22 })],
    excentricaPrimero: true, pesa: 'suelo', ancla: 'cadera',
  },
  rotacionToracica: {
    cuadros: [p({ ...CUADRUPEDIA, an: [-30, -60] }), p({ ...CUADRUPEDIA, an: [178, 178], h: -30 })],
    excentricaPrimero: false, pesa: 'suelo', ancla: 'cadera',
  },
  estiramiento: {
    cuadros: [p({ an: [4, 4], af: [0, 0] }), p({ t: 105, an: [2, 2], af: [0, 0], ln: [4, 0], lf: [0, 0] })],
    excentricaPrimero: true, pesa: 'ambas', ancla: 'pie',
  },
  saltos: {
    cuadros: [p({ an: [2, 2], af: [-2, -2], ln: [2, 0], lf: [-2, 0] }), p({ an: [174, 174], af: [170, 170], ln: [10, 0], lf: [-10, 0], aire: 7 })],
    excentricaPrimero: false, pesa: 'pecho', ancla: 'cadera',
  },
  escalador: {
    cuadros: [p({ ...PLANCHA_ALTA, ln: [40, -62], lf: [-72, -72] }), p({ ...PLANCHA_ALTA, ln: [-72, -72], lf: [40, -62] })],
    excentricaPrimero: true, pesa: 'suelo', ancla: 'cadera',
  },
  elevacionLateral: {
    cuadros: [p({ an: [4, 4], af: [0, 0] }), p({ an: [88, 92], af: [86, 90] })],
    excentricaPrimero: false, pesa: 'ambas', ancla: 'pie',
  },
  extensionTriceps: {
    cuadros: [p({ an: [166, -20], af: [162, -24] }), p({ an: [170, 172], af: [166, 168] })],
    excentricaPrimero: false, pesa: 'ambas', ancla: 'pie',
  },
  slam: {
    cuadros: [p({ an: [176, 176], af: [172, 172], aire: 2 }), p({ t: 60, an: [26, 26], af: [22, 22], ln: [64, -22], lf: [60, -22] })],
    excentricaPrimero: true, pesa: 'ambas', ancla: 'pie',
  },
  pase: {
    cuadros: [p({ an: [24, 150], af: [28, 146] }), p({ an: [90, 90], af: [88, 88] })],
    excentricaPrimero: false, pesa: 'ambas', ancla: 'pie',
  },
  burpee: {
    cuadros: [
      p({ an: [174, 174], af: [170, 170], aire: 8 }),
      p({ t: 50, an: [10, 10], af: [10, 10], ln: [110, -30], lf: [106, -30] }),
      p(PLANCHA_ALTA),
    ],
    excentricaPrimero: true, pesa: 'suelo', ancla: 'cadera',
  },
  hollow: {
    cuadros: [
      p({ t: -78, an: [-96, -96], af: [-96, -96], ln: [100, 100], lf: [100, 100] }),
      p({ t: -74, an: [-110, -110], af: [-110, -110], ln: [118, 118], lf: [118, 118] }),
    ],
    excentricaPrimero: true, pesa: 'ambas', ancla: 'cadera',
  },
  gemelos: {
    cuadros: [p({}), p({ aire: 7 })],
    excentricaPrimero: false, pesa: 'n', ancla: 'cadera',
  },
  superman: {
    cuadros: [
      p({ t: 90, an: [90, 90], af: [90, 90], ln: [-90, -90], lf: [-90, -90] }),
      p({ t: 78, h: -10, an: [104, 104], af: [104, 104], ln: [-80, -80], lf: [-80, -80] }),
    ],
    excentricaPrimero: false, pesa: 'ambas', ancla: 'cadera',
  },
  rodillasAltas: {
    cuadros: [
      p({ ...COPA, ln: [92, 4], lf: [-8, -6], aire: 3 }),
      p({ ...COPA, ln: [-8, -6], lf: [92, 4], aire: 3 }),
    ],
    excentricaPrimero: true, pesa: 'pecho', ancla: 'cadera',
  },
  sentadillaSalto: {
    cuadros: [
      p({ ...COPA, ln: [4, 10], lf: [-2, 10], aire: 16 }),
      p({ ...COPA }),
      p({ t: 30, ...COPA, ln: [86, -24], lf: [82, -24] }),
    ],
    excentricaPrimero: true, pesa: 'pecho', ancla: 'pie',
  },
  patinador: {
    cuadros: [
      p({ ...COPA, ln: [12, 0], lf: [-22, -60], aire: 7 }),
      p({ t: 42, ...COPA, ln: [72, -22], lf: [-38, -84] }),
    ],
    excentricaPrimero: true, pesa: 'pecho', ancla: 'pieN',
  },
  boxeo: {
    cuadros: [
      p({ t: 6, an: [28, 158], af: [34, 164], ln: [16, 0], lf: [-16, 0] }),
      p({ t: 10, an: [90, 92], af: [30, 160], ln: [18, 0], lf: [-16, 2] }),
    ],
    excentricaPrimero: false, pesa: 'ambas', ancla: 'pie',
  },
  oso: {
    cuadros: [
      p({ t: 82, an: [18, 4], af: [-8, -4], ln: [8, -66], lf: [40, -48] }),
      p({ t: 82, an: [-8, -4], af: [18, 4], ln: [40, -48], lf: [8, -66] }),
    ],
    excentricaPrimero: true, pesa: 'suelo', ancla: 'cadera',
  },
  zancadaPress: {
    cuadros: [
      p({ ...ARRIBA_N, t: -2, af: [8, 40] }),
      p({ ...RACK_N, af: [8, 40] }),
      p({ ...RACK_N, af: [8, 40], ln: [86, 2], lf: [-4, -86] }),
    ],
    excentricaPrimero: true, pesa: 'n', ancla: 'pie',
  },
  tironSumo: {
    cuadros: [
      p({ t: 50, an: [2, 2], af: [-2, -2], ln: [42, -12], lf: [38, -12] }),
      p({ t: -2, an: [-78, 104], af: [-74, 108], ln: [10, 0], lf: [-10, 0] }),
    ],
    excentricaPrimero: false, pesa: 'ambas', ancla: 'pie',
  },
  saltoZancada: {
    cuadros: [
      p({ ...COPA, ln: [86, 2], lf: [-4, -86] }),
      p({ ...COPA, ln: [30, -20], lf: [-24, -40], aire: 14 }),
      p({ ...COPA, ln: [-4, -86], lf: [86, 2] }),
    ],
    excentricaPrimero: true, pesa: 'pecho', ancla: 'cadera',
  },
  pistol: {
    cuadros: [
      p({ an: [80, 92], af: [76, 88], ln: [2, 0], lf: [34, 10] }),
      p({ t: 34, an: [90, 92], af: [86, 88], ln: [104, -30], lf: [92, 90] }),
    ],
    excentricaPrimero: true, pesa: 'ambas', ancla: 'pieN',
  },
};

/** Ajustes de brazos para ejercicios que comparten animación pero no agarre. */
const VARIANTES: Record<string, Partial<Pose>> = {
  'sentadilla-overhead': { an: [178, 178], af: [-30, -20] },
  'arm-bar': { an: [180, 180], af: [-80, -80] },
  'sentadilla-sumo': { an: [4, 4], af: [-2, -2] },
  'encogimiento-pesa': { an: [2, 2], af: [-2, -2], t: 0, ln: [3, 0], lf: [-3, 0] },
  'paseo-rack': { an: [18, 168] },
  'paseo-camarero': { an: [178, 178] },
  'paseo-bottoms-up': { an: [18, 168] },
  'paseo-copa': { an: [22, 160], af: [26, 156] },
  'press-arrodillado': { ln: [90, 0], lf: [0, -90] },
  'press-sentado': { ln: [90, 90], lf: [86, 86] },
};

const LUGAR_VARIANTE: Record<string, LugarPesa> = {
  'paseo-copa': 'pecho',
  'sentadilla-sumo': 'ambas',
  'sentadilla-overhead': 'n',
};

export function definicion(anim: Animacion): DefAnim {
  return ANIMACIONES[anim];
}

export function lugarPesa(anim: Animacion, ejercicioId?: string): LugarPesa {
  return (ejercicioId && LUGAR_VARIANTE[ejercicioId]) || ANIMACIONES[anim].pesa;
}

// ───────────── Interpolación ─────────────

const suave = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
const mezclaPar = (a: readonly [number, number], b: readonly [number, number], k: number) =>
  [mezcla(a[0], b[0], k), mezcla(a[1], b[1], k)] as const;

function interpolar(a: Pose, b: Pose, k: number): Pose {
  return {
    t: mezcla(a.t, b.t, k),
    h: mezcla(a.h, b.h, k),
    an: mezclaPar(a.an, b.an, k),
    af: mezclaPar(a.af, b.af, k),
    ln: mezclaPar(a.ln, b.ln, k),
    lf: mezclaPar(a.lf, b.lf, k),
    aire: mezcla(a.aire, b.aire, k),
  };
}

/** Recorre los cuadros como un camino; k ∈ [0,1]. */
function enCamino(cuadros: Pose[], k: number): Pose {
  const primero = cuadros[0] ?? DE_PIE;
  if (cuadros.length < 2) return primero;
  const tramos = cuadros.length - 1;
  const pos = Math.min(Math.max(k, 0), 1) * tramos;
  const i = Math.min(Math.floor(pos), tramos - 1);
  const a = cuadros[i] ?? primero;
  const b = cuadros[i + 1] ?? a;
  return interpolar(a, b, suave(pos - i));
}

export type FaseRep = 'baja' | 'pausa abajo' | 'sube' | 'pausa arriba';

export interface EstadoRep {
  pose: Pose;
  fase: FaseRep;
  /** Progreso dentro de la fase actual (0..1). */
  progresoFase: number;
}

/**
 * Pose en el instante `ms` dentro de una repetición con el tempo dado.
 * `isometrico` alarga la pausa en la posición más difícil (abajo en sentadilla, arriba en remo).
 */
export function poseEnRep(anim: Animacion, ms: number, tempo: Tempo, isometrico = 0, ejercicioId?: string): EstadoRep {
  const def = ANIMACIONES[anim];
  const [baja, pausaAbajo, sube, pausaArriba] = tempo;
  const pAbajo = pausaAbajo + (def.excentricaPrimero ? isometrico : 0);
  const pArriba = pausaArriba + (def.excentricaPrimero ? 0 : isometrico);
  // Orden de fases según dónde empieza la repetición.
  const fases: { fase: FaseRep; dur: number; desde: number; hasta: number }[] = def.excentricaPrimero
    ? [
        { fase: 'baja', dur: baja, desde: 0, hasta: 1 },
        { fase: 'pausa abajo', dur: pAbajo, desde: 1, hasta: 1 },
        { fase: 'sube', dur: sube, desde: 1, hasta: 0 },
        { fase: 'pausa arriba', dur: pArriba, desde: 0, hasta: 0 },
      ]
    : [
        { fase: 'sube', dur: sube, desde: 0, hasta: 1 },
        { fase: 'pausa arriba', dur: pArriba, desde: 1, hasta: 1 },
        { fase: 'baja', dur: baja, desde: 1, hasta: 0 },
        { fase: 'pausa abajo', dur: pAbajo, desde: 0, hasta: 0 },
      ];
  const total = fases.reduce((s, f) => s + f.dur, 0);
  const variante = ejercicioId ? VARIANTES[ejercicioId] : undefined;
  const aplicar = (pose: Pose): Pose => (variante ? { ...pose, ...variante } : pose);
  if (total <= 0) return { pose: aplicar(def.cuadros[0] ?? DE_PIE), fase: 'pausa arriba', progresoFase: 0 };
  let t = ((ms / 1000) % total + total) % total;
  for (const f of fases) {
    if (t < f.dur || f === fases[fases.length - 1]) {
      const k = f.dur > 0 ? Math.min(t / f.dur, 1) : 1;
      const camino = mezcla(f.desde, f.hasta, k);
      return { pose: aplicar(enCamino(def.cuadros, camino)), fase: f.fase, progresoFase: k };
    }
    t -= f.dur;
  }
  return { pose: aplicar(def.cuadros[0] ?? DE_PIE), fase: 'pausa arriba', progresoFase: 0 };
}

// ───────────── Cinemática ─────────────

export const MEDIDAS = { tronco: 46, cuello: 6, cabeza: 9, brazo: 25, antebrazo: 23, muslo: 32, espinilla: 31, pie: 8 };
export const SUELO = 182;

export interface Punto { x: number; y: number }
export interface Esqueleto {
  cadera: Punto; hombro: Punto; cuello: Punto; cabeza: Punto;
  codoN: Punto; manoN: Punto; codoF: Punto; manoF: Punto;
  rodillaN: Punto; tobilloN: Punto; pieN: Punto;
  rodillaF: Punto; tobilloF: Punto; pieF: Punto;
}

const rad = (g: number) => (g * Math.PI) / 180;
/** Vector unitario para ángulo "desde abajo". */
const abajo = (g: number): Punto => ({ x: Math.sin(rad(g)), y: Math.cos(rad(g)) });
const mas = (a: Punto, v: Punto, l: number): Punto => ({ x: a.x + v.x * l, y: a.y + v.y * l });

const cacheCentrado = new Map<Animacion, number>();

/**
 * Desplazamiento fijo por animación para que la figura quede centrada en el cuadro.
 * Es constante durante toda la animación, así los pies no "patinan".
 */
function desplazamientoCentrado(anim: Animacion): number {
  const c = cacheCentrado.get(anim);
  if (c !== undefined) return c;
  cacheCentrado.set(anim, 0); // evita recursión
  let min = Infinity;
  let max = -Infinity;
  for (const cuadro of ANIMACIONES[anim].cuadros) {
    const e = esqueleto(cuadro, anim, 0);
    for (const [k, pt] of Object.entries(e) as [keyof Esqueleto, Punto][]) {
      const r = k === 'cabeza' ? MEDIDAS.cabeza : 0;
      min = Math.min(min, pt.x - r);
      max = Math.max(max, pt.x + r);
    }
  }
  const d = Number.isFinite(min) ? -(min + max) / 2 : 0;
  cacheCentrado.set(anim, d);
  return d;
}

export function esqueleto(pose: Pose, anim: Animacion, centroX = 100): Esqueleto {
  const M = MEDIDAS;
  const cadera0: Punto = { x: 0, y: 0 };
  const dirTronco = { x: Math.sin(rad(pose.t)), y: -Math.cos(rad(pose.t)) };
  const hombro = mas(cadera0, dirTronco, M.tronco);
  const cuello = mas(hombro, dirTronco, M.cuello);
  const tc = rad(pose.t + pose.h);
  const cabeza = mas(cuello, { x: Math.sin(tc), y: -Math.cos(tc) }, M.cabeza);
  const codoN = mas(hombro, abajo(pose.an[0]), M.brazo);
  const manoN = mas(codoN, abajo(pose.an[1]), M.antebrazo);
  const codoF = mas(hombro, abajo(pose.af[0]), M.brazo);
  const manoF = mas(codoF, abajo(pose.af[1]), M.antebrazo);
  const rodillaN = mas(cadera0, abajo(pose.ln[0]), M.muslo);
  const tobilloN = mas(rodillaN, abajo(pose.ln[1]), M.espinilla);
  const rodillaF = mas(cadera0, abajo(pose.lf[0]), M.muslo);
  const tobilloF = mas(rodillaF, abajo(pose.lf[1]), M.espinilla);
  const pieDe = (tob: Punto, ang: number): Punto => {
    const d = abajo(ang);
    return { x: tob.x + d.y * M.pie, y: tob.y - d.x * M.pie * 0.4 };
  };
  const pieN = pieDe(tobilloN, pose.ln[1]);
  const pieF = pieDe(tobilloF, pose.lf[1]);

  const e: Esqueleto = { cadera: cadera0, hombro, cuello, cabeza, codoN, manoN, codoF, manoF, rodillaN, tobilloN, pieN, rodillaF, tobilloF, pieF };
  // Apoyo automático: el punto más bajo del cuerpo toca el suelo.
  const puntos = Object.entries(e) as [keyof Esqueleto, Punto][];
  let maxY = -Infinity;
  for (const [k, pt] of puntos) {
    const extra = k === 'cabeza' ? M.cabeza : 0;
    maxY = Math.max(maxY, pt.y + extra);
  }
  const dy = SUELO - 3 - maxY - pose.aire;
  // Ancla horizontal: pie cercano fijo (no "patina") o cadera centrada.
  const def = ANIMACIONES[anim];
  const refX = def.ancla === 'pie' ? (e.tobilloN.x + e.tobilloF.x) / 2 : def.ancla === 'pieN' ? e.tobilloN.x : e.cadera.x;
  const dx = centroX - refX + desplazamientoCentrado(anim);
  for (const [k, pt] of puntos) e[k] = { x: pt.x + dx, y: pt.y + dy };
  return e;
}

/** Centro del implemento según dónde se sujeta. */
export function posicionPesa(e: Esqueleto, lugar: LugarPesa, pose: Pose): Punto | null {
  switch (lugar) {
    case 'ninguna':
      return null;
    case 'n':
    case 'f': {
      const mano = lugar === 'n' ? e.manoN : e.manoF;
      const ante = lugar === 'n' ? pose.an[1] : pose.af[1];
      const haciaArriba = Math.cos(rad(ante)) < -0.35;
      return haciaArriba ? { x: mano.x - 5, y: mano.y + 1 } : { x: mano.x, y: mano.y + 9 };
    }
    case 'ambas':
    case 'pecho': {
      const m = { x: (e.manoN.x + e.manoF.x) / 2, y: (e.manoN.y + e.manoF.y) / 2 };
      const haciaArriba = Math.cos(rad(pose.an[1])) < -0.35;
      return lugar === 'pecho' ? { x: m.x + 2, y: m.y + 6 } : haciaArriba ? { x: m.x, y: m.y - 4 } : { x: m.x, y: m.y + 9 };
    }
    case 'cadera':
      return { x: e.cadera.x + 4, y: e.cadera.y - 8 };
    case 'suelo':
      // Apoyada en el suelo justo delante de la mano cercana (la UI la asienta sobre su base).
      return { x: e.manoN.x + 11, y: SUELO };
  }
}
