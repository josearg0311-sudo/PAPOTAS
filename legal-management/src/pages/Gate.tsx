// Pantallas de inicio: bienvenida, selección de usuario y desbloqueo con PIN.
import { useState } from 'react';
import { Building2, Gavel, Link2, PlayCircle, ArrowLeft, Lock } from 'lucide-react';
import type { BaseRecord } from '../../shared/model.ts';
import { liveOf, store, useData } from '../lib/store.ts';
import { sync } from '../lib/sync.ts';
import { loadDemo } from '../lib/demo.ts';
import { Avatar, Toasts, toast } from '../components/ui.tsx';
import { pinHash } from './Security.tsx';
import { PREVIEW } from '../lib/storage-polyfill.ts';

const ONBOARD_KEY = 'lm:onboarded:v1';
export const isOnboarded = () => localStorage.getItem(ONBOARD_KEY) === '1';
const finish = () => localStorage.setItem(ONBOARD_KEY, '1');

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="splash">
      <div className="splash-card">
        <div className="brand-mark" style={{ color: 'var(--gold-2)' }}><Gavel size={26} /></div>
        {children}
      </div>
      <Toasts />
    </div>
  );
}

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<'menu' | 'new' | 'link'>('menu');
  const [firm, setFirm] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  if (mode === 'new') {
    return (
      <Shell>
        <h1>Nuevo estudio</h1>
        <p className="muted">Configura lo básico; podrás completar el resto en Configuración.</p>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return toast('Escribe tu nombre.', 'error');
            store.updateSettings({ firmName: firm.trim() || 'Estudio Jurídico' });
            const me = store.save('team', { name: name.trim(), role: 'Administrador', position: 'Socio', active: true, color: '#142638' });
            store.setCurrentUser(me.id);
            finish();
            onDone();
          }}
        >
          <div className="field"><label>Nombre del estudio</label><input autoFocus value={firm} onChange={(e) => setFirm(e.target.value)} placeholder="Estudio Jurídico Mendoza & Asociados" /></div>
          <div className="field"><label>Tu nombre</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre y apellidos" /></div>
          <div className="row">
            <button type="button" className="btn ghost" onClick={() => setMode('menu')}><ArrowLeft size={16} /> Atrás</button>
            <div className="spacer" />
            <button className="btn primary">Comenzar</button>
          </div>
        </form>
      </Shell>
    );
  }

  if (mode === 'link') {
    return (
      <Shell>
        <h1>Vincular dispositivo</h1>
        <p className="muted">En un dispositivo ya vinculado abre Configuración → Sincronización → «Copiar código», y pégalo aquí.</p>
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await sync.link(code);
              finish();
              toast('Dispositivo vinculado.');
              onDone();
            } catch (err) {
              toast((err as Error).message, 'error');
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="field"><label>Código de vinculación</label><input autoFocus className="mono" style={{ textTransform: 'uppercase', letterSpacing: '.08em', fontSize: 16 }} value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX" /></div>
          <div className="row">
            <button type="button" className="btn ghost" onClick={() => setMode('menu')}><ArrowLeft size={16} /> Atrás</button>
            <div className="spacer" />
            <button className="btn primary" disabled={busy || code.replace(/[^a-z0-9]/gi, '').length < 16}>{busy ? 'Vinculando…' : 'Vincular'}</button>
          </div>
        </form>
      </Shell>
    );
  }

  return (
    <Shell>
      <h1>Legal Management</h1>
      <p className="muted" style={{ marginBottom: 20 }}>Sistema integral de gestión para estudios jurídicos.</p>
      {PREVIEW ? (
        <div className="callout" style={{ marginBottom: 12 }}>Los datos se guardan en la nube de este enlace: ábrelo en tu celular, tablet o computadora y verás lo mismo.</div>
      ) : (
      <button className="choice" onClick={() => setMode('link')}>
        <span className="ico"><Link2 size={19} /></span>
        <span><b>Ya uso Legal Management en otro dispositivo</b><span>Vincula este equipo con el código del estudio y trabaja con los mismos datos.</span></span>
      </button>
      )}
      <button className="choice" onClick={() => setMode('new')}>
        <span className="ico"><Building2 size={19} /></span>
        <span><b>Empezar un estudio nuevo</b><span>Crea tu usuario administrador. Luego podrás activar la sincronización.</span></span>
      </button>
      <button className="choice" onClick={() => { loadDemo(); finish(); onDone(); }}>
        <span className="ico"><PlayCircle size={19} /></span>
        <span><b>Explorar con datos de ejemplo</b><span>Un estudio ficticio para conocer todos los módulos.</span></span>
      </button>
    </Shell>
  );
}

export function UserSelect({ onDone }: { onDone: (m: BaseRecord) => void }) {
  const data = useData();
  const team = liveOf(data, 'team').filter((m) => m.active !== false);
  return (
    <Shell>
      <h1>¿Quién eres?</h1>
      <p className="muted" style={{ marginBottom: 16 }}>Elige tu usuario. Cada cambio quedará registrado a tu nombre.</p>
      {team.map((m) => (
        <button key={m.id} className="choice" onClick={() => onDone(m)}>
          <Avatar name={String(m.name)} color={String(m.color ?? '')} />
          <span><b>{String(m.name)}</b><span>{String(m.role)}{m.pinHash ? ' · con PIN' : ''}</span></span>
        </button>
      ))}
    </Shell>
  );
}

export function PinScreen({ member, onUnlock, onSwitch }: { member: BaseRecord; onUnlock: () => void; onSwitch: () => void }) {
  const [pin, setPin] = useState('');
  const [tries, setTries] = useState(0);
  const [waitUntil, setWaitUntil] = useState(0);
  const check = async (value: string) => {
    if (Date.now() < waitUntil) return toast('Demasiados intentos. Espera unos segundos.', 'error');
    if ((await pinHash(member.id, value)) === member.pinHash) {
      store.logEvent('Inicio de sesión', `${member.name} desbloqueó la aplicación`);
      onUnlock();
    } else {
      const n = tries + 1;
      setTries(n);
      setPin('');
      if (n >= 5) {
        setWaitUntil(Date.now() + 30000);
        store.logEvent('Seguridad', `5 intentos fallidos de PIN para ${member.name}`);
        setTries(0);
      }
      toast('PIN incorrecto.', 'error');
    }
  };
  return (
    <Shell>
      <div className="row" style={{ marginTop: 16 }}>
        <Avatar name={String(member.name)} color={String(member.color ?? '')} size="lg" />
        <div><h1 style={{ marginTop: 0, fontSize: 22 }}>{String(member.name)}</h1><div className="muted small"><Lock size={12} /> Aplicación bloqueada</div></div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void check(pin); }}>
        <div className="field" style={{ marginTop: 20 }}>
          <label htmlFor="pin">PIN</label>
          <input id="pin" autoFocus type="password" inputMode="numeric" autoComplete="current-password" maxLength={8} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} style={{ fontSize: 22, letterSpacing: '.4em', textAlign: 'center', height: 54 }} />
        </div>
        <div className="row" style={{ marginTop: 16 }}>
          <button type="button" className="btn ghost" onClick={onSwitch}>Cambiar de usuario</button>
          <div className="spacer" />
          <button className="btn primary" disabled={pin.length < 4}>Desbloquear</button>
        </div>
      </form>
    </Shell>
  );
}
