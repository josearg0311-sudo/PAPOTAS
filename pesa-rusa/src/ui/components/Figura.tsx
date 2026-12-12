import { memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  definicion, esqueleto, lugarPesa, poseEnRep, posicionPesa, SUELO,
  type Esqueleto, type LugarPesa, type Pose, type Punto,
} from '../../core/poses';
import type { Animacion, Equipo, GrupoMuscular, Tempo } from '../../core/types';
import { ejercicio } from '../../data/ejercicios';

interface Props {
  animacion: Animacion;
  tempo: Tempo;
  ejercicioId?: string;
  /** Se mantiene por compatibilidad: todo es con pesa rusa. */
  equipo?: Equipo;
  isometrico?: number;
  /** ms dentro de la repetición. Si se omite, la figura se anima sola en bucle. */
  ms?: number;
  /** Lado izquierdo: la figura se refleja. */
  espejo?: boolean;
  /** Figura atenuada (p. ej. en descanso, mostrando el siguiente ejercicio). */
  tenue?: boolean;
  quieta?: boolean;
  className?: string;
  etiqueta?: string;
  /** Resalta los músculos que trabaja el ejercicio (por defecto sí). */
  musculos?: boolean;
  /** Peso de la pesa: cambia su tamaño y se escribe sobre ella. */
  kg?: number;
  /** Dibuja el recorrido de la pesa (por defecto en balísticos). */
  trayectoria?: boolean;
}

// ───────────── Geometría ─────────────

const lerp = (a: Punto, b: Punto, k: number): Punto => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
const en = (o: Punto, v: Punto, k: number): Punto => ({ x: o.x + v.x * k, y: o.y + v.y * k });
const f1 = (n: number) => Math.round(n * 10) / 10;
const rad = (g: number) => (g * Math.PI) / 180;

/** Segmento con volumen: trapecio entre dos círculos (más grueso en el origen). */
function Miembro({ a, b, ra, rb, cls }: { a: Punto; b: Punto; ra: number; rb: number; cls: string }) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  const d = `M${f1(a.x + nx * ra)} ${f1(a.y + ny * ra)}L${f1(b.x + nx * rb)} ${f1(b.y + ny * rb)}L${f1(b.x - nx * rb)} ${f1(b.y - ny * rb)}L${f1(a.x - nx * ra)} ${f1(a.y - ny * ra)}Z`;
  return (
    <g className={cls}>
      <path d={d} />
      <circle cx={f1(a.x)} cy={f1(a.y)} r={ra} />
      <circle cx={f1(b.x)} cy={f1(b.y)} r={rb} />
    </g>
  );
}

// ───────────── Músculos ─────────────

type Zona = 'pecho' | 'espalda' | 'hombro' | 'brazo' | 'antebrazo' | 'abdomen' | 'gluteo' | 'muslo' | 'gemelo' | 'corazon';
type Intensidad = 0 | 1 | 2; // 0 nada · 1 secundario · 2 principal

const ZONAS_GRUPO: Record<GrupoMuscular, Zona[]> = {
  pecho: ['pecho'],
  espalda: ['espalda'],
  hombros: ['hombro'],
  biceps: ['brazo'],
  triceps: ['brazo'],
  antebrazo: ['antebrazo'],
  core: ['abdomen'],
  oblicuos: ['abdomen'],
  gluteos: ['gluteo'],
  isquios: ['muslo'],
  cuadriceps: ['muslo'],
  aductores: ['muslo'],
  pantorrillas: ['gemelo'],
  'cuerpo completo': ['gluteo', 'muslo', 'espalda', 'hombro', 'abdomen'],
  cardio: ['corazon'],
};

