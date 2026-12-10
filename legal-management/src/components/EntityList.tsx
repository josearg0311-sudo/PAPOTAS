import { type ReactNode, useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { BaseRecord, Dataset } from '../../shared/model.ts';
import { type EntityDef, nuevo } from '../lib/entities.ts';
import { store, useCollection, useCurrentUser, useData } from '../lib/store.ts';
import { download, normalize, toCSV } from '../lib/format.ts';
import { today } from '../lib/dates.ts';
import { can } from '../lib/auth.ts';
import { Confirm, Empty } from './ui.tsx';
import { RecordForm, type RecordFormProps } from './RecordForm.tsx';

export interface Column {
  label: string;
  render: (r: BaseRecord, data: Dataset) => ReactNode;
  text?: (r: BaseRecord, data: Dataset) => string;
  className?: string;
  /** Oculta la columna en la vista de tarjetas (móvil). */
  primary?: boolean;
}

export interface EntityListProps {
  def: EntityDef;
  columns: Column[];
  /** Filtro adicional de registros (p. ej., solo los de un expediente). */
  filter?: (r: BaseRecord) => boolean;
  sort?: (a: BaseRecord, b: BaseRecord) => number;
  onOpen?: (r: BaseRecord) => void;
  initial?: Record<string, unknown>;
  formProps?: Partial<RecordFormProps>;
  extraFilters?: ReactNode;
  toolbarRight?: ReactNode;
  emptyText?: string;
  compact?: boolean;
  hideAdd?: boolean;
  searchText?: (r: BaseRecord, data: Dataset) => string;
}

export function EntityList({ def, columns, filter, sort, onOpen, initial, formProps, extraFilters, toolbarRight, emptyText, compact, hideAdd, searchText }: EntityListProps) {
  const data = useData();
  const all = useCollection(def.collection);
  const user = useCurrentUser();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState<BaseRecord | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<BaseRecord | null>(null);

  const rows = useMemo(() => {
    const nq = normalize(q);
    let list = filter ? all.filter(filter) : all;
    if (status && def.statusKey) list = list.filter((r) => r[def.statusKey!] === status);
    if (nq) {
      list = list.filter((r) => {
        const base = Object.values(r).filter((v) => typeof v === 'string').join(' ');
        const extra = columns.map((c) => (c.text ? c.text(r, data) : '')).join(' ');
        return normalize(`${base} ${extra} ${searchText?.(r, data) ?? ''}`).includes(nq);
      });
    }
    return [...list].sort(sort ?? ((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))));
  }, [all, filter, status, q, sort, def.statusKey, columns, data, searchText]);

  const exportCsv = () => {
    const cols = columns.map((c, i) => ({ key: String(i), label: c.label }));
    const out = rows.map((r) => Object.fromEntries(columns.map((c, i) => [String(i), c.text ? c.text(r, data) : ''])));
    download(`${def.collection}-${today()}.csv`, toCSV(out, cols), 'text/csv');
  };

  const open = (r: BaseRecord) => (onOpen ? onOpen(r) : setEditing(r));
  const canDelete = can(user, 'delete');

  return (
    <div className="card">
      {!compact && (
        <div className="toolbar no-print">
          <div className="search">
            <Search size={16} />
            <input placeholder={`Buscar en ${def.plural.toLowerCase()}…`} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {def.statusOptions && (
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filtrar por estado">
              <option value="">Todos los estados</option>
              {def.statusOptions.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
          {extraFilters}
          <div className="spacer" />
          {toolbarRight}
          <button className="btn sm" onClick={exportCsv} title="Exportar a CSV (Excel)">
            <Download size={15} /> CSV
          </button>
          {!hideAdd && (
            <button className="btn primary sm" onClick={() => setEditing(null)}>
              <Plus size={15} /> {nuevo(def)}
            </button>
          )}
        </div>
      )}
      {compact && !hideAdd && (
        <div className="toolbar no-print" style={{ justifyContent: 'flex-end' }}>
          {toolbarRight}
          <button className="btn primary sm" onClick={() => setEditing(null)}>
            <Plus size={15} /> Agregar {def.singular}
          </button>
        </div>
      )}
      {rows.length === 0 ? (
        <Empty title={q || status ? 'Sin resultados' : `Aún no hay ${def.plural.toLowerCase()}`} text={q || status ? 'Prueba con otra búsqueda o filtro.' : emptyText} />
      ) : (
        <>
          <div className="table-wrap responsive">
            <table className="table">
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th key={c.label} className={c.className}>
                      {c.label}
                    </th>
                  ))}
                  <th className="no-print" style={{ width: 80 }} />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="click" onClick={() => open(r)}>
                    {columns.map((c) => (
                      <td key={c.label} className={c.className}>
                        {c.render(r, data)}
                      </td>
                    ))}
                    <td className="no-print" onClick={(e) => e.stopPropagation()}>
                      <div className="row-actions">
                        <button className="btn ghost icon sm" title="Editar" aria-label="Editar" onClick={() => setEditing(r)}>
                          <Pencil size={15} />
                        </button>
                        {canDelete && (
                          <button className="btn ghost icon sm danger" title="Eliminar" aria-label="Eliminar" onClick={() => setDeleting(r)}>
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="cards-list">
            {rows.map((r) => (
              <div key={r.id} className="item" onClick={() => open(r)}>
                <div className="t">{columns[0].render(r, data)}</div>
                <div className="m">
                  {columns.slice(1).filter((c) => !c.primary).map((c) => (
                    <span key={c.label}>{c.render(r, data)}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      {editing !== undefined && <RecordForm def={def} record={editing} initial={initial} onClose={() => setEditing(undefined)} {...formProps} />}
      {deleting && (
        <Confirm
          title={`Eliminar ${def.singular}`}
          message={
            <>
              ¿Eliminar <b>{def.title(deleting) || `${deleting && def.fem ? 'esta' : 'este'} ${def.singular}`}</b>? El borrado se sincroniza con todos los dispositivos y queda registrado en la auditoría.
            </>
          }
          onConfirm={() => store.remove(def.collection, deleting.id)}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
