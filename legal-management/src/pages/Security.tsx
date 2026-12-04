import { useMemo, useState } from 'react';
import { Check, Download, Lock, Minus, Search } from 'lucide-react';
import type { BaseRecord } from '../../shared/model.ts';
import { liveOf, store, useCurrentUser, useData } from '../lib/store.ts';
import { PERMISSION_LABELS, ROLES, permissionsOf, type Permission } from '../lib/auth.ts';
import { ENTITIES } from '../lib/entities.ts';
import { fmtDateTime, relativeTime } from '../lib/dates.ts';
import { download, normalize, sha256, toCSV } from '../lib/format.ts';
import { Avatar, Empty, Modal, PageHead, Tabs, toast } from '../components/ui.tsx';

export async function pinHash(memberId: string, pin: string) {
  return sha256(`lm-pin:${memberId}:${pin}`);
}

export function PinDialog({ member, onClose }: { member: BaseRecord; onClose: () => void }) {
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const valid = /^\d{4,8}$/.test(pin) && pin === pin2;
  return (
    <Modal
      title={`PIN de acceso — ${member.name}`}
      size="sm"
      onClose={onClose}
      footer={
        <>
          {!!member.pinHash && (
            <button className="btn danger" onClick={() => { store.save('team', { id: member.id, pinHash: '' }, 'Quitó el PIN'); toast('PIN eliminado.'); onClose(); }}>
              Quitar PIN
            </button>
          )}
          <div className="spacer" />
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button
            className="btn primary"
            disabled={!valid}
            onClick={async () => {
              store.save('team', { id: member.id, pinHash: await pinHash(member.id, pin) }, 'Cambió el PIN');
              toast('PIN guardado en todos los dispositivos.');
              onClose();
            }}
          >
            Guardar PIN
          </button>
        </>
      }
    >
      <div className="stack">
        <div className="small muted">Con PIN, la aplicación pedirá este código para entrar como {String(member.name)} en cualquier dispositivo vinculado. Usa de 4 a 8 dígitos.</div>
        <div className="form-grid">
          <div className="field"><label>Nuevo PIN</label><input type="password" inputMode="numeric" autoComplete="new-password" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} maxLength={8} /></div>
          <div className="field"><label>Repetir PIN</label><input type="password" inputMode="numeric" autoComplete="new-password" value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))} maxLength={8} /></div>
        </div>
      </div>
    </Modal>
  );
}

const ENTITY_LABEL: Record<string, string> = { security: 'Seguridad / sincronización', ...Object.fromEntries(Object.values(ENTITIES).map((e) => [e.collection, e.plural])) };

