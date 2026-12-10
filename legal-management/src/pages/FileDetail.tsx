// Ficha de expediente judicial / procedimiento administrativo / asunto.
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Pencil, Printer, Trash2 } from 'lucide-react';
import type { BaseRecord } from '../../shared/model.ts';
import { ENTITIES, type RefKind, feeBalance, findById } from '../lib/entities.ts';
import { liveOf, store, useCurrentUser, useData } from '../lib/store.ts';
import { fmtDate } from '../lib/dates.ts';
import { money } from '../lib/format.ts';
import { can } from '../lib/auth.ts';
import { deadlineState } from '../lib/deadlines.ts';
import { EntityList } from '../components/EntityList.tsx';
import { RecordForm } from '../components/RecordForm.tsx';
import { Confirm, Empty, StatusBadge, Tabs } from '../components/ui.tsx';
import {
  actionCols, caseCols, deadlineCols, deadlineFormProps, documentCols, eventCols, expenseCols, feeCols, notificationCols, notificationFormProps,
  paymentCols, paymentValidate, procedureCols, taskCols, without, feeFormProps
} from '../components/modules.tsx';

type TabId = 'resumen' | 'actuaciones' | 'resoluciones' | 'notificaciones' | 'plazos' | 'audiencias' | 'documentos' | 'honorarios' | 'tareas' | 'expedientes';

const KIND_DEF = { case: ENTITIES.cases, procedure: ENTITIES.procedures, matter: ENTITIES.matters } as const;

