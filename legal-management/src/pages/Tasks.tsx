import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { BaseRecord } from '../../shared/model.ts';
import { ENTITIES, TASK_STATUS, findById, refLabel } from '../lib/entities.ts';
import { store, useCollection, useCurrentUser, useData } from '../lib/store.ts';
import { fmtDate, today } from '../lib/dates.ts';
import { EntityList } from '../components/EntityList.tsx';
import { RecordForm } from '../components/RecordForm.tsx';
import { Avatar, PageHead, Seg, StatusBadge } from '../components/ui.tsx';
import { taskCols } from '../components/modules.tsx';

export function TasksPage() {
  const data = useData();
  const tasks = useCollection('tasks');
  const user = useCurrentUser();
  const [view, setView] = useState<'tablero' | 'lista'>('tablero');
  const [who, setWho] = useState<'todas' | 'mias'>('todas');
  const [editing, setEditing] = useState<BaseRecord | null | undefined>(undefined);
  const [over, setOver] = useState<string | null>(null);
  const list = who === 'mias' && user ? tasks.filter((t) => t.responsibleId === user.id) : tasks;
  const t = today();
  const prio = { Alta: 0, Media: 1, Baja: 2 } as Record<string, number>;

  return (
    <>
      <PageHead
        eyebrow="Estudio"
        title="Tareas"
        subtitle="Arrastra las tarjetas entre columnas para cambiar su estado."
        actions={
          <>
            {user && <Seg options={[{ id: 'todas', label: 'Todas' }, { id: 'mias', label: 'Mías' }]} value={who} onChange={setWho} />}
            <Seg options={[{ id: 'tablero', label: 'Tablero' }, { id: 'lista', label: 'Lista' }]} value={view} onChange={setView} />
            <button className="btn primary" onClick={() => setEditing(null)}><Plus size={16} /> Nueva tarea</button>
          </>
        }
      />
      {view === 'lista' ? (
        <EntityList def={ENTITIES.tasks} columns={taskCols} filter={who === 'mias' && user ? (r) => r.responsibleId === user.id : undefined} />
      ) : (
        <div className="kanban">
          {TASK_STATUS.map((st) => {
            const items = list.filter((x) => (x.status ?? 'Pendiente') === st).sort((a, b) => (prio[String(a.priority)] ?? 1) - (prio[String(b.priority)] ?? 1) || String(a.dueDate || '9').localeCompare(String(b.dueDate || '9')));
            return (
              <div
                key={st}
                className={`kcol ${over === st ? 'over' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setOver(st); }}
                onDragLeave={() => setOver(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(null);
                  const id = e.dataTransfer.getData('text/plain');
                  const task = tasks.find((x) => x.id === id);
                  if (task && task.status !== st) store.save('tasks', { id, status: st }, `Estado: ${st}`);
                }}
              >
                <h4>{st} <span>{items.length}</span></h4>
                {items.map((x) => {
                  const m = findById(data, 'team', x.responsibleId);
                  const late = x.dueDate && String(x.dueDate) < t && st !== 'Completada';
                  return (
                    <div key={x.id} className="kcard" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', x.id)} onClick={() => setEditing(x)}>
                      <div className="t">{String(x.title)}</div>
                      {x.ref ? <div className="small muted mono" style={{ marginTop: 4 }}>{refLabel(data, x.ref)}</div> : null}
                      <div className="m">
                        <StatusBadge value={x.priority} />
                        {x.dueDate ? <span style={{ color: late ? 'var(--danger)' : undefined, fontWeight: late ? 700 : 400 }}>{fmtDate(String(x.dueDate))}</span> : null}
                        <span className="spacer" />
                        {m && <Avatar name={String(m.name)} color={String(m.color ?? '')} />}
                      </div>
                      <select
                        className="input"
                        style={{ marginTop: 8, height: 30, fontSize: 12, width: '100%' }}
                        value={st}
                        aria-label="Cambiar estado"
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => store.save('tasks', { id: x.id, status: e.target.value }, `Estado: ${e.target.value}`)}
                      >
                        {TASK_STATUS.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
      {editing !== undefined && <RecordForm def={ENTITIES.tasks} record={editing} initial={user ? { responsibleId: user.id } : undefined} onClose={() => setEditing(undefined)} />}
    </>
  );
}
