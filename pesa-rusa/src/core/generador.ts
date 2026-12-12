// Generador de rutinas. Criterio:
// - Cada sesión tiene una zona (enfoque: pecho, piernas, cuerpo completo…) y un objetivo
//   (fuerza, hipertrofia, HIIT, cardio, potencia, mixto, movilidad).
// - Se priorizan ejercicios compuestos que trabajan la zona junto con otros grupos.
// - "Sin saltos" filtra todo lo que tenga impacto de salto (departamento, rodillas).
// - Ajusta el tiempo total a los minutos pedidos subiendo o bajando rondas y descansos.
import { EJERCICIOS, ejercicio } from '../data/ejercicios';
import { barajar, crearAzar, elegirPonderado, type Azar } from './azar';
import { compilarRutina, duracionBloque, duracionPasos, duracionRep, OPCIONES_COMPILAR } from './compilar';
import { descansoBase, GRUPOS_ENFOQUE, NIVEL_MAX, prescribir } from './progreso';
import type { Bloque, Ejercicio, Enfoque, GrupoMuscular, Nivel, Objetivo, OpcionesGenerador, Patron, Prescripcion, Rutina } from './types';

const ORDEN_NIVEL: Record<Nivel, number> = { basico: 0, intermedio: 1, avanzado: 2 };

export const NOMBRE_OBJETIVO: Record<Objetivo, string> = {
  fuerza: 'Fuerza',
  hipertrofia: 'Hipertrofia',
  hiit: 'HIIT',
  cardio: 'Cardio',
  potencia: 'Potencia',
  mixto: 'Fuerza + HIIT',
  movilidad: 'Movilidad',
};

export const NOMBRE_ENFOQUE: Record<Enfoque, string> = {
  'cuerpo completo': 'Cuerpo completo',
  'tren superior': 'Tren superior',
  'tren inferior': 'Tren inferior',
  pecho: 'Pecho',
  espalda: 'Espalda',
  hombros: 'Hombros',
  brazos: 'Brazos',
  piernas: 'Piernas',
  gluteos: 'Glúteos',
  core: 'Abdomen y core',
};

const DESCRIPCION: Record<Objetivo, string> = {
  fuerza: 'Series pesadas de ejercicios compuestos con descanso completo. Calidad antes que velocidad.',
  hipertrofia: 'Superseries con tiempo bajo tensión para construir músculo.',
  hiit: 'Intervalos intensos con descansos cortos: pulsaciones arriba y mucha quema.',
  cardio: 'Trabajo continuo a ritmo sostenido para el corazón, con poco impacto.',
  potencia: 'Balísticos explosivos cada minuto: cadera rápida y técnica limpia.',
  mixto: 'Primero fuerza con compuestos y luego un bloque de HIIT para terminar.',
  movilidad: 'Movilidad y estiramientos suaves para moverte mejor.',
};

const SUPERIOR: GrupoMuscular[] = ['pecho', 'espalda', 'hombros', 'biceps', 'triceps', 'antebrazo'];
const INFERIOR: GrupoMuscular[] = ['cuadriceps', 'isquios', 'gluteos', 'pantorrillas', 'aductores'];
const CORE: GrupoMuscular[] = ['core', 'oblicuos'];

/** Ejercicios de aislamiento: sí en hipertrofia y en brazos/hombros, no como base de un bloque de fuerza. */
export const AISLAMIENTO = new Set([
  'curl-pesa', 'curl-martillo-pesa', 'curl-bottoms-up', 'extension-triceps', 'rompecraneos',
  'apertura-suelo', 'elevacion-frontal-pesa', 'pajaro-pesa',
  'triceps-tumbado-pesa', 'encogimiento-pesa', 'gemelos-pesa',
]);

/** Ejercicios explosivos que no son "balísticos" de cadera pero sirven para potencia. */
const EXPLOSIVOS = new Set(['push-press', 'jerk', 'thruster', 'sentadilla-salto', 'long-cycle', 'sentadilla-press-copa']);

