// Lógica de la API de sincronización. Se usa desde la Netlify Function y,
// en desarrollo, desde el servidor de Vite con un Bin simulado.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { APP_ID, SCHEMA_VERSION, type BinDocument, type ChangeSet, type Settings, emptyDataset } from '../shared/model.ts';
import { applyChanges, compact, normalizeDataset } from '../shared/merge.ts';

export interface BinStore {
  read(): Promise<unknown>;
  write(doc: BinDocument): Promise<void>;
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateCode(): string {
  const bytes = randomBytes(16);
  let out = '';
  for (let i = 0; i < 16; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    if (i % 4 === 3 && i < 15) out += '-';
  }
  return out;
}

export function normalizeCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function hashCode(code: string): string {
  return createHash('sha256').update(`lm:${normalizeCode(code)}`).digest('hex');
}

function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a, 'hex');
  const y = Buffer.from(b, 'hex');
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}

export function isLegalBin(doc: unknown): doc is BinDocument {
  return (
    !!doc &&
    typeof doc === 'object' &&
    (doc as BinDocument).app === APP_ID &&
    typeof (doc as BinDocument).security?.codeHash === 'string'
  );
}

function isEmptyContent(doc: unknown): boolean {
  if (doc == null) return true;
  if (Array.isArray(doc)) return doc.length === 0;
  if (typeof doc === 'object') return Object.keys(doc as object).length === 0;
  return false;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

async function readBody(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (text.length > 4_000_000) throw new HttpError(413, 'Solicitud demasiado grande.');
  if (!text) return {};
  try {
    const v = JSON.parse(text);
    return v && typeof v === 'object' ? v : {};
  } catch {
    throw new HttpError(400, 'JSON inválido.');
  }
}

async function authorized(store: BinStore, req: Request): Promise<BinDocument> {
  const code = req.headers.get('x-sync-code') ?? '';
  const doc = await store.read();
  if (!isLegalBin(doc)) throw new HttpError(409, 'El espacio de trabajo aún no está creado.');
  if (!code || !sameHash(hashCode(code), doc.security.codeHash)) {
    throw new HttpError(401, 'Código de vinculación no válido.');
  }
  return doc;
}

/** Atiende /api/sync/<ruta>. */
export async function handleSync(req: Request, store: BinStore): Promise<Response> {
  try {
    const url = new URL(req.url);
    const route = (url.pathname.match(/sync\/?(.*)$/)?.[1] ?? '').replace(/\/$/, '');
    const method = req.method.toUpperCase();

    // Estado público: no revela datos, solo si el Bin está listo.
    if (route === 'status' && method === 'GET') {
      const doc = await store.read();
      const initialized = isLegalBin(doc);
      return json({
        ok: true,
        initialized,
        legacyDetected: initialized ? doc.legacy !== undefined : !isEmptyContent(doc),
        serverTime: new Date().toISOString(),
      });
    }

    // Crea el espacio de trabajo. Comprueba antes qué hay en el Bin y lo conserva.
    if (route === 'setup' && method === 'POST') {
      const body = await readBody(req);
      const setupPin = process.env.LM_SETUP_PIN;
      if (setupPin && body.setupPin !== setupPin) throw new HttpError(403, 'PIN de instalación incorrecto.');
      const current = await store.read();
      if (isLegalBin(current)) throw new HttpError(409, 'El espacio ya existe. Vincula este dispositivo con su código.');
      const code = generateCode();
      const now = new Date().toISOString();
      const data = normalizeDataset(body.data ?? emptyDataset());
      data.revision = 1;
      data.updatedAt = now;
      const doc: BinDocument = {
        app: APP_ID,
        schema: SCHEMA_VERSION,
        security: { codeHash: hashCode(code), codeIssuedAt: now },
        data: compact(data),
      };
      if (!isEmptyContent(current)) {
        doc.legacy = current;
        doc.legacyPreservedAt = now;
      }
      await store.write(doc);
      return json({ ok: true, code, revision: doc.data.revision, data: doc.data, legacyPreserved: doc.legacy !== undefined });
    }

    if (route === '' && method === 'GET') {
      const doc = await authorized(store, req);
      const since = Number(url.searchParams.get('rev') ?? '-1');
      const data = normalizeDataset(doc.data);
      if (since === data.revision) return json({ ok: true, unchanged: true, revision: data.revision });
      return json({ ok: true, revision: data.revision, data });
    }

    if (route === '' && method === 'POST') {
      const doc = await authorized(store, req);
      const body = await readBody(req);
      const changes = (body.changes ?? {}) as ChangeSet;
      const settings = body.settings as Settings | undefined;
      const hasChanges = Object.values(changes).some((v) => Array.isArray(v) && v.length) || !!settings;
      let data = normalizeDataset(doc.data);
      if (hasChanges) {
        data = compact(applyChanges(data, changes, settings));
        data.revision += 1;
        data.updatedAt = new Date().toISOString();
        await store.write({ ...doc, data });
      }
      return json({ ok: true, revision: data.revision, data });
    }

    if (route === 'rotate' && method === 'POST') {
      const doc = await authorized(store, req);
      const code = generateCode();
      await store.write({ ...doc, security: { codeHash: hashCode(code), codeIssuedAt: new Date().toISOString() } });
      return json({ ok: true, code });
    }

    if (route === 'legacy' && method === 'GET') {
      const doc = await authorized(store, req);
      return json({ ok: true, legacy: doc.legacy ?? null, preservedAt: doc.legacyPreservedAt ?? null });
    }

    throw new HttpError(404, 'Ruta no encontrada.');
  } catch (e) {
    if (e instanceof HttpError) return json({ ok: false, error: e.message }, e.status);
    console.error('[sync]', e);
    return json({ ok: false, error: e instanceof Error ? e.message : 'Error interno.' }, 502);
  }
}

/** Acceso real a JSONBin.io. La Master Key solo vive en el servidor. */
export function jsonBinStore(binId: string, masterKey: string): BinStore {
  const base = `https://api.jsonbin.io/v3/b/${encodeURIComponent(binId)}`;
  return {
    async read() {
      const res = await fetch(`${base}/latest`, {
        headers: { 'X-Master-Key': masterKey, 'X-Bin-Meta': 'false' },
      });
      if (!res.ok) throw new HttpError(502, `JSONBin respondió ${res.status} al leer el Bin.`);
      return res.json();
    },
    async write(doc) {
      const res = await fetch(base, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'X-Master-Key': masterKey },
        body: JSON.stringify(doc),
      });
      if (res.status === 413 || res.status === 403) {
        const msg = await res.text().catch(() => '');
        throw new HttpError(507, `JSONBin rechazó la escritura (${res.status}). Puede que el Bin supere el tamaño de tu plan. ${msg.slice(0, 200)}`);
      }
      if (!res.ok) throw new HttpError(502, `JSONBin respondió ${res.status} al guardar.`);
    },
  };
}

/** Bin en memoria para pruebas y desarrollo local. */
export function memoryStore(initial: unknown = {}): BinStore & { dump(): unknown } {
  let doc: unknown = structuredClone(initial);
  return {
    async read() {
      return structuredClone(doc);
    },
    async write(d) {
      doc = structuredClone(d);
    },
    dump: () => doc,
  };
}