function mapaMusculos(ejercicioId: string | undefined): Partial<Record<Zona, Intensidad>> {
  const e = ejercicioId ? ejercicio(ejercicioId) : undefined;
  if (!e) return {};
  const m: Partial<Record<Zona, Intensidad>> = {};
  for (const g of e.secundarios) for (const z of ZONAS_GRUPO[g]) m[z] = Math.max(m[z] ?? 0, 1) as Intensidad;
  for (const z of ZONAS_GRUPO[e.principal]) m[z] = 2;
  return m;
}

const clsMusculo = (i: Intensidad | undefined) => (i === 2 ? 'fig-musculo' : i === 1 ? 'fig-musculo fig-musculo-sec' : '');

// ───────────── Partes del cuerpo ─────────────

interface Partes { e: Esqueleto; m: Partial<Record<Zona, Intensidad>> }

/** Pierna: muslo con short, espinilla, zapatilla (y músculos resaltados encima). */
function Pierna({ e, m, lado, lejos }: Partes & { lado: 'N' | 'F'; lejos: boolean }) {
  const rodilla = lado === 'N' ? e.rodillaN : e.rodillaF;
  const tobillo = lado === 'N' ? e.tobilloN : e.tobilloF;
  const pie = lado === 'N' ? e.pieN : e.pieF;
  const s = lejos ? '-lejos' : '';
  const finShort = lerp(e.cadera, rodilla, 0.5);
  return (
    <g>
      <Miembro a={e.cadera} b={rodilla} ra={6.4} rb={4.6} cls={`fig-piel${s}`} />
      <Miembro a={rodilla} b={tobillo} ra={4.6} rb={3} cls={`fig-piel${s}`} />
      {/* Gemelo: un poco de volumen detrás de la espinilla */}
      <Miembro a={lerp(rodilla, tobillo, 0.15)} b={lerp(rodilla, tobillo, 0.55)} ra={4.9} rb={3.6} cls={`fig-piel${s}`} />
      <Miembro a={e.cadera} b={finShort} ra={7.4} rb={6.2} cls={`fig-short${s}`} />
      {m.muslo !== undefined && <Miembro a={lerp(e.cadera, rodilla, 0.52)} b={lerp(e.cadera, rodilla, 0.9)} ra={5.4} rb={4.4} cls={clsMusculo(m.muslo)} />}
      {m.gemelo !== undefined && <Miembro a={lerp(rodilla, tobillo, 0.15)} b={lerp(rodilla, tobillo, 0.6)} ra={4.6} rb={3.2} cls={clsMusculo(m.gemelo)} />}
      <Miembro a={lerp(tobillo, pie, -0.35)} b={pie} ra={3.5} rb={2.7} cls={`fig-zapatilla${s}`} />
      <Miembro a={lerp(tobillo, pie, -0.35)} b={pie} ra={1.2} rb={1} cls={`fig-suela${s}`} />
    </g>
  );
}

/** Brazo: manga corta, brazo, antebrazo y mano. */
function Brazo({ e, m, lado, lejos }: Partes & { lado: 'N' | 'F'; lejos: boolean }) {
  const codo = lado === 'N' ? e.codoN : e.codoF;
  const mano = lado === 'N' ? e.manoN : e.manoF;
  const s = lejos ? '-lejos' : '';
  return (
    <g>
      <Miembro a={e.hombro} b={codo} ra={4.5} rb={3.4} cls={`fig-piel${s}`} />
      <Miembro a={codo} b={mano} ra={3.4} rb={2.5} cls={`fig-piel${s}`} />
      {m.brazo !== undefined && <Miembro a={lerp(e.hombro, codo, 0.4)} b={lerp(e.hombro, codo, 0.92)} ra={3.9} rb={3.2} cls={clsMusculo(m.brazo)} />}
      {m.antebrazo !== undefined && <Miembro a={lerp(codo, mano, 0.1)} b={lerp(codo, mano, 0.7)} ra={3.2} rb={2.6} cls={clsMusculo(m.antebrazo)} />}
      <Miembro a={e.hombro} b={lerp(e.hombro, codo, 0.4)} ra={5.6} rb={4.6} cls={`fig-camiseta${s}`} />
      {m.hombro !== undefined && !lejos && <circle cx={f1(e.hombro.x)} cy={f1(e.hombro.y)} r={5.2} className={clsMusculo(m.hombro)} />}
      <circle cx={f1(mano.x)} cy={f1(mano.y)} r={3.5} className={`fig-piel${s}`} />
    </g>
  );
}

