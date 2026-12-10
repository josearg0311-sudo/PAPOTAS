import { type ReactNode, useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { X, Inbox, AlertTriangle } from 'lucide-react';
import { initials } from '../lib/format.ts';

export function Modal({ title, onClose, children, footer, size }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; size?: 'sm' }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return createPortal(
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${size ?? ''}`} role="dialog" aria-modal="true">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn ghost icon sm" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function Confirm({ title, message, confirmLabel = 'Eliminar', onConfirm, onClose, danger = true }: { title: string; message: ReactNode; confirmLabel?: string; onConfirm: () => void; onClose: () => void; danger?: boolean }) {
  return (
    <Modal
      title={title}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button
            className={`btn ${danger ? 'danger solid' : 'primary'}`}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
        {danger && <AlertTriangle size={20} color="var(--danger)" style={{ flexShrink: 0 }} />}
        <div>{message}</div>
      </div>
    </Modal>
  );
}

export function Empty({ title, text, icon, action }: { title: string; text?: string; icon?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      {icon ?? <Inbox size={40} strokeWidth={1.4} />}
      <h4>{title}</h4>
      {text && <div className="small">{text}</div>}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  );
}

const TONES: Record<string, string> = {
  // Estados → color de la insignia
  Activo: 'ok', Prospecto: 'info', Inactivo: '',
  Abierto: 'info', 'En curso': 'info', 'En espera': 'warn', Cerrado: '',
  'En trámite': 'info', 'Con sentencia': 'gold', 'En apelación': 'warn', 'En casación': 'warn', 'En ejecución': 'gold', Suspendido: 'warn', Archivado: '', Concluido: 'ok',
  'En evaluación': 'info', Resuelto: 'ok', Apelado: 'warn',
  Pendiente: 'warn', 'En revisión': 'info', Completada: 'ok', Cumplido: 'ok', 'No aplica': '', Vencido: 'danger',
  'Pendiente de revisión': 'danger', Revisada: 'info', Atendida: 'ok',
  Programada: 'info', Realizada: 'ok', Reprogramada: 'warn', Cancelada: '',
  Pagado: 'ok', Parcial: 'gold',
  Alta: 'danger', Media: 'warn', Baja: '',
};

export function StatusBadge({ value }: { value: unknown }) {
  if (!value) return <span className="muted">—</span>;
  const v = String(value);
  return <span className={`badge ${TONES[v] ?? ''}`}>{v}</span>;
}

export function Avatar({ name, color, size }: { name: string; color?: string; size?: 'lg' }) {
  return (
    <span className={`avatar ${size ?? ''}`} style={{ background: color || undefined }} title={name}>
      {initials(name)}
    </span>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} className={value === t.id ? 'active' : ''} onClick={() => onChange(t.id)}>
          {t.label}
          {t.count !== undefined && <span className="n">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Seg<T extends string>({ options, value, onChange }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={o.id} type="button" className={value === o.id ? 'active' : ''} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PageHead({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · Legal Management`;
  }, [title]);
  return (
    <div className="page-head">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="actions no-print">{actions}</div>}
    </div>
  );
}

// ---- Toasts ----
type ToastAction = { label: string; run: () => void };
type Toast = { id: number; text: string; kind?: 'error'; action?: ToastAction };
let toasts: Toast[] = [];
const toastListeners = new Set<() => void>();
const dropToast = (id: number) => {
  toasts = toasts.filter((x) => x.id !== id);
  toastListeners.forEach((l) => l());
};
/** Aviso breve; con `action` muestra un botón (p. ej., «Deshacer»). */
export function toast(text: string, kind?: 'error', action?: ToastAction) {
  const t = { id: Date.now() + Math.random(), text, kind, action };
  toasts = [...toasts, t];
  toastListeners.forEach((l) => l());
  setTimeout(() => dropToast(t.id), action ? 6000 : 3200);
}
export function Toasts() {
  const list = useSyncExternalStore(
    (l) => {
      toastListeners.add(l);
      return () => toastListeners.delete(l);
    },
    () => toasts,
  );
  return (
    <div className="toast-wrap" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className={`toast ${t.kind ?? ''}`}>
          <span>{t.text}</span>
          {t.action && (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                t.action!.run();
                dropToast(t.id);
              }}
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export function useNow(ms = 30000): number {
  const [n, setN] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setN(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return n;
}
