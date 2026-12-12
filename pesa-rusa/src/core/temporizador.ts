// Motor del temporizador. Puro TypeScript: el tiempo sale de un reloj inyectable,
// así que es exacto aunque el navegador congele la pestaña y fácil de probar.
import { duracionRep } from './compilar';
import type { Paso } from './types';

export type EstadoTemporizador = 'listo' | 'corriendo' | 'pausado' | 'esperando' | 'terminado';

export type Evento =
  | { tipo: 'inicioPaso'; indice: number; paso: Paso }
  | { tipo: 'finPaso'; indice: number; paso: Paso }
  | { tipo: 'cuenta'; segundos: number } // 3, 2, 1 antes de acabar el paso
  | { tipo: 'rep'; numero: number }
  | { tipo: 'mitad'; paso: Paso }
  | { tipo: 'esperando'; paso: Paso }
  | { tipo: 'terminado' };

export interface Instantanea {
  estado: EstadoTemporizador;
  indice: number;
  total: number;
  paso: Paso | null;
  /** ms transcurridos en el paso actual (acotado a su duración). */
  transcurrido: number;
  restante: number;
  /** 0..1 del paso actual. */
  progreso: number;
  /** ms dentro de la repetición actual (para animar la figura). */
  msEnRep: number;
  /** Repetición en curso (1-indexada) y completadas. */
  repActual: number;
  repsHechas: number;
  /** Tiempo total transcurrido de la sesión (sin pausas). */
  totalTranscurrido: number;
  totalRestante: number;
  progresoTotal: number;
}

export interface TrabajoRegistrado {
  ejercicioId: string;
  /** Reps (o segundos si fue por tiempo) realmente hechas. */
  cantidad: number;
  modo: 'reps' | 'tiempo';
  /** Segundos bajo tensión. */
  segundos: number;
  completo: boolean;
  /** Paso del que salió el registro (para poder deshacerlo al volver atrás). */
  indicePaso: number;
}

export type Reloj = () => number;

const relojPorDefecto: Reloj = () =>
  typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();

export class Temporizador {
  readonly pasos: Paso[];
  private reloj: Reloj;
  private _estado: EstadoTemporizador = 'listo';
  private _indice = 0;
  /** Momento (reloj) en que empezó el paso actual, descontando pausas. */
  private inicioPaso = 0;
  /** ms transcurridos congelados mientras está pausado/esperando. */
  private congelado = 0;
  /** Extensión del paso actual (p. ej. +15 s de descanso). */
  private extra = 0;
  private ultimaCuenta = Infinity;
  private ultimaRep = 0;
  private mitadAvisada = false;
  private pendientes: Evento[] = [];
  /** ms reales que duró cada paso ya cerrado (sin pausas). */
  private tiempos: number[] = [];
  readonly registro: TrabajoRegistrado[] = [];
  /** Rondas AMRAP anotadas por el usuario. */
  rondasAmrap = 0;

  constructor(pasos: Paso[], reloj: Reloj = relojPorDefecto) {
    this.pasos = pasos;
    this.reloj = reloj;
    if (pasos.length === 0) this._estado = 'terminado';
  }

  get estado(): EstadoTemporizador {
    return this._estado;
  }
  get indice(): number {
    return this._indice;
  }
  get pasoActual(): Paso | null {
    return this.pasos[this._indice] ?? null;
  }
  private duracionActual(): number {
    return (this.pasoActual?.duracion ?? 0) + this.extra;
  }

  iniciar(): void {
    if (this._estado !== 'listo') return;
    this._estado = 'corriendo';
    this.entrarEnPaso(0, this.reloj());
  }

  pausar(): void {
    if (this._estado !== 'corriendo') return;
    this.congelado = this.reloj() - this.inicioPaso;
    this._estado = 'pausado';
  }

  reanudar(): void {
    if (this._estado !== 'pausado') return;
    this.inicioPaso = this.reloj() - this.congelado;
    this._estado = 'corriendo';
  }

  alternar(): void {
    if (this._estado === 'listo') this.iniciar();
    else if (this._estado === 'corriendo') this.pausar();
    else if (this._estado === 'pausado') this.reanudar();
    else if (this._estado === 'esperando') this.hecho();
  }

  /** Salta al siguiente paso (cuenta lo que se haya hecho del actual). */
  siguiente(): void {
    if (this._estado === 'terminado' || this._estado === 'listo') return;
    const ahora = this.reloj();
    const pausado = this._estado === 'pausado';
    const t = this.transcurridoCrudo(ahora);
    this.cerrarPaso(t);
    this._estado = 'corriendo';
    this.avanzar(ahora, 0, t);
    if (pausado && this._estado === 'corriendo') this.pausar();
  }

