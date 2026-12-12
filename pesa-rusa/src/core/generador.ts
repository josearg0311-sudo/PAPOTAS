// Generador de rutinas. Criterio:
// - Prioriza tren superior y core (el usuario juega fútbol y entrena pierna en el gym).
// - Respeta lo que hizo hoy en el gym: no repite el patrón ya castigado.
// - Filtra por impacto en piernas tras día de pierna o alrededor del fútbol, y por agarre tras espalda.
// - Ajusta el tiempo total a los minutos pedidos subiendo o bajando rondas.
import { EJERCICIOS, ejercicio } from '../data/ejercicios';
import { barajar, crearAzar, elegirPonderado, type Azar } from './azar';
import { compilarRutina, duracionBloque, duracionPasos, duracionRep, OPCIONES_COMPILAR } from './compilar';
import { descansoBase, NIVEL_MAX, prescribir } from './progreso';
import type { Bloque, Ejercicio, Impacto, Nivel, Objetivo, OpcionesGenerador, Patron, Prescripcion, Rutina } from './types';

const ORDEN_IMPACTO: Record<Impacto, number> = { bajo: 0, medio: 1, alto: 2 };
const ORDEN_NIVEL: Record<Nivel, number> = { basico: 0, intermedio: 1, avanzado: 2 };

export const NOMBRE_OBJETIVO: Record<Objetivo, string> = {
  fuerza: 'Fuerza',
  hipertrofia: 'Hipertrofia',
  potencia: 'Potencia',
  acondicionamiento: 'Acondicionamiento',
  core: 'Core',
  movilidad: 'Movilidad',
  completo: 'Completo',
};

const PESO_PATRON_BASE: Record<Patron, number> = {
  'empuje vertical': 3,
  'traccion horizontal': 3,
  'empuje horizontal': 2,
  'traccion vertical': 1.5,
  'rotacion/antirrotacion': 3,
  carga: 2.5,
  bisagra: 2,
  balistico: 2.5,
  sentadilla: 1,
  movilidad: 0.5,
};

/** Ejercicios explosivos que no son "balísticos" de cadera pero sirven para potencia. */
const EXPLOSIVOS = new Set(['push-press', 'jerk', 'thruster', 'pase-pecho', 'lanzamiento-rotacional', 'lanzamiento-cabeza', 'slam', 'wall-ball']);

/** Ejercicios de aislamiento (brazos/hombro): sí en hipertrofia, no como base de un bloque de fuerza. */
export const AISLAMIENTO = new Set([
  'curl-pesa', 'curl-martillo-pesa', 'curl-bottoms-up', 'curl-mancuernas', 'extension-triceps', 'rompecraneos',
  'elevacion-lateral', 'pajaro', 'patada-triceps', 'apertura-suelo',
]);
const compuesto = (e: Ejercicio) => e.patron !== 'balistico' && !AISLAMIENTO.has(e.id);

export interface Contexto {
  limiteImpacto: Impacto;
  limiteAgarre: Impacto;
  pesos: Record<Patron, number>;
  notas: string[];
}

/** Traduce la situación del día (gym, fútbol) a límites y prioridades. */
export function contextoDelDia(op: Pick<OpcionesGenerador, 'diaGym' | 'futbol'>): Contexto {
  const pesos = { ...PESO_PATRON_BASE };
  const notas: string[] = [];
  let limiteImpacto: Impacto = 'alto';
  let limiteAgarre: Impacto = 'alto';
  const mult = (pats: Patron[], f: number) => pats.forEach((p) => (pesos[p] *= f));

  switch (op.diaGym) {
    case 'pecho-hombros':
      mult(['empuje vertical', 'empuje horizontal'], 0.1);
      mult(['traccion horizontal', 'traccion vertical', 'bisagra'], 1.3);
      notas.push('Hoy ya empujaste en el gym: casi sin press, foco en tracción, bisagra y core.');
      break;
    case 'espalda-biceps':
      mult(['traccion horizontal', 'traccion vertical'], 0.1);
      mult(['empuje vertical', 'empuje horizontal'], 1.4);
      limiteAgarre = 'medio';
      notas.push('Espalda y bíceps ya trabajados: foco en empuje y core, y poco agarre (nada de snatch ni swings largos).');
      break;
    case 'piernas':
      limiteImpacto = 'bajo';
      mult(['bisagra'], 0.3);
      mult(['balistico'], 0.1);
      mult(['empuje vertical', 'empuje horizontal', 'traccion horizontal', 'rotacion/antirrotacion'], 1.2);
      notas.push('Día de pierna: solo ejercicios de bajo impacto en piernas; tren superior y core.');
      break;
    case 'ninguno':
      break;
  }
  if (op.futbol === 'manana') {
    if (ORDEN_IMPACTO[limiteImpacto] > ORDEN_IMPACTO.medio) limiteImpacto = 'medio';
    mult(['sentadilla'], 0.3);
    mult(['balistico'], 0.6);
    notas.push('Mañana hay fútbol: sin ejercicios de alto impacto en piernas y volumen de pierna reducido.');
  } else if (op.futbol === 'hoy-o-ayer') {
    if (ORDEN_IMPACTO[limiteImpacto] > ORDEN_IMPACTO.medio) limiteImpacto = 'medio';
    mult(['sentadilla'], 0.2);
    mult(['balistico', 'bisagra'], 0.6);
    notas.push('Jugaste fútbol hace poco: piernas en modo recuperación, prioridad a tren superior y core.');
  }
  return { limiteImpacto, limiteAgarre, pesos, notas };
}

