import { useState } from 'react';
import { Mail, Pencil, Phone, Plus, KeyRound } from 'lucide-react';
import type { BaseRecord } from '../../shared/model.ts';
import { ACTIVE_CASE, ACTIVE_PROC, ENTITIES } from '../lib/entities.ts';
import { liveOf, useCurrentUser, useData } from '../lib/store.ts';
import { can } from '../lib/auth.ts';
import { RecordForm } from '../components/RecordForm.tsx';
import { Avatar, Empty, PageHead, StatusBadge } from '../components/ui.tsx';
import { PinDialog } from './Security.tsx';

export function TeamPage() {
  const data = useData();
  const user = useCurrentUser();
  const team = liveOf(data, 'team');
  const [editing, setEditing] = useState<BaseRecord | null | undefined>(undefined);
  const [pinFor, setPinFor] = useState<BaseRecord | null>(null);
  const manage = can(user, 'team');
  const load = (id: string) => ({
    files: [...liveOf(data, 'cases').filter((c) => ACTIVE_CASE.has(String(c.status))), ...liveOf(data, 'procedures').filter((c) => ACTIVE_PROC.has(String(c.status)))].filter((c) => c.responsibleId === id).length,
    deadlines: liveOf(data, 'deadlines').filter((d) => d.status === 'Pendiente' && d.responsibleId === id).length,
    tasks: liveOf(data, 'tasks').filter((t) => t.status !== 'Completada' && t.responsibleId === id).length,
  });

  return (
    <>
      <PageHead eyebrow="Estudio" title="Equipo de trabajo" subtitle="Abogados, practicantes y personal administrativo, con su carga de trabajo actual." actions={manage && <button className="btn primary" onClick={() => setEditing(null)}><Plus size={16} /> Nuevo integrante</button>} />
      {team.length === 0 ? (
        <div className="card"><Empty title="Aún no hay integrantes" text="Agrega a las personas del estudio para asignar expedientes, plazos y tareas." /></div>
      ) : (
        <div className="grid cols-3">
          {[...team].sort((a, b) => Number(b.active !== false) - Number(a.active !== false) || String(a.name).localeCompare(String(b.name))).map((m) => {
            const l = load(m.id);
            return (
              <div key={m.id} className="card" style={{ opacity: m.active === false ? 0.6 : 1 }}>
                <div className="card-body">
                  <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                    <Avatar name={String(m.name)} color={String(m.color ?? '')} size="lg" />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{String(m.name)}</div>
                      <div className="small muted">{String(m.position || m.role)}</div>
                      <div className="row" style={{ gap: 6, marginTop: 6 }}>
                        <span className="badge navy">{String(m.role)}</span>
                        {m.active === false && <StatusBadge value="Inactivo" />}
                        {m.id === user?.id && <span className="badge gold">Tú</span>}
                        {m.pinHash ? <span className="badge ok">Con PIN</span> : null}
                      </div>
                    </div>
                    {(manage || m.id === user?.id) && (
                      <div className="row" style={{ gap: 2 }}>
                        <button className="btn ghost icon sm" title="PIN de acceso" onClick={() => setPinFor(m)}><KeyRound size={15} /></button>
                        {manage && <button className="btn ghost icon sm" title="Editar" onClick={() => setEditing(m)}><Pencil size={15} /></button>}
                      </div>
                    )}
                  </div>
                  <div className="grid cols-3" style={{ gap: 8, marginTop: 14, gridTemplateColumns: 'repeat(3, 1fr)' }}>
                    {[['Expedientes', l.files], ['Plazos', l.deadlines], ['Tareas', l.tasks]].map(([k, v]) => (
                      <div key={k} style={{ background: '#faf9f5', border: '1px solid var(--line)', borderRadius: 9, padding: '8px 10px', textAlign: 'center' }}>
                        <div style={{ fontFamily: 'var(--serif)', fontSize: 20, color: 'var(--ink)' }}>{v}</div>
                        <div className="small muted">{k}</div>
                      </div>
                    ))}
                  </div>
                  <div className="small muted" style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {m.barNumber ? <span>Reg. {String(m.barNumber)}</span> : null}
                    {m.email ? <a href={`mailto:${m.email}`} className="row" style={{ gap: 6 }}><Mail size={13} />{String(m.email)}</a> : null}
                    {m.phone ? <a href={`tel:${m.phone}`} className="row" style={{ gap: 6 }}><Phone size={13} />{String(m.phone)}</a> : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {editing !== undefined && <RecordForm def={ENTITIES.team} record={editing} onClose={() => setEditing(undefined)} />}
      {pinFor && <PinDialog member={pinFor} onClose={() => setPinFor(null)} />}
    </>
  );
}