  /** Vuelve al inicio del paso actual, o al anterior si apenas empezó. */
  anterior(): void {
    if (this._estado === 'listo' || this._estado === 'terminado') return;
    const ahora = this.reloj();
    const t = this.transcurridoCrudo(ahora);
    let destino = this._indice;
    if (t < 2000 && this._indice > 0) {
      destino = this._indice - 1;
      // Retirar del registro lo que se anotó al cerrar el paso anterior.
    }
    // Deshacer lo registrado por el paso al que volvemos (y posteriores).
    for (let k = this.registro.length - 1; k >= 0; k--) if ((this.registro[k]?.indicePaso ?? -1) >= destino) this.registro.splice(k, 1);
    this.tiempos.length = destino;
    const pausado = this._estado === 'pausado';
    this._estado = 'corriendo';
    this.entrarEnPaso(destino, ahora);
    if (pausado) this.pausar();
  }

  /** El usuario termina el paso actual (modo manual o terminó antes). */
  hecho(): void {
    if (this._estado !== 'esperando' && this._estado !== 'corriendo') return;
    const ahora = this.reloj();
    const paso = this.pasoActual;
    const t = this.transcurridoCrudo(ahora);
    // Si toca "Hecho", damos por completas las reps objetivo.
    this.cerrarPaso(paso ? Math.max(t, paso.duracion) : 0, true);
    this._estado = 'corriendo';
    this.avanzar(ahora, 0, t);
  }

  /** Añade (o quita) segundos al paso actual; útil en descansos. */
  ajustar(segundos: number): void {
    if (this._estado === 'terminado' || this._estado === 'listo') return;
    const paso = this.pasoActual;
    if (!paso) return;
    const nuevo = Math.max(1000 - paso.duracion, this.extra + segundos * 1000);
    this.extra = nuevo;
    this.ultimaCuenta = Infinity;
  }

  anotarRondaAmrap(delta = 1): void {
    this.rondasAmrap = Math.max(0, this.rondasAmrap + delta);
  }

  terminar(): void {
    if (this._estado === 'terminado') return;
    if (this._estado !== 'listo') {
      const t = this.transcurridoCrudo(this.reloj());
      this.cerrarPaso(t);
      this.tiempos[this._indice] = t;
    }
    this._estado = 'terminado';
    this.pendientes.push({ tipo: 'terminado' });
  }

  /** Avanza el tiempo y devuelve los eventos ocurridos desde la última llamada. */
  tick(): Evento[] {
    if (this._estado === 'corriendo') {
      const ahora = this.reloj();
      // Puede que hayan pasado varios pasos (pestaña congelada): avanzamos en bucle.
      let guard = 0;
      while (this._estado === 'corriendo' && guard++ < 10000) {
        const paso = this.pasoActual;
        if (!paso) break;
        const t = ahora - this.inicioPaso;
        const dur = this.duracionActual();
        this.emitirProgreso(paso, Math.min(t, dur), dur);
        if (t < dur) break;
        if (paso.esperarAlFinal) {
          this.congelado = dur;
          this._estado = 'esperando';
          this.pendientes.push({ tipo: 'esperando', paso });
          break;
        }
        this.cerrarPaso(dur, true);
        this.avanzar(ahora, t - dur, dur);
      }
    }
    const ev = this.pendientes;
    this.pendientes = [];
    return ev;
  }

  instantanea(): Instantanea {
    const paso = this.pasoActual;
    const ahora = this.reloj();
    const dur = this.duracionActual();
    const crudo = this._estado === 'listo' ? 0 : this._estado === 'terminado' ? dur : this.transcurridoCrudo(ahora);
    const transcurrido = Math.min(Math.max(crudo, 0), dur);
    const repMs = paso?.tempo ? duracionRep(paso.tempo, paso.isometrico ?? 0) * 1000 : 0;
    let repsHechas = 0;
    let repActual = 0;
    let msEnRep = transcurrido;
    if (paso?.reps && repMs > 0) {
      repsHechas = Math.min(paso.reps, Math.floor(transcurrido / repMs));
      repActual = Math.min(paso.reps, repsHechas + 1);
      msEnRep = repsHechas >= paso.reps ? 0 : transcurrido - repsHechas * repMs;
    }
    const totalPlan = this.pasos.reduce((s, p) => s + p.duracion, 0);
    const previos = this.tiempos.slice(0, this._indice).reduce((s, x) => s + (x ?? 0), 0);
    const totalTranscurrido = this._estado === 'terminado' ? this.tiempos.reduce((s, x) => s + (x ?? 0), 0) : previos + transcurrido;
    const restantesFuturos = this.pasos.slice(this._indice + 1).reduce((s, p) => s + p.duracion, 0);
    const totalRestante = this._estado === 'terminado' ? 0 : Math.max(0, dur - transcurrido) + restantesFuturos;
    return {
      estado: this._estado,
      indice: this._indice,
      total: this.pasos.length,
      paso,
      transcurrido,
      restante: Math.max(0, dur - transcurrido),
      progreso: dur > 0 ? transcurrido / dur : 1,
      msEnRep,
      repActual,
      repsHechas,
      totalTranscurrido,
      totalRestante,
      progresoTotal: this._estado === 'terminado' ? 1 : totalPlan > 0 ? Math.min(1, (totalPlan - totalRestante) / totalPlan) : 1,
    };
  }

