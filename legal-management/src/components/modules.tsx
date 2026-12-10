// Columnas y comportamientos de formulario por módulo, reutilizados en listados y fichas.
import { ExternalLink } from 'lucide-react';
import type { BaseRecord, Dataset } from '../../shared/model.ts';
import { ENTITIES, feeBalance, findById } from '../lib/entities.ts';
import { today, computeDueDate, fmtDate, holidayName, isBusinessDay, addDays, addMonths, type ComputeMode } from '../lib/dates.ts';
import { deadlineState, dueOf } from '../lib/deadlines.ts';
import { money, uid } from '../lib/format.ts';
import { store } from '../lib/store.ts';
import { col } from './cols.tsx';
import type { Column } from './EntityList.tsx';
import type { RecordFormProps } from './RecordForm.tsx';
import { StatusBadge } from './ui.tsx';
import { DoneCheck } from './Quick.tsx';

const without = (cols: Column[], labels: string[]) => cols.filter((c) => !labels.includes(c.label));
export { without };

export const clientCols: Column[] = [
  col.title('Cliente', 'name', (r) => `${r.kind ?? ''}${r.contactPerson ? ' · ' + r.contactPerson : ''}`),
  { label: 'Documento', render: (r) => (r.docNumber ? `${r.docType} ${r.docNumber}` : <span className="muted">—</span>), text: (r) => `${r.docType ?? ''} ${r.docNumber ?? ''}` },
  col.text('Teléfono', 'phone'),
  col.text('Correo', 'email', { primary: true }),
  col.status(),
];

export const matterCols: Column[] = [
  col.title('Asunto', 'title', (r) => `${r.kind ?? ''}${r.area ? ' · ' + r.area : ''}`),
  col.client(),
  col.member(),
  col.date('Apertura', 'openedAt'),
  col.status(),
];

export const caseCols: Column[] = [
  { ...col.title('Expediente', 'number', (r) => String(r.court ?? '')), render: (r) => <div><div className="primary-cell mono">{String(r.number)}</div><div className="sub">{String(r.court ?? '')}</div></div> },
  col.client(),
  col.text('Materia', 'area'),
  col.text('Contraparte', 'counterparty', { primary: true }),
  col.member(),
  col.status(),
];

export const procedureCols: Column[] = [
  { ...col.title('Expediente', 'number'), render: (r) => <div><div className="primary-cell mono">{String(r.number)}</div><div className="sub">{String(r.entity ?? '')} · {String(r.procedureType ?? '')}</div></div> },
  col.client(),
  col.text('Entidad', 'entity'),
  col.member(),
  col.status(),
];

export const actionCols: Column[] = [
  col.date('Fecha', 'date'),
  { label: 'Actuación', render: (r) => <div><div className="primary-cell">{String(r.title)}</div><div className="sub">{String(r.kind ?? '')}{r.resolutionNumber ? ` · ${r.resolutionNumber}` : ''}</div></div>, text: (r) => `${r.title} ${r.kind} ${r.resolutionNumber ?? ''}` },
  col.ref(),
  col.client(),
  col.member(),
];

export const notificationCols: Column[] = [
  col.date('Notificado', 'notifiedAt'),
  { label: 'Contenido', render: (r) => <div><div className="primary-cell">{String(r.title)}</div><div className="sub">{String(r.channel ?? '')}{r.resolutionNumber ? ` · ${r.resolutionNumber}` : ''}</div></div>, text: (r) => `${r.title} ${r.resolutionNumber ?? ''}` },
  col.client(),
  col.ref(),
  col.member(),
  col.status(),
];

export function deadlineCols(extra: string[]): Column[] {
  return [
    {
      label: 'Vence',
      render: (r) => {
        const s = deadlineState(r, extra);
        return (
          <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
            {r.status === 'Pendiente' ? <DoneCheck name="deadlines" rec={r} /> : <span className="semaforo" style={{ background: s.color }} />}
            <div>
              <div className="nowrap" style={{ fontWeight: 600, color: r.status === 'Pendiente' && (s.tone === 'danger' || s.tone === 'warn') ? s.color : undefined }}>{fmtDate(dueOf(r, extra))}</div>
              <div className="sub">{s.label}</div>
            </div>
          </div>
        );
      },
      text: (r) => dueOf(r, extra),
    },
    { label: 'Acto a realizar', render: (r) => <div><div className="primary-cell">{String(r.title)}</div><div className="sub">{String(r.days)} días {r.mode === 'calendario' ? 'calendario' : 'hábiles'} desde {fmtDate(String(r.startDate))}</div></div>, text: (r) => String(r.title) },
    col.client(),
    col.ref(),
    col.member(),
    col.status('Prioridad', 'priority'),
    col.status(),
  ];
}

