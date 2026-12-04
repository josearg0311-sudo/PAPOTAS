// Motor de sincronización entre dispositivos (vía /api/sync → Netlify Function → JSONBin).
import { useSyncExternalStore } from 'react';
import type { Dataset } from '../../shared/model.ts';
import { store } from './store.ts';

const CODE_KEY = 'lm:sync-code:v1';
const META_KEY = 'lm:sync-meta:v1';
const API = '/api/sync';
const POLL_MS = 30_000;

export type SyncStatus = 'disconnected' | 'idle' | 'syncing' | 'offline' | 'error' | 'unauthorized';

export interface SyncState {
  status: SyncStatus;
  code: string | null;
  lastSync: string | null;
  lastError: string | null;
  pending: number;
  online: boolean;
  revision: number;
  /** Ya se cargaron los datos compartidos (o no hay nube que esperar). */
  ready?: boolean;
  backend?: 'jsonbin' | 'artifact' | 'local';
}

class SyncError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function call<T>(path: string, init: RequestInit & { code?: string | null } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('content-type', 'application/json');
  if (init.code) headers.set('x-sync-code', init.code);
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, { ...init, headers, cache: 'no-store' });
  } catch {
    throw new SyncError(0, 'Sin conexión con el servidor.');
  }
  let body: Record<string, unknown> = {};
  try {
    body = await res.json();
  } catch {
    if (!res.ok) throw new SyncError(res.status, `El servidor respondió ${res.status}.`);
  }
  if (!res.ok || body.ok === false) throw new SyncError(res.status, String(body.error ?? `Error ${res.status}`));
  return body as T;
}

class SyncEngine {
  state: SyncState;
  private listeners = new Set<() => void>();
  private timer: number | undefined;
  private pushTimer: number | undefined;
  private running: Promise<void> | null = null;
  private again = false;

  constructor() {
    const meta = JSON.parse(localStorage.getItem(META_KEY) ?? '{}') as { lastSync?: string };
    const code = localStorage.getItem(CODE_KEY);
    this.state = {
      status: code ? 'idle' : 'disconnected',
      code,
      lastSync: meta.lastSync ?? null,
      lastError: null,
      pending: store.pendingCount(),
      online: navigator.onLine,
      revision: store.data.revision,
    };
  }

  start() {
    store.onLocalChange(() => {
      this.set({ pending: store.pendingCount() });
      if (!this.state.code) return;
      window.clearTimeout(this.pushTimer);
      this.pushTimer = window.setTimeout(() => void this.syncNow(), 1200);
    });
    window.addEventListener('online', () => {
      this.set({ online: true });
      void this.syncNow();
    });
    window.addEventListener('offline', () => this.set({ online: false, status: this.state.code ? 'offline' : 'disconnected' }));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void this.syncNow();
    });
    window.addEventListener('beforeunload', () => store.flush());
    this.timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void this.syncNow();
    }, POLL_MS);
    if (this.state.code) void this.syncNow();
  }

  /** Permite que otro backend (la base del artefacto) maneje la sincronización. */
  private external: (() => Promise<void>) | null = null;
  useBackend(run: () => Promise<void>, patch: Partial<SyncState>) {
    this.external = run;
    this.set(patch);
  }
  report(patch: Partial<SyncState>) {
    this.set(patch);
  }

  stop() {
    window.clearInterval(this.timer);
  }

  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  private set(patch: Partial<SyncState>) {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l();
  }

  async status(): Promise<{ initialized: boolean; legacyDetected: boolean }> {
    return call('/status', { method: 'GET' });
  }

  /** Crea el espacio de trabajo en el Bin (primer dispositivo). */
  async setup(setupPin?: string): Promise<string> {
    const res = await call<{ code: string; data: Dataset; legacyPreserved: boolean }>('/setup', {
      method: 'POST',
      body: JSON.stringify({ data: store.data, setupPin }),
    });
    this.saveCode(res.code);
    store.applyServer(res.data);
    store.logEvent('Sincronización', `Creó el espacio de trabajo desde ${store.device.name}`);
    await this.syncNow();
    return res.code;
  }

  /** Vincula este dispositivo con un código existente. */
  async link(code: string): Promise<void> {
    const clean = code.trim().toUpperCase();
    await call('?rev=-1', { method: 'GET', code: clean });
    this.saveCode(clean);
    store.markAllPending();
    store.logEvent('Sincronización', `Vinculó el dispositivo ${store.device.name}`);
    await this.syncNow();
  }

  async rotate(): Promise<string> {
    const res = await call<{ code: string }>('/rotate', { method: 'POST', code: this.state.code });
    this.saveCode(res.code);
    store.logEvent('Seguridad', 'Generó un nuevo código de vinculación (los demás dispositivos deben volver a vincularse)');
    return res.code;
  }

  async legacy(): Promise<{ legacy: unknown; preservedAt: string | null }> {
    return call('/legacy', { method: 'GET', code: this.state.code });
  }

  disconnect() {
    store.logEvent('Sincronización', `Desconectó el dispositivo ${store.device.name}`);
    localStorage.removeItem(CODE_KEY);
    this.set({ code: null, status: 'disconnected', lastError: null });
  }

  private saveCode(code: string) {
    localStorage.setItem(CODE_KEY, code);
    this.set({ code, status: 'idle', lastError: null });
  }

  /** Sube lo pendiente y baja lo nuevo. Seguro de llamar muchas veces. */
  syncNow(): Promise<void> {
    if (this.external) return this.external();
    if (!this.state.code) return Promise.resolve();
    if (this.running) {
      this.again = true;
      return this.running;
    }
    this.running = this.run().finally(() => {
      this.running = null;
      if (this.again) {
        this.again = false;
        void this.syncNow();
      }
    });
    return this.running;
  }

  private async run() {
    if (!navigator.onLine) {
      this.set({ status: 'offline', online: false });
      return;
    }
    this.set({ status: 'syncing' });
    try {
      const code = this.state.code;
      if (store.hasPending()) {
        const { changes, settings } = store.pendingChanges();
        const res = await call<{ revision: number; data: Dataset }>('', {
          method: 'POST',
          code,
          body: JSON.stringify({ baseRevision: store.data.revision, changes, settings }),
        });
        store.applyServer(res.data);
      } else {
        const res = await call<{ revision: number; data?: Dataset; unchanged?: boolean }>(`?rev=${store.data.revision}`, {
          method: 'GET',
          code,
        });
        if (!res.unchanged && res.data) store.applyServer(res.data);
      }
      const lastSync = new Date().toISOString();
      localStorage.setItem(META_KEY, JSON.stringify({ lastSync }));
      this.set({ status: 'idle', lastSync, lastError: null, pending: store.pendingCount(), revision: store.data.revision, online: true });
    } catch (e) {
      const err = e as SyncError;
      if (err.status === 401 || err.status === 409) {
        this.set({ status: 'unauthorized', lastError: err.message, pending: store.pendingCount() });
      } else if (err.status === 0) {
        this.set({ status: 'offline', lastError: err.message, pending: store.pendingCount() });
      } else {
        this.set({ status: 'error', lastError: err.message, pending: store.pendingCount() });
      }
    }
  }
}

export const sync = new SyncEngine();

export function useSync(): SyncState {
  return useSyncExternalStore(sync.subscribe, () => sync.state);
}
