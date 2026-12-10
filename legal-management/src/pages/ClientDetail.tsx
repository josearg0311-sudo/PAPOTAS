// Ficha del cliente: el centro de trabajo. Todo lo del cliente se ve y se registra desde aquí.
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  ArrowLeft, Bell, Briefcase, CalendarDays, FileText, Hourglass, Landmark, ListChecks, Mail, MessageCircle, Pencil, Phone, Plus, Printer,
  Receipt, Scale, ScrollText, Trash2, Wallet, AlertTriangle, NotebookPen,
} from 'lucide-react';
import type { BaseRecord } from '../../shared/model.ts';
import { ACTIVE_CASE, ACTIVE_PROC, ENTITIES, type EntityDef, feeBalance, findById, refLabel, refUrl } from '../lib/entities.ts';
import { liveOf, store, useCurrentUser, useData } from '../lib/store.ts';
import { fmtDate, parseISODate, monthName, today } from '../lib/dates.ts';
import { deadlineState, dueOf } from '../lib/deadlines.ts';
import { money } from '../lib/format.ts';
import { can } from '../lib/auth.ts';
import { EntityList } from '../components/EntityList.tsx';
import { RecordForm, type RecordFormProps } from '../components/RecordForm.tsx';
import { Confirm, Empty, Modal, StatusBadge, Tabs } from '../components/ui.tsx';
import {
  actionCols, caseCols, deadlineCols, deadlineFormProps, documentCols, eventCols, expenseCols, feeCols, matterCols, notificationCols,
  notificationFormProps, paymentCols, paymentValidate, procedureCols, taskCols, without, feeFormProps, noteCols,
} from '../components/modules.tsx';
import { DoneCheck, WhatsAppButton, eventMessage, paymentMessage } from '../components/Quick.tsx';
import type { CollectionName } from '../../shared/model.ts';

type TabId = 'resumen' | 'bitacora' | 'casos' | 'plazos' | 'agenda' | 'notificaciones' | 'actuaciones' | 'cuenta' | 'documentos' | 'tareas' | 'ficha';

interface QuickItem { key: string; label: string; hint: string; icon: React.ReactNode; def: EntityDef; perm?: 'finance'; props?: Partial<RecordFormProps>; init?: Record<string, unknown> }

