// Sincronización usando la base de datos del artefacto de Claude (un documento por registro).
import { COLLECTIONS, type BaseRecord, type CollectionName, type Settings } from '../../shared/model.ts';
import { isValidRecord } from '../../shared/merge.ts';
import { store } from './store.ts';
import { sync } from './sync.ts';

type Doc = { exists: boolean; id: string; data(): Record<string, unknown> | undefined; metadata: { fromCache: boolean } };
type QSnap = { docs: Doc[]; docChanges(): { type: string; doc: Doc }[]; metadata: { fromCache: boolean } };
type DbErr = { code: string; message: string };
interface Ref {
  set(d: Record<string, unknown>): Promise<void>;
  onSnapshot(n: (s: Doc) => void, e?: (err: DbErr) => void): () => void;
}
interface Coll {
  doc(id: string): Ref;
  onSnapshot(n: (s: QSnap) => void, e?: (err: DbErr) => void): () => void;
}
interface DB {
  doc(p: string): Ref;
  collection(p: string): Coll;
}

const SETTINGS_DOC = 'meta/settings';
const safeId = (id: string) => id.replace(/[^A-Za-z0-9_\-.~:@+]/g, '_');

export async function startArtifactSync(): Promise<boolean> {
  const claude = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude;
  if (!claude?.use) return false;
  let db: DB | null = null;
  try {
    db = (await claude.use('db')) as DB | null;
  } catch {
    db = null;
  }
  if (!db) return false;
  const DB = db;

  const loaded = new Set<string>();
  const total = COLLECTIONS.length + 1;
  let readOnly = false;
  let pushing: Promise<void> | null = null;
  let again = false;
  let timer: number | undefined;

  const report = () =>
    sync.report({ pending: store.pendingCount(), online: navigator.onLine });

  const markLoaded = (key: string) => {
    if (loaded.has(key)) return;
    loaded.add(key);
    if (loaded.size === total) {
      sync.report({ ready: true, status: 'idle', lastSync: new Date().toISOString() });
      void pushNow();
    }
  };

  const fail = (e: DbErr) => {
    sync.report({ status: 'error', lastError: `No se pudo leer la base de datos (${e.code}). ${e.message}`, ready: true });
  };

  for (const name of COLLECTIONS) {
    DB.collection(name).onSnapshot((snap) => {
      const recs: BaseRecord[] = [];
      for (const ch of snap.docChanges()) {
        if (ch.type === 'removed') continue;
        const body = ch.doc.data();
        if (body && isValidRecord(body)) recs.push(body as BaseRecord);
      }
      store.mergeRemote(name, recs);
      if (!snap.metadata.fromCache) markLoaded(name);
      report();
    }, fail);
  }
  DB.doc(SETTINGS_DOC).onSnapshot((d) => {
    const body = d.data() as Settings | undefined;
    if (body && typeof body.updatedAt === 'string') store.mergeRemoteSettings(body);
    if (!d.metadata.fromCache) markLoaded('settings');
  }, fail);

  // Si la nube no responde en 10 s, se trabaja localmente y se reintenta luego.
  window.setTimeout(() => {
    if (!sync.state.ready) sync.report({ ready: true, status: 'offline', lastError: 'La base de datos aún no responde; los cambios se guardan en este dispositivo y se subirán solos.' });
  }, 10000);

  async function pushOnce() {
    if (readOnly) return;
    sync.report({ status: 'syncing' });
    const { changes, settings } = store.pendingChanges();
    try {
      for (const name of COLLECTIONS) {
        for (const r of changes[name as CollectionName] ?? []) {
          await DB.collection(name).doc(safeId(r.id)).set(JSON.parse(JSON.stringify(r)));
          store.ack(name, r.id, r.updatedAt);
        }
      }
      if (settings) {
        await DB.doc(SETTINGS_DOC).set(JSON.parse(JSON.stringify(settings)));
        store.ackSettings(settings.updatedAt);
      }
      sync.report({ status: 'idle', lastSync: new Date().toISOString(), lastError: null, pending: store.pendingCount() });
    } catch (e) {
      const err = e as DbErr;
      if (err.code === 'invalid_argument') {
        readOnly = true;
        sync.report({ status: 'unauthorized', lastError: 'Tu acceso a este enlace es solo de lectura: los cambios quedan en este dispositivo.' });
      } else if (err.code === 'quota_exceeded') {
        sync.report({ status: 'error', lastError: 'Se llenó el espacio de la base de datos del artefacto.' });
      } else {
        sync.report({ status: 'error', lastError: `No se pudo guardar en la nube (${err.code ?? 'error'}). Se reintentará.` });
      }
      store.flush();
    }
  }

  function pushNow(): Promise<void> {
    if (pushing) {
      again = true;
      return pushing;
    }
    pushing = pushOnce().finally(() => {
      pushing = null;
      if (again) {
        again = false;
        void pushNow();
      }
    });
    return pushing;
  }

  sync.useBackend(pushNow, { backend: 'artifact', status: 'syncing', code: null, ready: false, pending: store.pendingCount() });
  store.onLocalChange(() => {
    report();
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (loaded.size === total) void pushNow();
    }, 800);
  });
  window.setInterval(() => {
    if (store.hasPending() && loaded.size === total) void pushNow();
  }, 30000);
  return true;
}