export const noteCols: Column[] = [
  col.date('Fecha', 'date'),
  {
    label: 'Nota',
    render: (r) => (
      <div>
        <div className="primary-cell">{String(r.title)}</div>
        <div className="sub" style={{ whiteSpace: 'pre-wrap' }}>{String(r.kind ?? '')}{r.detail ? ` · ${String(r.detail)}` : ''}</div>
      </div>
    ),
    text: (r) => `${r.title} ${r.kind} ${r.detail ?? ''}`,
  },
  col.ref(),
  {
    label: 'Seguimiento',
    render: (r) => (!r.followUp ? <span className="muted">—</span> : r.followUpDone ? <span className="badge ok">Hecho</span> : <span className="nowrap">{fmtDate(String(r.followUp))}</span>),
    text: (r) => String(r.followUp ?? ''),
  },
  col.member(),
];

export const eventCols: Column[] = [
  { label: 'Fecha', render: (r) => <div><div className="nowrap" style={{ fontWeight: 600 }}>{fmtDate(String(r.date))}</div><div className="sub">{String(r.startTime ?? '')}{r.endTime ? `–${r.endTime}` : ''}</div></div>, text: (r) => `${r.date} ${r.startTime ?? ''}` },
  { label: 'Evento', render: (r) => <div><div className="primary-cell">{String(r.title)}</div><div className="sub">{String(r.kind ?? '')}{r.location ? ` · ${r.location}` : ''}</div></div>, text: (r) => `${r.title} ${r.kind} ${r.location ?? ''}` },
  col.client(),
  col.ref(),
  col.member(),
  col.status(),
];

export const documentCols: Column[] = [
  { label: 'Documento', render: (r) => <div><div className="primary-cell">{String(r.title)}</div><div className="sub">{String(r.category ?? '')}{r.version ? ` · v${r.version}` : ''}</div></div>, text: (r) => `${r.title} ${r.category}` },
  col.date('Fecha', 'date'),
  col.ref(),
  col.client(),
  {
    label: 'Archivo',
    render: (r) =>
      r.url ? (
        <a href={String(r.url)} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="row" style={{ gap: 5, flexWrap: 'nowrap' }}>
          <ExternalLink size={14} /> Abrir
        </a>
      ) : (
        <span className="muted">Sin enlace</span>
      ),
    text: (r) => String(r.url ?? ''),
  },
];

export const feeCols: Column[] = [
  { label: 'Concepto', render: (r) => <div><div className="primary-cell">{String(r.concept)}</div><div className="sub">{String(r.mode ?? '')}{r.receiptNumber ? ` · ${r.receiptType} ${r.receiptNumber}` : ''}</div></div>, text: (r) => String(r.concept) },
  col.client(),
  {
    label: 'Vence',
    render: (r, d) => {
      if (!r.dueAt) return <span className="muted">—</span>;
      const late = String(r.dueAt) < today() && feeBalance(d, r).balance > 0;
      return <span className="nowrap" style={late ? { color: 'var(--danger)', fontWeight: 600 } : undefined}>{fmtDate(String(r.dueAt))}{late ? ' · vencido' : ''}</span>;
    },
    text: (r) => String(r.dueAt ?? ''),
  },
  col.money('Monto', 'amount', 'currency'),
  { label: 'Pagado', className: 'num', render: (r, d) => money(feeBalance(d, r).paid, String(r.currency)), text: (r, d) => String(feeBalance(d, r).paid) },
  { label: 'Saldo', className: 'num', render: (r, d) => <b>{money(feeBalance(d, r).balance, String(r.currency))}</b>, text: (r, d) => String(feeBalance(d, r).balance) },
  { label: 'Estado', render: (r, d) => <StatusBadge value={feeBalance(d, r).status} />, text: (r, d) => feeBalance(d, r).status },
];

