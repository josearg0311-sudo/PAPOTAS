// Función «nana»: lo único que puede escribir en el catálogo. Cada pedido, salvo entrar, exige sesión.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-nana", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const di = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const mal = (error: string, status = 400) => di({ error }, status);
const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const LARGO: Record<string, number> = { marca: 80, prenda: 120, color: 80, talla: 60, descripcion: 1000 };
const AJUSTES: Record<string, number> = { extra: 300, extraNavidad: 300, moneda: 8, contacto: 120, pasos: 2000, tema: 20, whatsapp: 20 };

function limpia(d: Record<string, unknown>) {
  const o: Record<string, unknown> = {};
  for (const k in LARGO) if (typeof d[k] === "string") o[k] = (d[k] as string).trim().slice(0, LARGO[k]);
  for (const k of ["precio", "costo"]) if (k in d) {
    const n = d[k];
    o[k] = typeof n === "number" && n >= 0 && n < 1e7 ? n : null;
  }
  if (["disponible", "separado", "vendido"].includes(d.estado as string)) o.estado = d.estado;
  if (typeof d.foto === "string" && UUID.test(d.foto)) o.foto = d.foto;
  if (Number.isSafeInteger(d.creado)) o.creado = d.creado;
  return o;
}
const jpeg = async (f: unknown) => {
  if (!(f instanceof File) || f.size > 3145728) return null;
  const b = new Uint8Array(await f.arrayBuffer());
  return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? b : null;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return mal("metodo", 405);
  try {
    const token = req.headers.get("x-nana") ?? "";
    const dentro = async () => token.length === 64 && (await db.rpc("nana_sesion", { p_token: token })).data === true;

    if ((req.headers.get("content-type") ?? "").startsWith("multipart/form-data")) {
      if (!await dentro()) return mal("sesion", 401);
      const f = await req.formData(), g = await jpeg(f.get("grande")), c = await jpeg(f.get("chica"));
      if (!g || !c) return mal("foto");
      const id = crypto.randomUUID(), op = { contentType: "image/jpeg", cacheControl: "31536000" };
      const r = await Promise.all([db.storage.from("nana").upload(`${id}.jpg`, g, op), db.storage.from("nana").upload(`${id}-m.jpg`, c, op)]);
      if (r.some((x) => x.error)) { await db.storage.from("nana").remove([`${id}.jpg`, `${id}-m.jpg`]); return mal("guardar", 500); }
      return di({ id });
    }

    const p = await req.json();
    if (p.a === "entra" || p.a === "registra") {
      const usuario = String(p.usuario ?? "").trim(), clave = String(p.clave ?? "");
      if (!usuario || usuario.length > 60 || !clave || new TextEncoder().encode(clave).length > 72) return mal("datos");
      if (p.a === "registra" && clave.length < 8) return mal("corta");
      const { data, error } = p.a === "entra"
        ? await db.rpc("nana_entra", { p_usuario: usuario, p_clave: clave })
        : await db.rpc("nana_registra", { p_codigo: String(p.codigo ?? ""), p_usuario: usuario, p_clave: clave });
      if (error) throw error;
      if (data === "espera") return mal("espera", 429);
      return data ? di({ token: data }) : mal(p.a === "entra" ? "clave" : "codigo", 403);
    }
    if (!await dentro()) return mal("sesion", 401);
    if (p.a === "sale") { await db.rpc("nana_sale", { p_token: token }); return di({}); }
    if (p.a === "lista") {
      const [i, j] = await Promise.all([db.from("nana_prendas").select("*").order("creado", { ascending: false }).limit(1000), db.from("nana_ajustes").select("datos").single()]);
      if (i.error || j.error) throw i.error ?? j.error;
      return di({ prendas: i.data, ajustes: j.data.datos });
    }
    if (p.a === "ajustes") {
      const o: Record<string, unknown> = {}, d = p.datos ?? {};
      for (const k in AJUSTES) if (typeof d[k] === "string") o[k] = d[k].slice(0, AJUSTES[k]);
      o.desc = d.desc === true; o.porHoja = [1, 2, 3, 4, 6].includes(d.porHoja) ? d.porHoja : 3;
      const { error } = await db.from("nana_ajustes").update({ datos: o }).eq("id", true);
      if (error) throw error;
      return di({});
    }
    if (!UUID.test(String(p.id))) return mal("id");
    if (p.a === "crea" || p.a === "cambia") {
      const o = limpia(p.datos ?? {});
      if (p.a === "crea" && !o.foto) return mal("foto");
      const q = p.a === "crea" ? db.from("nana_prendas").insert({ ...o, id: p.id }) : db.from("nana_prendas").update(o).eq("id", p.id);
      const { data, error } = await q.select().maybeSingle();
      if (error) throw error;
      return data ? di(data) : mal("no existe", 404);
    }
    if (p.a === "borra") {
      const { error } = await db.from("nana_prendas").delete().eq("id", p.id);
      if (error) throw error;
      return di({});
    }
    if (p.a === "borrafoto") {
      const { count, error } = await db.from("nana_prendas").select("id", { count: "exact", head: true }).eq("foto", p.id);
      if (error) throw error;
      if (count) return mal("en uso", 409);
      await db.storage.from("nana").remove([`${p.id}.jpg`, `${p.id}-m.jpg`]);
      return di({});
    }
    return mal("accion");
  } catch (e) {
    console.error(e);
    return mal("servidor", 500);
  }
});