export function FileDetail({ kind }: { kind: RefKind }) {
  const { id } = useParams();
  const nav = useNavigate();
  const data = useData();
  const user = useCurrentUser();
  const def = KIND_DEF[kind];
  const rec = findById(data, def.collection, id);
  const [tab, setTab] = useState<TabId>('resumen');
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!rec) {
    return (
      <div className="card">
        <Empty title="No se encontró el registro" text="Puede que se haya eliminado en otro dispositivo." action={<Link className="btn" to={def.path}>Volver</Link>} />
      </div>
    );
  }

  const ref = `${kind}:${rec.id}`;
  const extra = data.settings.extraHolidays;
  const byRef = (name: 'actions' | 'notifications' | 'deadlines' | 'events' | 'documents' | 'fees' | 'expenses' | 'tasks') => liveOf(data, name).filter((r) => r.ref === ref);
  const client = findById(data, 'clients', rec.clientId);
  const resp = findById(data, 'team', rec.responsibleId);
  const actions = byRef('actions');
  const resolutions = actions.filter((a) => a.kind === 'Resolución');
  const fees = byRef('fees');
  const feeIds = new Set(fees.map((f) => f.id));
  const totals = fees.reduce(
    (acc, f) => {
      const b = feeBalance(data, f);
      acc.amount += b.amount;
      acc.paid += b.paid;
      acc.balance += b.balance;
      return acc;
    },
    { amount: 0, paid: 0, balance: 0 },
  );
  const linkedFiles = kind === 'matter' ? [...liveOf(data, 'cases'), ...liveOf(data, 'procedures')].filter((f) => f.matterId === rec.id) : [];
  const initial = { ref, clientId: rec.clientId, responsibleId: rec.responsibleId };
  const pendingDeadlines = byRef('deadlines').filter((d) => d.status === 'Pendiente');

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: 'resumen', label: 'Resumen' },
    ...(kind === 'matter' ? [{ id: 'expedientes' as TabId, label: 'Expedientes', count: linkedFiles.length }] : []),
    { id: 'actuaciones', label: 'Actuaciones', count: actions.length },
    ...(kind !== 'matter' ? [{ id: 'resoluciones' as TabId, label: 'Resoluciones', count: resolutions.length }] : []),
    { id: 'notificaciones', label: 'Notificaciones', count: byRef('notifications').length },
    { id: 'plazos', label: 'Plazos', count: byRef('deadlines').length },
    { id: 'audiencias', label: kind === 'matter' ? 'Agenda' : 'Audiencias', count: byRef('events').length },
    { id: 'documentos', label: 'Documentos', count: byRef('documents').length },
    ...(can(user, 'finance') ? [{ id: 'honorarios' as TabId, label: 'Honorarios y pagos', count: fees.length }] : []),
    { id: 'tareas', label: 'Tareas', count: byRef('tasks').length },
  ];

  const title = kind === 'matter' ? String(rec.title) : String(rec.number);
  const eyebrow = kind === 'case' ? 'Expediente judicial' : kind === 'procedure' ? 'Procedimiento administrativo' : 'Asunto jurídico';

  return (
    <>
      <div className="row no-print" style={{ marginBottom: 12 }}>
        <button className="btn ghost sm" onClick={() => nav(def.path)}>
          <ArrowLeft size={15} /> {def.plural}
        </button>
      </div>
      <div className="detail-hero">
        <div className="eyebrow">{eyebrow}</div>
        <h1 className={kind === 'matter' ? '' : 'mono'} style={{ fontFamily: kind === 'matter' ? undefined : 'var(--serif)', paddingRight: 120 }}>
          {title}
        </h1>
        <div className="facts">
          <span>
            Cliente: <b>{client ? <Link to={`/clientes/${client.id}`} style={{ color: '#fff' }}>{String(client.name)}</Link> : '—'}</b>
          </span>
          {kind === 'case' && <span>Órgano: <b>{String(rec.court ?? '—')}</b></span>}
          {kind === 'procedure' && <span>Entidad: <b>{String(rec.entity ?? '—')}</b></span>}
          <span>Materia: <b>{String(rec.area || '—')}</b></span>
          <span>Responsable: <b>{String(resp?.name ?? 'Sin asignar')}</b></span>
          <span>
            Estado: <StatusBadge value={rec.status} />
          </span>
        </div>
        <div className="actions no-print">
          <button className="btn sm icon" title="Imprimir ficha" onClick={() => window.print()}>
            <Printer size={15} />
          </button>
          <button className="btn sm" onClick={() => setEditing(true)}>
            <Pencil size={15} /> Editar
          </button>
          {can(user, 'delete') && (
            <button className="btn sm icon" title="Eliminar" onClick={() => setDeleting(true)}>
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === 'resumen' && (
        <div className="grid cols-3">
          <div className="card span-2">
            <div className="card-head">
              <h3>Datos generales</h3>
            </div>
            <div className="card-body">
              <dl className="kv">
                {def.fields
                  .filter((f) => f.key !== 'claim' && f.key !== 'description')
                  .map((f) => {
                    let v: React.ReactNode = rec[f.key] ? String(rec[f.key]) : '—';
                    if (f.type === 'client') v = client ? String(client.name) : '—';
                    if (f.type === 'member') v = resp ? String(resp.name) : 'Sin asignar';
                    if (f.type === 'matter') {
                      const m = findById(data, 'matters', rec.matterId);
                      v = m ? <Link to={`/asuntos/${m.id}`}>{String(m.title)}</Link> : '—';
                    }
                    if (f.type === 'date') v = fmtDate(rec[f.key] as string);
                    if (f.type === 'money') v = rec[f.key] ? money(rec[f.key], data.settings.currency) : '—';
                    if (f.type === 'select' && f.key === 'status') v = <StatusBadge value={rec.status} />;
                    return (
                      <div key={f.key} style={{ display: 'contents' }}>
                        <dt>{f.label}</dt>
                        <dd className={f.key === 'number' ? 'mono' : ''}>{v}</dd>
                      </div>
                    );
                  })}
              </dl>
              {!!(rec.claim || rec.description) && (
                <>
                  <div className="divider" />
                  <div className="small muted" style={{ marginBottom: 4 }}>{kind === 'matter' ? 'Descripción' : kind === 'case' ? 'Pretensión' : 'Objeto'}</div>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{String(rec.claim ?? rec.description)}</div>
                </>
              )}
            </div>
          </div>
          <div className="stack">
            <div className="card">
              <div className="card-head">
                <h3>Plazos pendientes</h3>
              </div>
              {pendingDeadlines.length === 0 ? (
                <div className="card-body small muted">Sin plazos pendientes.</div>
              ) : (
                <ul className="list">
                  {pendingDeadlines.map((d) => {
                    const s = deadlineState(d, extra);
                    return (
                      <li key={d.id}>
                        <span className="semaforo" style={{ background: s.color }} />
                        <div className="grow">
                          <div className="title">{String(d.title)}</div>
                          <div className="meta">
                            {fmtDate(String(d.dueDate))} · {s.label}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            {can(user, 'finance') && (
              <div className="card">
                <div className="card-head">
                  <h3>Honorarios</h3>
                </div>
                <div className="card-body">
                  <dl className="kv" style={{ gridTemplateColumns: '1fr auto' }}>
                    <dt>Pactado</dt>
                    <dd className="num">{money(totals.amount, data.settings.currency)}</dd>
                    <dt>Cobrado</dt>
                    <dd className="num" style={{ color: 'var(--ok)' }}>{money(totals.paid, data.settings.currency)}</dd>
                    <dt>Saldo</dt>
                    <dd className="num"><b>{money(totals.balance, data.settings.currency)}</b></dd>
                  </dl>
                </div>
              </div>
            )}
            <div className="card">
              <div className="card-head">
                <h3>Últimas actuaciones</h3>
              </div>
              {actions.length === 0 ? (
                <div className="card-body small muted">Sin actuaciones registradas.</div>
              ) : (
                <div className="card-body">
                  <ul className="timeline">
                    {[...actions]
                      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
                      .slice(0, 6)
                      .map((a) => (
                        <li key={a.id} className={a.kind === 'Resolución' ? 'res' : ''}>
                          <div className="small muted">{fmtDate(String(a.date))} · {String(a.kind)}</div>
                          <div style={{ fontWeight: 600 }}>{String(a.title)}</div>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'expedientes' && (
        <div className="stack">
          <h3>Expedientes judiciales</h3>
          <EntityList def={ENTITIES.cases} columns={without(caseCols, ['Cliente'])} compact filter={(r) => r.matterId === rec.id} initial={{ matterId: rec.id, clientId: rec.clientId, area: rec.area }} onOpen={(r) => nav(`/expedientes/${r.id}`)} />
          <h3>Procedimientos administrativos</h3>
          <EntityList def={ENTITIES.procedures} columns={without(procedureCols, ['Cliente'])} compact filter={(r) => r.matterId === rec.id} initial={{ matterId: rec.id, clientId: rec.clientId, area: rec.area }} onOpen={(r) => nav(`/procedimientos/${r.id}`)} />
        </div>
      )}
      {tab === 'actuaciones' && <EntityList def={ENTITIES.actions} columns={without(actionCols, ['Expediente', 'Cliente'])} compact filter={(r) => r.ref === ref} initial={initial} sort={(a, b) => String(b.date).localeCompare(String(a.date))} />}
      {tab === 'resoluciones' && (
        <EntityList
          def={{ ...ENTITIES.actions, singular: 'resolución', fem: true }}
          columns={without(actionCols, ['Expediente', 'Cliente'])}
          compact
          filter={(r) => r.ref === ref && r.kind === 'Resolución'}
          initial={{ ...initial, kind: 'Resolución' }}
          sort={(a, b) => String(b.date).localeCompare(String(a.date))}
        />
      )}
      {tab === 'notificaciones' && <EntityList def={ENTITIES.notifications} columns={without(notificationCols, ['Cliente', 'Expediente'])} compact filter={(r) => r.ref === ref} initial={initial} formProps={notificationFormProps(data)} />}
      {tab === 'plazos' && <EntityList def={ENTITIES.deadlines} columns={without(deadlineCols(extra), ['Cliente', 'Expediente'])} compact filter={(r) => r.ref === ref} initial={initial} formProps={deadlineFormProps(data)} />}
      {tab === 'audiencias' && <EntityList def={ENTITIES.events} columns={without(eventCols, ['Cliente', 'Expediente'])} compact filter={(r) => r.ref === ref} initial={initial} sort={(a, b) => String(b.date).localeCompare(String(a.date))} />}
      {tab === 'documentos' && <EntityList def={ENTITIES.documents} columns={without(documentCols, ['Expediente', 'Cliente'])} compact filter={(r) => r.ref === ref} initial={initial} />}
      {tab === 'honorarios' && (
        <div className="stack">
          <h3>Honorarios</h3>
          <EntityList def={ENTITIES.fees} columns={without(feeCols, ['Cliente'])} compact filter={(r) => r.ref === ref} initial={{ ...initial, currency: data.settings.currency }} formProps={feeFormProps()} />
          <h3>Pagos recibidos</h3>
          <EntityList def={ENTITIES.payments} columns={without(paymentCols, ['Cliente'])} compact formProps={{ validate: paymentValidate }} filter={(r) => feeIds.has(String(r.feeId))} />
          <h3>Gastos del caso</h3>
          <EntityList def={ENTITIES.expenses} columns={without(expenseCols, ['Expediente', 'Cliente'])} compact filter={(r) => r.ref === ref} initial={{ ...initial, currency: data.settings.currency }} />
        </div>
      )}
      {tab === 'tareas' && <EntityList def={ENTITIES.tasks} columns={without(taskCols, ['Cliente', 'Expediente / asunto'])} compact filter={(r) => r.ref === ref} initial={initial} />}

      {editing && <RecordForm def={def} record={rec} onClose={() => setEditing(false)} />}
      {deleting && (
        <Confirm
          title={`Eliminar ${def.singular}`}
          message={<>¿Eliminar <b>{title}</b>? Las actuaciones, plazos y documentos vinculados se conservan, pero quedarán sin expediente.</>}
          onConfirm={() => {
            store.remove(def.collection, rec.id);
            nav(def.path);
          }}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  );
}

export type { BaseRecord };
