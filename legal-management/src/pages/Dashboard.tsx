import { Link, useNavigate } from 'react-router';
import { AlertTriangle, Bell, CalendarDays, Hourglass, Scale, Wallet, Landmark, ListChecks, Plus, NotebookPen } from 'lucide-react';
import { liveOf, useCurrentUser, useData } from '../lib/store.ts';
import { ACTIVE_CASE, ACTIVE_PROC, clientOf, feeBalance, findById, refLabel, refUrl } from '../lib/entities.ts';
import { addDays, fmtDate, holidayName, parseISODate, today, monthName } from '../lib/dates.ts';
import { deadlineState, dueOf } from '../lib/deadlines.ts';
import { money } from '../lib/format.ts';
import { can } from '../lib/auth.ts';
import { PageHead, StatusBadge, useNow } from '../components/ui.tsx';
import { DoneCheck } from '../components/Quick.tsx';

function DateChip({ iso }: { iso: string }) {
  const d = parseISODate(iso);
  return (
    <div className="date-chip">
      <div className="d">{d.getDate()}</div>
      <div className="m">{monthName(d.getMonth()).slice(0, 3)}</div>
    </div>
  );
}

export function Dashboard() {
  const data = useData();
  const user = useCurrentUser();
  const nav = useNavigate();
  useNow(60000);
  const t = today();
  const extra = data.settings.extraHolidays;
  const week = addDays(t, 7);

  const activeCases = liveOf(data, 'cases').filter((c) => ACTIVE_CASE.has(String(c.status)));
  const activeProcs = liveOf(data, 'procedures').filter((c) => ACTIVE_PROC.has(String(c.status)));
  const pendingDl = liveOf(data, 'deadlines')
    .filter((d) => d.status === 'Pendiente')
    .map((d) => ({ d, s: deadlineState(d, extra), due: dueOf(d, extra) }))
    .sort((a, b) => a.due.localeCompare(b.due));
  const overdue = pendingDl.filter((x) => x.s.overdue);
  const dueWeek = pendingDl.filter((x) => !x.s.overdue && x.due <= week);
  const upcoming = liveOf(data, 'events')
    .filter((e) => String(e.date) >= t && e.status !== 'Cancelada' && e.status !== 'Realizada')
    .sort((a, b) => `${a.date}${a.startTime ?? ''}`.localeCompare(`${b.date}${b.startTime ?? ''}`));
  const hearingsWeek = upcoming.filter((e) => String(e.date) <= week);
  const notifs = liveOf(data, 'notifications').filter((n) => n.status === 'Pendiente de revisión');
  const myTasks = liveOf(data, 'tasks')
    .filter((x) => x.status !== 'Completada' && (!user || !x.responsibleId || x.responsibleId === user.id))
    .sort((a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')));
  const followUps = liveOf(data, 'notes')
    .filter((n) => n.followUp && !n.followUpDone && String(n.followUp) <= week)
    .sort((a, b) => String(a.followUp).localeCompare(String(b.followUp)));
  const receivable = liveOf(data, 'fees').reduce((s, f) => s + (f.currency === 'USD' ? 0 : feeBalance(data, f).balance), 0);
  const receivableUsd = liveOf(data, 'fees').reduce((s, f) => s + (f.currency === 'USD' ? feeBalance(data, f).balance : 0), 0);
  const month = t.slice(0, 7);
  const collectedMonth = liveOf(data, 'payments')
    .filter((p) => String(p.date).startsWith(month) && findById(data, 'fees', p.feeId)?.currency !== 'USD')
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const fin = can(user, 'finance');
  const hol = holidayName(t, extra);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';

  return (
    <>
      <PageHead
        eyebrow={fmtDate(t, { long: true, weekday: true }) + (hol ? ` · Feriado: ${hol}` : '')}
        title={`${greet}${user ? ', ' + String(user.name).split(' ')[0] : ''}`}
        subtitle={`Resumen de ${data.settings.firmName}`}
        actions={
          <>
            <Link className="btn" to="/notificaciones"><Plus size={16} /> Notificación</Link>
            <Link className="btn primary" to="/clientes"><Scale size={16} /> Clientes</Link>
          </>
        }
      />

      {overdue.length > 0 && (
        <div className="callout danger" style={{ marginBottom: 18 }}>
          <AlertTriangle size={18} />
          <div>
            <b>{overdue.length} plazo{overdue.length === 1 ? '' : 's'} vencido{overdue.length === 1 ? '' : 's'} sin marcar como cumplido.</b>{' '}
            <Link to="/plazos" style={{ color: 'inherit', textDecoration: 'underline' }}>Revisar plazos</Link>
          </div>
        </div>
      )}

      <div className="grid cols-4 keep-2" style={{ marginBottom: 18 }}>
        <Link to="/expedientes" className="card stat">
          <div className="ico navy"><Scale size={20} /></div>
          <div><div className="label">Expedientes activos</div><div className="value">{activeCases.length}</div><div className="hint">+ {activeProcs.length} procedimiento{activeProcs.length === 1 ? "" : "s"}</div></div>
        </Link>
        <Link to="/plazos" className="card stat">
          <div className={`ico ${dueWeek.length + overdue.length ? 'danger' : 'ok'}`}><Hourglass size={20} /></div>
          <div><div className="label">Plazos en 7 días</div><div className="value">{dueWeek.length}</div><div className="hint">{overdue.length} vencido{overdue.length === 1 ? '' : 's'}</div></div>
        </Link>
        <Link to="/calendario" className="card stat">
          <div className="ico"><CalendarDays size={20} /></div>
          <div><div className="label">Audiencias y citas (7 días)</div><div className="value">{hearingsWeek.length}</div><div className="hint">{upcoming.length} programadas</div></div>
        </Link>
        {fin ? (
          <Link to="/finanzas" className="card stat">
            <div className="ico ok"><Wallet size={20} /></div>
            <div><div className="label">Por cobrar</div><div className="value" style={{ fontSize: 21 }}>{money(receivable, 'PEN')}</div><div className="hint">{receivableUsd ? `${money(receivableUsd, 'USD')} · ` : ''}Cobrado este mes {money(collectedMonth, 'PEN')}</div></div>
          </Link>
        ) : (
          <Link to="/notificaciones" className="card stat">
            <div className="ico danger"><Bell size={20} /></div>
            <div><div className="label">Notificaciones por revisar</div><div className="value">{notifs.length}</div></div>
          </Link>
        )}
      </div>

      <div className="grid cols-3">
        <div className="card span-2">
          <div className="card-head">
            <h3>Plazos procesales próximos</h3>
            <Link to="/plazos" className="small">Ver todos</Link>
          </div>
          {pendingDl.length === 0 ? (
            <div className="card-body muted">No hay plazos pendientes. Registra una notificación para generar el siguiente.</div>
          ) : (
            <ul className="list">
              {pendingDl.slice(0, 7).map(({ d, s, due }) => (
                <li key={d.id} className="click" onClick={() => { const c = clientOf(data, d); nav(c ? `/clientes/${c.id}` : refUrl(d.ref) ?? '/plazos'); }}>
                  <DateChip iso={due} />
                  <div className="grow">
                    <div className="title">{String(d.title)}</div>
                    <div className="meta">
                      <b>{String(clientOf(data, d)?.name ?? 'Sin cliente')}</b> · <span className="mono">{refLabel(data, d.ref)}</span> · {String(findById(data, 'team', d.responsibleId)?.name ?? 'Sin responsable')}
                    </div>
                  </div>
                  <span className={`badge ${s.tone}`}>{s.label}</span>
                  <DoneCheck name="deadlines" rec={d} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="card-head">
            <h3>Agenda</h3>
            <Link to="/calendario" className="small">Calendario</Link>
          </div>
          {upcoming.length === 0 ? (
            <div className="card-body muted">Sin audiencias ni citas programadas.</div>
          ) : (
            <ul className="list">
              {upcoming.slice(0, 6).map((e) => (
                <li key={e.id} className="click" onClick={() => { const c = clientOf(data, e); nav(c ? `/clientes/${c.id}` : '/calendario'); }}>
                  <DateChip iso={String(e.date)} />
                  <div className="grow">
                    <div className="title">{String(e.title)}</div>
                    <div className="meta">{String(e.startTime ?? '')} · <b>{String(clientOf(data, e)?.name ?? String(e.kind))}</b>{e.location ? ` · ${e.location}` : ''}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="card-head">
            <h3>Notificaciones por revisar</h3>
            <Link to="/notificaciones" className="small">Ver</Link>
          </div>
          {notifs.length === 0 ? (
            <div className="card-body muted">Todo revisado.</div>
          ) : (
            <ul className="list">
              {notifs.slice(0, 5).map((n) => (
                <li key={n.id} className="click" onClick={() => { const c = clientOf(data, n); nav(c ? `/clientes/${c.id}` : '/notificaciones'); }}>
                  <Bell size={17} color="var(--danger)" />
                  <div className="grow">
                    <div className="title">{String(n.title)}</div>
                    <div className="meta">{fmtDate(String(n.notifiedAt))} · <b>{String(clientOf(data, n)?.name ?? '')}</b> · <span className="mono">{refLabel(data, n.ref)}</span></div>
                  </div>
                  <DoneCheck name="notifications" rec={n} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="card-head">
            <h3>{user ? 'Mis tareas' : 'Tareas pendientes'}</h3>
            <Link to="/tareas" className="small">Tablero</Link>
          </div>
          {myTasks.length === 0 ? (
            <div className="card-body muted">Sin tareas pendientes.</div>
          ) : (
            <ul className="list">
              {myTasks.slice(0, 6).map((x) => (
                <li key={x.id} className="click" onClick={() => nav('/tareas')}>
                  <ListChecks size={17} color="var(--gold)" />
                  <div className="grow">
                    <div className="title">{String(x.title)}</div>
                    <div className="meta">{x.dueDate ? `Vence ${fmtDate(String(x.dueDate))}` : 'Sin fecha'} · {String(x.status)}{clientOf(data, x) ? <> · <b>{String(clientOf(data, x)?.name)}</b></> : null}</div>
                  </div>
                  <StatusBadge value={x.priority} />
                  <DoneCheck name="tasks" rec={x} />
                </li>
              ))}
            </ul>
          )}
        </div>

        {followUps.length > 0 && (
          <div className="card">
            <div className="card-head">
              <h3>Volver a contactar</h3>
              <span className="small muted">Próximos 7 días</span>
            </div>
            <ul className="list">
              {followUps.slice(0, 6).map((n) => (
                <li key={n.id} className="click" onClick={() => nav(`/clientes/${n.clientId}`)}>
                  <NotebookPen size={17} color={String(n.followUp) < t ? 'var(--danger)' : 'var(--gold)'} />
                  <div className="grow">
                    <div className="title">{String(findById(data, 'clients', n.clientId)?.name ?? 'Cliente')}</div>
                    <div className="meta">{String(n.followUp) < t ? 'Atrasado · ' : ''}{fmtDate(String(n.followUp))} · {String(n.title)}</div>
                  </div>
                  <DoneCheck name="notes" rec={n} />
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="card">
          <div className="card-head">
            <h3>Expedientes recientes</h3>
            <Link to="/expedientes" className="small">Ver</Link>
          </div>
          {activeCases.length + activeProcs.length === 0 ? (
            <div className="card-body muted">Sin expedientes activos.</div>
          ) : (
            <ul className="list">
              {[...activeCases.map((c) => ({ r: c, url: `/expedientes/${c.id}`, icon: <Scale size={17} /> })), ...activeProcs.map((c) => ({ r: c, url: `/procedimientos/${c.id}`, icon: <Landmark size={17} /> }))]
                .sort((a, b) => String(b.r.updatedAt).localeCompare(String(a.r.updatedAt)))
                .slice(0, 6)
                .map(({ r, url, icon }) => (
                  <li key={r.id} className="click" onClick={() => nav(url)}>
                    <span style={{ color: 'var(--navy-3)' }}>{icon}</span>
                    <div className="grow">
                      <div className="title mono">{String(r.number)}</div>
                      <div className="meta">{String(findById(data, 'clients', r.clientId)?.name ?? '—')} · {String(r.court ?? r.entity ?? '')}</div>
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