export function filtrarDisponibles(op: OpcionesGenerador, ctx: Contexto): Ejercicio[] {
  const excl = new Set(op.excluidos ?? []);
  return EJERCICIOS.filter(
    (e) =>
      op.equipo.includes(e.equipo) &&
      ORDEN_NIVEL[e.nivel] <= ORDEN_NIVEL[op.nivel] &&
      ORDEN_IMPACTO[e.impactoPiernas] <= ORDEN_IMPACTO[ctx.limiteImpacto] &&
      ORDEN_IMPACTO[e.agarre] <= ORDEN_IMPACTO[ctx.limiteAgarre] &&
      !excl.has(e.id),
  );
}

class Selector {
  private usados = new Set<string>();
  constructor(
    private pool: Ejercicio[],
    private ctx: Contexto,
    private op: OpcionesGenerador,
    private azar: Azar,
  ) {}

  private pesoNivel(e: Ejercicio): number {
    const d = ORDEN_NIVEL[this.op.nivel] - ORDEN_NIVEL[e.nivel];
    return d === 0 ? 1.2 : d === 1 ? 0.8 : 0.4;
  }

  marcar(id: string) {
    this.usados.add(id);
  }

  /** Elige un ejercicio que cumpla `filtro`, ponderado por patrón y nivel. */
  elegir(filtro: (e: Ejercicio) => boolean, permitirRepetir = false): Ejercicio | undefined {
    const cand = this.pool.filter((e) => filtro(e) && (permitirRepetir || !this.usados.has(e.id)));
    const e = elegirPonderado(cand, (x) => this.ctx.pesos[x.patron] * this.pesoNivel(x) * (0.6 + this.azar()), this.azar);
    if (!e) return undefined;
    const final = this.subirVariante(e);
    this.usados.add(final.id);
    return final;
  }

  /** Si el ejercicio está al tope de su escalera, usa su progresión (si está disponible). */
  private subirVariante(e: Ejercicio): Ejercicio {
    const nivel = this.op.progresion?.[e.id] ?? 0;
    if (nivel < NIVEL_MAX || !e.progresion) return e;
    const sig = this.pool.find((x) => x.id === e.progresion);
    return sig && !this.usados.has(sig.id) ? sig : e;
  }

