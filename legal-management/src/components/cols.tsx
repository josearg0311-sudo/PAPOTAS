import { Link } from 'react-router';
import type { BaseRecord, Dataset } from '../../shared/model.ts';
import { findById, refLabel, refUrl, clientOf } from '../lib/entities.ts';
import { fmtDate } from '../lib/dates.ts';
import { money } from '../lib/format.ts';
import { Avatar, StatusBadge } from './ui.tsx';
import type { Column } from './EntityList.tsx';

const stop = (e: React.MouseEvent) => e.stopPropagation();

export const col = {
  text: (label: string, key: string, opts: Partial<Column> = {}): Column => ({
    label,
    render: (r) => (r[key] ? String(r[key]) : <span className="muted">—</span>),
    text: (r) => String(r[key] ?? ''),
    ...opts,
  }),
  title: (label: string, key: string, sub?: (r: BaseRecord, d: Dataset) => string): Column => ({
    label,
    render: (r, d) => (
      <div>
        <div className="primary-cell">{String(r[key] ?? '—')}</div>
        {sub && <div className="sub">{sub(r, d)}</div>}
      </div>
    ),
    text: (r) => String(r[key] ?? ''),
  }),
  client: (label = 'Cliente'): Column => ({
    label,
    render: (r, d) => {
      const c = clientOf(d, r);
      return c ? (
        <Link to={`/clientes/${c.id}`} onClick={stop}>
          {String(c.name)}
        </Link>
      ) : (
        <span className="muted">—</span>
      );
    },
    text: (r, d) => String(clientOf(d, r)?.name ?? ''),
  }),
  member: (label = 'Responsable', key = 'responsibleId'): Column => ({
    label,
    render: (r, d) => {
      const m = findById(d, 'team', r[key]);
      return m ? (
        <span className="row" style={{ gap: 7, flexWrap: 'nowrap' }}>
          <Avatar name={String(m.name)} color={String(m.color ?? '')} />
          <span className="nowrap">{String(m.name).split(' ').slice(0, 2).join(' ')}</span>
        </span>
      ) : (
        <span className="muted">Sin asignar</span>
      );
    },
    text: (r, d) => String(findById(d, 'team', r[key])?.name ?? ''),
    primary: true,
  }),
  ref: (label = 'Expediente'): Column => ({
    label,
    render: (r, d) => {
      const url = refUrl(r.ref);
      return url ? (
        <Link to={url} onClick={stop} className="mono">
          {refLabel(d, r.ref)}
        </Link>
      ) : (
        <span className="muted">—</span>
      );
    },
    text: (r, d) => refLabel(d, r.ref),
  }),
  date: (label: string, key: string): Column => ({
    label,
    render: (r) => <span className="nowrap">{fmtDate(r[key] as string)}</span>,
    text: (r) => String(r[key] ?? ''),
  }),
  status: (label = 'Estado', key = 'status'): Column => ({
    label,
    render: (r) => <StatusBadge value={r[key]} />,
    text: (r) => String(r[key] ?? ''),
  }),
  money: (label: string, key: string, currencyKey?: string): Column => ({
    label,
    className: 'num',
    render: (r, d) => money(r[key], String((currencyKey && r[currencyKey]) || d.settings.currency)),
    text: (r) => String(r[key] ?? ''),
  }),
};