export function ClientDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const data = useData();
  const user = useCurrentUser();
  const c = findById(data, 'clients', id);
  const [tab, setTab] = useState<TabId>('resumen');
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [menu, setMenu] = useState(false);
  const [adding, setAdding] = useState<QuickItem | null>(null);
  const extra = data.settings.extraHolidays;
  const t = today();

  const files = useMemo(() => {
    if (!c) return new Set<string>();
    return new Set([
      ...liveOf(data, 'cases').filter((r) => r.clientId === c.id).map((r) => `case:${r.id}`),
      ...liveOf(data, 'procedures').filter((r) => r.clientId === c.id).map((r) => `procedure:${r.id}`),
      ...liveOf(data, 'matters').filter((r) => r.clientId === c.id).map((r) => `matter:${r.id}`),
    ]);
  }, [data, c]);

  if (!c) return <div className="card"><Empty title="Cliente no encontrado" action={<Link to="/clientes" className="btn">Volver</Link>} /></div>;

  const related = (r: BaseRecord) => r.clientId === c.id || files.has(String(r.ref));
  const fin = can(user, 'finance');
  const cur = data.settings.currency;
  const initial = { clientId: c.id };

  const matters = liveOf(data, 'matters').filter((r) => r.clientId === c.id);
  const cases = liveOf(data, 'cases').filter((r) => r.clientId === c.id);
  const procs = liveOf(data, 'procedures').filter((r) => r.clientId === c.id);
  const deadlines = liveOf(data, 'deadlines').filter(related);
  const events = liveOf(data, 'events').filter(related);
  const notifs = liveOf(data, 'notifications').filter(related);
  const actions = liveOf(data, 'actions').filter(related);
  const docs = liveOf(data, 'documents').filter(related);
  const tasks = liveOf(data, 'tasks').filter(related);
  const notes = liveOf(data, 'notes').filter((n) => n.clientId === c.id).sort((a, b) => `${b.date}${b.createdAt}`.localeCompare(`${a.date}${a.createdAt}`));
  const fees = liveOf(data, 'fees').filter((f) => f.clientId === c.id);
  const feeIds = new Set(fees.map((f) => f.id));
  const expenses = liveOf(data, 'expenses').filter(related);
  const tot = fees.reduce((a, f) => {
    const b = feeBalance(data, f);
    return { amount: a.amount + b.amount, paid: a.paid + b.paid, balance: a.balance + b.balance };
  }, { amount: 0, paid: 0, balance: 0 });
  const pendingFees = fees
    .map((f) => ({ f, b: feeBalance(data, f) }))
    .filter((x) => x.b.balance > 0)
    .sort((a, b) => String(a.f.dueAt || '9999').localeCompare(String(b.f.dueAt || '9999')));
  const pendingExp = expenses.filter((e) => e.reimbursable && !e.reimbursed).reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const activeFiles = cases.filter((x) => ACTIVE_CASE.has(String(x.status))).length + procs.filter((x) => ACTIVE_PROC.has(String(x.status))).length;
  const pendingDl = deadlines.filter((d) => d.status === 'Pendiente');
  const overdue = pendingDl.filter((d) => deadlineState(d, extra).overdue);
  const phone = String(c.phone ?? '').replace(/\D/g, '');

  // ---- «Lo que viene»: plazos, audiencias, cobros y tareas del cliente en una sola línea de tiempo ----
  type Item = { date: string; kind: string; title: string; sub: string; icon: React.ReactNode; tone: string; url?: string | null; done?: { name: CollectionName; rec: BaseRecord }; wa?: string };
  const upcoming: Item[] = [
    ...pendingDl.map((d) => {
      const s = deadlineState(d, extra);
      return { date: dueOf(d, extra), kind: 'Plazo', title: String(d.title), sub: `${refLabel(data, d.ref)} · ${s.label}`, icon: <Hourglass size={16} />, tone: s.tone || 'info', url: refUrl(d.ref), done: { name: 'deadlines' as CollectionName, rec: d } };
    }),
    ...events.filter((e) => String(e.date) >= t && e.status !== 'Cancelada' && e.status !== 'Realizada').map((e) => ({
      date: String(e.date), kind: String(e.kind), title: String(e.title), sub: `${e.startTime ?? ''} ${e.location ? '· ' + e.location : ''}`.trim(), icon: <CalendarDays size={16} />, tone: 'info', url: refUrl(e.ref),
      done: String(e.date) <= t ? { name: 'events' as CollectionName, rec: e } : undefined, wa: eventMessage(data, c, e),
    })),
    ...(fin
      ? fees.filter((f) => feeBalance(data, f).balance > 0 && f.dueAt).map((f) => ({
          date: String(f.dueAt), kind: 'Cobro', title: String(f.concept), sub: `Saldo ${money(feeBalance(data, f).balance, String(f.currency))}`, icon: <Wallet size={16} />, tone: String(f.dueAt) < t ? 'danger' : 'gold', url: null,
          wa: paymentMessage(data, c, f, feeBalance(data, f).balance),
        }))
      : []),
    ...tasks.filter((x) => x.status !== 'Completada' && x.dueDate).map((x) => ({
      date: String(x.dueDate), kind: 'Tarea', title: String(x.title), sub: String(findById(data, 'team', x.responsibleId)?.name ?? 'Sin responsable'), icon: <ListChecks size={16} />, tone: String(x.dueDate) < t ? 'danger' : '', url: null,
      done: { name: 'tasks' as CollectionName, rec: x },
    })),
    ...notes.filter((n) => n.followUp && !n.followUpDone).map((n) => ({
      date: String(n.followUp), kind: 'Seguimiento', title: String(n.title), sub: `${String(n.kind ?? 'Nota')} del ${fmtDate(String(n.date))}`, icon: <NotebookPen size={16} />, tone: String(n.followUp) < t ? 'danger' : 'gold', url: null,
      done: { name: 'notes' as CollectionName, rec: n },
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const quick = ([
    { key: 'case', label: 'Expediente judicial', hint: 'Proceso ante el Poder Judicial', icon: <Scale size={18} />, def: ENTITIES.cases },
    { key: 'proc', label: 'Procedimiento administrativo', hint: 'SUNAT, INDECOPI, municipalidad…', icon: <Landmark size={18} />, def: ENTITIES.procedures },
    { key: 'matter', label: 'Asunto / encargo', hint: 'Consultoría, contrato, gestión', icon: <Briefcase size={18} />, def: ENTITIES.matters },
    { key: 'notif', label: 'Notificación', hint: 'Y genera su plazo de una vez', icon: <Bell size={18} />, def: ENTITIES.notifications, props: notificationFormProps(data) },
    { key: 'dl', label: 'Plazo', hint: 'Cálculo automático en días hábiles', icon: <Hourglass size={18} />, def: ENTITIES.deadlines, props: deadlineFormProps(data) },
    { key: 'ev', label: 'Audiencia o cita', hint: 'Va al calendario', icon: <CalendarDays size={18} />, def: ENTITIES.events },
    { key: 'act', label: 'Actuación / resolución', hint: 'Escritos, resoluciones, diligencias', icon: <ScrollText size={18} />, def: ENTITIES.actions },
    { key: 'note', label: 'Nota / llamada', hint: 'Lo conversado y acordado', icon: <NotebookPen size={18} />, def: ENTITIES.notes },
    { key: 'fee', label: 'Honorario', hint: 'Pago único, cuotas o iguala', icon: <Receipt size={18} />, def: ENTITIES.fees, perm: 'finance', props: feeFormProps() },
    { key: 'pay', label: 'Pago recibido', hint: 'Abono a un honorario', icon: <Wallet size={18} />, def: ENTITIES.payments, perm: 'finance', props: { validate: paymentValidate } },
    { key: 'exp', label: 'Gasto del caso', hint: 'Tasas, cédulas, copias', icon: <Receipt size={18} />, def: ENTITIES.expenses, perm: 'finance' },
    { key: 'task', label: 'Tarea', hint: 'Para alguien del equipo', icon: <ListChecks size={18} />, def: ENTITIES.tasks },
    { key: 'doc', label: 'Documento', hint: 'Registro del escrito', icon: <FileText size={18} />, def: ENTITIES.documents },
  ] as QuickItem[]).filter((q) => !q.perm || can(user, q.perm));

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: 'resumen', label: 'Resumen' },
    { id: 'bitacora', label: 'Bitácora', count: notes.length },
    { id: 'casos', label: 'Casos', count: matters.length + cases.length + procs.length },
    { id: 'plazos', label: 'Plazos', count: pendingDl.length },
    { id: 'agenda', label: 'Agenda', count: events.length },
    { id: 'notificaciones', label: 'Notificaciones', count: notifs.length },
    { id: 'actuaciones', label: 'Actuaciones', count: actions.length },
    ...(fin ? [{ id: 'cuenta' as TabId, label: 'Pagos y cuenta' }] : []),
    { id: 'tareas', label: 'Tareas', count: tasks.filter((x) => x.status !== 'Completada').length },
    { id: 'documentos', label: 'Documentos', count: docs.length },
    { id: 'ficha', label: 'Datos del cliente' },
  ];

  const fileCard = (r: BaseRecord, kind: 'case' | 'procedure' | 'matter') => {
    const ref = `${kind}:${r.id}`;
    const next = deadlines.filter((d) => d.ref === ref && d.status === 'Pendiente').sort((a, b) => dueOf(a, extra).localeCompare(dueOf(b, extra)))[0];
    const ev = events.filter((e) => e.ref === ref && String(e.date) >= t && e.status === 'Programada').sort((a, b) => String(a.date).localeCompare(String(b.date)))[0];
    const url = kind === 'case' ? `/expedientes/${r.id}` : kind === 'procedure' ? `/procedimientos/${r.id}` : `/asuntos/${r.id}`;
    return (
      <div key={r.id} className="card file-card" onClick={() => nav(url)}>
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap', alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            <div className="small" style={{ color: 'var(--gold)', fontWeight: 700, letterSpacing: '.04em' }}>
              {kind === 'case' ? 'EXPEDIENTE JUDICIAL' : kind === 'procedure' ? `PROCEDIMIENTO · ${String(r.entity ?? '')}` : `ASUNTO · ${String(r.kind ?? '')}`}
            </div>
            <div className={kind === 'matter' ? 'title' : 'title mono'}>{String(kind === 'matter' ? r.title : r.number)}</div>
            <div className="small muted">{String(kind === 'case' ? r.court ?? '' : kind === 'procedure' ? r.procedureType ?? '' : r.area ?? '')}{r.counterparty ? ` · vs. ${r.counterparty}` : ''}</div>
          </div>
          <StatusBadge value={r.status} />
        </div>
        <div className="file-facts">
          <span><Hourglass size={13} /> {next ? `${fmtDate(dueOf(next, extra))} · ${String(next.title)}` : 'Sin plazos pendientes'}</span>
          <span><CalendarDays size={13} /> {ev ? `${fmtDate(String(ev.date))} · ${String(ev.title)}` : 'Sin audiencias programadas'}</span>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="row no-print" style={{ marginBottom: 12 }}>
        <button className="btn ghost sm" onClick={() => nav('/clientes')}><ArrowLeft size={15} /> Clientes</button>
      </div>
      <div className="detail-hero">
        <div className="eyebrow">{String(c.kind ?? 'Cliente')} · {String(c.docType ?? 'Doc.')} {String(c.docNumber || '—')}</div>
        <h1 style={{ paddingRight: 120 }}>{String(c.name)}</h1>
        <div className="facts">
          {c.contactPerson ? <span>Contacto: <b>{String(c.contactPerson)}</b></span> : null}
          <span>Teléfono: <b>{String(c.phone || '—')}</b></span>
          <span>Correo: <b>{String(c.email || '—')}</b></span>
          <span>Estado: <StatusBadge value={c.status} /></span>
        </div>
        <div className="hero-stats">
          <div><b>{activeFiles}</b><span>casos activos</span></div>
          <div><b style={{ color: overdue.length ? '#ffb4b4' : undefined }}>{pendingDl.length}</b><span>plazos pendientes{overdue.length ? ` · ${overdue.length} vencido${overdue.length === 1 ? '' : 's'}` : ''}</span></div>
          <div><b>{events.filter((e) => String(e.date) >= t && e.status === 'Programada').length}</b><span>audiencias y citas</span></div>
          {fin && <div><b>{money(tot.balance, cur)}</b><span>saldo por cobrar</span></div>}
        </div>
        <div className="actions no-print">
          {phone && <a className="btn sm icon" title="WhatsApp" href={`https://wa.me/${phone.length === 9 ? '51' + phone : phone}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={15} /></a>}
          {phone && <a className="btn sm icon" title={`Llamar al ${c.phone}`} href={`tel:${phone}`}><Phone size={15} /></a>}
          {c.email ? <a className="btn sm icon" title={String(c.email)} href={`mailto:${c.email}`}><Mail size={15} /></a> : null}
          <button className="btn sm" onClick={() => setEditing(true)}><Pencil size={15} /> Editar</button>
          {can(user, 'delete') && <button className="btn sm icon" title="Eliminar" onClick={() => setDeleting(true)}><Trash2 size={15} /></button>}
        </div>
      </div>

      <div className="row no-print" style={{ marginBottom: 14 }}>
        <button className="btn gold" onClick={() => setMenu(true)} data-testid="client-add"><Plus size={16} /> Registrar para este cliente</button>
        <button className="btn" onClick={() => setAdding(quick.find((q) => q.key === 'note')!)}><NotebookPen size={16} /> Nota</button>
        <button className="btn" onClick={() => setAdding(quick.find((q) => q.key === 'notif')!)}><Bell size={16} /> Notificación</button>
        <button className="btn" onClick={() => setAdding(quick.find((q) => q.key === 'dl')!)}><Hourglass size={16} /> Plazo</button>
        <button className="btn" onClick={() => setAdding(quick.find((q) => q.key === 'ev')!)}><CalendarDays size={16} /> Audiencia</button>
        {fin && <button className="btn" onClick={() => setAdding(quick.find((q) => q.key === 'pay')!)}><Wallet size={16} /> Pago</button>}
      </div>

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === 'resumen' && (
        <div className="grid cols-3">
          <div className="card span-2">
            <div className="card-head"><h3>Lo que viene</h3><span className="small muted">Plazos, audiencias, cobros y tareas</span></div>
            {upcoming.length === 0 ? (
              <div className="card-body muted">Nada pendiente para este cliente. Usa «Registrar para este cliente» para agregar plazos, audiencias o cobros.</div>
            ) : (
              <ul className="list upcoming">
                {upcoming.slice(0, 12).map((x, i) => {
                  const d = parseISODate(x.date);
                  return (
                    <li key={x.kind + i + x.title} className={x.url ? 'click' : ''} onClick={() => x.url && nav(x.url)}>
                      <div className={`date-chip ${x.date < t ? 'late' : ''}`}><div className="d">{d.getDate()}</div><div className="m">{monthName(d.getMonth()).slice(0, 3)}</div></div>
                      <span style={{ color: 'var(--navy-3)' }}>{x.icon}</span>
                      <div className="grow">
                        <div className="title">{x.title}</div>
                        <div className="meta">{x.sub}</div>
                      </div>
                      <span className={`badge ${x.tone}`}>{x.date < t ? `${x.kind} · vencido` : x.kind}</span>
                      {x.wa && <WhatsAppButton phone={c.phone} text={x.wa} />}
                      {x.done && <DoneCheck name={x.done.name} rec={x.done.rec} />}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="stack">
            {overdue.length > 0 && (
              <div className="callout danger"><AlertTriangle size={18} /><div><b>{overdue.length} plazo{overdue.length === 1 ? '' : 's'} vencido{overdue.length === 1 ? '' : 's'}</b> sin marcar como cumplido.</div></div>
            )}
            {notifs.filter((n) => n.status === 'Pendiente de revisión').length > 0 && (
              <div className="callout warn"><Bell size={18} /><div><b>{notifs.filter((n) => n.status === 'Pendiente de revisión').length} notificación(es)</b> por revisar.</div></div>
            )}
            <div className="card">
              <div className="card-head"><h3>Última comunicación</h3><button className="btn ghost sm" onClick={() => setTab('bitacora')}>Bitácora</button></div>
              {notes.length === 0 ? (
                <div className="card-body small muted">Sin notas aún. Registra llamadas, reuniones y acuerdos con «Nota».</div>
              ) : (
                <div className="card-body">
                  <ul className="timeline">
                    {notes.slice(0, 3).map((n) => (
                      <li key={n.id}>
                        <div className="small muted">{fmtDate(String(n.date))} · {String(n.kind ?? 'Nota')}</div>
                        <div style={{ fontWeight: 600 }}>{String(n.title)}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            {fin && (
              <div className="card">
                <div className="card-head"><h3>Cuenta del cliente</h3><button className="btn ghost sm" onClick={() => setTab('cuenta')}>Ver</button></div>
                <div className="card-body">
                  <dl className="kv" style={{ gridTemplateColumns: '1fr auto' }}>
                    <dt>Honorarios</dt><dd className="num">{money(tot.amount, cur)}</dd>
                    <dt>Pagado</dt><dd className="num" style={{ color: 'var(--ok)' }}>{money(tot.paid, cur)}</dd>
                    <dt>Saldo</dt><dd className="num"><b>{money(tot.balance, cur)}</b></dd>
                    <dt>Gastos por reembolsar</dt><dd className="num">{money(pendingExp, cur)}</dd>
                  </dl>
                  {tot.amount > 0 && <div className="progress" style={{ marginTop: 12 }}><div style={{ width: `${Math.min(100, (tot.paid / tot.amount) * 100)}%` }} /></div>}
                </div>
              </div>
            )}
            <div className="card">
              <div className="card-head"><h3>Últimas actuaciones</h3></div>
              {actions.length === 0 ? <div className="card-body small muted">Sin actuaciones registradas.</div> : (
                <div className="card-body">
                  <ul className="timeline">
                    {[...actions].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5).map((a) => (
                      <li key={a.id} className={a.kind === 'Resolución' ? 'res' : ''}>
                        <div className="small muted">{fmtDate(String(a.date))} · <span className="mono">{refLabel(data, a.ref)}</span></div>
                        <div style={{ fontWeight: 600 }}>{String(a.title)}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
          <div className="span-2" style={{ gridColumn: '1 / -1' }}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
              <h3>Casos del cliente</h3>
              <button className="btn sm" onClick={() => setMenu(true)}><Plus size={15} /> Nuevo caso</button>
            </div>
            {cases.length + procs.length + matters.length === 0 ? (
              <div className="card"><Empty title="Este cliente aún no tiene casos" text="Registra su expediente judicial, procedimiento administrativo o encargo." /></div>
            ) : (
              <div className="grid cols-3">
                {cases.map((r) => fileCard(r, 'case'))}
                {procs.map((r) => fileCard(r, 'procedure'))}
                {matters.filter((m) => ![...cases, ...procs].some((f) => f.matterId === m.id)).map((r) => fileCard(r, 'matter'))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'casos' && (
        <div className="stack">
          <h3>Expedientes judiciales</h3>
          <EntityList def={ENTITIES.cases} columns={without(caseCols, ['Cliente'])} compact filter={(r) => r.clientId === c.id} initial={initial} onOpen={(r) => nav(`/expedientes/${r.id}`)} />
          <h3>Procedimientos administrativos</h3>
          <EntityList def={ENTITIES.procedures} columns={without(procedureCols, ['Cliente'])} compact filter={(r) => r.clientId === c.id} initial={initial} onOpen={(r) => nav(`/procedimientos/${r.id}`)} />
          <h3>Asuntos y encargos</h3>
          <EntityList def={ENTITIES.matters} columns={without(matterCols, ['Cliente'])} compact filter={(r) => r.clientId === c.id} initial={initial} onOpen={(r) => nav(`/asuntos/${r.id}`)} />
        </div>
      )}
      {tab === 'bitacora' && (
        <EntityList
          def={ENTITIES.notes}
          columns={noteCols}
          compact
          filter={(r) => r.clientId === c.id}
          initial={initial}
          sort={(a, b) => `${b.date}${b.createdAt}`.localeCompare(`${a.date}${a.createdAt}`)}
          emptyText="Aún no hay notas. Registra aquí cada llamada, reunión o acuerdo con el cliente."
        />
      )}
      {tab === 'plazos' && <EntityList def={ENTITIES.deadlines} columns={without(deadlineCols(extra), ['Cliente'])} compact filter={related} initial={initial} formProps={deadlineFormProps(data)} sort={(a, b) => dueOf(a, extra).localeCompare(dueOf(b, extra))} />}
      {tab === 'agenda' && <EntityList def={ENTITIES.events} columns={without(eventCols, ['Cliente'])} compact filter={related} initial={initial} sort={(a, b) => `${b.date}${b.startTime}`.localeCompare(`${a.date}${a.startTime}`)} />}
      {tab === 'notificaciones' && <EntityList def={ENTITIES.notifications} columns={without(notificationCols, ['Cliente'])} compact filter={related} initial={initial} formProps={notificationFormProps(data)} sort={(a, b) => String(b.notifiedAt).localeCompare(String(a.notifiedAt))} />}
      {tab === 'actuaciones' && <EntityList def={ENTITIES.actions} columns={without(actionCols, ['Cliente'])} compact filter={related} initial={initial} sort={(a, b) => String(b.date).localeCompare(String(a.date))} />}
      {tab === 'tareas' && <EntityList def={ENTITIES.tasks} columns={without(taskCols, ['Cliente'])} compact filter={related} initial={initial} />}
      {tab === 'documentos' && <EntityList def={ENTITIES.documents} columns={without(documentCols, ['Cliente'])} compact filter={related} initial={initial} />}
      {tab === 'ficha' && (
        <div className="card">
          <div className="card-head"><h3>Datos del cliente</h3><button className="btn sm" onClick={() => setEditing(true)}><Pencil size={15} /> Editar</button></div>
          <div className="card-body">
            <dl className="kv">
              {ENTITIES.clients.fields.filter((f) => !f.show || f.show(c)).map((f) => (
                <div key={f.key} style={{ display: 'contents' }}>
                  <dt>{f.label}</dt>
                  <dd style={{ whiteSpace: 'pre-wrap' }}>{f.key === 'status' ? <StatusBadge value={c.status} /> : String(c[f.key] || '—')}</dd>
                </div>
              ))}
              <dt>Cliente desde</dt>
              <dd>{fmtDate(String(c.createdAt))}</dd>
            </dl>
          </div>
        </div>
      )}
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
                <div className="small muted" style={{ textAlign: 'right' }}>Al {fmtDate(t, { long: true })}<br />{String(c.name)} · {String(c.docType ?? '')} {String(c.docNumber ?? '')}</div>
              </div>
              <div className="grid cols-4 keep-2" style={{ marginTop: 16 }}>
                <div><div className="small muted">Honorarios</div><b>{money(tot.amount, cur)}</b></div>
                <div><div className="small muted">Pagado</div><b style={{ color: 'var(--ok)' }}>{money(tot.paid, cur)}</b></div>
                <div><div className="small muted">Saldo</div><b>{money(tot.balance, cur)}</b></div>
                <div><div className="small muted">Gastos por reembolsar</div><b>{money(pendingExp, cur)}</b></div>
              </div>
            </div>
          </div>
          {pendingFees.length > 0 && (
            <div className="card no-print">
              <div className="card-head"><h3>Cobranza pendiente</h3><span className="small muted">Ordenado por vencimiento</span></div>
              <ul className="list">
                {pendingFees.map(({ f, b }) => (
                  <li key={f.id}>
                    <Wallet size={17} color={f.dueAt && String(f.dueAt) < t ? 'var(--danger)' : 'var(--gold)'} />
                    <div className="grow">
                      <div className="title">{String(f.concept)}</div>
                      <div className="meta">
                        Saldo <b>{money(b.balance, String(f.currency))}</b>
                        {f.dueAt ? ` · ${String(f.dueAt) < t ? 'venció' : 'vence'} el ${fmtDate(String(f.dueAt))}` : ' · sin fecha de vencimiento'}
                      </div>
                    </div>
                    <WhatsAppButton phone={c.phone} text={paymentMessage(data, c, f, b.balance)} label="Recordar" />
                    <button className="btn sm" onClick={() => setAdding({ ...quick.find((q) => q.key === 'pay')!, init: { feeId: f.id, amount: b.balance } })}>
                      <Wallet size={14} /> Pago
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <h3>Honorarios pactados</h3>
          <EntityList def={ENTITIES.fees} columns={without(feeCols, ['Cliente'])} compact filter={(r) => r.clientId === c.id} initial={{ ...initial, currency: cur }} formProps={feeFormProps()} sort={(a, b) => String(a.dueAt || a.issuedAt).localeCompare(String(b.dueAt || b.issuedAt))} />
          <h3>Pagos recibidos</h3>
          <EntityList def={ENTITIES.payments} columns={without(paymentCols, ['Cliente'])} compact filter={(r) => feeIds.has(String(r.feeId)) || r.clientId === c.id} initial={initial} formProps={{ validate: paymentValidate }} sort={(a, b) => String(b.date).localeCompare(String(a.date))} />
          <h3>Gastos del caso</h3>
          <EntityList def={ENTITIES.expenses} columns={without(expenseCols, ['Cliente'])} compact filter={related} initial={{ ...initial, currency: cur }} />
        </div>
      )}

      {menu && (
        <Modal title={`Registrar para ${String(c.name)}`} onClose={() => setMenu(false)}>
          <div className="quick-grid">
            {quick.map((q) => (
              <button key={q.key} className="choice" onClick={() => { setMenu(false); setAdding(q); }}>
                <span className="ico">{q.icon}</span>
                <span><b>{q.label}</b><span>{q.hint}</span></span>
              </button>
            ))}
          </div>
        </Modal>
      )}
      {adding && (
        <RecordForm
          def={adding.def}
          initial={{ ...initial, ...(adding.def.collection === 'fees' || adding.def.collection === 'expenses' ? { currency: cur } : {}), ...adding.init }}
          onClose={() => setAdding(null)}
          {...adding.props}
          onSaved={(r) => {
            if (adding.def.collection === 'cases') nav(`/expedientes/${r.id}`);
            if (adding.def.collection === 'procedures') nav(`/procedimientos/${r.id}`);
          }}
        />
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
