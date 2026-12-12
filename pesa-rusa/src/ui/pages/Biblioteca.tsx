import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Equipo, GrupoMuscular, Impacto, Nivel, Patron } from '../../core/types';
import { EJERCICIOS } from '../../data/ejercicios';
import { equipoDisponible, useAjustes } from '../../store/ajustes';
import { Encabezado, Etiqueta, Icono, Vacio } from '../components/comunes';
import { Figura } from '../components/Figura';
import { TXT_EQUIPO, TXT_GRUPO, TXT_IMPACTO, TXT_NIVEL, TXT_PATRON } from '../formato';
import { useNiveles } from '../hooks';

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
  const disponible = equipoDisponible(ajustes);

  const lista = useMemo(() => {
    const nq = normalizar(q.trim());
    return EJERCICIOS.filter((e) => {
      if (!filtro('todo') && !disponible.includes(e.equipo)) return false;
      if (nq && !normalizar(`${e.nombre} ${e.alterno} ${e.principal}`).includes(nq)) return false;
      if (filtro('patron') && e.patron !== filtro('patron')) return false;
      if (filtro('grupo') && e.principal !== filtro('grupo') && !e.secundarios.includes(filtro('grupo') as GrupoMuscular)) return false;
      if (filtro('equipo') && e.equipo !== filtro('equipo')) return false;
      if (filtro('nivel') && e.nivel !== filtro('nivel')) return false;
      if (filtro('impacto') && e.impactoPiernas !== filtro('impacto')) return false;
      if (filtro('lado') && String(e.unilateral) !== filtro('lado')) return false;
      return true;
    });
  }, [q, params, disponible.join()]);

  const activos = ['patron', 'grupo', 'equipo', 'nivel', 'impacto', 'lado'].filter((k) => filtro(k)).length;

  return (
    <div className="pagina">
      <Encabezado titulo="Biblioteca" sub={`${lista.length} de ${EJERCICIOS.length} ejercicios`} />
      <label className="buscador">
        <Icono n="buscar" tam={18} />
        <input type="search" placeholder="Buscar: swing, press, core…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar ejercicio" />
      </label>

      <details className="filtros" open={activos > 0}>
        <summary>Filtros{activos > 0 ? ` (${activos})` : ''}</summary>
        <div className="filtros-grid">
          <Selector etiqueta="Patrón" valor={filtro('patron')} onCambio={(v) => setFiltro('patron', v)} opciones={Object.entries(TXT_PATRON) as [Patron, string][]} />
          <Selector etiqueta="Grupo muscular" valor={filtro('grupo')} onCambio={(v) => setFiltro('grupo', v)} opciones={Object.entries(TXT_GRUPO) as [GrupoMuscular, string][]} />
          <Selector etiqueta="Equipo" valor={filtro('equipo')} onCambio={(v) => setFiltro('equipo', v)} opciones={Object.entries(TXT_EQUIPO) as [Equipo, string][]} />
          <Selector etiqueta="Nivel" valor={filtro('nivel')} onCambio={(v) => setFiltro('nivel', v)} opciones={Object.entries(TXT_NIVEL) as [Nivel, string][]} />
          <Selector etiqueta="Impacto en piernas" valor={filtro('impacto')} onCambio={(v) => setFiltro('impacto', v)} opciones={Object.entries(TXT_IMPACTO) as [Impacto, string][]} />
          <Selector etiqueta="Lados" valor={filtro('lado')} onCambio={(v) => setFiltro('lado', v)} opciones={[['true', 'Unilateral'], ['false', 'Bilateral']]} />
        </div>
        <label className="check">
          <input type="checkbox" checked={!!filtro('todo')} onChange={(e) => setFiltro('todo', e.target.checked ? '1' : '')} />
          Mostrar también equipo desactivado en Ajustes
        </label>
        {activos > 0 && <button type="button" className="enlace" onClick={() => setParams({}, { replace: true })}>Quitar filtros</button>}
      </details>

      {lista.length === 0 ? (
        <Vacio titulo="Nada con esos filtros"><p>Prueba quitando alguno.</p></Vacio>
      ) : (
        <ul className="rejilla-ejercicios">
          {lista.map((e) => (
            <li key={e.id}>
              <Link to={`/biblioteca/${e.id}`} className="tarjeta-ejercicio">
                <Figura animacion={e.animacion} tempo={e.tempo} ejercicioId={e.id} equipo={e.equipo} quieta />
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