export const paymentCols: Column[] = [
  col.date('Fecha', 'date'),
  { label: 'Honorario', render: (r, d) => String(findById(d, 'fees', r.feeId)?.concept ?? '(eliminado)'), text: (r, d) => String(findById(d, 'fees', r.feeId)?.concept ?? '') },
  col.client(),
  col.text('Medio', 'method'),
  { label: 'Monto', className: 'num', render: (r, d) => <b>{money(r.amount, String(findById(d, 'fees', r.feeId)?.currency ?? d.settings.currency))}</b>, text: (r) => String(r.amount) },
];

export const expenseCols: Column[] = [
  col.date('Fecha', 'date'),
  { label: 'Concepto', render: (r) => <div><div className="primary-cell">{String(r.concept)}</div><div className="sub">{String(r.category ?? '')}</div></div>, text: (r) => String(r.concept) },
  col.ref(),
  col.client(),
  { label: 'Reembolso', render: (r) => (r.reimbursable ? <StatusBadge value={r.reimbursed ? 'Pagado' : 'Pendiente'} /> : <span className="muted">No aplica</span>), text: (r) => (r.reimbursable ? (r.reimbursed ? 'Reembolsado' : 'Pendiente') : 'No') },
  col.money('Monto', 'amount', 'currency'),
];

export const taskCols: Column[] = [
  {
    label: 'Tarea',
    render: (r) => (
      <div className="row" style={{ gap: 10, flexWrap: 'nowrap' }}>
        {r.status !== 'Completada' && <DoneCheck name="tasks" rec={r} />}
        <div>
          <div className="primary-cell" style={r.status === 'Completada' ? { textDecoration: 'line-through', opacity: 0.6 } : undefined}>{String(r.title)}</div>
          {r.description ? <div className="sub">{String(r.description).slice(0, 80)}</div> : null}
        </div>
      </div>
    ),
    text: (r) => String(r.title ?? ''),
  },
  col.client(),
  col.ref('Expediente / asunto'),
  col.member(),
  col.date('Fecha límite', 'dueDate'),
  col.status('Prioridad', 'priority'),
  col.status(),
];

// ---- Plazos: cálculo automático del vencimiento ----

function DuePreview({ v, extra }: { v: Record<string, unknown>; extra: string[] }) {
  const start = String(v.startDate ?? '');
  const days = Number(v.days) || 0;
  if (!start || days <= 0) return null;
  const mode = (v.mode as ComputeMode) ?? 'habiles';
  const due = computeDueDate(start, days, mode, extra);
  const skipped: string[] = [];
  for (let d = addDays(start, 1); d <= due && skipped.length < 8; d = addDays(d, 1)) {
    const h = holidayName(d, extra);
    if (h) skipped.push(`${fmtDate(d)} (${h})`);
  }
  return (
    <div className="callout ok">
      <div>
        <b>Vence el {fmtDate(due, { long: true, weekday: true })}.</b>
        <div className="small">
          Computado {mode === 'habiles' ? 'en días hábiles' : 'en días calendario'} desde el día siguiente a la notificación
          {mode === 'calendario' && !isBusinessDay(addDays(start, days), extra) ? '; el último día cae en día inhábil y se traslada al siguiente hábil' : ''}.
          {skipped.length > 0 && <> Feriados excluidos: {skipped.join(', ')}.</>}
        </div>
      </div>
    </div>
  );
}

export function deadlineFormProps(data: Dataset): Partial<RecordFormProps> {
  const extra = data.settings.extraHolidays;
  return {
    transform: (v) => ({ ...v, dueDate: computeDueDate(String(v.startDate), Number(v.days) || 0, (v.mode as ComputeMode) ?? 'habiles', extra) }),
    extra: (v) => <DuePreview v={v} extra={extra} />,
  };
}

// ---- Notificaciones: generar el plazo en el mismo paso ----

