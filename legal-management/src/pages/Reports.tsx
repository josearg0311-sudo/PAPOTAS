import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { ACTIVE_CASE, ACTIVE_PROC, feeBalance, findById } from '../lib/entities.ts';
import { liveOf, useCurrentUser, useData } from '../lib/store.ts';
import { deadlineState } from '../lib/deadlines.ts';
import { fmtDate, today } from '../lib/dates.ts';
import { download, money, toCSV } from '../lib/format.ts';
import { can } from '../lib/auth.ts';
import { HBars } from '../components/Charts.tsx';
import { PageHead, Seg } from '../components/ui.tsx';

function countBy<T>(items: T[], key: (x: T) => string) {
  const m = new Map<string, number>();
  for (const i of items) {
    const k = key(i) || 'Sin dato';
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

export function ReportsPage() {
  const data = useData();
  const user = useCurrentUser();
  const [period, setPeriod] = useState<'anio' | 'todo'>('anio');
  const year = today().slice(0, 4);
  const inPeriod = (d: unknown) => period === 'todo' || String(d ?? '').startsWith(year);
  const extra = data.settings.extraHolidays;

  const files = [...liveOf(data, 'cases'), ...liveOf(data, 'procedures')];
  const cases = liveOf(data, 'cases');
  const active = [...cases.filter((c) => ACTIVE_CASE.has(String(c.status))), ...liveOf(data, 'procedures').filter((c) => ACTIVE_PROC.has(String(c.status)))];
  const deadlines = liveOf(data, 'deadlines').filter((d) => inPeriod(d.dueDate));
  const dlDone = deadlines.filter((d) => d.status === 'Cumplido').length;
  const dlOver = deadlines.filter((d) => d.status === 'Pendiente' && deadlineState(d, extra).overdue).length;
  const dlPend = deadlines.filter((d) => d.status === 'Pendiente' && !deadlineState(d, extra).overdue).length;
  const team = liveOf(data, 'team');
  const workload = team.map((m) => ({
    name: String(m.name),
    files: active.filter((f) => f.responsibleId === m.id).length,
    deadlines: liveOf(data, 'deadlines').filter((d) => d.status === 'Pendiente' && d.responsibleId === m.id).length,
    tasks: liveOf(data, 'tasks').filter((t) => t.status !== 'Completada' && t.responsibleId === m.id).length,
    done: liveOf(data, 'tasks').filter((t) => t.status === 'Completada' && t.responsibleId === m.id && inPeriod(String(t.updatedAt))).length,
  }));
  const fees = liveOf(data, 'fees').filter((f) => inPeriod(f.issuedAt) && (f.currency ?? 'PEN') === 'PEN');
  const byClient = new Map<string, { billed: number; paid: number }>();
  for (const f of fees) {
    const b = feeBalance(data, f);
    const cur = byClient.get(String(f.clientId)) ?? { billed: 0, paid: 0 };
    byClient.set(String(f.clientId), { billed: cur.billed + b.amount, paid: cur.paid + b.paid });
  }
  const fin = can(user, 'finance');

  const exportWorkload = () =>
    download('carga-de-trabajo.csv', toCSV(workload, [{ key: 'name', label: 'Integrante' }, { key: 'files', label: 'Expedientes activos' }, { key: 'deadlines', label: 'Plazos pendientes' }, { key: 'tasks', label: 'Tareas abiertas' }, { key: 'done', label: 'Tareas completadas' }]), 'text/csv');
  const exportFiles = () =>
    download(
      'expedientes.csv',
      toCSV(
        files.map((f) => ({ ...f, client: findById(data, 'clients', f.clientId)?.name ?? '', resp: findById(data, 'team', f.responsibleId)?.name ?? '' })),
        [{ key: 'number', label: 'Número' }, { key: 'client', label: 'Cliente' }, { key: 'area', label: 'Materia' }, { key: 'court', label: 'Órgano' }, { key: 'entity', label: 'Entidad' }, { key: 'judge', label: 'Juez' }, { key: 'counterparty', label: 'Contraparte' }, { key: 'resp', label: 'Responsable' }, { key: 'status', label: 'Estado' }, { key: 'startedAt', label: 'Inicio' }],
      ),
      'text/csv',
    );

  return (
    <>
      <PageHead
        eyebrow="Estudio"
        title="Reportes"
        subtitle={`Indicadores de gestión de ${data.settings.firmName} al ${fmtDate(today(), { long: true })}.`}
        actions={
          <>
            <Seg options={[{ id: 'anio', label: `Año ${year}` }, { id: 'todo', label: 'Histórico' }]} value={period} onChange={setPeriod} />
            <button className="btn" onClick={exportFiles}><Download size={16} /> Expedientes</button>
            <button className="btn" onClick={() => window.print()}><Printer size={16} /> Imprimir</button>
          </>
        }
      />
      <div className="grid cols-4 keep-2" style={{ marginBottom: 18 }}>
        <div className="card stat"><div><div className="label">Expedientes activos</div><div className="value">{active.length}</div><div className="hint">{files.length} en total</div></div></div>
        <div className="card stat"><div><div className="label">Clientes activos</div><div className="value">{liveOf(data, 'clients').filter((c) => c.status === 'Activo').length}</div></div></div>
        <div className="card stat"><div><div className="label">Cumplimiento de plazos</div><div className="value">{dlDone + dlOver ? Math.round((dlDone / (dlDone + dlOver)) * 100) : 100}%</div><div className="hint">{dlDone} cumplidos · {dlOver} vencidos · {dlPend} en curso</div></div></div>
        <div className="card stat"><div><div className="label">Actuaciones registradas</div><div className="value">{liveOf(data, 'actions').filter((a) => inPeriod(a.date)).length}</div></div></div>
      </div>
      <div className="grid cols-2">
        <div className="card"><div className="card-head"><h3>Expedientes por estado</h3></div><div className="card-body"><HBars rows={countBy(files, (f) => String(f.status ?? ''))} /></div></div>
        <div className="card"><div className="card-head"><h3>Expedientes por materia</h3></div><div className="card-body"><HBars rows={countBy(files, (f) => String(f.area ?? ''))} /></div></div>
        <div className="card"><div className="card-head"><h3>Expedientes judiciales por órgano</h3></div><div className="card-body"><HBars rows={countBy(cases, (f) => String(f.court ?? '')).slice(0, 8)} /></div></div>
        <div className="card"><div className="card-head"><h3>Audiencias y eventos por tipo</h3></div><div className="card-body"><HBars rows={countBy(liveOf(data, 'events').filter((e) => inPeriod(e.date)), (e) => String(e.kind ?? ''))} /></div></div>
        <div className="card span-2">
          <div className="card-head"><h3>Carga de trabajo por integrante</h3><button className="btn sm no-print" onClick={exportWorkload}><Download size={15} /> CSV</button></div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Integrante</th><th className="num">Expedientes activos</th><th className="num">Plazos pendientes</th><th className="num">Tareas abiertas</th><th className="num">Tareas completadas</th></tr></thead>
              <tbody>
                {workload.length === 0 && <tr><td colSpan={5} className="muted">Registra al equipo para ver su carga.</td></tr>}
                {workload.map((w) => <tr key={w.name}><td className="primary-cell">{w.name}</td><td className="num">{w.files}</td><td className="num">{w.deadlines}</td><td className="num">{w.tasks}</td><td className="num">{w.done}</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
        {fin && (
          <div className="card span-2">
            <div className="card-head"><h3>Honorarios por cliente (soles)</h3></div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Cliente</th><th className="num">Emitido</th><th className="num">Cobrado</th><th className="num">Saldo</th></tr></thead>
                <tbody>
                  {byClient.size === 0 && <tr><td colSpan={4} className="muted">Sin honorarios en el periodo.</td></tr>}
                  {[...byClient.entries()].sort((a, b) => b[1].billed - a[1].billed).map(([id, v]) => (
                    <tr key={id}><td className="primary-cell">{String(findById(data, 'clients', id)?.name ?? '—')}</td><td className="num">{money(v.billed)}</td><td className="num">{money(v.paid)}</td><td className="num"><b>{money(v.billed - v.paid)}</b></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