  /**
   * Elige `n` ejercicios recorriendo los patrones.
   * - prioridad = true (fuerza, hipertrofia): los patrones más importantes del día van primero, con un
   *   pequeño desempate al azar. Garantiza press/remo cuando tocan.
   * - prioridad = false: orden por sorteo ponderado (más variedad, para circuitos y cardio).
   */
  porPatrones(patrones: Patron[], n: number, extra: (e: Ejercicio) => boolean = () => true, prioridad = false): Ejercicio[] {
    const restantes = patrones.filter((p) => this.ctx.pesos[p] > 0.05);
    const orden: Patron[] = [];
    if (prioridad) {
      const clave = new Map(restantes.map((p, i) => [p, this.ctx.pesos[p] * (1 + 0.25 * this.azar()) - i * 0.01]));
      orden.push(...[...restantes].sort((a, b) => (clave.get(b) ?? 0) - (clave.get(a) ?? 0)));
      restantes.length = 0;
    }
    while (restantes.length > 0) {
      const p = elegirPonderado(restantes, (x) => this.ctx.pesos[x], this.azar);
      if (!p) break;
      orden.push(p);
      restantes.splice(restantes.indexOf(p), 1);
    }
    const res: Ejercicio[] = [];
    for (let vuelta = 0; vuelta < 3 && res.length < n; vuelta++) {
      for (const p of orden) {
        if (res.length >= n) break;
        const e = this.elegir((x) => x.patron === p && x.patron !== 'movilidad' && extra(x));
        if (e) res.push(e);
      }
    }
    // Relleno con cualquier ejercicio no-movilidad.
    while (res.length < n) {
      const e = this.elegir((x) => x.patron !== 'movilidad' && extra(x)) ?? this.elegir((x) => x.patron !== 'movilidad');
      if (!e) break;
      res.push(e);
    }
    return res;
  }
}

let contadorBloques = 0;
const idBloque = () => `b${++contadorBloques}`;

function pres(e: Ejercicio, op: OpcionesGenerador, objetivo: Objetivo, descanso?: number): Prescripcion {
  return prescribir(e, objetivo, op.progresion?.[e.id] ?? 0, descanso);
}

function multDescanso(nivel: Nivel): number {
  return nivel === 'basico' ? 1.2 : nivel === 'avanzado' ? 0.85 : 1;
}

// ───────────── Bloques ─────────────

function bloqueCalentamiento(sel: Selector, seg: number, enfoque: Patron[]): Bloque | null {
  if (seg < 50) return null;
  const n = Math.max(2, Math.min(5, Math.round(seg / 45)));
  const ejs: Ejercicio[] = [];
  // Primero movilidad general, luego activación del patrón principal.
  const mov = sel.elegir((e) => !!e.calentamiento && e.patron === 'movilidad');
  if (mov) ejs.push(mov);
  const act = sel.elegir((e) => !!e.calentamiento && enfoque.includes(e.patron));
  if (act) ejs.push(act);
  while (ejs.length < n) {
    const e = sel.elegir((x) => !!x.calentamiento);
    if (!e) break;
    ejs.push(e);
  }
  if (ejs.length === 0) return null;
  return {
    id: idBloque(),
    titulo: 'Calentamiento',
    tipo: 'calentamiento',
    formato: 'circuito',
    rondas: 1,
    descansoRonda: 0,
    ejercicios: ejs.map((e) => {
      const p = prescribir(e, 'movilidad', 0, 5);
      return { ...p, cantidad: p.modo === 'tiempo' ? Math.min(p.cantidad, 40) : Math.min(p.cantidad, 10), isometrico: 0 };
    }),
  };
}

function bloqueEnfriamiento(sel: Selector, seg: number): Bloque | null {
  if (seg < 40) return null;
  const n = Math.max(1, Math.min(4, Math.round(seg / 40)));
  const ejs: Ejercicio[] = [];
  for (let i = 0; i < n; i++) {
    const e = sel.elegir((x) => !!x.enfriamiento);
    if (!e) break;
    ejs.push(e);
  }
  if (ejs.length === 0) return null;
  return {
    id: idBloque(),
    titulo: 'Vuelta a la calma',
    tipo: 'enfriamiento',
    formato: 'circuito',
    rondas: 1,
    descansoRonda: 0,
    ejercicios: ejs.map((e) => ({ ...prescribir(e, 'movilidad', 0, 5), isometrico: 0 })),
  };
}

