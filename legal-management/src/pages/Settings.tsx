import { useRef, useState } from 'react';
import { Download, Upload, Trash2, Plus, X, Database, FileJson } from 'lucide-react';
import { store, useCurrentUser, useData } from '../lib/store.ts';
import { sync, useSync } from '../lib/sync.ts';
import { can } from '../lib/auth.ts';
import { fmtDate, peruHolidays, today } from '../lib/dates.ts';
import { download } from '../lib/format.ts';
import { loadDemo } from '../lib/demo.ts';
import { SyncPanel } from '../components/SyncPanel.tsx';
import { Confirm, PageHead, Tabs, toast } from '../components/ui.tsx';

type TabId = 'estudio' | 'sync' | 'plazos' | 'datos';

export function SettingsPage() {
  const data = useData();
  const user = useCurrentUser();
  const s = useSync();
  const st = data.settings;
  const allowed = can(user, 'settings');
  const [tab, setTab] = useState<TabId>(allowed ? 'estudio' : 'sync');
  const [form, setForm] = useState({ firmName: st.firmName, firmRuc: st.firmRuc, firmAddress: st.firmAddress, firmPhone: st.firmPhone, firmEmail: st.firmEmail, currency: st.currency });
  const [matters, setMatters] = useState(st.matterTypes.join('\n'));
  const [newHol, setNewHol] = useState('');
  const [confirm, setConfirm] = useState<'wipe' | 'demo' | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const year = Number(today().slice(0, 4));

  const tabs = [
    ...(allowed ? [{ id: 'estudio' as TabId, label: 'Datos del estudio' }] : []),
    { id: 'sync' as TabId, label: 'Sincronización' },
    ...(allowed ? [{ id: 'plazos' as TabId, label: 'Calendario judicial' }, { id: 'datos' as TabId, label: 'Respaldo y datos' }] : []),
  ];

  const backup = () => {
    download(`legal-management-respaldo-${today()}.json`, JSON.stringify(store.data, null, 2), 'application/json');
    store.logEvent('Respaldo', 'Descargó una copia de seguridad');
  };

  const restore = async (f: File) => {
    try {
      const json = JSON.parse(await f.text());
      if (!json || typeof json !== 'object' || !json.collections) throw new Error('El archivo no es un respaldo de Legal Management.');
      store.importDataset(json);
      toast('Respaldo incorporado. Se fusionó con los datos actuales sin duplicar registros.');
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  const legacy = async () => {
    try {
      const r = await sync.legacy();
      if (r.legacy == null) return toast('El Bin no tenía datos previos.');
      download(`bin-datos-previos.json`, JSON.stringify(r.legacy, null, 2), 'application/json');
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  return (
    <>
      <PageHead eyebrow="Sistema" title="Configuración" subtitle="Datos del estudio, sincronización entre dispositivos, calendario judicial y respaldos." />
      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === 'estudio' && (
        <div className="grid cols-2">
          <div className="card">
            <div className="card-head"><h3>Estudio jurídico</h3></div>
            <div className="card-body">
              <div className="form-grid">
                <div className="field wide"><label>Razón social / nombre comercial</label><input value={form.firmName} onChange={(e) => setForm({ ...form, firmName: e.target.value })} /></div>
                <div className="field"><label>RUC</label><input value={form.firmRuc} inputMode="numeric" maxLength={11} onChange={(e) => setForm({ ...form, firmRuc: e.target.value.replace(/\D/g, '') })} /></div>
                <div className="field"><label>Moneda principal</label><select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value as 'PEN' | 'USD' })}><option value="PEN">Soles (S/)</option><option value="USD">Dólares (US$)</option></select></div>
                <div className="field wide"><label>Dirección</label><input value={form.firmAddress} onChange={(e) => setForm({ ...form, firmAddress: e.target.value })} /></div>
                <div className="field"><label>Teléfono</label><input value={form.firmPhone} onChange={(e) => setForm({ ...form, firmPhone: e.target.value })} /></div>
                <div className="field"><label>Correo</label><input type="email" value={form.firmEmail} onChange={(e) => setForm({ ...form, firmEmail: e.target.value })} /></div>
              </div>
              <div className="row" style={{ marginTop: 16, justifyContent: 'flex-end' }}>
                <button className="btn primary" onClick={() => { if (form.firmRuc && form.firmRuc.length !== 11) return toast('El RUC debe tener 11 dígitos.', 'error'); store.updateSettings({ ...form, firmName: form.firmName.trim() || 'Estudio Jurídico' }); toast('Datos del estudio guardados.'); }}>Guardar</button>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><h3>Materias jurídicas</h3></div>
            <div className="card-body">
              <div className="field"><label>Una materia por línea</label><textarea rows={10} value={matters} onChange={(e) => setMatters(e.target.value)} /></div>
              <div className="row" style={{ marginTop: 12, justifyContent: 'flex-end' }}>
                <button className="btn primary" onClick={() => { store.updateSettings({ matterTypes: [...new Set(matters.split('\n').map((x) => x.trim()).filter(Boolean))] }); toast('Materias actualizadas.'); }}>Guardar materias</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'sync' && (
        <div className="card">
          <div className="card-head"><h3>Sincronización entre dispositivos</h3></div>
          <div className="card-body"><SyncPanel /></div>
        </div>
      )}

      {tab === 'plazos' && (
        <div className="grid cols-2">
          <div className="card">
            <div className="card-head"><h3>Días inhábiles adicionales</h3></div>
            <div className="card-body stack">
              <div className="small muted">Agrega feriados regionales, días no laborables decretados, suspensiones de labores del Poder Judicial o huelgas. Se excluyen del cómputo de plazos en días hábiles.</div>
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <input type="date" className="input" value={newHol} onChange={(e) => setNewHol(e.target.value)} />
                <button className="btn primary" disabled={!newHol} onClick={() => { store.updateSettings({ extraHolidays: [...new Set([...st.extraHolidays, newHol])].sort() }); setNewHol(''); }}><Plus size={16} /> Agregar</button>
              </div>
              <ul className="list" style={{ margin: '0 -20px' }}>
                {st.extraHolidays.length === 0 && <li className="muted small">No hay días inhábiles adicionales.</li>}
                {st.extraHolidays.map((d) => (
                  <li key={d}>
                    <div className="grow">{fmtDate(d, { long: true, weekday: true })}</div>
                    <button className="btn ghost icon sm" aria-label="Quitar" onClick={() => store.updateSettings({ extraHolidays: st.extraHolidays.filter((x) => x !== d) })}><X size={15} /></button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><h3>Feriados nacionales {year}</h3></div>
            <ul className="list">
              {[...peruHolidays(year).entries()].sort().map(([d, n]) => (
                <li key={d}><div className="grow"><div className="title">{n}</div><div className="meta">{fmtDate(d, { long: true, weekday: true })}</div></div></li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === 'datos' && (
        <div className="grid cols-2">
          <div className="card">
            <div className="card-head"><h3>Copias de seguridad</h3></div>
            <div className="card-body stack">
              <div className="small muted">Descarga todos los datos en un archivo JSON. Al restaurar, el respaldo se fusiona con los datos actuales: nada se duplica ni se borra.</div>
              <div className="row">
                <button className="btn primary" onClick={backup}><Download size={16} /> Descargar respaldo</button>
                <button className="btn" onClick={() => file.current?.click()}><Upload size={16} /> Restaurar respaldo</button>
                <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void restore(f); e.target.value = ''; }} />
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><h3>Datos previos del Bin</h3></div>
            <div className="card-body stack">
              <div className="small muted">Si el Bin de JSONBin ya tenía información antes de instalar Legal Management, se conservó intacta en una sección aparte. Puedes descargarla aquí.</div>
              <div><button className="btn" disabled={!s.code} onClick={legacy}><FileJson size={16} /> Descargar datos previos</button></div>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><h3>Datos de demostración</h3></div>
            <div className="card-body stack">
              <div className="small muted">Carga un estudio de ejemplo (clientes, expedientes, plazos, audiencias y honorarios) para conocer el sistema. Si este dispositivo está vinculado, los datos de ejemplo también se sincronizarán.</div>
              <div><button className="btn" onClick={() => setConfirm('demo')}><Database size={16} /> Cargar ejemplo</button></div>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><h3>Borrar datos de este dispositivo</h3></div>
            <div className="card-body stack">
              <div className="small muted">Elimina la copia local y desvincula este equipo. No borra nada de la nube ni de los demás dispositivos.</div>
              <div><button className="btn danger" onClick={() => setConfirm('wipe')}><Trash2 size={16} /> Borrar datos locales</button></div>
            </div>
          </div>
        </div>
      )}

      {confirm === 'wipe' && (
        <Confirm
          title="Borrar datos de este dispositivo"
          message={store.pendingCount() > 0 ? <>Hay <b>{store.pendingCount()} cambios sin sincronizar</b> que se perderán. ¿Continuar?</> : 'Se borrará la copia local y se desvinculará este equipo.'}
          confirmLabel="Borrar"
          onConfirm={() => { sync.disconnect(); store.wipeLocal(); store.setCurrentUser(null); location.assign('/'); }}
          onClose={() => setConfirm(null)}
        />
      )}
      {confirm === 'demo' && (
        <Confirm title="Cargar datos de demostración" danger={false} confirmLabel="Cargar" message="Se agregarán registros de ejemplo a los datos actuales." onConfirm={() => { loadDemo(); toast('Datos de ejemplo cargados.'); }} onClose={() => setConfirm(null)} />
      )}
    </>
  );
}