function TroncoYCabeza({ e, m, pose }: Partes & { pose: Pose }) {
  // Vector "adelante" del tronco y de la cabeza (perpendicular al eje, hacia donde mira).
  const adelanteT = { x: Math.cos(rad(pose.t)), y: Math.sin(rad(pose.t)) };
  const th = rad(pose.t + pose.h);
  const arriba = { x: Math.sin(th), y: -Math.cos(th) };
  const adelante = { x: Math.cos(th), y: Math.sin(th) };
  const c = e.cabeza;
  const pecho = lerp(e.cadera, e.hombro, 0.72);
  const pechoF = en(pecho, adelanteT, 2);
  const pelo = en(en(c, adelante, -1.4), arriba, 0.9);
  const cara = en(c, adelante, 0.9);
  const ojo = en(en(c, adelante, 5.4), arriba, 1.6);
  const ceja = [en(en(c, adelante, 3.6), arriba, 4), en(en(c, adelante, 7), arriba, 3.6)] as const;
  const boca = en(en(c, adelante, 6.6), arriba, -3);
  return (
    <g>
      <Miembro a={e.hombro} b={e.cuello} ra={3.4} rb={3.2} cls="fig-piel" />
      {/* Tronco: camiseta con algo de pecho y short en la pelvis */}
      <Miembro a={e.cadera} b={pecho} ra={8} rb={9} cls="fig-camiseta" />
      <Miembro a={pecho} b={e.hombro} ra={9} rb={7.2} cls="fig-camiseta" />
      <circle cx={f1(pechoF.x)} cy={f1(pechoF.y)} r={8.2} className="fig-camiseta" />
      {/* Costura lateral de la camiseta: da volumen */}
      <Miembro a={lerp(e.cadera, e.hombro, 0.2)} b={lerp(e.cadera, e.hombro, 0.9)} ra={0.6} rb={0.6} cls="fig-costura" />
      <Miembro a={en(e.cadera, adelanteT, 0.5)} b={lerp(e.cadera, e.hombro, 0.18)} ra={8.2} rb={8.1} cls="fig-short" />
      {/* Músculos del tronco */}
      {m.pecho !== undefined && <Miembro a={en(lerp(e.cadera, e.hombro, 0.62), adelanteT, 4.5)} b={en(lerp(e.cadera, e.hombro, 0.92), adelanteT, 3.5)} ra={4.6} rb={4} cls={clsMusculo(m.pecho)} />}
      {m.espalda !== undefined && <Miembro a={en(lerp(e.cadera, e.hombro, 0.45), adelanteT, -4.5)} b={en(lerp(e.cadera, e.hombro, 0.95), adelanteT, -3.5)} ra={4.2} rb={5} cls={clsMusculo(m.espalda)} />}
      {m.abdomen !== undefined && <Miembro a={en(lerp(e.cadera, e.hombro, 0.22), adelanteT, 4)} b={en(lerp(e.cadera, e.hombro, 0.58), adelanteT, 4.6)} ra={4} rb={4.2} cls={clsMusculo(m.abdomen)} />}
      {m.gluteo !== undefined && <circle cx={f1(en(e.cadera, adelanteT, -4.5).x)} cy={f1(en(e.cadera, adelanteT, -4.5).y)} r={6} className={clsMusculo(m.gluteo)} />}
      {m.corazon !== undefined && <Corazon c={en(lerp(e.cadera, e.hombro, 0.75), adelanteT, 3)} />}
      {/* Cabeza: pelo detrás, cara delante, ojo, ceja y boca */}
      <circle cx={f1(pelo.x)} cy={f1(pelo.y)} r={9.4} className="fig-pelo" />
      <circle cx={f1(cara.x)} cy={f1(cara.y)} r={8.3} className="fig-piel" />
      <circle cx={f1(ojo.x)} cy={f1(ojo.y)} r={1.25} className="fig-ojo" />
      <line x1={f1(ceja[0].x)} y1={f1(ceja[0].y)} x2={f1(ceja[1].x)} y2={f1(ceja[1].y)} className="fig-trazo" />
      <circle cx={f1(boca.x)} cy={f1(boca.y)} r={0.9} className="fig-ojo" />
    </g>
  );
}