function bloquesPrincipales(sel: Selector, op: OpcionesGenerador, seg: number, azar: Azar): Bloque[] {
  const md = multDescanso(op.nivel);
  const d = (s: number) => Math.round((s * md) / 5) * 5;
  const SUPERIOR: Patron[] = ['empuje vertical', 'traccion horizontal', 'empuje horizontal', 'traccion vertical'];
  const TODOS: Patron[] = [...SUPERIOR, 'bisagra', 'rotacion/antirrotacion', 'carga', 'sentadilla', 'balistico'];

  switch (op.objetivo) {
    case 'fuerza': {
      const n = Math.max(1, Math.min(5, Math.round(seg / 260)));
      const ejs = sel.porPatrones(['empuje vertical', 'traccion horizontal', 'bisagra', 'empuje horizontal', 'carga', 'rotacion/antirrotacion', 'sentadilla'], n, compuesto, true);
      return [{
        id: idBloque(), titulo: 'Fuerza', tipo: 'principal', formato: 'series', rondas: 3, descansoRonda: d(60),
        ejercicios: ejs.map((e) => pres(e, op, 'fuerza', d(descansoBase('fuerza')))),
      }];
    }
    case 'hipertrofia': {
      const pares = Math.max(1, Math.min(3, Math.round(seg / 380)));
      const plantillas: Patron[][] = [
        ['empuje vertical', 'traccion horizontal'],
        ['empuje horizontal', 'traccion vertical'],
        ['bisagra', 'rotacion/antirrotacion'],
      ];
      return barajar(plantillas, azar).slice(0, pares).map((pats, i) => {
        const ejs = sel.porPatrones(pats, 2, (e) => e.patron !== 'balistico', true);
        return {
          id: idBloque(), titulo: `Superserie ${String.fromCharCode(65 + i)}`, tipo: 'principal' as const, formato: 'circuito' as const,
          rondas: 3, descansoRonda: d(60),
          ejercicios: ejs.map((e) => pres(e, op, 'hipertrofia', 10)),
        };
      });
    }
    case 'potencia': {
      const n = seg >= 600 ? 3 : 2;
      const ejs: Ejercicio[] = [];
      for (let i = 0; i < n; i++) {
        const e = sel.elegir((x) => x.patron === 'balistico' || EXPLOSIVOS.has(x.id));
        if (e) ejs.push(e);
      }
      if (ejs.length === 0) ejs.push(...sel.porPatrones(SUPERIOR, n));
      // Más de ~18 min de EMOM degrada la calidad: en sesiones largas, se añade fuerza complementaria.
      const extra: Bloque[] = seg > 1080
        ? [{
            id: idBloque(), titulo: 'Fuerza complementaria', tipo: 'principal', formato: 'series', rondas: 3, descansoRonda: d(60),
            ejercicios: sel.porPatrones(['empuje vertical', 'traccion horizontal', 'rotacion/antirrotacion', 'carga'], seg > 2100 ? 3 : 2, compuesto, true)
              .map((e) => pres(e, op, 'fuerza', d(descansoBase('fuerza')))),
          }]
        : [];
      return [{
        id: idBloque(), titulo: 'EMOM de potencia', tipo: 'principal', formato: 'emom', rondas: 3, descansoRonda: 0, ventana: 60,
        ejercicios: ejs.map((e) => {
          const p = pres(e, op, 'potencia', 0);
          const tempo = e.modo === 'tiempo' ? ([1, 0, 1, 0] as const) : p.tempo;
          // En EMOM todo el trabajo del minuto (ambos lados) debe caber en ~40 s.
          const maxReps = Math.floor(40 / (duracionRep(tempo) * (e.unilateral ? 2 : 1)));
          const cantidad = Math.max(3, Math.min(e.modo === 'tiempo' ? 8 : p.cantidad, maxReps));
          return { ...p, modo: 'reps' as const, cantidad, tempo, isometrico: 0 };
        }),
      }, ...extra];
    }
    case 'acondicionamiento': {
      const amrap = azar() < 0.3 && seg >= 480;
      const n = Math.max(3, Math.min(5, Math.round(seg / 240) + 2));
      const ejs = sel.porPatrones(['balistico', 'empuje horizontal', 'rotacion/antirrotacion', 'traccion horizontal', 'carga', 'empuje vertical', 'sentadilla'], n);
      if (amrap) {
        return [{
          id: idBloque(), titulo: 'AMRAP', tipo: 'principal', formato: 'amrap', rondas: 1, descansoRonda: 0, ventana: Math.round(seg / 60) * 60,
          ejercicios: ejs.map((e) => ({ ...pres(e, op, 'acondicionamiento', 0), isometrico: 0 })),
        }];
      }
      const [trabajo, pausa] = op.nivel === 'basico' ? [30, 30] : op.nivel === 'intermedio' ? [40, 20] : [45, 15];
      return [{
        id: idBloque(), titulo: `Intervalos ${trabajo}/${pausa}`, tipo: 'principal', formato: 'intervalos', rondas: 3, descansoRonda: 60,
        ejercicios: ejs.map((e) => {
          const ej = ejercicio(e.id);
          const tempo = ej && ej.modo === 'reps' ? ej.tempo : ([1, 0, 1, 0] as const);
          return { ejercicioId: e.id, cantidad: trabajo, modo: 'tiempo' as const, tempo, isometrico: 0, descanso: pausa, nota: e.modo === 'reps' ? 'Reps de calidad durante todo el intervalo.' : undefined };
        }),
      }];
    }
    case 'core': {
      const n = Math.max(3, Math.min(5, Math.round(seg / 150)));
      const ejs = sel.porPatrones(['rotacion/antirrotacion', 'carga'], n, (e) => e.patron === 'rotacion/antirrotacion' || e.patron === 'carga');
      return [{
        id: idBloque(), titulo: 'Circuito de core', tipo: 'principal', formato: 'circuito', rondas: 3, descansoRonda: d(45),
        ejercicios: ejs.map((e) => pres(e, op, 'core', d(15))),
      }];
    }
    case 'movilidad': {
      const n = Math.max(3, Math.min(8, Math.round(seg / 50)));
      const ejs: Ejercicio[] = [];
      for (let i = 0; i < n; i++) {
        const e = sel.elegir((x) => x.patron === 'movilidad' || !!x.enfriamiento || (!!x.calentamiento && x.impactoPiernas === 'bajo'));
        if (e) ejs.push(e);
      }
      return [{
        id: idBloque(), titulo: 'Movilidad', tipo: 'principal', formato: 'circuito', rondas: 1, descansoRonda: 15,
        ejercicios: ejs.map((e) => ({ ...prescribir(e, 'movilidad', 0, 5), isometrico: 0 })),
      }];
    }
    case 'completo': {
      const nF = seg >= 900 ? 3 : 2;
      const fuerza = sel.porPatrones(['empuje vertical', 'traccion horizontal', 'bisagra', 'empuje horizontal', 'sentadilla'], nF, compuesto, true);
      const met = sel.porPatrones(['balistico', 'rotacion/antirrotacion', 'carga', ...TODOS], 3);
      return [
        {
          id: idBloque(), titulo: 'Bloque A · Fuerza', tipo: 'principal', formato: 'circuito', rondas: 3, descansoRonda: d(75),
          ejercicios: fuerza.map((e) => pres(e, op, 'fuerza', d(20))),
        },
        {
          id: idBloque(), titulo: 'Bloque B · Metabólico', tipo: 'principal', formato: 'intervalos', rondas: 2, descansoRonda: 45,
          ejercicios: met.map((e) => ({ ejercicioId: e.id, cantidad: op.nivel === 'basico' ? 30 : 40, modo: 'tiempo' as const, tempo: e.tempo, isometrico: 0, descanso: op.nivel === 'basico' ? 30 : 20 })),
        },
      ];
    }
  }
}

