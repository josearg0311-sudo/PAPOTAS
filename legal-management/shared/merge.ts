import {
  COLLECTIONS,
  type BaseRecord,
  type ChangeSet,
  type CollectionName,
  type Dataset,
  type Settings,
  emptyCollections,
  defaultSettings,
  APP_ID,
  SCHEMA_VERSION,
} from './model.ts';

/** true si `a` es más reciente que `b` (última escritura gana, desempate estable por dispositivo). */
export function isNewer(
  a: { updatedAt: string; updatedBy?: string },
  b: { updatedAt: string; updatedBy?: string },
): boolean {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt;
  return (a.updatedBy ?? '') > (b.updatedBy ?? '');
}

export function isValidRecord(r: unknown): r is BaseRecord {
  if (!r || typeof r !== 'object') return false;
  const o = r as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    o.id.length > 0 &&
    o.id.length <= 64 &&
    typeof o.updatedAt === 'string' &&
    typeof o.createdAt === 'string'
  );
}

/** Fusiona registros por id: nunca duplica y conserva siempre la versión más reciente. */
export function mergeRecords(base: BaseRecord[], incoming: BaseRecord[]): BaseRecord[] {
  const map = new Map<string, BaseRecord>();
  for (const r of base) if (isValidRecord(r)) map.set(r.id, r);
  for (const r of incoming) {
    if (!isValidRecord(r)) continue;
    const cur = map.get(r.id);
    if (!cur || isNewer(r, cur)) map.set(r.id, r);
  }
  return [...map.values()];
}

export function mergeSettings(a: Settings, b: Settings | undefined): Settings {
  if (!b || typeof b !== 'object' || typeof b.updatedAt !== 'string') return a;
  return isNewer(b, a) ? { ...defaultSettings(), ...b } : a;
}

/** Normaliza cualquier cosa con forma de Dataset (tolerante a versiones viejas o incompletas). */
export function normalizeDataset(input: unknown): Dataset {
  const src = (input && typeof input === 'object' ? input : {}) as Partial<Dataset>;
  const collections = emptyCollections();
  const srcCols = (src.collections ?? {}) as Partial<Record<CollectionName, unknown>>;
  for (const name of COLLECTIONS) {
    const arr = srcCols[name];
    collections[name] = Array.isArray(arr) ? (arr.filter(isValidRecord) as BaseRecord[]) : [];
  }
  return {
    app: APP_ID,
    schema: SCHEMA_VERSION,
    revision: typeof src.revision === 'number' ? src.revision : 0,
    updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : new Date(0).toISOString(),
    settings: { ...defaultSettings(), ...(src.settings ?? {}) },
    collections,
  };
}

export function applyChanges(data: Dataset, changes: ChangeSet, settings?: Settings): Dataset {
  const collections = { ...data.collections };
  for (const name of COLLECTIONS) {
    const inc = changes[name];
    if (Array.isArray(inc) && inc.length) collections[name] = mergeRecords(collections[name], inc);
  }
  return { ...data, collections, settings: mergeSettings(data.settings, settings) };
}

export function mergeDatasets(a: Dataset, b: Dataset): Dataset {
  const collections = emptyCollections();
  for (const name of COLLECTIONS) collections[name] = mergeRecords(a.collections[name], b.collections[name]);
  return {
    ...a,
    revision: Math.max(a.revision, b.revision),
    updatedAt: a.updatedAt > b.updatedAt ? a.updatedAt : b.updatedAt,
    settings: mergeSettings(a.settings, b.settings),
    collections,
  };
}

const AUDIT_CAP = 1500;
const TOMBSTONE_DAYS = 120;

/** Limita el tamaño del Bin: recorta la auditoría antigua y purga borrados muy antiguos. */
export function compact(data: Dataset, now = Date.now()): Dataset {
  const cutoff = new Date(now - TOMBSTONE_DAYS * 86400000).toISOString();
  const collections = { ...data.collections };
  for (const name of COLLECTIONS) {
    collections[name] = collections[name].filter((r) => !(r.deletedAt && r.deletedAt < cutoff));
  }
  if (collections.audit.length > AUDIT_CAP) {
    collections.audit = [...collections.audit]
      .sort((x, y) => (x.createdAt < y.createdAt ? 1 : -1))
      .slice(0, AUDIT_CAP);
  }
  return { ...data, collections };
}
