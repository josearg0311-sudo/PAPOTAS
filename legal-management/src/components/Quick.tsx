// Acciones de un toque: marcar como hecho (con «Deshacer») y recordatorios por WhatsApp.
import { Check, MessageCircle } from 'lucide-react';
import type { BaseRecord, CollectionName, Dataset } from '../../shared/model.ts';
import { store } from '../lib/store.ts';
import { fmtDate, today } from '../lib/dates.ts';
import { money, waLink } from '../lib/format.ts';
import { toast } from './ui.tsx';

/** Qué significa «hecho» en cada módulo. */
const DONE: Partial<Record<CollectionName, { patch: Record<string, unknown>; msg: string }>> = {
  deadlines: { patch: { status: 'Cumplido' }, msg: 'Plazo marcado como cumplido.' },
  tasks: { patch: { status: 'Completada' }, msg: 'Tarea completada.' },
  events: { patch: { status: 'Realizada' }, msg: 'Marcada como realizada.' },
  notes: { patch: { followUpDone: true }, msg: 'Seguimiento hecho.' },
  notifications: { patch: { status: 'Revisada' }, msg: 'Notificación marcada como revisada.' },
};

export function markDone(name: CollectionName, rec: BaseRecord) {
  const d = DONE[name];
  if (!d) return;
  const prev = Object.fromEntries(Object.keys(d.patch).map((k) => [k, rec[k] ?? null]));
  store.save(name, { id: rec.id, ...d.patch }, 'Marcado como hecho');
  toast(d.msg, undefined, { label: 'Deshacer', run: () => store.save(name, { id: rec.id, ...prev }, 'Deshizo «hecho»') });
}

export function DoneCheck({ name, rec, title }: { name: CollectionName; rec: BaseRecord; title?: string }) {
  const label = title ?? (name === 'deadlines' ? 'Marcar cumplido' : name === 'events' ? 'Marcar realizada' : name === 'notifications' ? 'Marcar revisada' : 'Marcar hecho');
  return (
    <button
      type="button"
      className="done-check"
      title={label}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        markDone(name, rec);
      }}
    >
      <Check size={14} strokeWidth={3} />
    </button>
  );
}

// ---- Mensajes para el cliente ----

const greet = (c: BaseRecord) => `Estimado(a) ${String(c.contactPerson || c.name).trim()}`;
const sign = (data: Dataset) => `\n\nAtentamente,\n${data.settings.firmName}`;

export function paymentMessage(data: Dataset, c: BaseRecord, fee: BaseRecord, balance: number): string {
  const due = fee.dueAt ? String(fee.dueAt) : '';
  const when = !due ? '' : due < today() ? `, vencido el ${fmtDate(due)}` : `, con vencimiento el ${fmtDate(due)}`;
  return `${greet(c)}:\n\nLe recordamos el saldo pendiente de ${money(balance, String(fee.currency ?? data.settings.currency))} por «${String(fee.concept)}»${when}.\n\nSi ya realizó el pago, le agradeceremos enviarnos la constancia por este medio.${sign(data)}`;
}

export function eventMessage(data: Dataset, c: BaseRecord, ev: BaseRecord): string {
  const hour = ev.startTime ? ` a las ${ev.startTime}` : '';
  const where = ev.location ? `\nLugar / enlace: ${ev.location}` : '';
  return `${greet(c)}:\n\nLe recordamos su ${String(ev.kind ?? 'cita').toLowerCase()} «${String(ev.title)}» el ${fmtDate(String(ev.date), { long: true, weekday: true })}${hour}.${where}${sign(data)}`;
}

export function WhatsAppButton({ phone, text, label, small = true }: { phone: unknown; text: string; label?: string; small?: boolean }) {
  const href = waLink(phone, text);
  if (!href) return null;
  return (
    <a
      className={`btn ${small ? 'sm' : ''} ${label ? '' : 'icon'} wa`}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title="Enviar recordatorio por WhatsApp"
      onClick={(e) => e.stopPropagation()}
    >
      <MessageCircle size={15} />
      {label}
    </a>
  );
}