function finalizador(sel: Selector, op: OpcionesGenerador, ctx: Contexto): Bloque | null {
  // Un finalizador corto: carga o core, nunca de alto impacto en piernas.
  const e1 = sel.elegir((e) => e.patron === 'carga') ?? sel.elegir((e) => e.patron === 'rotacion/antirrotacion');
  const e2 = sel.elegir((e) => e.patron === 'rotacion/antirrotacion' || (e.patron === 'balistico' && ctx.pesos.balistico > 1));
  const ejs = [e1, e2].filter((x): x is Ejercicio => !!x);
  if (ejs.length === 0) return null;
  return {
    id: idBloque(), titulo: 'Finalizador', tipo: 'finalizador', formato: 'circuito', rondas: 2, descansoRonda: 30,
    ejercicios: ejs.map((e) => ({ ...pres(e, op, 'core', 15), isometrico: 0 })),
  };
}

// ───────────── Ajuste de tiempo ─────────────

const medir = (r: Rutina) => Math.round(duracionPasos(compilarRutina(r, OPCIONES_COMPILAR)) / 1000);

function ajustarATiempo(r: Rutina, objetivoSeg: number): void {
  const principales = r.bloques.filter((b) => b.tipo === 'principal' || b.tipo === 'finalizador');
  const tolerancia = Math.max(45, objetivoSeg * 0.06);
  const ajustable = (b: Bloque) => b.formato !== 'amrap';

  // AMRAP: la ventana absorbe el tiempo sobrante.
  const amrap = principales.find((b) => b.formato === 'amrap');
  if (amrap) {
    const resto = objetivoSeg - (medir(r) - (amrap.ventana ?? 0));
    amrap.ventana = Math.max(120, Math.round(resto / 30) * 30);
  }

  const cand = principales.filter(ajustable);
  // Fase 1: bajar hasta caber (rondas → finalizador → ejercicios).
  for (let i = 0; i < 60 && medir(r) > objetivoSeg + tolerancia; i++) {
    const b = [...cand].sort((a, c) => c.rondas - a.rondas)[0];
    if (b && b.rondas > 1) {
      b.rondas--;
      continue;
    }
    const fin = r.bloques.findIndex((x) => x.tipo === 'finalizador');
    if (fin >= 0) {
      const [quitado] = r.bloques.splice(fin, 1);
      const k = cand.indexOf(quitado as Bloque);
      if (k >= 0) cand.splice(k, 1);
      continue;
    }
    const largo = [...cand].sort((a, c) => c.ejercicios.length - a.ejercicios.length)[0];
    if (largo && largo.ejercicios.length > 1) {
      largo.ejercicios.pop();
      continue;
    }
    const cal = r.bloques.find((x) => (x.tipo === 'calentamiento' || x.tipo === 'enfriamiento') && x.ejercicios.length > 1);
    if (cal) {
      cal.ejercicios.pop();
      continue;
    }
    break;
  }
  // Fase 2: subir rondas mientras nos acerque al objetivo.
  for (let i = 0; i < 60; i++) {
    const total = medir(r);
    if (total >= objetivoSeg - tolerancia) break;
    const b = cand.filter((x) => x.tipo === 'principal' && x.rondas < (x.formato === 'emom' ? 6 : 8)).sort((a, c) => a.rondas - c.rondas)[0];
    if (!b) break;
    const ronda = duracionBloque({ ...b, rondas: 1 }) + b.descansoRonda;
    if (Math.abs(total + ronda - objetivoSeg) >= Math.abs(total - objetivoSeg)) break;
    b.rondas++;
  }
  // Fase 3: ajuste fino con descansos entre rondas y segundos de trabajo, dentro de límites razonables.
  const originalesDesc = new Map(cand.map((b) => [b, b.descansoRonda]));
  const originalesCant = new Map(cand.flatMap((b) => b.ejercicios.map((p) => [p, p.cantidad] as const)));
  for (let i = 0; i < 80; i++) {
    const total = medir(r);
    const falta = objetivoSeg - total;
    if (Math.abs(falta) <= tolerancia / 2) break;
    const signo = falta > 0 ? 1 : -1;
    let cambio = false;
    for (const b of cand) {
      const o = originalesDesc.get(b) ?? 0;
      const nuevo = b.descansoRonda + 5 * signo;
      if (b.rondas > 1 && o > 0 && nuevo >= o * 0.5 && nuevo <= o * 1.6) {
        b.descansoRonda = nuevo;
        cambio = true;
      }
      for (const p of b.ejercicios) {
        const oc = originalesCant.get(p) ?? p.cantidad;
        if (p.modo !== 'tiempo') continue;
        const nc = p.cantidad + 5 * signo;
        if (nc >= Math.max(10, oc * 0.6) && nc <= oc * 1.5) {
          p.cantidad = nc;
          cambio = true;
        }
      }
    }
    if (!cambio) break;
    // Si nos pasamos al otro lado por más de lo que estábamos, deshacer no compensa: paramos.
    if (Math.abs(objetivoSeg - medir(r)) > Math.abs(falta)) break;
  }
}