const grupos = (e: Ejercicio): GrupoMuscular[] => [e.principal, ...e.secundarios];

/** Cuántas regiones (superior, inferior, core) toca un ejercicio. */
function regiones(e: Ejercicio): number {
  const g = grupos(e);
  if (e.principal === 'cuerpo completo') return 3;
  return [SUPERIOR, INFERIOR, CORE].filter((r) => g.some((x) => r.includes(x))).length;
}

/**
 * Qué tanto sirve un ejercicio para la zona pedida (0 = nada).
 * Principal en la zona: 3; cada secundario en la zona: +1; compuesto que suma otras zonas: +0.5…1.5.
 */
export function relevancia(e: Ejercicio, enfoque: Enfoque): number {
  if (enfoque === 'cuerpo completo') {
    const r = regiones(e);
    return (e.principal === 'cuerpo completo' ? 3 : 0) + r * 1.2 + (e.secundarios.length >= 3 ? 0.5 : 0);
  }
  const zona = GRUPOS_ENFOQUE[enfoque];
  let p = zona.includes(e.principal) ? 3 : 0;
  const sec = e.secundarios.filter((g) => zona.includes(g)).length;
  p += Math.min(2, sec);
  if (e.principal === 'cuerpo completo' && sec > 0) p += 1;
  if (p > 0 && regiones(e) >= 2) p += 0.5 * (regiones(e) - 1);
  return p;
}

const esCompuesto = (e: Ejercicio) => !AISLAMIENTO.has(e.id) && e.patron !== 'movilidad' && e.principal !== 'cardio';

export function filtrarDisponibles(op: OpcionesGenerador): Ejercicio[] {
  const excl = new Set(op.excluidos ?? []);
  return EJERCICIOS.filter(
    (e) => op.equipo.includes(e.equipo) && ORDEN_NIVEL[e.nivel] <= ORDEN_NIVEL[op.nivel] && !(op.sinSaltos && e.salto) && !excl.has(e.id),
  );
}

class Selector {
  private usados = new Set<string>();
  private patrones = new Map<Patron, number>();
  constructor(
    private pool: Ejercicio[],
    private op: OpcionesGenerador,
    private azar: Azar,
  ) {}

  private pesoNivel(e: Ejercicio): number {
    const d = ORDEN_NIVEL[this.op.nivel] - ORDEN_NIVEL[e.nivel];
    return d === 0 ? 1.2 : d === 1 ? 0.85 : 0.45;
  }

  /**
   * Elige un ejercicio que cumpla `filtro`. Pondera por relevancia para la zona, nivel y variedad de patrón.
   * `minRelevancia` > 0 exige que trabaje la zona; si no hay ninguno, se relaja.
   */
  elegir(filtro: (e: Ejercicio) => boolean, minRelevancia = 0, extraPeso: (e: Ejercicio) => number = () => 1): Ejercicio | undefined {
    const base = this.pool.filter((e) => filtro(e) && !this.usados.has(e.id));
    let cand = base.filter((e) => relevancia(e, this.op.enfoque) >= minRelevancia);
    if (cand.length === 0) cand = base;
    const e = elegirPonderado(
      cand,
      (x) =>
        (0.4 + relevancia(x, this.op.enfoque)) *
        this.pesoNivel(x) *
        extraPeso(x) *
        Math.pow(0.45, this.patrones.get(x.patron) ?? 0) *
        (0.6 + this.azar()),
      this.azar,
    );
    if (!e) return undefined;
    const final = this.subirVariante(e);
    this.usados.add(final.id);
    this.patrones.set(final.patron, (this.patrones.get(final.patron) ?? 0) + 1);
    return final;
  }

  varios(n: number, filtro: (e: Ejercicio) => boolean, minRelevancia = 0, extraPeso?: (e: Ejercicio) => number): Ejercicio[] {
    const res: Ejercicio[] = [];
    for (let i = 0; i < n; i++) {
      const e = this.elegir(filtro, minRelevancia, extraPeso);
      if (!e) break;
      res.push(e);
    }
    return res;
  }

