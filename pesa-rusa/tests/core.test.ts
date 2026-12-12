import { describe, expect, it } from 'vitest';
import { EJERCICIOS, EJERCICIOS_POR_ID } from '../src/data/ejercicios';
import { RUTINAS } from '../src/data/rutinas';
import { compilarRutina, duracionPasos, duracionRutina } from '../src/core/compilar';
import { Temporizador } from '../src/core/temporizador';
import { generarRutina, relevancia, sustituirEjercicio } from '../src/core/generador';
import { opcionesSesionPlan, siguienteSesion } from '../src/core/planes';
import { PLANES } from '../src/data/planes';
import { actualizarProgresion, kcalEstimadas, pesaSugerida, prescribir, rachaSemanas, inicioSemana } from '../src/core/progreso';
import { esqueleto, poseEnRep } from '../src/core/poses';
import type { Enfoque, Nivel, Objetivo, OpcionesGenerador, Paso, SesionRegistrada } from '../src/core/types';

describe('biblioteca', () => {
  it('todos los ejercicios son con pesa rusa', () => {
    for (const e of EJERCICIOS) expect(e.equipo, e.id).toBe('pesa rusa');
  });
  it('tiene al menos 90 ejercicios con ids únicos', () => {
    expect(EJERCICIOS.length).toBeGreaterThanOrEqual(90);
    expect(new Set(EJERCICIOS.map((e) => e.id)).size).toBe(EJERCICIOS.length);
  });
  it('regresiones y progresiones apuntan a ejercicios existentes y distintos', () => {
    for (const e of EJERCICIOS) {
      for (const ref of [e.regresion, e.progresion]) {
        if (!ref) continue;
        expect(EJERCICIOS_POR_ID[ref], `${e.id} → ${ref}`).toBeDefined();
        expect(ref).not.toBe(e.id);
      }
    }
  });
  it('cada ejercicio tiene datos coherentes', () => {
    for (const e of EJERCICIOS) {
      expect(e.nombre.length).toBeGreaterThan(0);
      expect(e.claves.length, e.id).toBeGreaterThan(0);
      expect(e.base, e.id).toBeGreaterThan(0);
      expect(e.tempo.reduce((s, x) => s + x, 0), e.id).toBeGreaterThan(0);
    }
  });
  it('las animaciones producen coordenadas finitas y sobre el suelo', () => {
    for (const e of EJERCICIOS) {
      for (const ms of [0, 400, 1200, 3000]) {
        const { pose } = poseEnRep(e.animacion, ms, e.tempo, 0, e.id);
        const sk = esqueleto(pose, e.animacion);
        for (const p of Object.values(sk)) {
          expect(Number.isFinite(p.x) && Number.isFinite(p.y), e.id).toBe(true);
          expect(p.y, e.id).toBeLessThanOrEqual(182);
        }
      }
    }
  });
});

describe('rutinas fijas', () => {
  it('compilan, no terminan en descanso y duran algo razonable', () => {
    for (const r of RUTINAS) {
      const pasos = compilarRutina(r);
      expect(pasos.length, r.id).toBeGreaterThan(1);
      expect(pasos[pasos.length - 1]?.tipo).not.toBe('descanso');
      const min = duracionRutina(r) / 60;
      expect(min, r.id).toBeGreaterThan(3);
      expect(min, r.id).toBeLessThan(65);
      for (const p of pasos) expect(p.duracion, r.id).toBeGreaterThan(0);
    }
  });
});

