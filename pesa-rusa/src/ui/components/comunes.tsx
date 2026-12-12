import { useEffect, useRef, type ReactNode } from 'react';

// ───────── Íconos (SVG en línea, sin dependencias) ─────────
const RUTAS: Record<string, string> = {
  inicio: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  rutinas: 'M4 6h16M4 12h16M4 18h10',
  biblioteca: 'M5 4h4v16H5zM10 4h4v16h-4zM15.5 4.5l3.8-1 3.7 15.5-3.8 1z',
  progreso: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  ajustes: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  play: 'M7 4l13 8-13 8z',
  pausa: 'M7 4h4v16H7zM13 4h4v16h-4z',
  siguiente: 'M5 4l10 8-10 8zM17 4h2v16h-2z',
  anterior: 'M19 4L9 12l10 8zM5 4h2v16H5z',
  cerrar: 'M6 6l12 12M18 6L6 18',
  atras: 'M15 5l-7 7 7 7',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-5M12 8h.01',
  cambiar: 'M4 7h13l-3-3M20 17H7l3 3',
  dado: 'M4 4h16v16H4zM8.5 8.5h.01M15.5 15.5h.01M15.5 8.5h.01M8.5 15.5h.01M12 12h.01',
  guardar: 'M5 3h11l3 3v15H5zM8 3v6h8M8 21v-7h8v7',
  basura: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',
  mas: 'M12 5v14M5 12h14',
  menos: 'M5 12h14',
  check: 'M4 12l5 5L20 6',
  buscar: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  editar: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  sonido: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  silencio: 'M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6',
  subir: 'M12 19V5M5 12l7-7 7 7',
  bajar: 'M12 5v14M19 12l-7 7-7-7',
  rayo: 'M13 2L4 14h7l-1 8 9-12h-7z',
  planes: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 14h3M8 17h6',
  fuego: 'M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4 3 7 7 7z',
};

export function Icono({ n, tam = 22, className }: { n: keyof typeof RUTAS | string; tam?: number; className?: string }) {
  const d = RUTAS[n] ?? '';
  const relleno = n === 'play' || n === 'pausa' || n === 'siguiente' || n === 'anterior' || n === 'rayo';
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" aria-hidden="true" className={className}
      fill={relleno ? 'currentColor' : 'none'} stroke={relleno ? 'none' : 'currentColor'} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

// ───────── Chips de selección ─────────
interface OpcionChip<T extends string> {
  valor: T;
  texto: string;
  sub?: string;
}

export function Chips<T extends string>({ opciones, valor, onCambio, etiqueta, columnas }: {
  opciones: OpcionChip<T>[];
  valor: T;
  onCambio: (v: T) => void;
  etiqueta: string;
  columnas?: number;
}) {
  return (
    <div className="chips" role="radiogroup" aria-label={etiqueta} style={columnas ? { gridTemplateColumns: `repeat(${columnas}, 1fr)` } : undefined}>
      {opciones.map((o) => (
        <button key={o.valor} type="button" role="radio" aria-checked={valor === o.valor}
          className={`chip ${valor === o.valor ? 'chip-activo' : ''}`} onClick={() => onCambio(o.valor)}>
          <span>{o.texto}</span>
          {o.sub && <small>{o.sub}</small>}
        </button>
      ))}
    </div>
  );
}

export function Interruptor({ activo, onCambio, texto, sub }: { activo: boolean; onCambio: (v: boolean) => void; texto: string; sub?: string }) {
  return (
    <label className="interruptor">
      <span className="interruptor-texto">
        <span>{texto}</span>
        {sub && <small>{sub}</small>}
      </span>
      <input type="checkbox" role="switch" checked={activo} onChange={(e) => onCambio(e.target.checked)} />
      <span className="interruptor-pista" aria-hidden="true" />
    </label>
  );
}

export function Encabezado({ titulo, sub, izquierda, derecha }: { titulo: string; sub?: string; izquierda?: ReactNode; derecha?: ReactNode }) {
  return (
    <header className="encabezado">
      {izquierda}
      <div className="encabezado-textos">
        <h1>{titulo}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {derecha}
    </header>
  );
}

export function Etiqueta({ children, tono }: { children: ReactNode; tono?: 'acento' | 'calma' | 'aviso' }) {
  return <span className={`etiqueta ${tono ? `etiqueta-${tono}` : ''}`}>{children}</span>;
}

/** Diálogo modal accesible basado en <dialog>. */
export function Dialogo({ abierto, onCerrar, titulo, children }: { abierto: boolean; onCerrar: () => void; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);
  return (
    <dialog ref={ref} className="dialogo" onClose={onCerrar} onClick={(e) => e.target === ref.current && onCerrar()} aria-label={titulo}>
      <div className="dialogo-cuerpo">
        <h2>{titulo}</h2>
        {children}
      </div>
    </dialog>
  );
}

export function Vacio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="vacio">
      <h3>{titulo}</h3>
      {children}
    </div>
  );
}
