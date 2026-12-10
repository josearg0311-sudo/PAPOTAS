import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeDueDate, isBusinessDay, peruHolidays, businessDaysUntil } from '../src/lib/dates.ts';
import { mergeRecords, applyChanges } from '../shared/merge.ts';
import { emptyDataset } from '../shared/model.ts';
import { handleSync, memoryStore, isLegalBin } from '../server/handler.ts';

test('feriados del Perú 2026 incluyen Semana Santa y 7 de junio', () => {
  const h = peruHolidays(2026);
  assert.equal(h.get('2026-04-02'), 'Jueves Santo');
  assert.equal(h.get('2026-04-03'), 'Viernes Santo');
  assert.ok(h.has('2026-06-07'));
  assert.ok(h.has('2026-12-09'));
  assert.equal(isBusinessDay('2026-07-28'), false);
});

test('plazo en días hábiles salta fin de semana y feriados', () => {
  // Notificado el miércoles 1 de abril de 2026: jueves y viernes santo, sábado y domingo no cuentan.
  assert.equal(computeDueDate('2026-04-01', 3, 'habiles'), '2026-04-08');
  // Días inhábiles adicionales configurados.
  assert.equal(computeDueDate('2026-04-01', 3, 'habiles', ['2026-04-06']), '2026-04-09');
  // Calendario: si cae en día inhábil, pasa al siguiente hábil.
  assert.equal(computeDueDate('2026-04-01', 2, 'calendario'), '2026-04-06');
  assert.equal(businessDaysUntil('2026-04-08', [], '2026-04-01'), 3);
  assert.equal(businessDaysUntil('2026-04-01', [], '2026-04-08'), -3);
});

const rec = (id: string, updatedAt: string, extra = {}) => ({ id, createdAt: '2026-01-01T00:00:00.000Z', updatedAt, ...extra });

test('fusión por registro: gana el más reciente, sin duplicados', () => {
  const out = mergeRecords([rec('a', '2026-01-02T00:00:00Z', { v: 1 }), rec('b', '2026-01-01T00:00:00Z')], [rec('a', '2026-01-01T00:00:00Z', { v: 0 }), rec('c', '2026-01-03T00:00:00Z')]);
  assert.equal(out.length, 3);
  assert.equal(out.find((r) => r.id === 'a')!.v, 1);
});

test('borrado lógico se propaga', () => {
  const d = applyChanges(emptyDataset(), { clients: [rec('x', '2026-01-01T00:00:00Z')] });
  const d2 = applyChanges(d, { clients: [rec('x', '2026-01-02T00:00:00Z', { deletedAt: '2026-01-02T00:00:00Z' })] });
  assert.ok(d2.collections.clients[0].deletedAt);
});

const req = (path: string, init: RequestInit & { code?: string } = {}) =>
  new Request(`http://x/api/sync${path}`, { ...init, headers: { 'content-type': 'application/json', ...(init.code ? { 'x-sync-code': init.code } : {}) } });

test('API: conserva el contenido previo del Bin, autentica y fusiona dos dispositivos', async () => {
  const legacy = { anterior: [{ nombre: 'dato que no debe perderse' }] };
  const store = memoryStore(legacy);
  let r = await (await handleSync(req('/status'), store)).json();
  assert.deepEqual([r.initialized, r.legacyDetected], [false, true]);

  r = await (await handleSync(req('/setup', { method: 'POST', body: JSON.stringify({ data: emptyDataset() }) }), store)).json();
  const code = r.code as string;
  assert.match(code, /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  const doc = store.dump() as Record<string, unknown>;
  assert.ok(isLegalBin(doc));
  assert.deepEqual(doc.legacy, legacy);
  assert.ok(!JSON.stringify(doc).includes(code), 'el código no se guarda en claro');

  // Un segundo setup no puede sobrescribir.
  assert.equal((await handleSync(req('/setup', { method: 'POST', body: '{}' }), store)).status, 409);
  // Sin código o con código erróneo: 401.
  assert.equal((await handleSync(req(''), store)).status, 401);
  assert.equal((await handleSync(req('', { code: 'AAAA-BBBB-CCCC-DDDD' }), store)).status, 401);

  // Dos dispositivos escriben a la vez sobre la misma revisión: no se pierde nada.
  const A = { clients: [rec('c1', '2026-02-01T00:00:00Z', { name: 'Uno' })] };
  const B = { clients: [rec('c2', '2026-02-01T00:00:01Z', { name: 'Dos' })] };
  await handleSync(req('', { method: 'POST', code, body: JSON.stringify({ changes: A }) }), store);
  r = await (await handleSync(req('', { method: 'POST', code: code.toLowerCase(), body: JSON.stringify({ changes: B }) }), store)).json();
  assert.equal(r.data.collections.clients.length, 2);
  assert.equal(r.revision, 3);

  // Una edición vieja no pisa una nueva.
  await handleSync(req('', { method: 'POST', code, body: JSON.stringify({ changes: { clients: [rec('c1', '2026-01-01T00:00:00Z', { name: 'Viejo' })] } }) }), store);
  r = await (await handleSync(req('?rev=0', { code }), store)).json();
  assert.equal(r.data.collections.clients.find((c: { id: string }) => c.id === 'c1').name, 'Uno');
  assert.deepEqual((store.dump() as Record<string, unknown>).legacy, legacy);

  // Sin cambios de revisión → respuesta ligera.
  r = await (await handleSync(req(`?rev=${r.revision}`, { code }), store)).json();
  assert.equal(r.unchanged, true);

  // Rotar el código invalida el anterior.
  const nc = (await (await handleSync(req('/rotate', { method: 'POST', code }), store)).json()).code;
  assert.equal((await handleSync(req('', { code }), store)).status, 401);
  assert.equal((await handleSync(req('', { code: nc }), store)).status, 200);
});

test('addMonths respeta fin de mes', async () => {
  const { addMonths } = await import('../src/lib/dates.ts');
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2026-11-15', 2), '2027-01-15');
  assert.equal(addMonths('2028-01-31', 1), '2028-02-29');
});
