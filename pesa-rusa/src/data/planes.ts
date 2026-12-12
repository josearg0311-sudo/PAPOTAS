// Planes de varias semanas. Cada sesión se genera con el generador a partir de (objetivo, zona, minutos),
// con una semilla fija por sesión: la sesión 5 del plan siempre sale igual.
import type { Enfoque, Nivel, Objetivo } from '../core/types';

export interface SesionPlan {
  titulo: string;
  objetivo: Objetivo;
  enfoque: Enfoque;
  minutos: number;
}

export interface Plan {
  id: string;
  nombre: string;
  descripcion: string;
  nivel: Nivel;
  semanas: number;
  diasPorSemana: number;
  sinSaltos?: boolean;
  /** Etiquetas cortas para la tarjeta. */
  etiquetas: string[];
  sesiones: SesionPlan[];
}

type Dia = [titulo: string, objetivo: Objetivo, enfoque: Enfoque, minutos: number];

/** Repite la semana tipo `semanas` veces sumando minutos cada semana. */
function construir(semanaTipo: Dia[], semanas: number, sumaMinutos: number, tope = 45): SesionPlan[] {
  const res: SesionPlan[] = [];
  for (let s = 0; s < semanas; s++) {
    for (const [titulo, objetivo, enfoque, minutos] of semanaTipo) {
      res.push({ titulo, objetivo, enfoque, minutos: Math.min(tope, minutos + s * sumaMinutos) });
    }
  }
  return res;
}

function plan(p: Omit<Plan, 'sesiones' | 'diasPorSemana'>, semanaTipo: Dia[], sumaMinutos: number, tope?: number): Plan {
  return { ...p, diasPorSemana: semanaTipo.length, sesiones: construir(semanaTipo, p.semanas, sumaMinutos, tope) };
}

export const PLANES: Plan[] = [
  plan(
    {
      id: 'primeros-pasos',
      nombre: 'Primeros pasos con pesa rusa',
      descripcion: 'Aprende swing, sentadilla copa, peso muerto y press con sesiones cortas que crecen cada semana.',
      nivel: 'basico', semanas: 4, etiquetas: ['Principiante', '3 días', '15–27 min'],
    },
    [
      ['Cuerpo completo · técnica', 'fuerza', 'cuerpo completo', 15],
      ['Piernas y glúteos', 'hipertrofia', 'tren inferior', 15],
      ['Tren superior y core', 'mixto', 'tren superior', 15],
    ],
    4,
  ),
  plan(
    {
      id: 'fuerza-pesa-rusa',
      nombre: 'Fuerza total con pesa rusa',
      descripcion: 'Cuatro días: tren superior, tren inferior, potencia con balísticos y core. La escalera de progresión hace el resto.',
      nivel: 'intermedio', semanas: 6, etiquetas: ['Fuerza', '4 días', '25–40 min'],
    },
    [
      ['Tren superior · fuerza', 'fuerza', 'tren superior', 25],
      ['Tren inferior · fuerza', 'fuerza', 'tren inferior', 25],
      ['Potencia · swings y cargadas', 'potencia', 'cuerpo completo', 20],
      ['Core y hombros', 'hipertrofia', 'core', 20],
    ],
    3,
    40,
  ),
  plan(
    {
      id: 'quema-grasa',
      nombre: 'Quema grasa HIIT',
      descripcion: 'HIIT, cardio y circuitos de pesa rusa que trabajan todo el cuerpo y suben las pulsaciones.',
      nivel: 'intermedio', semanas: 4, etiquetas: ['HIIT', '4 días', '20–32 min'],
    },
    [
      ['HIIT cuerpo completo', 'hiit', 'cuerpo completo', 20],
      ['Fuerza + HIIT · piernas', 'mixto', 'piernas', 20],
      ['Cardio con pesa rusa', 'cardio', 'cuerpo completo', 20],
      ['HIIT · abdomen', 'hiit', 'core', 20],
    ],
    4,
  ),
  plan(
    {
      id: 'tonifica-zonas',
      nombre: 'Tonifica por zonas',
      descripcion: 'Cinco días, una zona por día: pecho, espalda, piernas, glúteos y hombros con brazos. Ideal para dar forma.',
      nivel: 'intermedio', semanas: 4, etiquetas: ['Hipertrofia', '5 días', '20–29 min'],
    },
    [
      ['Pecho y tríceps', 'hipertrofia', 'pecho', 20],
      ['Espalda y bíceps', 'hipertrofia', 'espalda', 20],
      ['Piernas', 'hipertrofia', 'piernas', 20],
      ['Glúteos y core', 'hipertrofia', 'gluteos', 20],
      ['Hombros y brazos', 'hipertrofia', 'hombros', 20],
    ],
    3,
  ),
  plan(
    {
      id: 'departamento',
      nombre: 'Departamento sin saltos',
      descripcion: 'Todo el trabajo sin un solo salto: ideal si vives en un piso, cuidas las rodillas o entrenas de noche.',
      nivel: 'basico', semanas: 3, sinSaltos: true, etiquetas: ['Sin saltos', '3 días', '20–30 min'],
    },
    [
      ['Cuerpo completo sin saltos', 'mixto', 'cuerpo completo', 20],
      ['Cardio silencioso', 'cardio', 'cuerpo completo', 20],
      ['Fuerza · piernas y glúteos', 'fuerza', 'tren inferior', 20],
    ],
    5,
  ),
];

export const planPorId = (id: string | undefined): Plan | undefined => PLANES.find((p) => p.id === id);
