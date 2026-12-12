import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { relevancia } from '../../core/generador';
import type { Enfoque, GrupoMuscular, Impacto, Nivel, Patron } from '../../core/types';
import { EJERCICIOS } from '../../data/ejercicios';
import { useAjustes } from '../../store/ajustes';
import { Encabezado, Etiqueta, Icono, Vacio } from '../components/comunes';
import { FiguraPose } from '../components/FiguraPose';
import { TXT_ENFOQUE, TXT_GRUPO, TXT_IMPACTO, TXT_NIVEL, TXT_PATRON } from '../formato';
import { useNiveles } from '../hooks';

const ZONAS: { v: string; t: string }[] = [
  { v: '', t: 'Todos' },
  ...(['cuerpo completo', 'pecho', 'espalda', 'hombros', 'brazos', 'piernas', 'gluteos', 'core'] as Enfoque[]).map((z) => ({ v: z, t: TXT_ENFOQUE[z] })),
  { v: 'hiit', t: 'HIIT y cardio' },
  { v: 'movilidad', t: 'Movilidad' },
];

const normalizar = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export default function Biblioteca() {
  const ajustes = useAjustes();
  const niveles = useNiveles();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const filtro = (k: string) => params.get(k) ?? '';
  const setFiltro = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    setParams(p, { replace: true });
  };

  const lista = useMemo(() => {
    const nq = normalizar(q.trim());
    return EJERCICIOS.filter((e) => {
      const zona = filtro('zona');
      if (zona === 'hiit' && !e.metabolico) return false;
      if (zona === 'movilidad' && e.patron !== 'movilidad' && !e.enfriamiento) return false;
      if (zona && zona !== 'hiit' && zona !== 'movilidad' && relevancia(e, zona as Enfoque) < 3) return false;
      if (nq && !normalizar(`${e.nombre} ${e.alterno} ${e.principal}`).includes(nq)) return false;
      if (filtro('patron') && e.patron !== filtro('patron')) return false;
      if (filtro('grupo') && e.principal !== filtro('grupo') && !e.secundarios.includes(filtro('grupo') as GrupoMuscular)) return false;
      if (filtro('nivel') && e.nivel !== filtro('nivel')) return false;
      if (filtro('impacto') && e.impactoPiernas !== filtro('impacto')) return false;
      if (filtro('lado') && String(e.unilateral) !== filtro('lado')) return false;
      return true;
    });
  }, [q, params]);

  const activos = ['patron', 'grupo', 'nivel', 'impacto', 'lado'].filter((k) => filtro(k)).length;

  return (
    <div className="pagina">
      <Encabezado titulo="Ejercicios con pesa rusa" sub={`${lista.length} de ${EJERCICIOS.length} ejercicios`} />
      <div className="pestanas" role="tablist" aria-label="Zona">
        {ZONAS.map((z) => (
          <button key={z.v} type="button" role="tab" aria-selected={filtro('zona') === z.v} className={`pestana ${filtro('zona') === z.v ? 'activa' : ''}`} onClick={() => setFiltro('zona', z.v)}>
            {z.t}
          </button>
        ))}
      </div>
      <label className="buscador">
        <Icono n="buscar" tam={18} />
        <input type="search" placeholder="Buscar: swing, press, core…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar ejercicio" />
      </label>

      <details className="filtros" open={activos > 0}>
        <summary>Filtros{activos > 0 ? ` (${activos})` : ''}</summary>
        <div className="filtros-grid">
          <Selector etiqueta="Patrón" valor={filtro('patron')} onCambio={(v) => setFiltro('patron', v)} opciones={Object.entries(TXT_PATRON) as [Patron, string][]} />
          <Selector etiqueta="Grupo muscular" valor={filtro('grupo')} onCambio={(v) => setFiltro('grupo', v)} opciones={Object.entries(TXT_GRUPO) as [GrupoMuscular, string][]} />
          <Selector etiqueta="Nivel" valor={filtro('nivel')} onCambio={(v) => setFiltro('nivel', v)} opciones={Object.entries(TXT_NIVEL) as [Nivel, string][]} />
          <Selector etiqueta="Impacto en piernas" valor={filtro('impacto')} onCambio={(v) => setFiltro('impacto', v)} opciones={Object.entries(TXT_IMPACTO) as [Impacto, string][]} />
          <Selector etiqueta="Lados" valor={filtro('lado')} onCambio={(v) => setFiltro('lado', v)} opciones={[['true', 'Unilateral'], ['false', 'Bilateral']]} />
        </div>
        {activos > 0 && <button type="button" className="enlace" onClick={() => setParams({}, { replace: true })}>Quitar filtros</button>}
      </details>

      {lista.length === 0 ? (
        <Vacio titulo="Nada con esos filtros"><p>Prueba quitando alguno.</p></Vacio>
      ) : (
        <ul className="rejilla-ejercicios">
          {lista.map((e) => (
            <li key={e.id}>
              <Link to={`/biblioteca/${e.id}`} className="tarjeta-ejercicio">
                <FiguraPose ejercicioId={e.id} />
                <strong>{e.nombre}</strong>
                <small>{e.alterno}</small>
                <span className="fila-etiquetas">
                  <Etiqueta>{TXT_PATRON[e.patron]}</Etiqueta>
                  {e.impactoPiernas !== 'bajo' && <Etiqueta tono="aviso">Piernas {TXT_IMPACTO[e.impactoPiernas].toLowerCase()}</Etiqueta>}
                  {(niveles[e.id] ?? 0) > 0 && <Etiqueta tono="acento">Nv {niveles[e.id]}</Etiqueta>}
                  {ajustes.excluidos.includes(e.id) && <Etiqueta tono="aviso">Excluido</Etiqueta>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Selector<T extends string>({ etiqueta, valor, onCambio, opciones }: { etiqueta: string; valor: string; onCambio: (v: string) => void; opciones: [T, string][] }) {
  return (
    <label className="campo">
      <span>{etiqueta}</span>
      <select value={valor} onChange={(e) => onCambio(e.target.value)}>
        <option value="">Todos</option>
        {opciones.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
}