  // ───────── internos ─────────

  private transcurridoCrudo(ahora: number): number {
    if (this._estado === 'pausado' || this._estado === 'esperando') return this.congelado;
    return ahora - this.inicioPaso;
  }

  private entrarEnPaso(i: number, desde: number): void {
    this._indice = i;
    this.inicioPaso = desde;
    this.congelado = 0;
    this.extra = 0;
    this.ultimaCuenta = Infinity;
    this.ultimaRep = 0;
    this.mitadAvisada = false;
    const paso = this.pasos[i];
    if (paso) this.pendientes.push({ tipo: 'inicioPaso', indice: i, paso });
  }

  private avanzar(ahora: number, sobrante: number, real: number): void {
    this.tiempos[this._indice] = Math.max(0, real);
    if (this._indice >= this.pasos.length - 1) {
      this._estado = 'terminado';
      this.pendientes.push({ tipo: 'terminado' });
      return;
    }
    this.entrarEnPaso(this._indice + 1, ahora - sobrante);
  }

  private cerrarPaso(transcurrido: number, completo = false): void {
    const paso = this.pasoActual;
    if (!paso) return;
    this.pendientes.push({ tipo: 'finPaso', indice: this._indice, paso });
    if (paso.tipo !== 'trabajo') return;
    const t = Math.max(0, Math.min(transcurrido, paso.duracion));
    if (paso.amrap) {
      // Se registra por rondas anotadas al final de la sesión (ver registrarAmrap).
      const seg = t / 1000;
      for (const a of paso.amrap) {
        this.registro.push({ ejercicioId: a.ejercicioId, cantidad: a.reps * this.rondasAmrap, modo: 'reps', segundos: seg / paso.amrap.length, completo, indicePaso: this._indice });
      }
      return;
    }
    if (!paso.ejercicioId) return;
    if (paso.reps) {
      const repMs = paso.tempo ? duracionRep(paso.tempo, paso.isometrico ?? 0) * 1000 : 1;
      const hechas = completo ? paso.reps : Math.min(paso.reps, Math.floor(t / repMs));
      if (hechas <= 0) return;
      this.registro.push({ ejercicioId: paso.ejercicioId, cantidad: hechas, modo: 'reps', segundos: (hechas * repMs) / 1000, completo: hechas >= paso.reps, indicePaso: this._indice });
    } else {
      const seg = Math.round(t / 1000);
      if (seg <= 0) return;
      this.registro.push({ ejercicioId: paso.ejercicioId, cantidad: seg, modo: 'tiempo', segundos: seg, completo: t >= paso.duracion - 500, indicePaso: this._indice });
    }
  }

  private emitirProgreso(paso: Paso, t: number, dur: number): void {
    const restanteS = Math.ceil((dur - t) / 1000);
    if (restanteS <= 3 && restanteS >= 1 && restanteS < this.ultimaCuenta && dur >= 4000 && !paso.esperarAlFinal) {
      this.ultimaCuenta = restanteS;
      this.pendientes.push({ tipo: 'cuenta', segundos: restanteS });
    }
    if (!this.mitadAvisada && dur >= 20000 && t >= dur / 2) {
      this.mitadAvisada = true;
      this.pendientes.push({ tipo: 'mitad', paso });
    }
    if (paso.reps && paso.tempo) {
      const repMs = duracionRep(paso.tempo, paso.isometrico ?? 0) * 1000;
      const hechas = Math.min(paso.reps, Math.floor(t / repMs));
      if (hechas > this.ultimaRep) {
        this.ultimaRep = hechas;
        this.pendientes.push({ tipo: 'rep', numero: hechas });
      }
    }
  }
}