export function notificationFormProps(data: Dataset): Partial<RecordFormProps> {
  const extra = data.settings.extraHolidays;
  return {
    transform: (v) => {
      const out = { ...v };
      if (!out.id) out.id = uid();
      if (out.genDeadline && Number(out.dlDays) > 0) {
        const mode = (out.dlMode as ComputeMode) ?? 'habiles';
        const d = store.save('deadlines', {
          title: String(out.dlTitle || `Atender: ${out.title}`),
          ref: out.ref,
          startDate: out.notifiedAt,
          days: Number(out.dlDays),
          mode,
          dueDate: computeDueDate(String(out.notifiedAt), Number(out.dlDays), mode, extra),
          priority: 'Alta',
          status: 'Pendiente',
          responsibleId: out.responsibleId,
          notificationId: out.id,
        });
        out.deadlineId = d.id;
      }
      delete out.genDeadline;
      delete out.dlDays;
      delete out.dlMode;
      delete out.dlTitle;
      return out;
    },
    extra: (v, set) =>
      v.deadlineId ? (
        <div className="callout ok">Esta notificación ya generó un plazo.</div>
      ) : (
        <div className="card" style={{ padding: 14, background: '#fcfbf8' }}>
          <label className="check">
            <input type="checkbox" checked={!!v.genDeadline} onChange={(e) => set('genDeadline', e.target.checked)} /> <b>Generar plazo procesal a partir de esta notificación</b>
          </label>
          {!!v.genDeadline && (
            <div className="form-grid" style={{ marginTop: 10 }}>
              <div className="field wide">
                <label>Acto a realizar</label>
                <input value={String(v.dlTitle ?? '')} placeholder={`Atender: ${String(v.title ?? '')}`} onChange={(e) => set('dlTitle', e.target.value)} />
              </div>
              <div className="field">
                <label>Días de plazo</label>
                <input type="number" min="1" value={String(v.dlDays ?? '')} onChange={(e) => set('dlDays', e.target.value)} />
              </div>
              <div className="field">
                <label>Cómputo</label>
                <select value={String(v.dlMode ?? 'habiles')} onChange={(e) => set('dlMode', e.target.value)}>
                  <option value="habiles">Días hábiles</option>
                  <option value="calendario">Días calendario</option>
                </select>
              </div>
              <div className="field wide">
                <DuePreview v={{ startDate: v.notifiedAt, days: v.dlDays, mode: v.dlMode ?? 'habiles' }} extra={extra} />
              </div>
            </div>
          )}
        </div>
      ),
  };
}

export const paymentValidate = (v: Record<string, unknown>, data: Dataset): string | null => {
  const fee = findById(data, 'fees', v.feeId);
  if (!fee) return null;
  const b = feeBalance(data, fee);
  const prev = v.id ? Number(findById(data, 'payments', v.id)?.amount ?? 0) : 0;
  if (Number(v.amount) > b.balance + prev + 0.004) return `El pago supera el saldo pendiente (${money(b.balance + prev, String(fee.currency))}).`;
  if (!(Number(v.amount) > 0)) return 'El monto debe ser mayor que cero.';
  return null;
};

export function recordsFor(data: Dataset, name: keyof typeof ENTITIES, ref: string): BaseRecord[] {
  return data.collections[ENTITIES[name].collection].filter((r) => !r.deletedAt && r.ref === ref);
}

// ---- Honorarios: pago único, cuotas o iguala mensual ----

type FeePlan = 'unico' | 'cuotas' | 'iguala';
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Calendario de cobros que generará el formulario de honorarios. */
export function feeSchedule(v: Record<string, unknown>): { n: number; due: string; amount: number; concept: string }[] {
  const plan = (v._plan as FeePlan) ?? 'unico';
  const amount = Number(v.amount) || 0;
  const concept = String(v.concept ?? '').trim();
  if (plan === 'unico') return [{ n: 1, due: String(v.dueAt ?? ''), amount, concept }];
  const count = Math.max(1, Math.min(60, Math.floor(Number(v._count) || 1)));
  const first = String(v._first || v.dueAt || v.issuedAt || '');
  const step = (i: number) => (!first ? '' : v._every === 'quincenal' ? addDays(first, 15 * i) : addMonths(first, i));
  if (plan === 'iguala') {
    return Array.from({ length: count }, (_, i) => {
      const due = step(i);
      const label = due ? new Date(due + 'T12:00:00').toLocaleDateString('es-PE', { month: 'long', year: 'numeric' }) : `mes ${i + 1}`;
      return { n: i + 1, due, amount, concept: `${concept} — ${label}` };
    });
  }
  const each = round2(amount / count);
  return Array.from({ length: count }, (_, i) => ({
    n: i + 1,
    due: step(i),
    // La última cuota absorbe los céntimos del redondeo.
    amount: i === count - 1 ? round2(amount - each * (count - 1)) : each,
    concept: `${concept} — cuota ${i + 1}/${count}`,
  }));
}