// ───────────── Entrada pública ─────────────

export function generarRutina(entrada: OpcionesGenerador): Rutina {
  const op: OpcionesGenerador = { ...entrada, minutos: Math.max(5, Math.min(60, Math.round(entrada.minutos))) };
  if (!op.equipo.includes('peso corporal')) op.equipo = [...op.equipo, 'peso corporal'];
  const azar = crearAzar(op.semilla);
  const ctx = contextoDelDia(op);
  let pool = filtrarDisponibles(op, ctx);
  if (pool.length < 6) pool = EJERCICIOS.filter((e) => e.equipo === 'peso corporal' && e.impactoPiernas === 'bajo');
  const sel = new Selector(pool, ctx, op, azar);
  const objetivoSeg = op.minutos * 60;

  const esMovilidad = op.objetivo === 'movilidad';
  const segCal = esMovilidad || op.minutos < 8 ? 0 : Math.min(360, Math.max(60, Math.round(objetivoSeg * 0.15)));
  const segEnf = esMovilidad || op.minutos < 12 ? 0 : Math.min(300, Math.max(60, Math.round(objetivoSeg * 0.1)));
  const conFinal = !esMovilidad && op.objetivo !== 'core' && op.minutos >= 20;
  const segPrincipal = objetivoSeg - segCal - segEnf;

  const principales = bloquesPrincipales(sel, op, conFinal ? segPrincipal * 0.82 : segPrincipal, azar);
  const enfoque = [...new Set(principales.flatMap((b) => b.ejercicios.map((p) => ejercicio(p.ejercicioId)?.patron)).filter((x): x is Patron => !!x))];

  const bloques: Bloque[] = [];
  const cal = bloqueCalentamiento(sel, segCal, enfoque);
  if (cal) bloques.push(cal);
  bloques.push(...principales.filter((b) => b.ejercicios.length > 0));
  if (conFinal) {
    const f = finalizador(sel, op, ctx);
    if (f) bloques.push(f);
  }
  const enf = bloqueEnfriamiento(sel, segEnf);
  if (enf) bloques.push(enf);

  // Garantía: nunca una rutina vacía.
  if (!bloques.some((b) => b.ejercicios.length > 0)) {
    const plancha = ejercicio('plancha');
    if (plancha) bloques.push({ id: idBloque(), titulo: 'Core', tipo: 'principal', formato: 'circuito', rondas: 3, descansoRonda: 30, ejercicios: [prescribir(plancha, 'core')] });
  }

  const enfoqueTxt = op.objetivo === 'movilidad' || op.objetivo === 'core' ? '' : op.diaGym === 'pecho-hombros' ? 'tracción y core' : op.diaGym === 'espalda-biceps' ? 'empuje y core' : op.diaGym === 'piernas' ? 'tren superior' : '';
  const rutina: Rutina = {
    id: `gen-${op.semilla}-${op.objetivo}-${op.minutos}`,
    nombre: `${NOMBRE_OBJETIVO[op.objetivo]}${enfoqueTxt ? ` · ${enfoqueTxt}` : ''} · ${op.minutos} min`,
    descripcion: ctx.notas.join(' ') || 'Sesión equilibrada con prioridad a tren superior y core.',
    objetivo: op.objetivo,
    nivel: op.nivel,
    minutos: op.minutos,
    bloques,
    etiquetas: ['generada', op.objetivo, ...(op.diaGym !== 'ninguno' ? [`post ${op.diaGym}`] : []), ...(op.futbol !== 'no' ? ['fútbol'] : [])],
    generada: true,
  };
  ajustarATiempo(rutina, objetivoSeg);
  rutina.minutos = Math.max(1, Math.round(medir(rutina) / 60));
  return rutina;
}

