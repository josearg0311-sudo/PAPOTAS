import { useState } from 'react';
import type { BaseRecord } from '../../shared/model.ts';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Mail, MessageCircle, Pencil, Phone, Printer, Trash2 } from 'lucide-react';
import { ENTITIES, feeBalance, findById } from '../lib/entities.ts';
import { liveOf, store, useCurrentUser, useData } from '../lib/store.ts';
import { fmtDate, today } from '../lib/dates.ts';
import { money } from '../lib/format.ts';
import { can } from '../lib/auth.ts';
import { EntityList } from '../components/EntityList.tsx';
import { RecordForm } from '../components/RecordForm.tsx';
import { Confirm, Empty, StatusBadge, Tabs } from '../components/ui.tsx';
import { caseCols, documentCols, eventCols, expenseCols, feeCols, matterCols, paymentCols, paymentValidate, procedureCols, taskCols, without } from '../components/modules.tsx';

type TabId = 'resumen' | 'asuntos' | 'expedientes' | 'procedimientos' | 'agenda' | 'documentos' | 'cuenta' | 'tareas';

export function ClientDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const data = useData();
  const user = useCurrentUser();
  const c = findById(data, 'clients', id);
  const [tab, setTab] = useState<TabId>('resumen');
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  if (!c) return <div className="card"><Empty title="Cliente no encontrado" action={<Link to="/clientes" className="btn">Volver</Link>} /></div>;

  const mine = <T extends 'matters' | 'cases' | 'procedures' | 'fees' | 'expenses'>(n: T) => liveOf(data, n).filter((r) => r.clientId === c.id);
  const files = new Set([...mine('cases').map((r) => `case:${r.id}`), ...mine('procedures').map((r) => `procedure:${r.id}`), ...mine('matters').map((r) => `matter:${r.id}`)]);
  const related = (r: BaseRecord) => r.clientId === c.id || files.has(String(r.ref));
  const fees = mine('fees');
  const feeIds = new Set(fees.map((f) => f.id));
  const cur = data.settings.currency;
  const tot = fees.reduce((a, f) => {
    const b = feeBalance(data, f);
    return { amount: a.amount + b.amount, paid: a.paid + b.paid, balance: a.balance + b.balance };
  }, { amount: 0, paid: 0, balance: 0 });
  const pendingExp = liveOf(data, 'expenses').filter(related).filter((e) => e.reimbursable && !e.reimbursed).reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const fin = can(user, 'finance');
  const initial = { clientId: c.id };
  const phone = String(c.phone ?? '').replace(/\D/g, '');

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: 'resumen', label: 'Resumen' },
    { id: 'asuntos', label: 'Asuntos', count: mine('matters').length },
    { id: 'expedientes', label: 'Expedientes', count: mine('cases').length },
    { id: 'procedimientos', label: 'Procedimientos', count: mine('procedures').length },
    { id: 'agenda', label: 'Agenda', count: liveOf(data, 'events').filter(related).length },
    { id: 'documentos', label: 'Documentos', count: liveOf(data, 'documents').filter(related).length },
    ...(fin ? [{ id: 'cuenta' as TabId, label: 'Estado de cuenta' }] : []),
    { id: 'tareas', label: 'Tareas', count: liveOf(data, 'tasks').filter(related).length },
  ];

  return (
    <>
      <div className="row no-print" style={{ marginBottom: 12 }}>
        <button className="btn ghost sm" onClick={() => nav('/clientes')}><ArrowLeft size={15} /> Clientes</button>
      </div>
      <div className="detail-hero">
        <div className="eyebrow">{String(c.kind ?? 'Cliente')}</div>
        <h1 style={{ paddingRight: 120 }}>{String(c.name)}</h1>
        <div className="facts">
          <span>{String(c.docType ?? 'Doc.')}: <b>{String(c.docNumber || '—')}</b></span>
          {c.contactPerson ? <span>Contacto: <b>{String(c.contactPerson)}</b></span> : null}
          <span>Teléfono: <b>{String(c.phone || '—')}</b></span>
          <span>Correo: <b>{String(c.email || '—')}</b></span>
          <span>Estado: <StatusBadge value={c.status} /></span>
        </div>
        <div className="actions no-print">
          {phone && <a className="btn sm icon" title="WhatsApp" href={`https://wa.me/${phone.length === 9 ? '51' + phone : phone}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={15} /></a>}
          {phone && <a className="btn sm icon" title="Llamar" href={`tel:${phone}`}><Phone size={15} /></a>}
          {c.email ? <a className="btn sm icon" title="Correo" href={`mailto:${c.email}`}><Mail size={15} /></a> : null}
          <button className="btn sm" onClick={() => setEditing(true)}><Pencil size={15} /> Editar</button>
          {can(user, 'delete') && <button className="btn sm icon" title="Eliminar" onClick={() => setDeleting(true)}><Trash2 size={15} /></button>}
        </div>
      </div>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === 'resumen' && (
        <div className="grid cols-3">
          <div className="card span-2">
            <div className="card-head"><h3>Ficha del cliente</h3></div>
            <div className="card-body">
              <dl className="kv">
                {ENTITIES.clients.fields.filter((f) => f.key !== 'notes' && (!f.show || f.show(c))).map((f) => (
                  <div key={f.key} style={{ display: 'contents' }}>
                    <dt>{f.label}</dt>
                    <dd>{f.key === 'status' ? <StatusBadge value={c.status} /> : String(c[f.key] || '—')}</dd>
                  </div>
                ))}
                <dt>Cliente desde</dt>
                <dd>{fmtDate(String(c.createdAt))}</dd>
              </dl>
              {c.notes ? <><div className="divider" /><div style={{ whiteSpace: 'pre-wrap' }}>{String(c.notes)}</div></> : null}
            </div>
          </div>
          <div className="stack">
            <div className="card">
              <div className="card-head"><h3>Actividad</h3></div>
              <div className="card-body">
                <dl className="kv" style={{ gridTemplateColumns: '1fr auto' }}>
                  <dt>Asuntos</dt><dd className="num">{mine('matters').length}</dd>
                  <dt>Expedientes judiciales</dt><dd className="num">{mine('cases').length}</dd>
                  <dt>Procedimientos</dt><dd className="num">{mine('procedures').length}</dd>
                  <dt>Próximas citas</dt><dd className="num">{liveOf(data, 'events').filter((e) => related(e) && String(e.date) >= today()).length}</dd>
                </dl>
              </div>
            </div>
            {fin && (
              <div className="card">
                <div className="card-head"><h3>Cuenta</h3></div>
                <div className="card-body">
                  <dl className="kv" style={{ gridTemplateColumns: '1fr auto' }}>
                    <dt>Facturado</dt><dd className="num">{money(tot.amount, cur)}</dd>
                    <dt>Cobrado</dt><dd className="num" style={{ color: 'var(--ok)' }}>{money(tot.paid, cur)}</dd>
                    <dt>Saldo honorarios</dt><dd className="num"><b>{money(tot.balance, cur)}</b></dd>
                    <dt>Gastos por reembolsar</dt><dd className="num">{money(pendingExp, cur)}</dd>
                  </dl>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {tab === 'asuntos' && <EntityList def={ENTITIES.matters} columns={without(matterCols, ['Cliente'])} compact filter={(r) => r.clientId === c.id} initial={initial} onOpen={(r) => nav(`/asuntos/${r.id}`)} />}
      {tab === 'expedientes' && <EntityList def={ENTITIES.cases} columns={without(caseCols, ['Cliente'])} compact filter={(r) => r.clientId === c.id} initial={initial} onOpen={(r) => nav(`/expedientes/${r.id}`)} />}
      {tab === 'procedimientos' && <EntityList def={ENTITIES.procedures} columns={without(procedureCols, ['Cliente'])} compact filter={(r) => r.clientId === c.id} initial={initial} onOpen={(r) => nav(`/procedimientos/${r.id}`)} />}
      {tab === 'agenda' && <EntityList def={ENTITIES.events} columns={eventCols} compact filter={related} initial={initial} sort={(a, b) => String(b.date).localeCompare(String(a.date))} />}
      {tab === 'documentos' && <EntityList def={ENTITIES.documents} columns={without(documentCols, ['Cliente'])} compact filter={related} initial={initial} />}
      {tab === 'tareas' && <EntityList def={ENTITIES.tasks} columns={taskCols} compact filter={related} initial={initial} />}
      {tab === 'cuenta' && (
        <div className="stack">
          <div className="row no-print">
            <div className="spacer" />
            <button className="btn" onClick={() => window.print()}><Printer size={16} /> Imprimir estado de cuenta</button>
          </div>
          <div className="card">
            <div className="card-body">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <h2 style={{ fontSize: 20 }}>Estado de cuenta</h2>
                  <div className="muted small">{data.settings.firmName}{data.settings.firmRuc ? ` · RUC ${data.settings.firmRuc}` : ''}</div>
                </div>
                <div className="small muted" style={{ textAlign: 'right' }}>Emitido el {fmtDate(today(), { long: true })}<br />{String(c.name)} · {String(c.docType ?? '')} {String(c.docNumber ?? '')}</div>
              </div>
              <div className="grid cols-4 keep-2" style={{ marginTop: 16 }}>
                <div><div className="small muted">Honorarios</div><b>{money(tot.amount, cur)}</b></div>
                <div><div className="small muted">Pagado</div><b style={{ color: 'var(--ok)' }}>{money(tot.paid, cur)}</b></div>
                <div><div className="small muted">Saldo</div><b>{money(tot.balance, cur)}</b></div>
                <div><div className="small muted">Gastos por reembolsar</div><b>{money(pendingExp, cur)}</b></div>
              </div>
            </div>
          </div>
          <h3>Honorarios</h3>
          <EntityList def={ENTITIES.fees} columns={without(feeCols, ['Cliente'])} compact filter={(r) => r.clientId === c.id} initial={{ ...initial, currency: cur }} />
          <h3>Pagos</h3>
          <EntityList def={ENTITIES.payments} columns={without(paymentCols, ['Cliente'])} compact filter={(r) => feeIds.has(String(r.feeId))} formProps={{ validate: paymentValidate }} />
          <h3>Gastos del caso</h3>
          <EntityList def={ENTITIES.expenses} columns={without(expenseCols, ['Cliente'])} compact filter={related} initial={{ ...initial, currency: cur }} />
        </div>
      )}
      {editing && <RecordForm def={ENTITIES.clients} record={c} onClose={() => setEditing(false)} />}
      {deleting && (
        <Confirm
          title="Eliminar cliente"
          message={<>¿Eliminar a <b>{String(c.name)}</b>? Sus expedientes y registros vinculados se conservan.</>}
          onConfirm={() => { store.remove('clients', c.id); nav('/clientes'); }}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  );
}
