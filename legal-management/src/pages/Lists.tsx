import type { BaseRecord } from '../../shared/model.ts';
// Páginas de listado de los módulos.
import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useNavigate } from 'react-router';
import { ENTITIES, ACTIVE_CASE, ACTIVE_PROC } from '../lib/entities.ts';
import { liveOf, useCurrentUser, useData } from '../lib/store.ts';
import { feeBalance } from '../lib/entities.ts';
import { today, fmtDate } from '../lib/dates.ts';
import { money, normalize } from '../lib/format.ts';
import { can } from '../lib/auth.ts';
import { RecordForm } from '../components/RecordForm.tsx';
import { deadlineState, dueOf } from '../lib/deadlines.ts';
import { EntityList } from '../components/EntityList.tsx';
import { Avatar, Empty, PageHead, Seg } from '../components/ui.tsx';
import {
  actionCols, caseCols, deadlineCols, deadlineFormProps, documentCols, matterCols, notificationCols, notificationFormProps, procedureCols,
} from '../components/modules.tsx';

export function ClientsPage() {
  const nav = useNavigate();
  const data = useData();
  const user = useCurrentUser();
  const extra = data.settings.extraHolidays;
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('Activo');
  const [adding, setAdding] = useState(false);
  const t = today();
  const fin = can(user, 'finance');
  const clients = liveOf(data, 'clients');

  const rows = useMemo(() => {
    const nq = normalize(q);
    return clients
      .filter((c) => !status || c.status === status)
      .filter((c) => !nq || normalize(`${c.name} ${c.docNumber ?? ''} ${c.contactPerson ?? ''} ${c.email ?? ''} ${c.phone ?? ''}`).includes(nq))
      .map((c) => {
        const files = new Set<string>();
        let active = 0;
        for (const k of liveOf(data, 'cases')) if (k.clientId === c.id) { files.add(`case:${k.id}`); if (ACTIVE_CASE.has(String(k.status))) active++; }
        for (const k of liveOf(data, 'procedures')) if (k.clientId === c.id) { files.add(`procedure:${k.id}`); if (ACTIVE_PROC.has(String(k.status))) active++; }
        for (const k of liveOf(data, 'matters')) if (k.clientId === c.id) files.add(`matter:${k.id}`);
        const mine = (r: BaseRecord) => r.clientId === c.id || files.has(String(r.ref));
        const dls = liveOf(data, 'deadlines').filter((d) => d.status === 'Pendiente' && mine(d)).sort((a, b) => dueOf(a, extra).localeCompare(dueOf(b, extra)));
        const ev = liveOf(data, 'events').filter((e) => mine(e) && String(e.date) >= t && e.status === 'Programada').sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))[0];
        const balance = liveOf(data, 'fees').filter((f) => f.clientId === c.id && (f.currency ?? 'PEN') === data.settings.currency).reduce((s, f) => s + feeBalance(data, f).balance, 0);
        return { c, active, files: files.size, next: dls[0], overdue: dls.filter((d) => deadlineState(d, extra).overdue).length, ev, balance };
      })
      .sort((a, b) => (a.next ? dueOf(a.next, extra) : '9999').localeCompare(b.next ? dueOf(b.next, extra) : '9999') || String(a.c.name).localeCompare(String(b.c.name)));
  }, [clients, status, q, data, extra, t]);

  return (
    <>
      <PageHead
        eyebrow="Cartera"
        title="Clientes"
        subtitle="Todo parte del cliente: entra a su ficha para ver y registrar sus casos, plazos, audiencias y pagos."
        actions={<button className="btn primary" onClick={() => setAdding(true)}><Plus size={16} /> Nuevo cliente</button>}
      />
      <div className="card">
        <div className="toolbar">
          <div className="search"><Search size={16} /><input placeholder="Buscar por nombre, DNI/RUC, contacto…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Seg options={[{ id: 'Activo', label: 'Activos' }, { id: 'Prospecto', label: 'Prospectos' }, { id: 'Inactivo', label: 'Inactivos' }, { id: '', label: 'Todos' }]} value={status} onChange={setStatus} />
        </div>
        {rows.length === 0 ? (
          <Empty title={clients.length ? 'Sin resultados' : 'Aún no hay clientes'} text={clients.length ? 'Prueba con otra búsqueda o filtro.' : 'Registra a tu primer cliente: desde su ficha agregarás sus casos, plazos y pagos.'} action={!clients.length && <button className="btn primary" onClick={() => setAdding(true)}><Plus size={16} /> Nuevo cliente</button>} />
        ) : (
          <div>
            <div className="client-row head"><span>Cliente</span><span>Casos activos</span><span>Próximo plazo</span><span>Próxima audiencia / cita</span><span className="num">{fin ? 'Saldo por cobrar' : ''}</span></div>
            {rows.map(({ c, active, files, next, overdue, ev, balance }) => {
              const st = next ? deadlineState(next, extra) : null;
              return (
                <div key={c.id} className="client-row" onClick={() => nav(`/clientes/${c.id}`)}>
                  <div className="row" style={{ flexWrap: 'nowrap', gap: 12 }}>
                    <Avatar name={String(c.name)} color={c.kind === 'Persona jurídica' ? '#2a4762' : '#86683a'} />
                    <div style={{ minWidth: 0 }}>
                      <div className="primary-cell" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(c.name)}</div>
                      <div className="sub">{String(c.docType ?? '')} {String(c.docNumber ?? '')}{c.phone ? ` · ${c.phone}` : ''}</div>
                    </div>
                  </div>
                  <div><span className="k">Casos activos</span><b>{active}</b> <span className="muted small">de {files}</span></div>
                  <div>
                    <span className="k">Próximo plazo</span>
                    {next ? (
                      <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                        <span className="semaforo" style={{ background: st!.color }} />
                        <div style={{ minWidth: 0 }}>
                          <div className="small" style={{ fontWeight: 600 }}>{fmtDate(dueOf(next, extra))}</div>
                          <div className="sub" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{overdue ? `${overdue} vencido${overdue === 1 ? '' : 's'}` : String(next.title)}</div>
                        </div>
                      </div>
                    ) : <span className="muted small">—</span>}
                  </div>
                  <div>
                    <span className="k">Próxima audiencia</span>
                    {ev ? <div><div className="small" style={{ fontWeight: 600 }}>{fmtDate(String(ev.date))} {String(ev.startTime ?? '')}</div><div className="sub" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(ev.title)}</div></div> : <span className="muted small">—</span>}
                  </div>
                  <div className="num"><span className="k" style={{ textAlign: 'left' }}>{fin ? 'Saldo' : ''}</span>{fin ? (balance > 0 ? <b>{money(balance, data.settings.currency)}</b> : <span className="muted small">Al día</span>) : null}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {adding && <RecordForm def={ENTITIES.clients} onClose={() => setAdding(false)} onSaved={(r) => nav(`/clientes/${r.id}`)} />}
    </>
  );
}

export function MattersPage() {
  const nav = useNavigate();
  return (
    <>
      <PageHead eyebrow="Gestión jurídica" title="Asuntos jurídicos" subtitle="Encargos del cliente que agrupan expedientes, procedimientos, documentos y honorarios." />
      <EntityList def={ENTITIES.matters} columns={matterCols} onOpen={(r) => nav(`/asuntos/${r.id}`)} />
    </>
  );
}

function ActiveFilter({ value, onChange }: { value: 'activos' | 'todos'; onChange: (v: 'activos' | 'todos') => void }) {
  return <Seg options={[{ id: 'activos', label: 'Activos' }, { id: 'todos', label: 'Todos' }]} value={value} onChange={onChange} />;
}

export function CasesPage() {
  const nav = useNavigate();
  const [scope, setScope] = useState<'activos' | 'todos'>('activos');
  return (
    <>
      <PageHead eyebrow="Gestión jurídica" title="Expedientes judiciales" subtitle="Procesos ante el Poder Judicial y el Tribunal Constitucional." />
      <EntityList
        def={ENTITIES.cases}
        columns={caseCols}
        onOpen={(r) => nav(`/expedientes/${r.id}`)}
        filter={scope === 'activos' ? (r) => ACTIVE_CASE.has(String(r.status)) : undefined}
        extraFilters={<ActiveFilter value={scope} onChange={setScope} />}
      />
    </>
  );
}

export function ProceduresPage() {
  const nav = useNavigate();
  const [scope, setScope] = useState<'activos' | 'todos'>('activos');
  return (
    <>
      <PageHead eyebrow="Gestión jurídica" title="Procedimientos administrativos" subtitle="SUNAT, INDECOPI, SUNAFIL, OSCE, municipalidades y demás entidades." />
      <EntityList
        def={ENTITIES.procedures}
        columns={procedureCols}
        onOpen={(r) => nav(`/procedimientos/${r.id}`)}
        filter={scope === 'activos' ? (r) => ACTIVE_PROC.has(String(r.status)) : undefined}
        extraFilters={<ActiveFilter value={scope} onChange={setScope} />}
      />
    </>
  );
}

export function ActionsPage() {
  return (
    <>
      <PageHead eyebrow="Gestión jurídica" title="Actuaciones procesales" subtitle="Escritos, resoluciones, audiencias y diligencias de todos los expedientes." />
      <EntityList def={ENTITIES.actions} columns={actionCols} sort={(a, b) => String(b.date).localeCompare(String(a.date))} />
    </>
  );
}

export function NotificationsPage() {
  const data = useData();
  const pending = liveOf(data, 'notifications').filter((n) => n.status === 'Pendiente de revisión').length;
  return (
    <>
      <PageHead eyebrow="Gestión jurídica" title="Notificaciones" subtitle={pending ? `${pending} pendiente${pending === 1 ? '' : 's'} de revisión` : 'Todas las notificaciones están revisadas.'} />
      <EntityList def={ENTITIES.notifications} columns={notificationCols} formProps={notificationFormProps(data)} sort={(a, b) => String(b.notifiedAt).localeCompare(String(a.notifiedAt))} />
    </>
  );
}

export function DeadlinesPage() {
  const data = useData();
  const extra = data.settings.extraHolidays;
  const [scope, setScope] = useState<'pendientes' | 'todos'>('pendientes');
  return (
    <>
      <PageHead eyebrow="Gestión jurídica" title="Plazos procesales" subtitle="Cómputo automático en días hábiles con feriados nacionales del Perú y días inhábiles configurados." />
      <EntityList
        def={ENTITIES.deadlines}
        columns={deadlineCols(extra)}
        formProps={deadlineFormProps(data)}
        filter={scope === 'pendientes' ? (r) => r.status === 'Pendiente' : undefined}
        sort={(a, b) => dueOf(a, extra).localeCompare(dueOf(b, extra)) || deadlineState(a, extra).left - deadlineState(b, extra).left}
        extraFilters={<Seg options={[{ id: 'pendientes', label: 'Pendientes' }, { id: 'todos', label: 'Todos' }]} value={scope} onChange={setScope} />}
      />
    </>
  );
}

export function DocumentsPage() {
  return (
    <>
      <PageHead eyebrow="Gestión jurídica" title="Documentos" subtitle="Registro documental vinculado a clientes y expedientes, con enlace al archivo en tu nube." />
      <EntityList def={ENTITIES.documents} columns={documentCols} sort={(a, b) => String(b.date).localeCompare(String(a.date))} />
    </>
  );
}