function Corazon({ c }: { c: Punto }) {
  const { x, y } = c;
  return <path className="fig-corazon" d={`M${f1(x)} ${f1(y + 3.2)}C${f1(x - 6)} ${f1(y - 1)} ${f1(x - 3)} ${f1(y - 5)} ${f1(x)} ${f1(y - 2)}C${f1(x + 3)} ${f1(y - 5)} ${f1(x + 6)} ${f1(y - 1)} ${f1(x)} ${f1(y + 3.2)}Z`} />;
}

/** Radio de la pesa según su peso: 8 kg pequeña, 32 kg grande. */
export const radioPesa = (kg?: number) => (kg ? 6.4 + Math.min(Math.max(kg, 4), 40) * 0.12 : 8.2);

function Pesa({ c, r, kg, idBrillo, suelo, espejo }: { c: Punto; r: number; kg?: number; idBrillo: string; suelo: boolean; espejo?: boolean }) {
  // En el suelo, el centro se calcula para que la base apoye sobre la esterilla.
  const cy = suelo ? SUELO - 2.2 - r : c.y + 1.5;
  const x = c.x;
  const asa = r * 0.68;
  return (
    <g className="fig-pesa">
      <path d={`M${f1(x - asa)} ${f1(cy - r * 0.55)}C${f1(x - asa * 1.3)} ${f1(cy - r * 1.95)} ${f1(x + asa * 1.3)} ${f1(cy - r * 1.95)} ${f1(x + asa)} ${f1(cy - r * 0.55)}`} className="fig-asa" />
      <circle cx={f1(x)} cy={f1(cy)} r={f1(r)} fill={`url(#${idBrillo})`} />
      <rect x={f1(x - r * 0.68)} y={f1(cy + r * 0.88)} width={f1(r * 1.36)} height={2} rx={1} className="fig-pesa-base" />
      {kg !== undefined && (
        <text x={f1(x)} y={f1(cy + r * 0.32)} transform={espejo ? `translate(${f1(2 * x)},0) scale(-1,1)` : undefined} className="fig-pesa-kg" fontSize={f1(r * 0.82)} textAnchor="middle">{kg}</text>
      )}
    </g>
  );
}

const CON_TRAYECTORIA = new Set<Animacion>(['swing', 'swingUna', 'clean', 'snatch', 'remoAlto', 'tironSumo']);

/** Recorrido de la pesa a lo largo de una repetición (puntos muestreados). */
function trazarTrayectoria(animacion: Animacion, tempo: Tempo, lugar: LugarPesa, ejercicioId?: string): string {
  const total = tempo.reduce((a, b) => a + b, 0) * 1000;
  if (total <= 0) return '';
  const pts: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const { pose } = poseEnRep(animacion, (total / 2) * (i / 40), tempo, 0, ejercicioId);
    const c = posicionPesa(esqueleto(pose, animacion), lugar, pose);
    if (c) pts.push(`${f1(c.x)} ${f1(c.y + 1.5)}`);
  }
  return pts.length > 1 ? `M${pts.join('L')}` : '';
}

// ───────────── Figura ─────────────

