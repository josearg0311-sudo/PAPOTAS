// CrediCero · función que envía los avisos. La llaman dos: la tarea de cada
// hora (con su clave) y la app de una persona con sesión, solo para lo suyo.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { envia, nuevasLlaves } from './cifra.js';

const URL_NUBE = Deno.env.get('SUPABASE_URL')!;
const db = createClient(URL_NUBE, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const dice = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function config() {
  const lee = async () => { const { data, error } = await db.from('avisos_config').select('clave,publica,privada').single(); if (error) throw error; return data; };
  let c = await lee();
  if (!c.publica) { await db.from('avisos_config').update(await nuevasLlaves()).eq('id', true).is('publica', null); c = await lee(); }
  return c;
}
// Devuelve a cuántos equipos llegó. Los que ya no existen se borran.
async function manda(de: string, aviso: unknown, c: any) {
  const { data } = await db.from('equipos_aviso').select('id,endpoint,p256dh,auth').eq('user_id', de);
  const r = await Promise.all((data || []).map(async (e) => {
    try { const s = await envia(e, aviso, c, URL_NUBE); if (s === 404 || s === 410) await db.from('equipos_aviso').delete().eq('id', e.id); else if (s >= 300) console.error('aviso rechazado', s); return s; }
    catch (_) { return 0; }
  }));
  return { bien: r.filter((s) => s >= 200 && s < 300).length, repetir: r.some((s) => !s || s === 429 || s >= 500) };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return dice({ error: 'metodo' }, 405);
  try {
    const { que } = await req.json().catch(() => ({})), c = await config();
    if (que === 'envia') {
      if (req.headers.get('x-clave') !== c.clave) return dice({ error: 'no' }, 401);
      const { data, error } = await db.rpc('avisos_pendientes'); if (error) throw error;
      let n = 0;
      for (let i = 0; i < data.length; i += 20) await Promise.all(data.slice(i, i + 20).map(async (x: any) => {
        const r = await manda(x.de, { t: x.titulo, c: x.cuerpo }, c); n += r.bien;
        if (!r.bien && r.repetir) await db.from('recordatorios').update({ enviado: null }).eq('user_id', x.de);
      }));
      return dice({ personas: data.length, avisos: n });
    }
    const { data: u } = await db.auth.getUser((req.headers.get('Authorization') || '').replace(/^Bearer /, ''));
    if (!u?.user) return dice({ error: 'no' }, 401);
    if (que === 'llave') return dice({ llave: c.publica });
    if (que === 'prueba') {
      const hace = new Date(Date.now() - 15000).toISOString();
      const { data: p } = await db.from('recordatorios').update({ prueba: new Date().toISOString() }).eq('user_id', u.user.id).or(`prueba.is.null,prueba.lt.${hace}`).select('user_id');
      if (!p?.length) return dice({ error: 'espera' }, 429);
      return dice(await manda(u.user.id, { t: 'Los avisos funcionan', c: 'Así te avisaré antes de que venza un pago.' }, c));
    }
    return dice({ error: 'que' }, 400);
  } catch (e) { console.error('fallo', (e as Error)?.message); return dice({ error: 'fallo' }, 500); }
});
