// Función «nana»: lo único que puede escribir en el catálogo. Todo, salvo entrar, exige sesión; aquí se aplican los permisos.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-nana", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const di = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const mal = (error: string, status = 400) => di({ error }, status);
const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/;
// deno-lint-ignore no-explicit-any
type D = Record<string, any>;
type Yo = { id: string; usuario: string; nombre: string; rol: string; permisos: Record<string, boolean> };
const LARGO: Record<string, number> = { marca: 80, prenda: 120, categoria: 40, color: 80, talla: 60, descripcion: 1000 };
const AJUSTES: Record<string, number> = { extra: 300, extraNavidad: 300, moneda: 8, contacto: 120, pasos: 2000, tema: 20, whatsapp: 20, instagram: 60 };
const PERMISOS = ["costos", "ventas", "borrar"];
const texto = (v: unknown, n: number) => typeof v === "string" ? v.trim().slice(0, n) : "";
const dinero = (v: unknown) => typeof v === "number" && v >= 0 && v < 1e7 ? Math.round(v * 100) / 100 : null;
const permisos = (d: D) => Object.fromEntries(PERMISOS.map((k) => [k, d?.[k] === true]));
const puede = (yo: Yo, k: string) => yo.rol === "principal" || yo.permisos?.[k] === true;

