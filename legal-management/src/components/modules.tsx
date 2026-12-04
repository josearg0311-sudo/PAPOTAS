// Columnas y comportamientos de formulario por módulo, reutilizados en listados y fichas.
import { ExternalLink } from 'lucide-react';
import type { BaseRecord, Dataset } from '../../shared/model.ts';
import { ENTITIES, feeBalance, findById } from '../lib/entities.ts';
import { computeDueDate, fmtDate, holidayName, isBusinessDay, addDays, type ComputeMode } from '../lib/dates.ts';
import { deadlineState, dueOf } from '../lib/deadlines.ts';
import { money, uid } from '../lib/format.ts';
import { store } from '../lib/store.ts';
import { col } from './cols.tsx';
import type { Column } from './EntityList.tsx';
import type { RecordFormProps } from './RecordForm.tsx';
import { StatusBadge } from './ui.tsx';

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
            <span className="semaforo" style={{ background: s.color }} />
            <div>
              <div className="nowrap" style={{ fontWeight: 600 }}>{fmtDate(dueOf(r, extra))}</div>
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
  col.date('Emisión', 'issuedAt'),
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
  col.title('Tarea', 'title', (r) => String(r.description ?? '').slice(0, 80)),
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