export function SecurityPage({ onLock }: { onLock: () => void }) {
  const data = useData();
  const user = useCurrentUser();
  const [tab, setTab] = useState<'auditoria' | 'roles' | 'sesion'>('auditoria');
  const [q, setQ] = useState('');
  const [who, setWho] = useState('');
  const [entity, setEntity] = useState('');
  const [limit, setLimit] = useState(100);

  const audit = useMemo(() => [...liveOf(data, 'audit')].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))), [data]);
  const filtered = audit.filter((a) => (!who || a.userId === who) && (!entity || a.entity === entity) && (!q || normalize(`${a.action} ${a.label} ${a.detail} ${a.userName} ${a.deviceName}`).includes(normalize(q))));
  const devices = useMemo(() => {
    const m = new Map<string, { name: string; last: string; user: string }>();
    for (const a of audit) if (!m.has(String(a.deviceId))) m.set(String(a.deviceId), { name: String(a.deviceName), last: String(a.createdAt), user: String(a.userName) });
    return [...m.entries()];
  }, [audit]);

  const exportCsv = () => {
    const cols = [
      { key: 'createdAt', label: 'Fecha' },
      { key: 'userName', label: 'Usuario' },
      { key: 'action', label: 'Acción' },
      { key: 'entity', label: 'Módulo' },
      { key: 'label', label: 'Registro' },
      { key: 'detail', label: 'Detalle' },
      { key: 'deviceName', label: 'Dispositivo' },
    ];
    download(`auditoria-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(filtered.map((a) => ({ ...a, entity: ENTITY_LABEL[String(a.entity)] ?? a.entity })), cols), 'text/csv');
  };

  return (
    <>
      <PageHead eyebrow="Sistema" title="Seguridad y auditoría" subtitle="Quién hizo qué, desde qué dispositivo y cuándo. Roles, PIN y bloqueo automático." actions={<button className="btn" onClick={onLock}><Lock size={16} /> Bloquear ahora</button>} />
      <Tabs tabs={[{ id: 'auditoria', label: 'Registro de auditoría', count: audit.length }, { id: 'roles', label: 'Roles y permisos' }, { id: 'sesion', label: 'Sesión y dispositivos' }]} value={tab} onChange={setTab} />

      {tab === 'auditoria' && (
        <div className="card">
          <div className="toolbar">
            <div className="search"><Search size={16} /><input placeholder="Buscar en la auditoría…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <select className="input" value={who} onChange={(e) => setWho(e.target.value)} aria-label="Usuario">
              <option value="">Todos los usuarios</option>
              {liveOf(data, 'team').map((m) => <option key={m.id} value={m.id}>{String(m.name)}</option>)}
            </select>
            <select className="input" value={entity} onChange={(e) => setEntity(e.target.value)} aria-label="Módulo">
              <option value="">Todos los módulos</option>
              {Object.entries(ENTITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <div className="spacer" />
            <button className="btn sm" onClick={exportCsv}><Download size={15} /> CSV</button>
          </div>
          {filtered.length === 0 ? (
            <Empty title="Sin eventos" text="Cada alta, cambio o borrado queda registrado aquí." />
          ) : (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Módulo</th><th>Registro</th><th>Dispositivo</th></tr></thead>
                  <tbody>
                    {filtered.slice(0, limit).map((a) => (
                      <tr key={a.id}>
                        <td className="nowrap small">{fmtDateTime(String(a.createdAt))}</td>
                        <td className="nowrap">{String(a.userName)}</td>
                        <td><span className={`badge ${a.action === 'Eliminó' ? 'danger' : a.action === 'Creó' ? 'ok' : a.entity === 'security' ? 'gold' : 'info'}`}>{String(a.action)}</span></td>
                        <td className="small">{ENTITY_LABEL[String(a.entity)] ?? String(a.entity)}</td>
                        <td>{String(a.label)}{a.detail ? <div className="sub">{String(a.detail)}</div> : null}</td>
                        <td className="small muted nowrap">{String(a.deviceName)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filtered.length > limit && <div className="card-body" style={{ textAlign: 'center' }}><button className="btn sm" onClick={() => setLimit((l) => l + 200)}>Ver más ({filtered.length - limit})</button></div>}
            </>
          )}
        </div>
      )}

      {tab === 'roles' && (
        <div className="stack">
          <div className="callout">
            Los roles definen qué módulos y acciones ofrece la aplicación a cada integrante. El acceso a los datos del estudio está protegido por el código de vinculación (en el servidor) y, en cada dispositivo, por el PIN de cada usuario.
          </div>
          <div className="card">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Permiso</th>{ROLES.map((r) => <th key={r} style={{ textAlign: 'center' }}>{r}</th>)}</tr></thead>
                <tbody>
                  <tr><td>Módulos jurídicos (clientes, expedientes, plazos, agenda…)</td>{ROLES.map((r) => <td key={r} style={{ textAlign: 'center' }}><Check size={16} color="var(--ok)" /></td>)}</tr>
                  {(Object.keys(PERMISSION_LABELS) as Permission[]).map((p) => (
                    <tr key={p}>
                      <td>{PERMISSION_LABELS[p]}</td>
                      {ROLES.map((r) => <td key={r} style={{ textAlign: 'center' }}>{permissionsOf(r).includes(p) ? <Check size={16} color="var(--ok)" /> : <Minus size={16} color="#c3bdb0" />}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'sesion' && (
        <div className="grid cols-2">
          <div className="card">
            <div className="card-head"><h3>Sesión actual</h3></div>
            <div className="card-body stack">
              {user ? (
                <div className="row"><Avatar name={String(user.name)} color={String(user.color ?? '')} size="lg" /><div><b>{String(user.name)}</b><div className="small muted">{String(user.role)} · {user.pinHash ? 'protegido con PIN' : 'sin PIN'}</div></div></div>
              ) : (
                <div className="muted">Sin usuario seleccionado.</div>
              )}
              {user && !user.pinHash && <div className="callout warn">Te recomendamos asignar un PIN desde «Equipo de trabajo» para que nadie más use tu sesión en este dispositivo.</div>}
              <div className="field">
                <label>Bloqueo automático por inactividad</label>
                <select value={String(data.settings.lockMinutes)} onChange={(e) => store.updateSettings({ lockMinutes: Number(e.target.value) })}>
                  {[0, 5, 10, 15, 30, 60].map((n) => <option key={n} value={n}>{n === 0 ? 'Nunca' : `${n} minutos`}</option>)}
                </select>
                <span className="help">Solo aplica a usuarios con PIN.</span>
              </div>
              <div className="field">
                <label>Nombre de este dispositivo</label>
                <input defaultValue={store.device.name} onBlur={(e) => e.target.value.trim() && store.setDeviceName(e.target.value.trim())} />
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><h3>Dispositivos con actividad</h3></div>
            <ul className="list">
              {devices.length === 0 && <li className="muted">Sin actividad registrada.</li>}
              {devices.map(([id, d]) => (
                <li key={id}>
                  <div className="grow">
                    <div className="title">{d.name}{id === store.device.id ? ' (este)' : ''}</div>
                    <div className="meta">Último uso {relativeTime(d.last)} · {d.user}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