describe('temporizador', () => {
  const pasos: Paso[] = [
    { tipo: 'preparacion', duracion: 5000, titulo: 'Prepárate', bloque: 'A' },
    { tipo: 'trabajo', duracion: 10000, titulo: 'Swing', bloque: 'A', ejercicioId: 'swing-ruso', reps: 5, tempo: [1, 0, 0.5, 0.5] },
    { tipo: 'descanso', duracion: 4000, titulo: 'Descanso', bloque: 'A' },
    { tipo: 'trabajo', duracion: 20000, titulo: 'Plancha', bloque: 'A', ejercicioId: 'plancha' },
  ];
  const reloj = () => {
    let t = 0;
    const f = () => t;
    return { f, avanzar: (ms: number) => (t += ms) };
  };

  it('avanza por tiempo y registra el trabajo', () => {
    const r = reloj();
    const tm = new Temporizador(pasos, r.f);
    tm.iniciar();
    expect(tm.indice).toBe(0);
    r.avanzar(5000);
    tm.tick();
    expect(tm.indice).toBe(1);
    r.avanzar(4100);
    tm.tick();
    expect(tm.instantanea().repsHechas).toBe(2);
    expect(tm.instantanea().repActual).toBe(3);
    r.avanzar(100000); // pestaña congelada: debe recorrer todo
    const ev = tm.tick();
    expect(tm.estado).toBe('terminado');
    expect(ev.some((e) => e.tipo === 'terminado')).toBe(true);
    expect(tm.registro.find((x) => x.ejercicioId === 'swing-ruso')?.cantidad).toBe(5);
    expect(tm.registro.find((x) => x.ejercicioId === 'plancha')?.cantidad).toBe(20);
  });

  it('pausa sin perder tiempo', () => {
    const r = reloj();
    const tm = new Temporizador(pasos, r.f);
    tm.iniciar();
    r.avanzar(2000);
    tm.pausar();
    r.avanzar(60000);
    tm.tick();
    expect(tm.indice).toBe(0);
    expect(tm.instantanea().transcurrido).toBe(2000);
    tm.reanudar();
    r.avanzar(3000);
    tm.tick();
    expect(tm.indice).toBe(1);
  });

  it('emite cuenta atrás 3-2-1', () => {
    const r = reloj();
    const tm = new Temporizador(pasos, r.f);
    tm.iniciar();
    const cuentas: number[] = [];
    for (let i = 0; i < 50; i++) {
      r.avanzar(100);
      for (const e of tm.tick()) if (e.tipo === 'cuenta') cuentas.push(e.segundos);
    }
    expect(cuentas).toEqual([3, 2, 1]);
  });

  it('modo manual espera a "Hecho"', () => {
    const r = reloj();
    const manual = pasos.map((p) => (p.reps ? { ...p, esperarAlFinal: true } : p));
    const tm = new Temporizador(manual, r.f);
    tm.iniciar();
    r.avanzar(5000 + 15000);
    tm.tick();
    expect(tm.estado).toBe('esperando');
    expect(tm.indice).toBe(1);
    tm.hecho();
    expect(tm.estado).toBe('corriendo');
    expect(tm.indice).toBe(2);
  });

  it('saltar y volver atrás no duplica el registro', () => {
    const r = reloj();
    const tm = new Temporizador(pasos, r.f);
    tm.iniciar();
    r.avanzar(5000);
    tm.tick();
    r.avanzar(4000);
    tm.siguiente(); // 2 reps hechas
    expect(tm.registro.length).toBe(1);
    tm.anterior(); // vuelve al swing
    expect(tm.indice).toBe(1);
    expect(tm.registro.length).toBe(0);
  });

  it('+15 s alarga el descanso', () => {
    const r = reloj();
    const tm = new Temporizador(pasos, r.f);
    tm.iniciar();
    tm.siguiente();
    tm.siguiente();
    expect(tm.pasoActual?.tipo).toBe('descanso');
    tm.ajustar(15);
    r.avanzar(10000);
    tm.tick();
    expect(tm.pasoActual?.tipo).toBe('descanso');
    r.avanzar(10000);
    tm.tick();
    expect(tm.pasoActual?.titulo).toBe('Plancha');
  });
});