  /** Si el ejercicio está al tope de su escalera, usa su progresión (si está disponible). */
  private subirVariante(e: Ejercicio): Ejercicio {
    const nivel = this.op.progresion?.[e.id] ?? 0;
    if (nivel < NIVEL_MAX || !e.progresion) return e;
    const sig = this.pool.find((x) => x.id === e.progresion);
    return sig && !this.usados.has(sig.id) ? sig : e;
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

/** Intervalo por tiempo con un ejercicio cualquiera (en los de reps se hacen reps de calidad todo el intervalo). */
function intervalo(e: Ejercicio, trabajo: number, pausa: number): Prescripcion {
  const tempo = e.modo === 'reps' ? e.tempo : ([1, 0, 1, 0] as const);
  return {
    ejercicioId: e.id, cantidad: trabajo, modo: 'tiempo', tempo, isometrico: 0, descanso: pausa,
    nota: e.modo === 'reps' ? 'Reps de calidad durante todo el intervalo.' : undefined,
  };
}

const pareja = (nivel: Nivel, cardio = false): [number, number] =>
  cardio
    ? nivel === 'basico' ? [40, 20] : nivel === 'intermedio' ? [50, 15] : [60, 15]
    : nivel === 'basico' ? [30, 30] : nivel === 'intermedio' ? [40, 20] : [45, 15];

// ───────────── Bloques ─────────────

function bloqueCalentamiento(sel: Selector, seg: number): Bloque | null {
  if (seg < 50) return null;
  const n = Math.max(2, Math.min(5, Math.round(seg / 45)));
  const ejs: Ejercicio[] = [];
  const mov = sel.elegir((e) => !!e.calentamiento && e.patron === 'movilidad');
  if (mov) ejs.push(mov);
  ejs.push(...sel.varios(n - ejs.length, (x) => !!x.calentamiento, 1));
  if (ejs.length === 0) return null;
  return {
    id: idBloque(), titulo: 'Calentamiento', tipo: 'calentamiento', formato: 'circuito', rondas: 1, descansoRonda: 0,
    ejercicios: ejs.map((e) => {
      const p = prescribir(e, 'movilidad', 0, 5);
      return { ...p, cantidad: p.modo === 'tiempo' ? Math.min(p.cantidad, 40) : Math.min(p.cantidad, 10), isometrico: 0 };
    }),
  };
}

function bloqueEnfriamiento(sel: Selector, seg: number): Bloque | null {
  if (seg < 40) return null;
  const n = Math.max(1, Math.min(4, Math.round(seg / 40)));
  const ejs = sel.varios(n, (x) => !!x.enfriamiento);
  if (ejs.length === 0) return null;
  return {
    id: idBloque(), titulo: 'Vuelta a la calma', tipo: 'enfriamiento', formato: 'circuito', rondas: 1, descansoRonda: 0,
    ejercicios: ejs.map((e) => ({ ...prescribir(e, 'movilidad', 0, 5), isometrico: 0 })),
  };
}

function bloqueFuerza(sel: Selector, op: OpcionesGenerador, n: number, titulo: string, formato: 'series' | 'circuito'): Bloque {
  const md = multDescanso(op.nivel);
  const d = (s: number) => Math.round((s * md) / 5) * 5;
  const aislar = op.enfoque === 'brazos' || op.enfoque === 'hombros';
  // Primero los compuestos grandes, luego (en brazos/hombros) algo de aislamiento.
  const ejs = sel.varios(n, (e) => esCompuesto(e) && e.patron !== 'balistico' && !e.salto && e.principal !== 'cardio', 2.5, (e) => (regiones(e) >= 2 ? 1.4 : 1));
  if (aislar && ejs.length > 1) {
    const iso = sel.elegir((e) => AISLAMIENTO.has(e.id), 3);
    if (iso) ejs[ejs.length - 1] = iso;
  }
  return {
    id: idBloque(), titulo, tipo: 'principal', formato, rondas: 3, descansoRonda: d(formato === 'series' ? 60 : 75),
    ejercicios: ejs.map((e) => pres(e, op, 'fuerza', formato === 'series' ? d(descansoBase('fuerza')) : d(20))),
  };
}

function bloqueHiit(sel: Selector, op: OpcionesGenerador, seg: number, azar: Azar, titulo?: string): Bloque[] {
  const metabolico = (e: Ejercicio) => !!e.metabolico || e.patron === 'balistico';
  // Tabata: 20/10 × 8, dos ejercicios alternados. Un bloque cada ~4,5 min.
  if (!titulo && op.nivel !== 'basico' && seg >= 300 && azar() < 0.35) {
    const nTabatas = Math.max(1, Math.min(4, Math.round(seg / 330)));
    return Array.from({ length: nTabatas }, (_, i) => {
      const ejs = sel.varios(2, metabolico, 1);
      return {
        id: idBloque(), titulo: nTabatas > 1 ? `Tabata ${i + 1}` : 'Tabata', tipo: 'principal' as const, formato: 'intervalos' as const,
        rondas: 4, descansoRonda: 0,
        ejercicios: ejs.map((e) => intervalo(e, 20, 10)),
      };
    });
  }
  const [trabajo, pausa] = pareja(op.nivel);
  const n = Math.max(3, Math.min(6, Math.round(seg / 200) + 2));
  // Mezcla: ejercicios que trabajan la zona + metabólicos que suben pulsaciones.
  const zona = sel.varios(Math.ceil(n / 2), (e) => metabolico(e) || esCompuesto(e), 2);
  const met = sel.varios(n - zona.length, metabolico, 0, (e) => (regiones(e) >= 2 ? 1.5 : 1));
  const ejs = barajar([...zona, ...met], azar);
  return [{
    id: idBloque(), titulo: titulo ?? `HIIT ${trabajo}/${pausa}`, tipo: 'principal', formato: 'intervalos', rondas: 3, descansoRonda: 60,
    ejercicios: ejs.map((e) => intervalo(e, trabajo, pausa)),
  }];
}

function bloquesPrincipales(sel: Selector, op: OpcionesGenerador, seg: number, azar: Azar): Bloque[] {
  const md = multDescanso(op.nivel);
  const d = (s: number) => Math.round((s * md) / 5) * 5;

  switch (op.objetivo) {
    case 'fuerza':
      return [bloqueFuerza(sel, op, Math.max(1, Math.min(5, Math.round(seg / 260))), 'Fuerza', 'series')];
    case 'hipertrofia': {
      const pares = Math.max(1, Math.min(3, Math.round(seg / 380)));
      return Array.from({ length: pares }, (_, i) => {
        const ejs = sel.varios(2, (e) => e.patron !== 'balistico' && e.patron !== 'movilidad' && e.principal !== 'cardio', 3);
        return {
          id: idBloque(), titulo: `Superserie ${String.fromCharCode(65 + i)}`, tipo: 'principal' as const, formato: 'circuito' as const,
          rondas: 3, descansoRonda: d(60),
          ejercicios: ejs.map((e) => pres(e, op, 'hipertrofia', 10)),
        };
      });
    }
    case 'hiit':
      return bloqueHiit(sel, op, seg, azar);
    case 'cardio': {
      const sinImpacto = (e: Ejercicio) => (!!e.metabolico || e.patron === 'balistico') && e.impactoPiernas !== 'alto';
      const n = Math.max(4, Math.min(6, Math.round(seg / 240) + 3));
      const ejs = sel.varios(n, sinImpacto, 0, (e) => (e.principal === 'cardio' || e.principal === 'cuerpo completo' ? 1.6 : 1));
      if (azar() < 0.3 && seg >= 480) {
        return [{
          id: idBloque(), titulo: 'AMRAP cardio', tipo: 'principal', formato: 'amrap', rondas: 1, descansoRonda: 0, ventana: Math.round(seg / 60) * 60,
          ejercicios: ejs.map((e) => ({ ...pres(e, op, 'cardio', 0), isometrico: 0 })),
        }];
      }
      const [trabajo, pausa] = pareja(op.nivel, true);
      return [{
        id: idBloque(), titulo: `Cardio ${trabajo}/${pausa}`, tipo: 'principal', formato: 'intervalos', rondas: 3, descansoRonda: 45,
        ejercicios: ejs.map((e) => intervalo(e, trabajo, pausa)),
      }];
    }
    case 'potencia': {
      const n = seg >= 600 ? 3 : 2;
      let ejs = sel.varios(n, (x) => x.patron === 'balistico' || EXPLOSIVOS.has(x.id), 1);
      if (ejs.length === 0) ejs = sel.varios(n, esCompuesto, 2);
      // Más de ~18 min de EMOM degrada la calidad: en sesiones largas, se añade fuerza complementaria.
      const extra: Bloque[] = seg > 1080 ? [bloqueFuerza(sel, op, seg > 2100 ? 3 : 2, 'Fuerza complementaria', 'series')] : [];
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
    case 'mixto': {
      const fuerza = bloqueFuerza(sel, op, seg >= 900 ? 3 : 2, 'Bloque A · Fuerza', 'circuito');
      const hiit = bloqueHiit(sel, op, seg * 0.4, azar, 'Bloque B · HIIT');
      hiit.forEach((b) => (b.rondas = 2));
      return [fuerza, ...hiit];
    }
    case 'movilidad': {
      const n = Math.max(3, Math.min(8, Math.round(seg / 50)));
      const ejs = sel.varios(n, (x) => x.patron === 'movilidad' || !!x.enfriamiento || (!!x.calentamiento && x.impactoPiernas === 'bajo'));
      return [{
        id: idBloque(), titulo: 'Movilidad', tipo: 'principal', formato: 'circuito', rondas: 1, descansoRonda: 15,
        ejercicios: ejs.map((e) => ({ ...prescribir(e, 'movilidad', 0, 5), isometrico: 0 })),
      }];
    }
  }
}

function finalizador(sel: Selector, op: OpcionesGenerador): Bloque | null {
  // Finalizador corto: uno metabólico y uno de core (o de la zona si la zona es core).
  const e1 = sel.elegir((e) => !!e.metabolico && !e.salto, 1);
  const e2 = sel.elegir((e) => e.patron === 'rotacion/antirrotacion' || e.patron === 'carga');
  const ejs = [e1, e2].filter((x): x is Ejercicio => !!x);
  if (ejs.length === 0) return null;
  return {
    id: idBloque(), titulo: 'Finalizador', tipo: 'finalizador', formato: 'intervalos', rondas: 2, descansoRonda: 30,
    ejercicios: ejs.map((e) => intervalo(e, op.nivel === 'basico' ? 30 : 40, 15)),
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
  const azar = crearAzar(op.semilla);
  let pool = filtrarDisponibles(op);
  if (pool.length < 6) pool = EJERCICIOS.filter((e) => e.nivel === 'basico' && !e.salto);
  const sel = new Selector(pool, op, azar);
  const objetivoSeg = op.minutos * 60;

  const esMovilidad = op.objetivo === 'movilidad';
  const segCal = esMovilidad || op.minutos < 8 ? 0 : Math.min(360, Math.max(60, Math.round(objetivoSeg * 0.15)));
  const segEnf = esMovilidad || op.minutos < 12 ? 0 : Math.min(300, Math.max(60, Math.round(objetivoSeg * 0.1)));
  const conFinal = ['fuerza', 'hipertrofia', 'potencia'].includes(op.objetivo) && op.minutos >= 20;
  const segPrincipal = objetivoSeg - segCal - segEnf;

  const cal = bloqueCalentamiento(sel, segCal);
  const principales = bloquesPrincipales(sel, op, conFinal ? segPrincipal * 0.82 : segPrincipal, azar);

  const bloques: Bloque[] = [];
  if (cal) bloques.push(cal);
  bloques.push(...principales.filter((b) => b.ejercicios.length > 0));
  if (conFinal) {
    const f = finalizador(sel, op);
    if (f) bloques.push(f);
  }
  const enf = bloqueEnfriamiento(sel, segEnf);
  if (enf) bloques.push(enf);

  // Garantía: nunca una rutina vacía.
  if (!bloques.some((b) => b.tipo === 'principal' && b.ejercicios.length > 0)) {
    const plancha = ejercicio('plancha');
    if (plancha) bloques.push({ id: idBloque(), titulo: 'Core', tipo: 'principal', formato: 'circuito', rondas: 3, descansoRonda: 30, ejercicios: [prescribir(plancha, 'fuerza')] });
  }

  const zona = op.objetivo === 'movilidad' && op.enfoque === 'cuerpo completo' ? '' : ` · ${NOMBRE_ENFOQUE[op.enfoque]}`;
  const rutina: Rutina = {
    id: `gen-${op.semilla}-${op.objetivo}-${op.enfoque.replace(/ /g, '_')}-${op.minutos}`,
    nombre: `${NOMBRE_OBJETIVO[op.objetivo]}${zona} · ${op.minutos} min`,
    descripcion: `${DESCRIPCION[op.objetivo]}${op.sinSaltos ? ' Sin saltos.' : ''}`,
    objetivo: op.objetivo,
    nivel: op.nivel,
    minutos: op.minutos,
    bloques,
    etiquetas: ['generada', op.objetivo, op.enfoque, ...(op.sinSaltos ? ['sin saltos'] : [])],
    generada: true,
    enfoque: op.enfoque,
  };
  ajustarATiempo(rutina, objetivoSeg);
  rutina.minutos = Math.max(1, Math.round(medir(rutina) / 60));
  return rutina;
}

/** Sustituye un ejercicio por otro compatible: mismo patrón (o metabólico en intervalos) y que trabaje la zona. */
export function sustituirEjercicio(r: Rutina, bloqueId: string, indice: number, op: OpcionesGenerador): Rutina {
  const pool = filtrarDisponibles(op);
  const copia: Rutina = JSON.parse(JSON.stringify(r)) as Rutina;
  const b = copia.bloques.find((x) => x.id === bloqueId);
  const actual = b?.ejercicios[indice];
  const ejActual = actual ? ejercicio(actual.ejercicioId) : undefined;
  if (!b || !actual || !ejActual) return r;
  const enUso = new Set(copia.bloques.flatMap((x) => x.ejercicios.map((p) => p.ejercicioId)));
  const azar = crearAzar(op.semilla + indice * 7919 + Date.now());
  const enfoque = r.enfoque ?? op.enfoque;
  const compatible = (e: Ejercicio) =>
    b.formato === 'intervalos' && ejActual.metabolico ? !!e.metabolico : e.patron === ejActual.patron;
  let cand = pool.filter((e) => compatible(e) && !enUso.has(e.id) && (b.tipo !== 'principal' || relevancia(e, enfoque) > 0));
  if (cand.length === 0) cand = pool.filter((e) => compatible(e) && !enUso.has(e.id));
  const alt = cand.length > 0 ? cand[Math.floor(azar() * cand.length)] : undefined;
  if (!alt) return r;
  const nueva = prescribir(alt, r.objetivo, op.progresion?.[alt.id] ?? 0, actual.descanso);
  b.ejercicios[indice] =
    actual.modo === 'tiempo' && b.formato === 'intervalos' ? intervalo(alt, actual.cantidad, actual.descanso) : nueva;
  return copia;
}
