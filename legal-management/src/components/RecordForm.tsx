import { type ReactNode, useMemo, useState } from 'react';
import type { BaseRecord, Dataset } from '../../shared/model.ts';
import { type EntityDef, type FieldDef, art, clientOf, feeBalance, findById, nuevo, refRecord } from '../lib/entities.ts';
import { liveOf, store, useData } from '../lib/store.ts';
import { money } from '../lib/format.ts';
import { Modal, toast } from './ui.tsx';

export function refOptions(data: Dataset, clientId?: unknown): { group: string; items: { value: string; label: string }[] }[] {
  const client = (id: unknown) => findById(data, 'clients', id)?.name ?? '';
  const mine = (r: BaseRecord) => !clientId || r.clientId === clientId;
  const sortBy = (a: BaseRecord, b: BaseRecord) => String(b.updatedAt).localeCompare(String(a.updatedAt));
  return [
    {
      group: 'Expedientes judiciales',
      items: [...liveOf(data, 'cases')].filter(mine).sort(sortBy).map((c) => ({ value: `case:${c.id}`, label: `${c.number} — ${client(c.clientId)}` })),
    },
    {
      group: 'Procedimientos administrativos',
      items: [...liveOf(data, 'procedures')].filter(mine).sort(sortBy).map((p) => ({ value: `procedure:${p.id}`, label: `${p.number} (${p.entity}) — ${client(p.clientId)}` })),
    },
    {
      group: 'Asuntos',
      items: [...liveOf(data, 'matters')].filter(mine).sort(sortBy).map((m) => ({ value: `matter:${m.id}`, label: `${m.title} — ${client(m.clientId)}` })),
    },
  ];
}

const MODE_LABEL: Record<string, string> = { habiles: 'Días hábiles', calendario: 'Días calendario' };

export function FieldInput({ field, value, onChange, data, values = {} }: { field: FieldDef; value: unknown; onChange: (v: unknown) => void; data: Dataset; values?: Record<string, unknown> }) {
  const v = value ?? '';
  const id = `f-${field.key}`;
  switch (field.type) {
    case 'textarea':
      return <textarea id={id} value={String(v)} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />;
    case 'select':
      return (
        <select id={id} value={String(v)} onChange={(e) => onChange(e.target.value)}>
          {!field.required && <option value="">—</option>}
          {field.options?.map((o) => (
            <option key={o} value={o}>
              {MODE_LABEL[o] ?? o}
            </option>
          ))}
        </select>
      );
    case 'area':
      return (
        <select id={id} value={String(v)} onChange={(e) => onChange(e.target.value)}>
          <option value="">—</option>
          {data.settings.matterTypes.map((o) => (
            <option key={o}>{o}</option>
          ))}
          {v && !data.settings.matterTypes.includes(String(v)) && <option>{String(v)}</option>}
        </select>
      );
    case 'client':
      return (
        <select id={id} value={String(v)} onChange={(e) => onChange(e.target.value)}>
          <option value="">— Seleccionar cliente —</option>
          {[...liveOf(data, 'clients')]
            .sort((a, b) => String(a.name).localeCompare(String(b.name)))
            .map((c) => (
              <option key={c.id} value={c.id}>
                {String(c.name)}
                {c.docNumber ? ` · ${c.docNumber}` : ''}
              </option>
            ))}
        </select>
      );
    case 'member':
      return (
        <select id={id} value={String(v)} onChange={(e) => onChange(e.target.value)}>
          <option value="">— Sin asignar —</option>
          {liveOf(data, 'team')
            .filter((m) => m.active !== false || m.id === v)
            .map((m) => (
              <option key={m.id} value={m.id}>
                {String(m.name)}
              </option>
            ))}
        </select>
      );
    case 'matter':
      return (
        <select id={id} value={String(v)} onChange={(e) => onChange(e.target.value)}>
          <option value="">— Ninguno —</option>
          {liveOf(data, 'matters').filter((m) => !values.clientId || m.clientId === values.clientId).map((m) => (
            <option key={m.id} value={m.id}>
              {String(m.title)}
            </option>
          ))}
        </select>
      );
    case 'ref':
      return (
        <select id={id} value={String(v)} onChange={(e) => onChange(e.target.value)}>
          <option value="">{values.clientId ? '— Ninguno (asunto general del cliente) —' : '— Elige primero el cliente o un expediente —'}</option>
          {refOptions(data, values.clientId).map((g) =>
            g.items.length ? (
              <optgroup key={g.group} label={g.group}>
                {g.items.map((i) => (
                  <option key={i.value} value={i.value}>
                    {i.label}
                  </option>
                ))}
              </optgroup>
            ) : null,
          )}
        </select>
      );
    case 'fee':
      return (
        <select id={id} value={String(v)} onChange={(e) => onChange(e.target.value)}>
          <option value="">— Seleccionar honorario —</option>
          {liveOf(data, 'fees').filter((f) => !values.clientId || f.clientId === values.clientId).map((f) => {
            const b = feeBalance(data, f);
            return (
              <option key={f.id} value={f.id}>
                {String(f.concept)} — {findById(data, 'clients', f.clientId)?.name as string} (saldo {money(b.balance, String(f.currency))})
              </option>
            );
          })}
        </select>
      );
    case 'checkbox':
      return (
        <label className="check">
          <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} /> {field.label}
        </label>
      );
    case 'money':
    case 'number':
      return (
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={field.type === 'money' ? '0.01' : '1'}
          min="0"
          value={v === '' ? '' : String(v)}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        />
      );
    case 'color':
      return <input id={id} type="color" value={String(v || '#2C5D8A')} onChange={(e) => onChange(e.target.value)} />;
    default:
      return <input id={id} type={field.type} value={String(v)} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />;
  }
}