/** Sustituye un ejercicio de una rutina por otro compatible (mismo patrón), respetando el contexto. */
export function sustituirEjercicio(r: Rutina, bloqueId: string, indice: number, op: OpcionesGenerador): Rutina {
  const ctx = contextoDelDia(op);
  const pool = filtrarDisponibles(op, ctx);
  const copia: Rutina = structuredCloneSeguro(r);
  const b = copia.bloques.find((x) => x.id === bloqueId);
  const actual = b?.ejercicios[indice];
  const ejActual = actual ? ejercicio(actual.ejercicioId) : undefined;
  if (!b || !actual || !ejActual) return r;
  const enUso = new Set(copia.bloques.flatMap((x) => x.ejercicios.map((p) => p.ejercicioId)));
  const azar = crearAzar(op.semilla + indice * 7919 + Date.now());
  const cand = pool.filter((e) => e.patron === ejActual.patron && !enUso.has(e.id));
  const alt = cand.length > 0 ? cand[Math.floor(azar() * cand.length)] : undefined;
  if (!alt) return r;
  const nueva = prescribir(alt, r.objetivo, op.progresion?.[alt.id] ?? 0, actual.descanso);
  b.ejercicios[indice] = actual.modo === 'tiempo' && b.formato === 'intervalos' ? { ...nueva, modo: 'tiempo', cantidad: actual.cantidad, isometrico: 0 } : nueva;
  return copia;
}

function structuredCloneSeguro<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}