function FiguraBase({
  animacion, tempo, ejercicioId, isometrico = 0, ms, espejo, tenue, quieta, className, etiqueta,
  musculos = true, kg, trayectoria,
}: Props) {
  const [reloj, setReloj] = useState(0);
  const inicio = useRef<number | null>(null);
  const auto = ms === undefined && !quieta;
  const idBrillo = `brillo-${useId().replace(/:/g, '')}`;

  useEffect(() => {
    if (!auto) return;
    let raf = 0;
    const paso = (t: number) => {
      if (inicio.current === null) inicio.current = t;
      setReloj(t - inicio.current);
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [auto]);

  const lugar = lugarPesa(animacion, ejercicioId);
  const m = useMemo(() => (musculos ? mapaMusculos(ejercicioId) : {}), [musculos, ejercicioId]);
  const verTrayectoria = trayectoria ?? CON_TRAYECTORIA.has(animacion);
  const recorrido = useMemo(
    () => (verTrayectoria && lugar !== 'suelo' && lugar !== 'ninguna' ? trazarTrayectoria(animacion, tempo, lugar, ejercicioId) : ''),
    [verTrayectoria, animacion, tempo, lugar, ejercicioId],
  );

  const t = quieta ? 0 : (ms ?? reloj);
  const { pose, fase } = poseEnRep(animacion, t, tempo, isometrico, ejercicioId);
  const e = esqueleto(pose, animacion);
  const centroPesa = posicionPesa(e, lugar, pose);
  const r = radioPesa(kg);
  const suelo = lugar === 'suelo';
  const esfuerzo = fase === 'sube' || (fase === 'pausa abajo' && definicion(animacion).excentricaPrimero);

  // Sombra: bajo el centro del cuerpo, más pequeña y tenue en el aire.
  const xs = [e.cadera.x, e.tobilloN.x, e.tobilloF.x, e.manoN.x, e.manoF.x, e.cabeza.x];
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const sombraRx = Math.max(16, (maxX - minX) / 2 + 10) * (1 - Math.min(pose.aire, 18) / 40);

  return (
    <svg
      viewBox="5 2 190 190"
      className={`figura ${tenue ? 'figura-tenue' : ''} ${esfuerzo ? 'figura-esfuerzo' : ''} ${className ?? ''}`}
      role="img"
      aria-label={etiqueta ?? 'Demostración animada del ejercicio'}
    >
      <defs>
        <radialGradient id={idBrillo} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" className="fig-pesa-luz" />
          <stop offset="1" className="fig-pesa-cuerpo" />
        </radialGradient>
      </defs>
      <line x1={8} y1={SUELO + 0.5} x2={192} y2={SUELO + 0.5} className="fig-suelo" />
      <g transform={espejo ? 'translate(200,0) scale(-1,1)' : undefined}>
        <rect x={24} y={SUELO - 1.5} width={152} height={3} rx={1.5} className="fig-esterilla" />
        <ellipse cx={(minX + maxX) / 2} cy={SUELO} rx={sombraRx} ry={3} className="fig-sombra" style={{ opacity: 1 - Math.min(pose.aire, 18) / 30 }} />
        {recorrido && <path d={recorrido} className="fig-trayectoria" />}
        {suelo && centroPesa && <Pesa c={centroPesa} r={r} kg={kg} idBrillo={idBrillo} suelo espejo={espejo} />}
        {/* Lado lejano, más oscuro */}
        <Pierna e={e} m={m} lado="F" lejos />
        <Brazo e={e} m={m} lado="F" lejos />
        <TroncoYCabeza e={e} m={m} pose={pose} />
        {/* Lado cercano */}
        <Pierna e={e} m={m} lado="N" lejos={false} />
        {!suelo && centroPesa && <Pesa c={centroPesa} r={r} kg={kg} idBrillo={idBrillo} suelo={false} espejo={espejo} />}
        <Brazo e={e} m={m} lado="N" lejos={false} />
      </g>
    </svg>
  );
}

export const Figura = memo(FiguraBase);
