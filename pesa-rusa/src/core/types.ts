// Tipos del dominio. Sin dependencias de React ni del navegador.

export type GrupoMuscular =
  | 'pecho'
  | 'hombros'
  | 'espalda'
  | 'biceps'
  | 'triceps'
  | 'antebrazo'
  | 'core'
  | 'oblicuos'
  | 'gluteos'
  | 'isquios'
  | 'cuadriceps'
  | 'pantorrillas'
  | 'aductores'
  | 'cuerpo completo'
  | 'cardio';

export type Patron =
  | 'bisagra'
  | 'sentadilla'
  | 'empuje horizontal'
  | 'empuje vertical'
  | 'traccion horizontal'
  | 'traccion vertical'
  | 'rotacion/antirrotacion'
  | 'carga'
  | 'balistico'
  | 'movilidad';

/** Toda la app gira alrededor de la pesa rusa: cada ejercicio la usa. */
export type Equipo = 'pesa rusa';

/** Zona que se quiere trabajar en la sesión. */
export type Enfoque = 'cuerpo completo' | 'tren superior' | 'tren inferior' | 'pecho' | 'espalda' | 'hombros' | 'brazos' | 'piernas' | 'gluteos' | 'core';
export type Nivel = 'basico' | 'intermedio' | 'avanzado';
export type Impacto = 'bajo' | 'medio' | 'alto';

/** Tipo de animación de la figura. Ver src/core/poses.ts. */
export type Animacion =
  | 'swing'
  | 'swingUna'
  | 'sentadilla'
  | 'pesoMuerto'
  | 'press'
  | 'pushPress'
  | 'remo'
  | 'clean'
  | 'snatch'
  | 'zancada'
  | 'zancadaAtras'
  | 'getup'
  | 'plancha'
  | 'planchaLateral'
  | 'flexion'
  | 'halo'
  | 'molino'
  | 'caminar'
  | 'pressSuelo'
  | 'pullover'
  | 'curl'
  | 'crunch'
  | 'giroRuso'
  | 'deadbug'
  | 'puente'
  | 'birdDog'
  | 'estiramiento'
  | 'saltos'
  | 'escalador'
  | 'remoAlto'
  | 'thruster'
  | 'elevacionLateral'
  | 'extensionTriceps'
  | 'slam'
  | 'pase'
  | 'burpee'
  | 'hollow'
  | 'buenosDias'
  | 'gemelos'
  | 'aperturaCadera'
  | 'rotacionToracica'
  | 'superman'
  | 'gatoCamello'
  | 'rodillasAltas'
  | 'sentadillaSalto'
  | 'patinador'
  | 'boxeo'
  | 'oso'
  | 'zancadaPress'
  | 'tironSumo'
  | 'saltoZancada'
  | 'pistol';

/** Tempo por repetición en segundos: bajada, pausa abajo, subida, pausa arriba. */
export type Tempo = readonly [number, number, number, number];

export interface Ejercicio {
  id: string;
  nombre: string;
  /** Nombre alterno (en español si el principal está en inglés). */
  alterno: string;
  principal: GrupoMuscular;
  secundarios: GrupoMuscular[];
  patron: Patron;
  equipo: Equipo;
  nivel: Nivel;
  unilateral: boolean;
  impactoPiernas: Impacto;
  /** Exigencia de agarre. */
  agarre: Impacto;
  /** Implica saltos (se filtra con "sin saltos"). */
  salto?: boolean;
  /** Sube pulsaciones: apto para HIIT y cardio. */
  metabolico?: boolean;
  /** Por defecto se trabaja por repeticiones o por tiempo. */
  modo: 'reps' | 'tiempo';
  /** Repeticiones (o segundos si modo = tiempo) de partida. */
  base: number;
  tempo: Tempo;
  animacion: Animacion;
  claves: string[];
  errores: string[];
  /** Variante más fácil y más difícil (ids). */
  regresion?: string;
  progresion?: string;
  /** Útil como calentamiento o vuelta a la calma. */
  calentamiento?: boolean;
  enfriamiento?: boolean;
}