describe('generador', () => {
  const base: OpcionesGenerador = {
    minutos: 20, objetivo: 'mixto', nivel: 'intermedio', enfoque: 'cuerpo completo', sinSaltos: false,
    equipo: ['pesa rusa'], semilla: 42,
  };
  const objetivos: Objetivo[] = ['fuerza', 'hipertrofia', 'hiit', 'cardio', 'potencia', 'mixto', 'movilidad'];
  const enfoques: Enfoque[] = ['cuerpo completo', 'tren superior', 'tren inferior', 'pecho', 'espalda', 'hombros', 'brazos', 'piernas', 'gluteos', 'core'];
  const niveles: Nivel[] = ['basico', 'intermedio', 'avanzado'];
  const principales = (r: ReturnType<typeof generarRutina>) =>
    r.bloques.filter((b) => b.tipo === 'principal').flatMap((b) => b.ejercicios.map((p) => EJERCICIOS_POR_ID[p.ejercicioId]!));

  it('es determinista con la misma semilla', () => {
    const a = generarRutina(base).bloques.flatMap((b) => b.ejercicios.map((e) => e.ejercicioId));
    const b = generarRutina(base).bloques.flatMap((b) => b.ejercicios.map((e) => e.ejercicioId));
    expect(a).toEqual(b);
  });

  it('se ajusta al tiempo pedido en todas las combinaciones (5–60 min)', () => {
    for (const objetivo of objetivos) {
      for (const minutos of [5, 10, 20, 25, 40, 60]) {
        for (const nivel of niveles) {
          const r = generarRutina({ ...base, objetivo, minutos, nivel, semilla: minutos * 13 });
          const real = duracionPasos(compilarRutina(r)) / 60000;
          expect(r.bloques.length, `${objetivo} ${minutos}`).toBeGreaterThan(0);
          // Margen: ±25 % o 3 min (las rondas son discretas).
          const margen = Math.max(3, minutos * 0.25);
          expect(Math.abs(real - minutos), `${objetivo} ${minutos} ${nivel}: ${real.toFixed(1)}`).toBeLessThanOrEqual(margen);
        }
      }
    }
  });

  it('todos los ejercicios generados son con pesa rusa', () => {
    for (const objetivo of objetivos) {
      for (const enfoque of enfoques) {
        const r = generarRutina({ ...base, objetivo, enfoque, semilla: 7 });
        for (const p of r.bloques.flatMap((b) => b.ejercicios)) expect(EJERCICIOS_POR_ID[p.ejercicioId]?.equipo).toBe('pesa rusa');
      }
    }
  });

  it('trabaja la zona pedida: la mayoría de los ejercicios principales son relevantes', () => {
    for (const enfoque of enfoques.filter((z) => z !== 'cuerpo completo')) {
      for (const objetivo of ['fuerza', 'hipertrofia'] as Objetivo[]) {
        let relevantes = 0;
        let total = 0;
        for (let s = 1; s <= 6; s++) {
          for (const e of principales(generarRutina({ ...base, objetivo, enfoque, minutos: 30, semilla: s }))) {
            total++;
            if (relevancia(e, enfoque) > 0) relevantes++;
          }
        }
        expect(relevantes / total, `${objetivo} ${enfoque}`).toBeGreaterThanOrEqual(0.75);
      }
    }
  });

  it('HIIT y cardio usan sobre todo ejercicios metabólicos con pesa', () => {
    for (const objetivo of ['hiit', 'cardio'] as Objetivo[]) {
      let met = 0;
      let total = 0;
      for (let s = 1; s <= 8; s++) {
        for (const e of principales(generarRutina({ ...base, objetivo, minutos: 25, semilla: s }))) {
          total++;
          if (e.metabolico || e.patron === 'balistico') met++;
        }
      }
      expect(met / total, objetivo).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('fuerza prioriza compuestos que trabajan varias zonas', () => {
    for (let s = 1; s <= 6; s++) {
      const ej = principales(generarRutina({ ...base, objetivo: 'fuerza', enfoque: 'cuerpo completo', minutos: 30, semilla: s }));
      const compuestos = ej.filter((e) => e.principal === 'cuerpo completo' || e.secundarios.length >= 2);
      expect(compuestos.length / ej.length).toBeGreaterThanOrEqual(0.6);
    }
  });

  it('"sin saltos" nunca incluye ejercicios con salto', () => {
    for (const objetivo of objetivos) {
      for (let s = 1; s <= 5; s++) {
        const r = generarRutina({ ...base, objetivo, sinSaltos: true, semilla: s });
        for (const p of r.bloques.flatMap((b) => b.ejercicios)) expect(EJERCICIOS_POR_ID[p.ejercicioId]?.salto, p.ejercicioId).toBeFalsy();
      }
    }
  });

  it('nivel básico no recibe ejercicios avanzados', () => {
    for (const objetivo of objetivos) {
      const r = generarRutina({ ...base, objetivo, nivel: 'basico' });
      for (const p of r.bloques.flatMap((b) => b.ejercicios)) {
        expect(EJERCICIOS_POR_ID[p.ejercicioId]?.nivel).toBe('basico');
      }
    }
  });

  it('sustituir mantiene el patrón', () => {
    const r = generarRutina({ ...base, objetivo: 'fuerza', minutos: 25 });
    const b = r.bloques.find((x) => x.tipo === 'principal')!;
    const antes = EJERCICIOS_POR_ID[b.ejercicios[0]!.ejercicioId]!;
    const nueva = sustituirEjercicio(r, b.id, 0, base);
    const despues = EJERCICIOS_POR_ID[nueva.bloques.find((x) => x.id === b.id)!.ejercicios[0]!.ejercicioId]!;
    expect(despues.patron).toBe(antes.patron);
  });
});

describe('planes', () => {
  it('cada sesión de cada plan genera una rutina estable y dentro de tiempo', () => {
    const opBase = { minutos: 20, objetivo: 'mixto' as Objetivo, nivel: 'avanzado' as Nivel, enfoque: 'cuerpo completo' as Enfoque, sinSaltos: false, equipo: ['pesa rusa' as const] };
    for (const plan of PLANES) {
      expect(plan.sesiones.length).toBe(plan.semanas * plan.diasPorSemana);
      for (let i = 0; i < plan.sesiones.length; i++) {
        const op = opcionesSesionPlan(plan, i, opBase);
        const a = generarRutina(op);
        const b = generarRutina(opcionesSesionPlan(plan, i, opBase));
        expect(a.bloques.map((x) => x.ejercicios.map((p) => p.ejercicioId))).toEqual(b.bloques.map((x) => x.ejercicios.map((p) => p.ejercicioId)));
        if (plan.sinSaltos) for (const p of a.bloques.flatMap((x) => x.ejercicios)) expect(EJERCICIOS_POR_ID[p.ejercicioId]?.salto).toBeFalsy();
      }
    }
  });
  it('la siguiente sesión avanza al completar', () => {
    const plan = PLANES[0]!;
    const ses = (i: number): SesionRegistrada => ({ fecha: i, rutinaId: 'x', rutinaNombre: 'x', objetivo: 'mixto', segundos: 600, completada: true, repsTotales: 0, segundosTension: 0, porEjercicio: {}, planId: plan.id, planSesion: i });
    expect(siguienteSesion(plan, [])?.indice).toBe(0);
    expect(siguienteSesion(plan, [ses(0), ses(1)])?.indice).toBe(2);
    expect(siguienteSesion(plan, plan.sesiones.map((_, i) => ses(i)))).toBeNull();
  });
});

describe('peso de la pesa y calorías', () => {
  it('con varias pesas sugiere pesada para bisagra y ligera para press', () => {
    const pesas = [8, 12, 16, 24];
    expect(pesaSugerida(EJERCICIOS_POR_ID['swing-ruso']!, pesas)).toBe(24);
    expect(pesaSugerida(EJERCICIOS_POR_ID['press-militar']!, pesas)).toBe(8);
    expect(pesaSugerida(EJERCICIOS_POR_ID['remo-una-mano']!, pesas)).toBe(12);
    expect(pesaSugerida(EJERCICIOS_POR_ID['press-militar']!, pesas, 6)).toBe(12);
    expect(pesaSugerida(EJERCICIOS_POR_ID['press-militar']!, [16])).toBe(16);
  });
  it('kcal = MET × kg × horas', () => {
    expect(kcalEstimadas('hiit', 1800, 70)).toBe(280);
    expect(kcalEstimadas('movilidad', 600, 70)).toBe(29);
  });
});

describe('progresión', () => {
  const press = EJERCICIOS_POR_ID['press-militar']!;
  const swing = EJERCICIOS_POR_ID['swing-ruso']!;

  it('sube palancas en orden: reps → tempo → isométrico → densidad', () => {
    const n0 = prescribir(press, 'fuerza', 0, 60);
    const n1 = prescribir(press, 'fuerza', 1, 60);
    const n3 = prescribir(press, 'fuerza', 3, 60);
    const n4 = prescribir(press, 'fuerza', 4, 60);
    const n5 = prescribir(press, 'fuerza', 5, 60);
    expect(n1.cantidad).toBeGreaterThan(n0.cantidad);
    expect(n3.tempo[0]).toBe(3);
    expect(n4.isometrico).toBe(2);
    expect(n5.descanso).toBeLessThan(n0.descanso);
  });

  it('los balísticos nunca se vuelven lentos', () => {
    for (let n = 0; n <= 6; n++) expect(prescribir(swing, 'potencia', n).tempo).toEqual(swing.tempo);
  });

  it('actualiza según la sensación', () => {
    const prev = { 'press-militar': { ejercicioId: 'press-militar', nivel: 2, justos: 0, actualizado: 0 } };
    expect(actualizarProgresion(prev, ['press-militar'], 2, true)[0]!.nivel).toBe(3);
    expect(actualizarProgresion(prev, ['press-militar'], 5, true)[0]!.nivel).toBe(1);
    expect(actualizarProgresion(prev, ['press-militar'], 2, false)[0]!.nivel).toBe(2);
    const j1 = actualizarProgresion(prev, ['press-militar'], 3, true)[0]!;
    expect(j1.nivel).toBe(2);
    const j2 = actualizarProgresion({ 'press-militar': j1 }, ['press-militar'], 3, true)[0]!;
    expect(j2.nivel).toBe(3);
  });

  it('cuenta la racha de semanas', () => {
    const ahora = new Date(2026, 11, 10, 12).getTime(); // jueves
    const semana = 7 * 86_400_000;
    const s = (t: number): SesionRegistrada => ({ fecha: t, rutinaId: 'x', rutinaNombre: 'x', objetivo: 'fuerza', segundos: 600, completada: true, repsTotales: 10, segundosTension: 60, porEjercicio: {} });
    expect(rachaSemanas([s(ahora), s(ahora - semana), s(ahora - 2 * semana)], ahora)).toBe(3);
    expect(rachaSemanas([s(ahora - semana), s(ahora - 3 * semana)], ahora)).toBe(1);
    expect(inicioSemana(ahora)).toBe(new Date(2026, 11, 7).getTime());
  });
});

describe('criterio de fuerza', () => {
  it('los bloques de fuerza no usan aislamiento e incluyen empuje o tracción en tren superior', async () => {
    const { AISLAMIENTO } = await import('../src/core/generador');
    for (let s = 1; s <= 10; s++) {
      const r = generarRutina({ minutos: 25, objetivo: 'fuerza', nivel: 'intermedio', enfoque: 'tren superior', sinSaltos: false, equipo: ['pesa rusa'], semilla: s });
      const b = r.bloques.find((x) => x.titulo === 'Fuerza')!;
      for (const p of b.ejercicios) expect(AISLAMIENTO.has(p.ejercicioId), p.ejercicioId).toBe(false);
      expect(b.ejercicios.some((p) => /empuje|traccion/.test(EJERCICIOS_POR_ID[p.ejercicioId]?.patron ?? ''))).toBe(true);
    }
  });
});