function limpia(d: D, yo: Yo) {
  const o: D = {};
  for (const k in LARGO) if (typeof d[k] === "string") o[k] = texto(d[k], LARGO[k]);
  for (const k of ["precio", "antes"]) if (k in d) o[k] = dinero(d[k]);
  if ("costo" in d && puede(yo, "costos")) o.costo = dinero(d.costo);
  if (["disponible", "separado", "vendido"].includes(d.estado)) o.estado = d.estado;
  if (typeof d.foto === "string" && UUID.test(d.foto)) o.foto = d.foto;
  if (Array.isArray(d.fotos)) o.fotos = d.fotos.filter((f: unknown) => typeof f === "string" && UUID.test(f)).slice(0, 5);
  if (Number.isSafeInteger(d.creado)) o.creado = d.creado;
  if (Number.isInteger(d.cantidad) && d.cantidad >= 0 && d.cantidad <= 9999) o.cantidad = d.cantidad;
  for (const k of ["oculto", "destacado"]) if (typeof d[k] === "boolean") o[k] = d[k];
  if ("separado" in d) {
    const s = d.separado;
    o.separado = s && typeof s === "object" ? { clienta: texto(s.clienta, 80), telefono: texto(s.telefono, 20), adelanto: dinero(s.adelanto), hasta: /^\d{4}-\d\d-\d\d$/.test(s.hasta) ? s.hasta : "" } : null;
  }
  return o;
}
const jpeg = async (f: unknown) => {
  if (!(f instanceof File) || f.size > 3145728) return null;
  const b = new Uint8Array(await f.arrayBuffer());
  return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? b : null;
};
const ok = <T>(r: { data: T; error: unknown }) => { if (r.error) throw r.error; return r.data; };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return mal("metodo", 405);
  try {
    const token = req.headers.get("x-nana") ?? "";
    const quien = async (): Promise<Yo | null> => token.length === 64 ? ok(await db.rpc("nana_quien", { p_token: token })) : null;

    if ((req.headers.get("content-type") ?? "").startsWith("multipart/form-data")) {
      if (!await quien()) return mal("sesion", 401);
      const f = await req.formData(), g = await jpeg(f.get("grande")), c = await jpeg(f.get("chica"));
      if (!g || !c) return mal("foto");
      const id = crypto.randomUUID(), op = { contentType: "image/jpeg", cacheControl: "31536000" };
      const r = await Promise.all([db.storage.from("nana").upload(`${id}.jpg`, g, op), db.storage.from("nana").upload(`${id}-m.jpg`, c, op)]);
      if (r.some((x) => x.error)) { await db.storage.from("nana").remove([`${id}.jpg`, `${id}-m.jpg`]); return mal("guardar", 500); }
      return di({ id });
    }

    const p: D = await req.json();
    if (p.a === "entra" || p.a === "registra") {
      const usuario = String(p.usuario ?? "").trim(), clave = String(p.clave ?? "");
      if (!usuario || usuario.length > 60 || !clave || new TextEncoder().encode(clave).length > 72) return mal("datos");
      if (p.a === "registra" && clave.length < 8) return mal("corta");
      const data = ok(p.a === "entra"
        ? await db.rpc("nana_entra", { p_usuario: usuario, p_clave: clave })
        : await db.rpc("nana_registra", { p_codigo: String(p.codigo ?? ""), p_usuario: usuario, p_clave: clave }));
      if (data === "espera") return mal("espera", 429);
      if (data === "ocupado") return mal("ocupado", 409);
      return data ? di({ token: data }) : mal(p.a === "entra" ? "clave" : "codigo", 403);
    }
    const yo = await quien();
    if (!yo) return mal("sesion", 401);
    const jefa = yo.rol === "principal", no = () => mal("permiso", 403);
    const sin = (x: D) => { if (!puede(yo, "costos")) delete x.costo; return x; };
    const anota = async (que: string) => { await db.from("nana_actividad").insert({ quien: yo.nombre, que: que.slice(0, 200) }); };
    const nombre = (x: D) => [x.marca, x.prenda, x.color].filter(Boolean).join(", ") || "una prenda sin nombre";

    if (p.a === "sale") { await db.rpc("nana_sale", { p_token: token }); return di({}); }
    if (p.a === "lista") {
      const [i, j, v, e, h] = await Promise.all([
        db.from("nana_prendas").select("*").order("creado", { ascending: false }).limit(1000),
        db.from("nana_ajustes").select("datos").single(),
        puede(yo, "ventas") ? db.from("nana_ventas").select("*").order("fecha", { ascending: false }).limit(1000) : null,
        jefa ? db.rpc("nana_equipo") : null,
        jefa ? db.from("nana_actividad").select("*").order("id", { ascending: false }).limit(60) : null,
      ]);
      return di({ yo, prendas: ok(i)!.map(sin), ajustes: ok(j)!.datos, ventas: v ? ok(v)!.map(sin) : null, equipo: e ? ok(e) : null, actividad: h ? ok(h) : null });
    }
    if (p.a === "ajustes") {
      if (!jefa) return no();
      const o: D = {}, d = p.datos ?? {};
      for (const k in AJUSTES) if (typeof d[k] === "string") o[k] = d[k].slice(0, AJUSTES[k]);
      o.desc = d.desc === true; o.porHoja = [1, 2, 3, 4, 6].includes(d.porHoja) ? d.porHoja : 3;
      ok(await db.from("nana_ajustes").update({ datos: o }).eq("id", true));
      return di({});
    }
    if (p.a === "invita" || p.a === "clave") {
      if (!jefa) return no();
      if (p.a === "clave" && !UUID.test(String(p.id))) return mal("id");
      const c = ok(await db.rpc("nana_invita", { p_nombre: texto(p.nombre, 60), p_permisos: permisos(p.permisos), p_editor: p.a === "clave" ? p.id : null }));
      if (c === "lleno") return mal("lleno", 409);
      await anota(p.a === "clave" ? "creó un enlace para cambiar una clave" : `invitó a ${texto(p.nombre, 60) || "una persona"}`);
      return di({ codigo: c });
    }
    if (p.a === "miembro") {
      if (!jefa) return no();
      const que = String(p.que), id = String(p.id);
      if (que === "anula" ? !/^[0-9a-f]{64}$/.test(id) : !UUID.test(id)) return mal("id");
      return ok(await db.rpc("nana_miembro", { p_id: id, p_que: que, p_permisos: permisos(p.permisos) })) ? di({}) : mal("no existe", 404);
    }
    if (p.a === "varios") {
      const ids = Array.isArray(p.ids) ? p.ids.filter((x: unknown) => typeof x === "string" && UUID.test(x)).slice(0, 300) : [];
      if (!ids.length) return mal("id");
      const o = limpia(p.datos ?? {}, yo); for (const k of ["foto", "fotos", "creado"]) delete o[k];
      if (typeof p.pct === "number" && p.pct >= -90 && p.pct <= 300 && p.pct !== 0) {
        const L = ok(await db.from("nana_prendas").select("id, precio, antes").in("id", ids))!;
        for (const x of L) if (x.precio != null) {
          const nuevo = Math.max(1, Math.round(x.precio * (1 + p.pct / 100)));
          ok(await db.from("nana_prendas").update({ ...o, precio: nuevo, antes: p.pct < 0 ? Math.max(x.antes ?? 0, x.precio) : null }).eq("id", x.id));
        }
        await anota(`cambió ${p.pct}% el precio de ${ids.length} prendas`);
      } else {
        if (!Object.keys(o).length) return mal("datos");
        ok(await db.from("nana_prendas").update(o).in("id", ids));
        await anota(`editó ${ids.length} prendas a la vez`);
      }
      return di({});
    }
    if (!UUID.test(String(p.id))) return mal("id");
    if (p.a === "crea" || p.a === "cambia") {
      const o = limpia(p.datos ?? {}, yo);
      if (p.a === "crea" ? !o.foto : !Object.keys(o).length) return mal("datos");
      const data = ok(await (p.a === "crea" ? db.from("nana_prendas").insert({ ...o, id: p.id }) : db.from("nana_prendas").update(o).eq("id", p.id)).select().maybeSingle());
      if (!data) return mal("no existe", 404);
      await anota(`${p.a === "crea" ? "subió" : "editó"} ${nombre(data)}`);
      return di(sin(data));
    }
    if (p.a === "vende") {
      if (!puede(yo, "ventas")) return no();
      const d = p.datos ?? {}, precio = dinero(d.precio);
      if (precio == null || !Number.isInteger(d.unidades)) return mal("datos");
      const r = ok(await db.rpc("nana_vende", { p_id: p.id, p_unidades: d.unidades, p_precio: precio, p_clienta: texto(d.clienta, 80), p_telefono: texto(d.telefono, 20), p_pago: texto(d.pago, 30), p_nota: texto(d.nota, 300), p_quien: yo.nombre }));
      if (r !== "ok") return mal(r, 409);
      await anota("registró una venta");
      return di({});
    }
    if (p.a === "anula") {
      if (!puede(yo, "ventas")) return no();
      if (!ok(await db.rpc("nana_anula_venta", { p_id: p.id }))) return mal("no existe", 404);
      await anota("anuló una venta");
      return di({});
    }
    if (p.a === "borra") {
      if (!puede(yo, "borrar")) return no();
      const x = ok(await db.from("nana_prendas").delete().eq("id", p.id).select().maybeSingle());
      if (x) await anota(`eliminó ${nombre(x)}`);
      return di({});
    }
    if (p.a === "borrafoto") {
      // Solo se borra una foto que ya no usa ninguna prenda ni venta
      const usos = await Promise.all([
        db.from("nana_prendas").select("id", { count: "exact", head: true }).eq("foto", p.id),
        db.from("nana_prendas").select("id", { count: "exact", head: true }).contains("fotos", [p.id]),
        db.from("nana_ventas").select("id", { count: "exact", head: true }).eq("foto", p.id),
      ]);
      for (const u of usos) { if (u.error) throw u.error; if (u.count) return mal("en uso", 409); }
      await db.storage.from("nana").remove([`${p.id}.jpg`, `${p.id}-m.jpg`]);
      return di({});
    }
    return mal("accion");
  } catch (e) {
    console.error(e);
    return mal("servidor", 500);
  }
});