export interface RecordFormProps {
  def: EntityDef;
  record?: BaseRecord | null;
  initial?: Record<string, unknown>;
  onClose: () => void;
  onSaved?: (r: BaseRecord) => void;
  /** Ajusta valores antes de guardar (p. ej., calcular vencimientos). */
  transform?: (v: Record<string, unknown>, data: Dataset) => Record<string, unknown>;
  /** Contenido extra bajo los campos (vista previa, opciones). */
  extra?: (v: Record<string, unknown>, set: (k: string, val: unknown) => void) => ReactNode;
  validate?: (v: Record<string, unknown>, data: Dataset) => string | null;
  /** Solo al crear: convierte un formulario en varios registros (p. ej., cuotas). */
  expand?: (v: Record<string, unknown>, data: Dataset) => Record<string, unknown>[];
}

/** Los campos que empiezan con «_» son opciones del formulario, no datos. */
const stripOptions = (v: Record<string, unknown>) => Object.fromEntries(Object.entries(v).filter(([k]) => !k.startsWith('_')));

export function RecordForm({ def, record, initial, onClose, onSaved, transform, extra, validate, expand }: RecordFormProps) {
  const data = useData();
  const [values, setValues] = useState<Record<string, unknown>>(() => {
    const v: Record<string, unknown> = { ...(def.defaults?.() ?? {}), ...(initial ?? {}), ...(record ?? {}) };
    if (!v.clientId && def.fields.some((f) => f.key === 'clientId')) {
      const c = clientOf(data, v as BaseRecord);
      if (c) v.clientId = c.id;
    }
    return v;
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: string, val: unknown) => setValues((s) => ({ ...s, [k]: val }));

  const fields = useMemo(() => def.fields.filter((f) => !f.show || f.show(values)), [def, values]);

  // Al elegir expediente, completa el cliente si el formulario lo tiene vacío.
  const onFieldChange = (f: FieldDef, val: unknown) => {
    set(f.key, val);
    if (f.type === 'client') {
      // Al cambiar de cliente, se sueltan los vínculos que eran de otro cliente.
      const r = refRecord(data, values.ref);
      if (r && r.clientId !== val) set('ref', '');
      const fee = findById(data, 'fees', values.feeId);
      if (fee && fee.clientId !== val) set('feeId', '');
      const m = findById(data, 'matters', values.matterId);
      if (m && m.clientId !== val && f.key === 'clientId') set('matterId', '');
    }
    if (f.type === 'fee' && typeof val === 'string' && !values.clientId) {
      const fee = findById(data, 'fees', val);
      if (fee?.clientId) set('clientId', fee.clientId);
    }
    if (f.type === 'ref' && typeof val === 'string' && def.fields.some((x) => x.key === 'clientId') && !values.clientId) {
      const [kind, id] = val.split(':');
      const col = kind === 'case' ? 'cases' : kind === 'procedure' ? 'procedures' : 'matters';
      const r = findById(data, col, id);
      if (r?.clientId) set('clientId', r.clientId);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    for (const f of fields) {
      const val = values[f.key];
      if (f.required && (val === undefined || val === null || val === '')) errs[f.key] = 'Campo obligatorio';
      if (f.type === 'email' && val && !/^\S+@\S+\.\S+$/.test(String(val))) errs[f.key] = 'Correo no válido';
      if (f.type === 'url' && val && !/^https?:\/\//i.test(String(val))) errs[f.key] = 'Debe empezar con https://';
      if ((f.type === 'money' || f.type === 'number') && val !== '' && val !== undefined && Number(val) < 0) errs[f.key] = 'No puede ser negativo';
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const custom = validate?.(values, data);
    if (custom) {
      toast(custom, 'error');
      return;
    }
    const clean: Record<string, unknown> = { ...values };
    for (const k of Object.keys(clean)) if (typeof clean[k] === 'string') clean[k] = (clean[k] as string).trim();
    const final = transform ? transform(clean, data) : clean;
    const many = !record && expand ? expand(final, data) : [final];
    const saved = many.map((v) => store.save(def.collection, stripOptions(v)));
    toast(
      record
        ? `Se actualizó ${art(def)} ${def.singular}.`
        : saved.length > 1
          ? `Se registraron ${saved.length} ${def.plural.toLowerCase()}.`
          : `Se registró ${art(def)} ${def.singular}.`,
    );
    onSaved?.(saved[0]);
    onClose();
  };

  return (
    <Modal
      title={record ? `Editar ${def.singular}` : nuevo(def)}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="record-form" className="btn primary">
            {record ? 'Guardar cambios' : 'Registrar'}
          </button>
        </>
      }
    >
      <form id="record-form" onSubmit={submit} noValidate>
        <div className="form-grid">
          {fields.map((f) => (
            <div key={f.key} className={`field ${f.wide || f.type === 'textarea' ? 'wide' : ''} ${errors[f.key] ? 'invalid' : ''}`}>
              {f.type !== 'checkbox' && (
                <label htmlFor={`f-${f.key}`}>
                  {f.label} {f.required && <span className="req">*</span>}
                </label>
              )}
              <FieldInput field={f} value={values[f.key]} onChange={(v) => onFieldChange(f, v)} data={data} values={values} />
              {errors[f.key] ? <span className="err">{errors[f.key]}</span> : f.help ? <span className="help">{f.help}</span> : null}
            </div>
          ))}
        </div>
        {extra && <div style={{ marginTop: 16 }}>{extra(values, set)}</div>}
      </form>
    </Modal>
  );
}
