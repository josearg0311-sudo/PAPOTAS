// Sonidos (WebAudio, sin archivos), voz (speechSynthesis) y vibración. Todo funciona sin internet.

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Llamar en un gesto del usuario (tocar "Empezar") para desbloquear audio en móviles. */
export function desbloquearAudio(): void {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  g.gain.value = 0;
  o.connect(g).connect(a.destination);
  o.start();
  o.stop(a.currentTime + 0.01);
  if ('speechSynthesis' in window) window.speechSynthesis.getVoices();
}

export function pitido(frecuencia = 880, duracion = 0.12, volumen = 0.25): void {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = 'sine';
  o.frequency.value = frecuencia;
  const t = a.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volumen, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + duracion + 0.02);
}

export const sonidos = {
  cuenta: () => pitido(660, 0.12),
  inicio: () => pitido(990, 0.35, 0.3),
  descanso: () => pitido(520, 0.3, 0.25),
  rep: () => pitido(1200, 0.04, 0.08),
  fin: () => {
    pitido(784, 0.18);
    setTimeout(() => pitido(988, 0.18), 180);
    setTimeout(() => pitido(1318, 0.4), 360);
  },
};

let vozElegida: SpeechSynthesisVoice | null | undefined;

function elegirVoz(): SpeechSynthesisVoice | null {
  if (vozElegida !== undefined && vozElegida !== null) return vozElegida;
  const voces = window.speechSynthesis.getVoices();
  vozElegida =
    voces.find((v) => v.lang === 'es-PE') ??
    voces.find((v) => /es-(419|US|MX|CO|AR|CL)/.test(v.lang)) ??
    voces.find((v) => v.lang.startsWith('es')) ??
    null;
  return vozElegida;
}

export function decir(texto: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const s = window.speechSynthesis;
  s.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  const v = elegirVoz();
  if (v) u.voice = v;
  u.lang = v?.lang ?? 'es-PE';
  u.rate = 1.05;
  s.speak(u);
}

export function callarVoz(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

export function vibrar(patron: number | number[]): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(patron);
}

// ───────── Pantalla siempre encendida ─────────

let candado: WakeLockSentinel | null = null;

export async function mantenerPantalla(activo: boolean): Promise<void> {
  try {
    if (activo) {
      if (!('wakeLock' in navigator) || candado) return;
      candado = await navigator.wakeLock.request('screen');
      candado.addEventListener('release', () => (candado = null));
    } else if (candado) {
      await candado.release();
      candado = null;
    }
  } catch {
    // Sin permiso o no soportado: no es crítico.
    candado = null;
  }
}
