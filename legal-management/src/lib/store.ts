// Almacén local-first: los datos viven en el dispositivo (localStorage) y se
// sincronizan con JSONBin a través de la Netlify Function.
import { useSyncExternalStore } from 'react';
import { COLLECTIONS, type BaseRecord, type ChangeSet, type CollectionName, type Dataset, type Settings, emptyDataset } from '../../shared/model.ts';
import { isNewer, mergeDatasets, mergeRecords, mergeSettings, normalizeDataset } from '../../shared/merge.ts';
import { uid } from './format.ts';

const DATA_KEY = 'lm:data:v1';
const OUTBOX_KEY = 'lm:outbox:v1';
const DEVICE_KEY = 'lm:device:v1';
const USER_KEY = 'lm:user:v1';

export interface Device {
  id: string;
  name: string;
}

function guessDeviceName(): string {
  const ua = navigator.userAgent;
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Linux';
  const kind = /Mobi|iPhone|Android/.test(ua) ? 'Celular' : /iPad|Tablet/.test(ua) ? 'Tablet' : 'Computadora';
  return `${kind} ${os}`;
}

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Cambios aún no confirmados por el servidor: id de registro → updatedAt. */
type Outbox = { records: Partial<Record<CollectionName, Record<string, string>>>; settings?: string };

type Listener = () => void;

class Store {
  data: Dataset;
  outbox: Outbox;
  device: Device;
  currentUserId: string | null;
  private listeners = new Set<Listener>();
  private changeListeners = new Set<Listener>();
  private saveTimer: number | undefined;

  constructor() {
    this.data = normalizeDataset(loadJSON(DATA_KEY, emptyDataset()));
    this.outbox = loadJSON<Outbox>(OUTBOX_KEY, { records: {} });
    let device = loadJSON<Device | null>(DEVICE_KEY, null);
    if (!device?.id) {
      device = { id: uid('dev_'), name: guessDeviceName() };
      localStorage.setItem(DEVICE_KEY, JSON.stringify(device));
    }
    this.device = device;
    this.currentUserId = localStorage.getItem(USER_KEY);
    window.addEventListener('storage', (e) => {
      // Otra pestaña del mismo navegador cambió los datos.
      if (e.key === DATA_KEY && e.newValue) {
        this.data = mergeDatasets(this.data, normalizeDataset(JSON.parse(e.newValue)));
        this.emit();
      }
    });
  }

  subscribe = (l: Listener) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  /** Avisos de cambios locales (para disparar la sincronización). */
  onLocalChange(l: Listener) {
    this.changeListeners.add(l);
    return () => this.changeListeners.delete(l);
  }

  private emit() {
    this.data = { ...this.data };
    for (const l of this.listeners) l();
  }

