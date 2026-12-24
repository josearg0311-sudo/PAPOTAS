// Lo que comparten el catálogo y la administración: instalar la app y mantenerla al día.
const Instalar = (() => {
  let ins, hecho = matchMedia('(display-mode:standalone)').matches || !!navigator.standalone;
  const ua = navigator.userAgent, ios = /iP(hone|ad|od)/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1), dentro = /FBAN|FBAV|Instagram|WhatsApp/.test(ua), raiz = new URL('./', document.currentScript.src);
  const pinta = () => document.querySelectorAll('[data-instala]').forEach(b => b.hidden = hecho);
  const pasos = () => [
    ...(dentro ? [`Abre este enlace en ${ios ? 'Safari' : 'Chrome'}: toca el menú de arriba y elige “Abrir en el navegador”.`] : []),
    ...(ios ? ['Toca Compartir, el cuadradito con una flecha hacia arriba.', 'Baja y elige “Agregar a inicio”.', 'Toca “Agregar”.']
      : /Android/.test(ua) ? ['Toca los tres puntitos de arriba a la derecha.', 'Elige “Instalar app” o “Agregar a pantalla principal”.', 'Confirma en “Instalar”.']
        : ['Abre esta página en Chrome o Edge.', 'Toca el ícono de instalar, al final de la barra de dirección.', 'Confirma en “Instalar”.'])];
  const abre = async () => {
    if (ins) { const x = ins; ins = null; x.prompt(); return; }
    let d = document.getElementById('ia');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'ia'; d.setAttribute('aria-labelledby', 'iat');
      d.innerHTML = `<div class="ia"><img src="${new URL('icono-192.png', document.baseURI)}" alt="" width="84" height="84"><h2 id="iat">Instala Nana Import</h2><p>Queda en tu celular con su logo y se abre con un toque.</p><ol>${pasos().map(p => `<li>${p}</li>`).join('')}</ol><button class="p">Entendido</button></div>`;
      const s = document.createElement('style'); s.textContent = '.ia{padding:28px 22px max(22px,env(safe-area-inset-bottom));display:grid;gap:12px;text-align:center;justify-items:center}.ia img{border-radius:22px;box-shadow:0 6px 20px #2a121926}.ia ol{list-style:none;padding:0;margin:4px 0;counter-reset:n;text-align:left;width:100%}.ia li{counter-increment:n;display:flex;gap:12px;align-items:center;padding:8px 0}.ia li::before{content:counter(n);flex:none;width:34px;line-height:34px;border-radius:50%;background:#fdeef1;color:#b31237;font-weight:700;text-align:center}.ia button{width:100%}#ia{max-width:440px}';
      document.head.append(s); document.body.append(d); d.querySelector('button').onclick = () => d.close();
    }
    d.showModal();
  };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ins = e; });
  addEventListener('appinstalled', () => { hecho = true; pinta(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-instala]')) abre(); });
  document.addEventListener('DOMContentLoaded', pinta);
  // Si salió una versión nueva se estrena al volver a la app, nunca mientras alguien escribe
  const sw = navigator.serviceWorker; let viejo = false, reg;
  if (sw) {
    const tenia = !!sw.controller; sw.addEventListener('controllerchange', () => viejo = tenia);
    addEventListener('load', () => sw.register(new URL('sw.js', raiz)).then(r => reg = r).catch(() => {}));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return; if (viejo && !document.querySelector('dialog[open]') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return location.reload();
      reg?.update().catch(() => {});
    });
  }
  return { falta: () => !hecho };
})();

// El botón Atrás cierra lo que está abierto en vez de salir de la app.
// Por cada ventana o vista abierta hay una entrada en el historial; «sync» las mantiene parejas.
const Atras = (() => {
  const pila = [], capas = []; let puestas = 0, yendo = 0;
  const sync = () => {
    if (yendo) return; const q = pila.length + capas.filter(c => c.activa()).length;
    while (puestas < q) { history.pushState({ nana: 1 }, ''); puestas++; }
    if (puestas > q) { const n = q - puestas; puestas = q; yendo = setTimeout(() => { yendo = 0; sync(); }, 1500); history.go(n); }
  };
  // Pregunta primero: quien tenga cambios sin guardar puede frenar el cierre
  const cierra = d => { if (d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close(); };
  addEventListener('popstate', () => {
    if (yendo) { clearTimeout(yendo); yendo = 0; return sync(); }
    if (!puestas) return; puestas--; const d = pila.at(-1); if (d) cierra(d); else capas.find(c => c.activa())?.cierra(); setTimeout(sync);
  });
  const abre = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function () {
    abre.call(this); pila.push(this); sync(); this.dispatchEvent(new Event('abierto'));
    this.addEventListener('close', () => { pila.splice(pila.lastIndexOf(this), 1); setTimeout(sync); }, { once: true });
  };
  return { sync, cierra, capa: (activa, cierra) => capas.push({ activa, cierra }) };
})();

// Las fotos se ven enteras: si el marco cortaría más de la séptima parte, la foto entra completa sobre su propia imagen difuminada.
document.addEventListener('load', e => { // en «document»: a «window» no le llega la carga de una foto
  const m = e.target; if (m.tagName !== 'IMG' || m.classList.contains('fondo') || !m.closest('.f, #carr')) return;
  const a = m.naturalWidth / m.naturalHeight, b = m.clientWidth / m.clientHeight, corta = b > 0 && Math.min(a / b, b / a) < .86, f = m.parentElement.querySelector('.fondo');
  f?.remove(); m.classList.toggle('entera', corta); if (!corta) return;
  const c = new Image(); c.crossOrigin = m.crossOrigin; c.alt = ''; c.className = 'fondo'; c.setAttribute('aria-hidden', 'true'); c.src = m.src; c.decode().then(() => { if (m.classList.contains('entera') && c.src === m.src && !m.parentElement?.querySelector('.fondo')) m.after(c); }).catch(() => {});
}, true);