// ───────────── Rutinas ─────────────

export type Formato = 'series' | 'circuito' | 'emom' | 'amrap' | 'intervalos' | 'escalera';

export interface Prescripcion {
  ejercicioId: string;
  /** Repeticiones (modo reps) o segundos (modo tiempo). Si es unilateral, por lado. */
  cantidad: number;
  modo: 'reps' | 'tiempo';
  tempo: Tempo;
  /** Pausa isométrica extra en la posición más difícil (segundos). */
  isometrico: number;
  /** Descanso tras este ejercicio dentro del bloque (s). */
  descanso: number;
  nota?: string;
}

export interface Bloque {
  id: string;
  titulo: string;
  tipo: 'calentamiento' | 'principal' | 'finalizador' | 'enfriamiento';
  formato: Formato;
  rondas: number;
  /** Descanso entre rondas (s). */
  descansoRonda: number;
  /** Para EMOM/intervalos: duración de cada ventana (s). Para AMRAP: duración total. */
  ventana?: number;
  ejercicios: Prescripcion[];
}

export interface Rutina {
  id: string;
  nombre: string;
  descripcion: string;
  objetivo: Objetivo;
  nivel: Nivel;
  minutos: number;
  bloques: Bloque[];
  etiquetas: string[];
  /** true si la generó el generador (no es una rutina fija). */
  generada?: boolean;
  enfoque?: Enfoque;
  /** Sesión de un plan (para marcarla como hecha). */
  planId?: string;
  planSesion?: number;
}

export type Objetivo = 'fuerza' | 'hipertrofia' | 'hiit' | 'cardio' | 'potencia' | 'mixto' | 'movilidad';

export interface OpcionesGenerador {
  minutos: number;
  objetivo: Objetivo;
  nivel: Nivel;
  enfoque: Enfoque;
  /** Excluye ejercicios con saltos (departamento, rodillas). */
  sinSaltos: boolean;
  equipo: Equipo[];
  /** Semilla para variar la rutina con los mismos parámetros. */
  semilla: number;
  /** Ejercicios excluidos por el usuario. */
  excluidos?: string[];
  /** Nivel de progresión por ejercicio (ver progreso.ts). */
  progresion?: Record<string, number>;
}

// ───────────── Reproductor ─────────────

export type TipoPaso = 'preparacion' | 'trabajo' | 'descanso' | 'cambio';

export interface Paso {
  tipo: TipoPaso;
  /** Duración prevista en ms. */
  duracion: number;
  titulo: string;
  bloque: string;
  ejercicioId?: string;
  /** Repeticiones objetivo (si es por reps). */
  reps?: number;
  tempo?: Tempo;
  isometrico?: number;
  lado?: 'izquierdo' | 'derecho';
  ronda?: number;
  rondas?: number;
  /** Si es por reps y el usuario usa modo manual, espera a que toque “Hecho”. */
  esperarAlFinal?: boolean;
  /** AMRAP: el paso agrupa ejercicios en bucle durante `duracion`. */
  amrap?: { ejercicioId: string; reps: number }[];
  /** Texto del siguiente paso (se rellena al compilar). */
  siguiente?: string;
}

// ───────────── Historial ─────────────

export type Sensacion = 1 | 2 | 3 | 4 | 5; // 1 muy fácil … 5 al límite

export interface SesionRegistrada {
  id?: number;
  fecha: number; // epoch ms
  rutinaId: string;
  rutinaNombre: string;
  objetivo: Objetivo;
  /** Duración real en segundos. */
  segundos: number;
  completada: boolean;
  /** Repeticiones totales y segundos bajo tensión aproximados. */
  repsTotales: number;
  segundosTension: number;
  /** Trabajo por ejercicio: reps (o segundos) acumulados. */
  porEjercicio: Record<string, number>;
  sensacion?: Sensacion;
  nota?: string;
  enfoque?: Enfoque;
  /** Calorías estimadas (MET × peso × horas). */
  kcal?: number;
  /** Si la sesión era de un plan. */
  planId?: string;
  planSesion?: number;
}
