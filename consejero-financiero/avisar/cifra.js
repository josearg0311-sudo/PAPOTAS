/* Avisos web cifrados (RFC 8291 y 8292), solo con WebCrypto. El servicio que
   los lleva al celular ve que hay un aviso, pero no qué dice. */
const T = new TextEncoder();
export const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const de64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const une = (...l) => { const r = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of l) { r.set(x, i); i += x.length; } return r; };
const P = { name: 'ECDH', namedCurve: 'P-256' }, F = { name: 'ECDSA', namedCurve: 'P-256' };
async function deriva(sal, secreto, info, n) {
  const k = await crypto.subtle.importKey('raw', secreto, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, n * 8));
}
export async function nuevasLlaves() {
  const k = await crypto.subtle.generateKey(F, true, ['sign', 'verify']);
  return { publica: b64(await crypto.subtle.exportKey('raw', k.publicKey)), privada: await crypto.subtle.exportKey('jwk', k.privateKey) };
}
export async function cifra(texto, p256dh, auth) {
  const suya = de64(p256dh), secreto = de64(auth), par = await crypto.subtle.generateKey(P, true, ['deriveBits']);
  const mia = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const comun = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', suya, P, false, []) }, par.privateKey, 256));
  const ikm = await deriva(secreto, comun, une(T.encode('WebPush: info\0'), suya, mia), 32), sal = crypto.getRandomValues(new Uint8Array(16));
  const cek = await crypto.subtle.importKey('raw', await deriva(sal, ikm, T.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const iv = await deriva(sal, ikm, T.encode('Content-Encoding: nonce\0'), 12);
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cek, une(T.encode(texto), new Uint8Array([2]))));
  return une(sal, new Uint8Array([0, 0, 16, 0, 65]), mia, c);
}
export async function permiso(endpoint, llaves, de) {
  const j = (o) => b64(T.encode(JSON.stringify(o))), x = j({ typ: 'JWT', alg: 'ES256' }) + '.' + j({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: de });
  const k = await crypto.subtle.importKey('jwk', llaves.privada, F, false, ['sign']);
  return `vapid t=${x}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, T.encode(x)))}, k=${llaves.publica}`;
}
export const envia = async (equipo, aviso, llaves, de) => (await fetch(equipo.endpoint, { method: 'POST', signal: AbortSignal.timeout(10000), redirect: 'error',
  headers: { Authorization: await permiso(equipo.endpoint, llaves, de), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '43200', Urgency: 'high' },
  body: await cifra(JSON.stringify(aviso), equipo.p256dh, equipo.auth) })).status;