  private persist() {
    window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => this.flush(), 150);
  }

  flush() {
    window.clearTimeout(this.saveTimer);
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(this.data));
      localStorage.setItem(OUTBOX_KEY, JSON.stringify(this.outbox));
    } catch (e) {
      console.error('No se pudo guardar en el dispositivo', e);
    }
  }

  setDeviceName(name: string) {
    this.device = { ...this.device, name };
    localStorage.setItem(DEVICE_KEY, JSON.stringify(this.device));
    this.emit();
  }

  setCurrentUser(id: string | null) {
    this.currentUserId = id;
    if (id) localStorage.setItem(USER_KEY, id);
    else localStorage.removeItem(USER_KEY);
    this.emit();
  }

  get currentUser(): BaseRecord | undefined {
    return this.data.collections.team.find((m) => m.id === this.currentUserId && !m.deletedAt);
  }

  private now(): string {
    // Garantiza marcas estrictamente crecientes en este dispositivo.
    const n = new Date().toISOString();
    return n;
  }

  private mark(name: CollectionName, rec: BaseRecord) {
    const box = (this.outbox.records[name] ??= {});
    box[rec.id] = rec.updatedAt;
  }

  private putRaw(name: CollectionName, rec: BaseRecord) {
    const list = this.data.collections[name];
    const i = list.findIndex((r) => r.id === rec.id);
    const next = [...list];
    if (i >= 0) next[i] = rec;
    else next.push(rec);
    this.data.collections = { ...this.data.collections, [name]: next };
    this.mark(name, rec);
  }

  private audit(action: string, entity: CollectionName, rec: BaseRecord, detail?: string) {
    if (entity === 'audit') return;
    const now = this.now();
    const user = this.currentUser;
    const entry: BaseRecord = {
      id: uid('aud_'),
      createdAt: now,
      updatedAt: now,
      updatedBy: this.device.id,
      action,
      entity,
      entityId: rec.id,
      label: String(rec.title ?? rec.name ?? rec.number ?? rec.concept ?? rec.id).slice(0, 120),
      detail: detail ?? '',
      userId: user?.id ?? null,
      userName: String(user?.name ?? 'Sin usuario'),
      deviceId: this.device.id,
      deviceName: this.device.name,
    };
    this.putRaw('audit', entry);
  }

  /** Crea o actualiza un registro. */
  save<T extends Record<string, unknown>>(name: CollectionName, values: T & { id?: string }, detail?: string): BaseRecord {
    const now = this.now();
    const existing = values.id ? this.data.collections[name].find((r) => r.id === values.id) : undefined;
    const rec: BaseRecord = {
      ...(existing ?? {}),
      ...values,
      id: existing?.id ?? values.id ?? uid(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: existing && existing.updatedAt >= now ? new Date(Date.parse(existing.updatedAt) + 1).toISOString() : now,
      updatedBy: this.device.id,
      deletedAt: null,
    };
    this.putRaw(name, rec);
    this.audit(existing ? 'Modificó' : 'Creó', name, rec, detail);
    this.commit();
    return rec;
  }

  remove(name: CollectionName, id: string) {
    const existing = this.data.collections[name].find((r) => r.id === id);
    if (!existing) return;
    const now = this.now();
    const rec = { ...existing, deletedAt: now, updatedAt: existing.updatedAt >= now ? new Date(Date.parse(existing.updatedAt) + 1).toISOString() : now, updatedBy: this.device.id };
    this.putRaw(name, rec);
    this.audit('Eliminó', name, rec);
    this.commit();
  }

  /** Registra un evento de seguridad (inicio de sesión, sincronización, etc.). */
  logEvent(action: string, detail: string) {
    const now = this.now();
    const user = this.currentUser;
    this.putRaw('audit', {
      id: uid('aud_'),
      createdAt: now,
      updatedAt: now,
      updatedBy: this.device.id,
      action,
      entity: 'security',
      entityId: '',
      label: detail,
      detail: '',
      userId: user?.id ?? null,
      userName: String(user?.name ?? 'Sin usuario'),
      deviceId: this.device.id,
      deviceName: this.device.name,
    });
    this.commit();
  }

  updateSettings(patch: Partial<Settings>) {
    const now = this.now();
    this.data.settings = { ...this.data.settings, ...patch, updatedAt: now, updatedBy: this.device.id };
    this.outbox.settings = now;
    this.commit();
  }

  private commit() {
    this.emit();
    this.persist();
    for (const l of this.changeListeners) l();
  }

  // ---- Sincronización ----

  hasPending(): boolean {
    return !!this.outbox.settings || Object.values(this.outbox.records).some((m) => m && Object.keys(m).length);
  }

  pendingCount(): number {
    return Object.values(this.outbox.records).reduce((n, m) => n + (m ? Object.keys(m).length : 0), 0) + (this.outbox.settings ? 1 : 0);
  }

  pendingChanges(): { changes: ChangeSet; settings?: Settings } {
    const changes: ChangeSet = {};
    for (const name of COLLECTIONS) {
      const ids = this.outbox.records[name];
      if (!ids) continue;
      const recs = this.data.collections[name].filter((r) => r.id in ids);
      if (recs.length) changes[name] = recs;
    }
    return { changes, settings: this.outbox.settings ? this.data.settings : undefined };
  }

  /** Todo lo local se marca como pendiente (al vincular un dispositivo con datos). */
  markAllPending() {
    for (const name of COLLECTIONS) {
      for (const r of this.data.collections[name]) this.mark(name, r);
    }
    this.outbox.settings = this.data.settings.updatedAt;
    this.persist();
  }

  /**
   * Incorpora los datos del servidor. Lo local que sea más nuevo se conserva y
   * sigue pendiente: así nada se pierde aunque dos dispositivos escriban a la vez.
   */
  applyServer(server: Dataset) {
    const s = normalizeDataset(server);
    const merged = { ...this.data, revision: s.revision, updatedAt: s.updatedAt, collections: { ...this.data.collections } };
    const outbox: Outbox = { records: {} };
    for (const name of COLLECTIONS) {
      const serverMap = new Map(s.collections[name].map((r) => [r.id, r]));
      merged.collections[name] = mergeRecords(s.collections[name], this.data.collections[name]);
      for (const local of this.data.collections[name]) {
        const remote = serverMap.get(local.id);
        if (!remote || isNewer(local, remote)) (outbox.records[name] ??= {})[local.id] = local.updatedAt;
      }
    }
    merged.settings = mergeSettings(s.settings, this.data.settings);
    if (isNewer(this.data.settings, s.settings)) outbox.settings = this.data.settings.updatedAt;
    this.data = merged;
    this.outbox = outbox;
    this.emit();
    this.flush();
  }

  // ---- Backend por registro (base de datos del artefacto) ----

  /** Incorpora registros llegados de otro dispositivo; lo local más nuevo se conserva. */
  mergeRemote(name: CollectionName, incoming: BaseRecord[]) {
    if (!incoming.length) return;
    const list = this.data.collections[name];
    const map = new Map(list.map((r) => [r.id, r]));
    let changed = false;
    for (const r of incoming) {
      const cur = map.get(r.id);
      if (!cur || isNewer(r, cur)) {
        map.set(r.id, r);
        changed = true;
        const box = this.outbox.records[name];
        if (box && box[r.id] && box[r.id] <= r.updatedAt) delete box[r.id];
      } else if (cur && !isNewer(cur, r)) {
        const box = this.outbox.records[name];
        if (box) delete box[r.id];
      }
    }
    if (changed) {
      this.data.collections = { ...this.data.collections, [name]: [...map.values()] };
      this.emit();
    }
    this.persist();
  }

  mergeRemoteSettings(remote: Settings) {
    if (isNewer(remote, this.data.settings)) {
      this.data.settings = mergeSettings(this.data.settings, remote);
      if (this.outbox.settings && this.outbox.settings <= remote.updatedAt) delete this.outbox.settings;
      this.emit();
      this.persist();
    } else if (!isNewer(this.data.settings, remote)) delete this.outbox.settings;
  }

  /** Confirma que un registro llegó a la nube (si no cambió mientras tanto). */
  ack(name: CollectionName, id: string, updatedAt: string) {
    const box = this.outbox.records[name];
    if (box && box[id] === updatedAt) delete box[id];
    this.persist();
  }

  ackSettings(updatedAt: string) {
    if (this.outbox.settings === updatedAt) delete this.outbox.settings;
    this.persist();
  }

  /** Reemplaza todo (restaurar copia de seguridad): se fusiona, nunca se pisa a ciegas. */
  importDataset(input: unknown) {
    const incoming = normalizeDataset(input);
    const now = this.now();
    // Las copias restauradas se marcan como cambios nuevos para que se propaguen.
    for (const name of COLLECTIONS) {
      incoming.collections[name] = incoming.collections[name].map((r) => {
        const cur = this.data.collections[name].find((x) => x.id === r.id);
        return cur && isNewer(cur, r) ? cur : { ...r, updatedAt: now, updatedBy: this.device.id };
      });
    }
    this.data = mergeDatasets(this.data, incoming);
    this.markAllPending();
    this.logEvent('Restauró', 'Importó una copia de seguridad');
  }

  /** Borra los datos de ESTE dispositivo (no toca la nube). */
  wipeLocal() {
    this.data = emptyDataset();
    this.outbox = { records: {} };
    this.flush();
    this.emit();
  }
}

export const store = new Store();

export function useData(): Dataset {
  return useSyncExternalStore(store.subscribe, () => store.data);
}

const cache = new WeakMap<BaseRecord[], BaseRecord[]>();

/** Registros vigentes (sin los borrados). */
export function useCollection<T extends BaseRecord = BaseRecord>(name: CollectionName): T[] {
  const data = useData();
  const all = data.collections[name];
  let live = cache.get(all);
  if (!live) {
    live = all.filter((r) => !r.deletedAt);
    cache.set(all, live);
  }
  return live as T[];
}

export function useSettings(): Settings {
  return useData().settings;
}

export function useCurrentUser(): BaseRecord | undefined {
  useData();
  return store.currentUser;
}

export function liveOf(data: Dataset, name: CollectionName): BaseRecord[] {
  const all = data.collections[name];
  let live = cache.get(all);
  if (!live) {
    live = all.filter((r) => !r.deletedAt);
    cache.set(all, live);
  }
  return live;
}
