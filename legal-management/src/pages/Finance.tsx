import { useState } from 'react';
import { Plus } from 'lucide-react';
import { ENTITIES, feeBalance, findById } from '../lib/entities.ts';
import { liveOf, useData } from '../lib/store.ts';
import { addDays, fmtDate, monthName, today } from '../lib/dates.ts';
import { money } from '../lib/format.ts';
import { EntityList } from '../components/EntityList.tsx';
import { RecordForm } from '../components/RecordForm.tsx';
import { PageHead, Tabs } from '../components/ui.tsx';
import { GroupedColumns, HBars } from '../components/Charts.tsx';
import { expenseCols, feeCols, paymentCols, paymentValidate, feeFormProps } from '../components/modules.tsx';

type TabId = 'resumen' | 'honorarios' | 'pagos' | 'gastos';

export function FinancePage() {
  const data = useData();
  const [tab, setTab] = useState<TabId>('resumen');
  const [cur, setCur] = useState<'PEN' | 'USD'>(data.settings.currency);
  const [paying, setPaying] = useState(false);
  const t = today();
  const fees = liveOf(data, 'fees').filter((f) => (f.currency ?? 'PEN') === cur);
  const payments = liveOf(data, 'payments').filter((p) => (findById(data, 'fees', p.feeId)?.currency ?? 'PEN') === cur);
  const expenses = liveOf(data, 'expenses').filter((e) => (e.currency ?? 'PEN') === cur);
  const balances = fees.map((f) => ({ f, b: feeBalance(data, f) }));
  const billed = balances.reduce((s, x) => s + x.b.amount, 0);
  const collected = balances.reduce((s, x) => s + x.b.paid, 0);
  const receivable = balances.reduce((s, x) => s + x.b.balance, 0);
  const overdue = balances.filter((x) => x.b.balance > 0 && x.f.dueAt && String(x.f.dueAt) < t).reduce((s, x) => s + x.b.balance, 0);
  const reimb = expenses.filter((e) => e.reimbursable && !e.reimbursed).reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const fmt = (n: number) => money(n, cur);

  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - 5 + i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const billedByMonth = months.map((m) => fees.filter((f) => String(f.issuedAt).startsWith(m)).reduce((s, f) => s + (Number(f.amount) || 0), 0));
  const paidByMonth = months.map((m) => payments.filter((p) => String(p.date).startsWith(m)).reduce((s, p) => s + (Number(p.amount) || 0), 0));

  const debtors = new Map<string, number>();
  for (const x of balances) if (x.b.balance > 0) debtors.set(String(x.f.clientId), (debtors.get(String(x.f.clientId)) ?? 0) + x.b.balance);
  const aging = [
    { label: 'Por vencer / sin fecha', value: 0 },
    { label: '1–30 días', value: 0 },
    { label: '31–90 días', value: 0 },
    { label: 'Más de 90 días', value: 0 },
  ];
  for (const x of balances) {
    if (x.b.balance <= 0) continue;
    const due = String(x.f.dueAt ?? '');
    if (!due || due >= t) aging[0].value += x.b.balance;
    else if (due >= addDays(t, -30)) aging[1].value += x.b.balance;
    else if (due >= addDays(t, -90)) aging[2].value += x.b.balance;
    else aging[3].value += x.b.balance;
  }

  return (
    <>
      <PageHead
        eyebrow="Estudio"
        title="Finanzas y honorarios"
        subtitle="Honorarios pactados, cobranza, gastos reembolsables y estados de cuenta."
        actions={
          <>
            <div className="seg">
              {(['PEN', 'USD'] as const).map((c) => <button key={c} className={cur === c ? 'active' : ''} onClick={() => setCur(c)}>{c === 'PEN' ? 'Soles' : 'Dólares'}</button>)}
            </div>
            <button className="btn gold" onClick={() => setPaying(true)}><Plus size={16} /> Registrar pago</button>
          </>
        }
      />
      <Tabs tabs={[{ id: 'resumen', label: 'Resumen' }, { id: 'honorarios', label: 'Honorarios', count: fees.length }, { id: 'pagos', label: 'Pagos', count: payments.length }, { id: 'gastos', label: 'Gastos del caso', count: expenses.length }]} value={tab} onChange={setTab} />
      {tab === 'resumen' && (
        <div className="stack">
          <div className="grid cols-4 keep-2">
            <div className="card stat"><div><div className="label">Honorarios emitidos</div><div className="value" style={{ fontSize: 21 }}>{fmt(billed)}</div></div></div>
            <div className="card stat"><div><div className="label">Cobrado</div><div className="value" style={{ fontSize: 21, color: 'var(--ok)' }}>{fmt(collected)}</div><div className="hint">{billed ? Math.round((collected / billed) * 100) : 0}% de lo emitido</div></div></div>
            <div className="card stat"><div><div className="label">Por cobrar</div><div className="value" style={{ fontSize: 21 }}>{fmt(receivable)}</div><div className="hint">{fmt(overdue)} vencido</div></div></div>
            <div className="card stat"><div><div className="label">Gastos por reembolsar</div><div className="value" style={{ fontSize: 21 }}>{fmt(reimb)}</div></div></div>
          </div>
          <div className="grid cols-3">
            <div className="card span-2">
              <div className="card-head"><h3>Emitido y cobrado — últimos 6 meses</h3></div>
              <div className="card-body">
                <GroupedColumns
                  periods={months.map((m) => monthName(Number(m.slice(5)) - 1).slice(0, 3) + ' ' + m.slice(2, 4))}
                  series={[{ name: 'Emitido', color: 'var(--chart-1)', values: billedByMonth }, { name: 'Cobrado', color: 'var(--chart-2)', values: paidByMonth }]}
                  format={fmt}
                />
              </div>
            </div>
            <div className="card">
              <div className="card-head"><h3>Antigüedad de la deuda</h3></div>
              <div className="card-body"><HBars rows={aging} format={fmt} /></div>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><h3>Clientes con saldo pendiente</h3></div>
            <div className="card-body">
              <HBars rows={[...debtors.entries()].map(([id, v]) => ({ label: String(findById(data, 'clients', id)?.name ?? '—'), value: v })).sort((a, b) => b.value - a.value).slice(0, 10)} format={fmt} empty="Nadie debe honorarios." />
            </div>
          </div>
          <div className="small muted">Actualizado al {fmtDate(t, { long: true })}. Montos en {cur === 'PEN' ? 'soles' : 'dólares'}; cambia de moneda arriba.</div>
        </div>
      )}
      {tab === 'honorarios' && <EntityList def={ENTITIES.fees} columns={feeCols} formProps={feeFormProps()} initial={{ currency: cur }} filter={(r) => (r.currency ?? 'PEN') === cur} sort={(a, b) => String(b.issuedAt).localeCompare(String(a.issuedAt))} />}
      {tab === 'pagos' && <EntityList def={ENTITIES.payments} columns={paymentCols} formProps={{ validate: paymentValidate }} filter={(r) => (findById(data, 'fees', r.feeId)?.currency ?? 'PEN') === cur} sort={(a, b) => String(b.date).localeCompare(String(a.date))} />}
      {tab === 'gastos' && <EntityList def={ENTITIES.expenses} columns={expenseCols} initial={{ currency: cur }} filter={(r) => (r.currency ?? 'PEN') === cur} sort={(a, b) => String(b.date).localeCompare(String(a.date))} />}
      {paying && <RecordForm def={ENTITIES.payments} validate={paymentValidate} onClose={() => setPaying(false)} />}
    </>
  );
}
