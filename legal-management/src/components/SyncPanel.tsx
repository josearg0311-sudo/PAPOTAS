import { useEffect, useState } from 'react';
import { Cloud, CloudOff, Copy, Link2, LogOut, RefreshCw, ShieldCheck, Sparkles, KeyRound } from 'lucide-react';
import { sync, useSync, type SyncStatus } from '../lib/sync.ts';
import { store, useData } from '../lib/store.ts';
import { relativeTime } from '../lib/dates.ts';
import { Confirm, toast, useNow } from './ui.tsx';
import { PREVIEW } from '../lib/storage-polyfill.ts';

export const STATUS_TEXT: Record<SyncStatus, { label: string; dot: string }> = {
  disconnected: { label: 'Sin vincular', dot: 'st-off' },
  idle: { label: 'Sincronizado', dot: 'st-ok' },
  syncing: { label: 'Sincronizando…', dot: 'st-sync' },
  offline: { label: 'Sin conexión', dot: 'st-off' },
  error: { label: 'Error de sincronización', dot: 'st-err' },
  unauthorized: { label: 'Código no válido', dot: 'st-err' },
};

export function SyncPanel() {
  const s = useSync();
  useData();
  useNow(10000);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [server, setServer] = useState<{ initialized: boolean; legacyDetected: boolean } | null>(null);
  const [serverErr, setServerErr] = useState<string | null>(null);
  const [setupPin, setSetupPin] = useState('');

  useEffect(() => {
    if (s.code || PREVIEW) return;
    sync
      .status()
      .then((r) => {
        setServer(r);
        setServerErr(null);
      })
      .catch((e: Error) => setServerErr(e.message));
  }, [s.code]);

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true);
    try {
      await fn();
      if (ok) toast(ok);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!s.code) return;
    try {
      await navigator.clipboard.writeText(s.code);
      toast('Código copiado. Pégalo en el otro dispositivo.');
    } catch {
      toast('No se pudo copiar automáticamente; selecciona el código y cópialo.', 'error');
    }
  };

  const st = STATUS_TEXT[s.status];
  const connection = !s.online ? 'Sin internet' : s.status === 'error' || s.status === 'unauthorized' ? 'Con incidencias' : s.code || s.backend === 'artifact' ? 'Conectado' : 'Disponible';

  return (
    <div className="stack">
      <div className="sync-grid">
        <div>
          <div className="k">Conexión</div>
          <div className="v">
            {s.online ? <Cloud size={16} color="var(--ok)" /> : <CloudOff size={16} color="var(--muted)" />} {connection}
          </div>
        </div>
        <div>
          <div className="k">Estado</div>
          <div className="v">
            <span className={`dot ${st.dot}`} /> {st.label}
          </div>
        </div>
        <div>
          <div className="k">Última sincronización</div>
          <div className="v">{relativeTime(s.lastSync)}</div>
        </div>
        <div>
          <div className="k">Cambios pendientes</div>
          <div className="v">{s.pending === 0 ? 'Ninguno' : s.code ? `${s.pending} por subir` : `${s.pending} solo en este equipo`}</div>
        </div>
      </div>

      {s.lastError && s.status !== 'idle' && <div className="callout danger">{s.lastError}</div>}

      {s.backend === 'artifact' ? (
        <>
          <div className="callout ok">
            <ShieldCheck size={18} />
            <div>Los datos del estudio se guardan en la base de datos de este enlace y se comparten automáticamente: abre el mismo enlace en tu celular, tablet o computadora. Cada cambio se sube solo; este dispositivo también guarda una copia para trabajar sin conexión.</div>
          </div>
          <div className="row">
            <button className="btn primary" disabled={busy || s.status === 'syncing'} onClick={() => run(() => sync.syncNow(), 'Sincronización completada.')}>
              <RefreshCw size={16} className={s.status === 'syncing' ? 'spin' : ''} /> Sincronizar ahora
            </button>
          </div>
          <div className="small muted">Este dispositivo: <b>{store.device.name}</b></div>
        </>
      ) : s.backend === 'local' ? (
        <div className="callout warn">Este navegador no pudo conectarse a la nube del enlace: los datos se guardan solo en este dispositivo.</div>
      ) : s.code ? (
        <>
          <div>
            <div className="small muted" style={{ marginBottom: 6 }}>
              Código de vinculación de dispositivos
            </div>
            <div className="code-box" data-testid="sync-code">
              {s.code}
            </div>
            <div className="small muted" style={{ marginTop: 8 }}>
              Ingresa este código en otro celular, tablet o computadora para compartir los mismos datos. Trátalo como una contraseña: quien lo tenga accede a la información del estudio.
            </div>
          </div>
          <div className="row">
            <button className="btn primary" disabled={busy || s.status === 'syncing'} onClick={() => run(() => sync.syncNow(), 'Sincronización completada.')}>
              <RefreshCw size={16} className={s.status === 'syncing' ? 'spin' : ''} /> Sincronizar ahora
            </button>
            <button className="btn" onClick={copy}>
              <Copy size={16} /> Copiar código
            </button>
            <button className="btn" onClick={() => setConfirmRotate(true)} disabled={busy}>
              <KeyRound size={16} /> Cambiar código
            </button>
            <div className="spacer" />
            <button className="btn danger" onClick={() => setConfirmDisconnect(true)}>
              <LogOut size={16} /> Desconectar
            </button>
          </div>
          <div className="small muted">
            Este dispositivo: <b>{store.device.name}</b> · Revisión de datos {s.revision}
          </div>
        </>
      ) : (
        <>
          <div className="callout">
            <ShieldCheck size={18} />
            <div>
              Los datos se guardan en este dispositivo y, al vincularlo, se sincronizan de forma segura con el Bin de JSONBin del estudio a través del servidor. La clave maestra nunca llega al navegador.
            </div>
          </div>
          <div className="field">
            <label htmlFor="link-code">Vincular con un código existente</label>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <input id="link-code" className="input mono" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }} placeholder="XXXX-XXXX-XXXX-XXXX" value={code} onChange={(e) => setCode(e.target.value)} />
              <button className="btn primary" disabled={busy || code.replace(/[^a-z0-9]/gi, '').length < 16} onClick={() => run(() => sync.link(code), 'Dispositivo vinculado. Datos sincronizados.')}>
                <Link2 size={16} /> Vincular
              </button>
            </div>
          </div>
          {serverErr && <div className="callout warn">No se pudo consultar el servidor de sincronización: {serverErr}</div>}
          {server && !server.initialized && (
            <div className="card" style={{ padding: 16, background: '#fcfbf8' }}>
              <b>Primer dispositivo del estudio</b>
              <p className="small muted" style={{ margin: '4px 0 12px' }}>
                El Bin todavía no tiene un espacio de Legal Management. Al crearlo se genera el código de vinculación y se suben los datos de este dispositivo.
                {server.legacyDetected && ' El Bin ya contiene información: se conservará íntegra en una sección aparte («datos previos») y no se sobrescribirá.'}
              </p>
              <div className="row">
                <input className="input" style={{ maxWidth: 220 }} placeholder="PIN de instalación (si se configuró)" value={setupPin} onChange={(e) => setSetupPin(e.target.value)} />
                <button className="btn gold" disabled={busy} onClick={() => run(() => sync.setup(setupPin || undefined), 'Espacio creado. Guarda el código de vinculación.')}>
                  <Sparkles size={16} /> Crear espacio de trabajo
                </button>
              </div>
            </div>
          )}
          {server?.initialized && <div className="small muted">El espacio de trabajo ya existe en el servidor: pide el código a un dispositivo vinculado (Configuración → Sincronización → Copiar código).</div>}
        </>
      )}

      {confirmDisconnect && (
        <Confirm
          title="Desconectar este dispositivo"
          message="Este dispositivo dejará de sincronizar. Los datos actuales seguirán aquí y en la nube; podrás volver a vincularlo con el código."
          confirmLabel="Desconectar"
          onConfirm={() => sync.disconnect()}
          onClose={() => setConfirmDisconnect(false)}
        />
      )}
      {confirmRotate && (
        <Confirm
          title="Generar un código nuevo"
          message="El código actual dejará de funcionar y los demás dispositivos tendrán que vincularse otra vez con el nuevo. Úsalo si el código se compartió con alguien que ya no debe acceder."
          confirmLabel="Generar código"
          onConfirm={() => run(() => sync.rotate(), 'Código nuevo generado.')}
          onClose={() => setConfirmRotate(false)}
        />
      )}
    </div>
  );
}