export function feeFormProps(): Partial<RecordFormProps> {
  return {
    validate: (v) => {
      if ((v._plan === 'cuotas' || v._plan === 'iguala') && !(Number(v._count) >= 1)) return 'Indica cuántas cuotas o meses.';
      if ((v._plan === 'cuotas' || v._plan === 'iguala') && !(v._first || v.dueAt)) return 'Indica la fecha del primer vencimiento.';
      return null;
    },
    expand: (v) => {
      const plan = (v._plan as FeePlan) ?? 'unico';
      if (plan === 'unico') return [v];
      const planId = uid('plan_');
      const rows = feeSchedule(v);
      return rows.map((r) => ({
        ...v,
        id: undefined,
        concept: r.concept,
        amount: r.amount,
        dueAt: r.due,
        // En una iguala cada mes se emite en su fecha; en cuotas, todo se pactó el día de emisión.
        issuedAt: plan === 'iguala' && r.n > 1 && r.due ? r.due : v.issuedAt,
        mode: plan === 'iguala' ? 'Iguala mensual' : v.mode,
        planId,
        installment: r.n,
        installments: rows.length,
      }));
    },
    extra: (v, set) => {
      if (v.id) return v.planId ? <div className="callout"><div>Este honorario es la cuota {String(v.installment)} de {String(v.installments)} de un plan de pagos.</div></div> : null;
      const plan = (v._plan as FeePlan) ?? 'unico';
      const rows = plan === 'unico' ? [] : feeSchedule(v);
      const cur = String(v.currency ?? 'PEN');
      const total = rows.reduce((s, r) => s + r.amount, 0);
      return (
        <div className="plan-box">
          <div className="field">
            <label>Forma de cobro</label>
            <div className="seg">
              {([['unico', 'Un solo pago'], ['cuotas', 'En cuotas'], ['iguala', 'Iguala mensual']] as [FeePlan, string][]).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={plan === id ? 'active' : ''}
                  onClick={() => {
                    set('_plan', id);
                    if (id !== 'unico' && !v._count) set('_count', id === 'iguala' ? 12 : 3);
                    if (id === 'iguala') set('mode', 'Iguala mensual');
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {plan !== 'unico' && (
            <>
              <div className="form-grid" style={{ marginTop: 12 }}>
                <div className="field">
                  <label htmlFor="f-_count">{plan === 'iguala' ? 'Número de meses' : 'Número de cuotas'}</label>
                  <input id="f-_count" type="number" min={1} max={60} value={String(v._count ?? '')} onChange={(e) => set('_count', e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="f-_first">Primer vencimiento</label>
                  <input id="f-_first" type="date" value={String(v._first || v.dueAt || '')} onChange={(e) => set('_first', e.target.value)} />
                </div>
                {plan === 'cuotas' && (
                  <div className="field">
                    <label htmlFor="f-_every">Frecuencia</label>
                    <select id="f-_every" value={String(v._every ?? 'mensual')} onChange={(e) => set('_every', e.target.value)}>
                      <option value="mensual">Mensual</option>
                      <option value="quincenal">Cada 15 días</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="help" style={{ margin: '8px 0' }}>
                {plan === 'iguala'
                  ? <>El <b>Monto</b> es lo que se cobra cada mes. Se crearán {rows.length} cobros por un total de {money(total, cur)}.</>
                  : <>El <b>Monto</b> total se divide en {rows.length} cuotas. Cada cuota es un honorario propio: los pagos se registran contra cada una.</>}
              </div>
              {rows.length > 0 && Number(v.amount) > 0 && (
                <div className="plan-preview">
                  {rows.slice(0, 12).map((r) => (
                    <div key={r.n}>
                      <span>{plan === 'iguala' ? `Mes ${r.n}` : `Cuota ${r.n}`}</span>
                      <span>{r.due ? fmtDate(r.due) : 'Sin fecha'}</span>
                      <b className="num">{money(r.amount, cur)}</b>
                    </div>
                  ))}
                  {rows.length > 12 && <div className="muted">… y {rows.length - 12} más</div>}
                </div>
              )}
            </>
          )}
        </div>
      );
    },
  };
}
