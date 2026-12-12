import { memo, useEffect, useRef, useState } from 'react';
import { esqueleto, lugarPesa, poseEnRep, posicionPesa, SUELO, type Punto } from '../../core/poses';
import type { Animacion, Equipo, Tempo } from '../../core/types';

interface Props {
  animacion: Animacion;
  tempo: Tempo;
  ejercicioId?: string;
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
}

const L = (a: Punto, b: Punto, cls: string) => <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={cls} />;

function Implemento({ c, equipo }: { c: Punto; equipo: Equipo }) {
  if (equipo === 'balon medicinal') return <circle cx={c.x} cy={c.y} r={9} className="fig-balon" />;
  if (equipo === 'mancuernas')
    return (
      <g className="fig-mancuerna">
        <rect x={c.x - 8} y={c.y - 2} width={16} height={4} rx={1} />
        <rect x={c.x - 10} y={c.y - 5} width={4} height={10} rx={1} />
        <rect x={c.x + 6} y={c.y - 5} width={4} height={10} rx={1} />
      </g>
    );
  return (
    <g className="fig-pesa">
      <path d={`M ${c.x - 5} ${c.y - 4} Q ${c.x} ${c.y - 14} ${c.x + 5} ${c.y - 4}`} className="fig-asa" />
      <circle cx={c.x} cy={c.y + 1} r={7.5} />
    </g>
  );
}

function FiguraBase({ animacion, tempo, ejercicioId, equipo = 'pesa rusa', isometrico = 0, ms, espejo, tenue, quieta, className, etiqueta }: Props) {
  const [reloj, setReloj] = useState(0);
  const inicio = useRef<number | null>(null);
  const auto = ms === undefined && !quieta;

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

  const t = quieta ? 0 : (ms ?? reloj);
  const { pose } = poseEnRep(animacion, t, tempo, isometrico, ejercicioId);
  const e = esqueleto(pose, animacion);
  const conPesa = equipo !== 'peso corporal';
  const centroPesa = conPesa ? posicionPesa(e, lugarPesa(animacion, ejercicioId), pose) : null;

  return (
    <svg
      viewBox="0 0 200 200"
      className={`figura ${tenue ? 'figura-tenue' : ''} ${className ?? ''}`}
      role="img"
      aria-label={etiqueta ?? 'Demostración animada del ejercicio'}
    >
      <line x1={10} y1={SUELO} x2={190} y2={SUELO} className="fig-suelo" />
      <g transform={espejo ? 'translate(200,0) scale(-1,1)' : undefined}>
        {/* Extremidades lejanas (más tenues) */}
        {L(e.cadera, e.rodillaF, 'fig-lejos')}
        {L(e.rodillaF, e.tobilloF, 'fig-lejos')}
        {L(e.tobilloF, e.pieF, 'fig-lejos fig-pie')}
        {L(e.hombro, e.codoF, 'fig-lejos')}
        {L(e.codoF, e.manoF, 'fig-lejos')}
        {/* Tronco y cabeza */}
        {L(e.cadera, e.hombro, 'fig-tronco')}
        {L(e.hombro, e.cuello, 'fig-cerca')}
        <circle cx={e.cabeza.x} cy={e.cabeza.y} r={9} className="fig-cabeza" />
        {/* Extremidades cercanas */}
        {L(e.cadera, e.rodillaN, 'fig-cerca')}
        {L(e.rodillaN, e.tobilloN, 'fig-cerca')}
        {L(e.tobilloN, e.pieN, 'fig-cerca fig-pie')}
        {centroPesa && <Implemento c={centroPesa} equipo={equipo} />}
        {L(e.hombro, e.codoN, 'fig-cerca')}
        {L(e.codoN, e.manoN, 'fig-cerca')}
        <circle cx={e.cadera.x} cy={e.cadera.y} r={3.2} className="fig-articulacion" />
      </g>
    </svg>
  );
}

export const Figura = memo(FiguraBase);
