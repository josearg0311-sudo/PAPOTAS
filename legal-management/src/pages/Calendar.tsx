import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Plus } from 'lucide-react';
import type { BaseRecord } from '../../shared/model.ts';
import { ENTITIES, refLabel } from '../lib/entities.ts';
import { liveOf, useData } from '../lib/store.ts';
import { addDays, fmtDate, holidayName, monthName, parseISODate, toISODate, today } from '../lib/dates.ts';
import { dueOf } from '../lib/deadlines.ts';
import { download } from '../lib/format.ts';
import { EntityList } from '../components/EntityList.tsx';
import { RecordForm } from '../components/RecordForm.tsx';
import { PageHead, Seg } from '../components/ui.tsx';
import { eventCols } from '../components/modules.tsx';

function icsEscape(s: string) {
  return s.replace(/[\\,;]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
}

export function CalendarPage() {
  const data = useData();
  const extra = data.settings.extraHolidays;
  const [view, setView] = useState<'mes' | 'lista'>('mes');
  const [cursor, setCursor] = useState(() => today().slice(0, 7));
  const [editing, setEditing] = useState<BaseRecord | null | undefined>(undefined);
  const [newDate, setNewDate] = useState<string | null>(null);

  const events = liveOf(data, 'events');
  const deadlines = liveOf(data, 'deadlines').filter((d) => d.status !== 'No aplica');

  const days = useMemo(() => {
    const first = parseISODate(`${cursor}-01`);
    const offset = (first.getDay() + 6) % 7; // semana inicia lunes
    const start = addDays(`${cursor}-01`, -offset);
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [cursor]);

  const byDay = useMemo(() => {
    const m = new Map<string, { kind: 'ev' | 'dl'; r: BaseRecord; label: string }[]>();
    const push = (d: string, x: { kind: 'ev' | 'dl'; r: BaseRecord; label: string }) => m.set(d, [...(m.get(d) ?? []), x]);
    for (const e of events) push(String(e.date), { kind: 'ev', r: e, label: `${e.startTime ?? ''} ${e.title}`.trim() });
    for (const d of deadlines) push(dueOf(d, extra), { kind: 'dl', r: d, label: `Vence: ${d.title}` });
    for (const list of m.values()) list.sort((a, b) => a.label.localeCompare(b.label));
    return m;
  }, [events, deadlines, extra]);

  const move = (n: number) => {
    const d = parseISODate(`${cursor}-01`);
    d.setMonth(d.getMonth() + n);
    setCursor(toISODate(d).slice(0, 7));
  };

  const exportIcs = () => {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Legal Management//ES', 'CALSCALE:GREGORIAN'];
    for (const e of events) {
      const d = String(e.date).replace(/-/g, '');
      const st = String(e.startTime || '09:00').replace(':', '');
      const en = String(e.endTime || e.startTime || '10:00').replace(':', '');
      lines.push('BEGIN:VEVENT', `UID:${e.id}@legal-management`, `DTSTAMP:${stamp}`, `DTSTART:${d}T${st}00`, `DTEND:${d}T${en}00`, `SUMMARY:${icsEscape(String(e.title))}`, `LOCATION:${icsEscape(String(e.location ?? ''))}`, `DESCRIPTION:${icsEscape(`${e.kind} · ${refLabel(data, e.ref)}`)}`, 'END:VEVENT');
    }
    for (const d of deadlines.filter((x) => x.status === 'Pendiente')) {
      const due = dueOf(d, extra).replace(/-/g, '');
      lines.push('BEGIN:VEVENT', `UID:${d.id}@legal-management`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${due}`, `SUMMARY:${icsEscape('Vence plazo: ' + String(d.title))}`, `DESCRIPTION:${icsEscape(refLabel(data, d.ref))}`, 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Plazo por vencer', 'END:VALARM', 'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    download('agenda-legal-management.ics', lines.join('\r\n'), 'text/calendar');
  };

  const t = today();
  const [y, m] = cursor.split('-').map(Number);

  return (
    <>
      <PageHead
        eyebrow="Gestión jurídica"
        title="Calendario y audiencias"
        subtitle="Audiencias, diligencias, citas y vencimientos de plazos en una sola vista."
        actions={
          <>
            <Seg options={[{ id: 'mes', label: 'Mes' }, { id: 'lista', label: 'Lista' }]} value={view} onChange={setView} />
            <button className="btn" onClick={exportIcs} title="Exportar a Google Calendar / Outlook (.ics)"><Download size={16} /> .ics</button>
            <button className="btn primary" onClick={() => { setNewDate(t); setEditing(null); }}><Plus size={16} /> Nuevo evento</button>
          </>
        }
      />
      {view === 'lista' ? (
        <EntityList def={ENTITIES.events} columns={eventCols} sort={(a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`)} />
      ) : (
        <div className="card">
          <div className="card-head">
            <div className="row">
              <button className="btn icon sm" aria-label="Mes anterior" onClick={() => move(-1)}><ChevronLeft size={16} /></button>
              <button className="btn icon sm" aria-label="Mes siguiente" onClick={() => move(1)}><ChevronRight size={16} /></button>
              <h3 style={{ textTransform: 'capitalize' }}>{monthName(m - 1)} {y}</h3>
            </div>
            <div className="row">
              <span className="legend"><span><i style={{ background: 'var(--info)' }} />Evento</span><span><i style={{ background: 'var(--danger)' }} />Vencimiento</span><span><i style={{ background: '#f3dfb8' }} />Feriado</span></span>
              <button className="btn sm" onClick={() => setCursor(t.slice(0, 7))}>Hoy</button>
            </div>
          </div>
          <div className="cal">
            {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => <div key={d} className="dow">{d}</div>)}
            {days.map((d) => {
              const items = byDay.get(d) ?? [];
              const hol = holidayName(d, extra);
              return (
                <div key={d} className={`day ${d.slice(0, 7) !== cursor ? 'out' : ''} ${d === t ? 'today' : ''} ${hol ? 'hol' : ''}`} onClick={() => { setNewDate(d); setEditing(null); }}>
                  <div className="n">{Number(d.slice(8))}</div>
                  {hol && <div className="hol-name" title={hol}>{hol}</div>}
                  {items.slice(0, 3).map((x) => (
                    <span
                      key={x.r.id}
                      className={`ev ${x.kind === 'dl' ? 'dl' : ''} ${x.r.status === 'Cumplido' || x.r.status === 'Realizada' || x.r.status === 'Cancelada' ? 'done' : ''}`}
                      title={`${x.label} · ${refLabel(data, x.r.ref)}`}
                      onClick={(e) => { if (x.kind === 'ev') { e.stopPropagation(); setEditing(x.r); } }}
                    >
                      {x.label}
                    </span>
                  ))}
                  {items.length > 3 && <div className="more">+{items.length - 3} más</div>}
                </div>
              );
            })}
          </div>
          <div className="card-body">
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>Próximos 14 días</h3>
            <ul className="list" style={{ marginLeft: -20, marginRight: -20 }}>
              {Array.from({ length: 14 }, (_, i) => addDays(t, i)).flatMap((d) =>
                (byDay.get(d) ?? []).map((x) => (
                  <li key={x.r.id + d}>
                    <span className="dot" style={{ background: x.kind === 'dl' ? 'var(--danger)' : 'var(--info)' }} />
                    <div className="grow">
                      <div className="title">{x.label}</div>
                      <div className="meta">{fmtDate(d, { weekday: true, long: true })} · <span className="mono">{refLabel(data, x.r.ref)}</span></div>
                    </div>
                  </li>
                )),
              )}
            </ul>
          </div>
        </div>
      )}
      {editing !== undefined && <RecordForm def={ENTITIES.events} record={editing} initial={editing ? undefined : { date: newDate ?? t }} onClose={() => setEditing(undefined)} />}
    </>
  );
}
