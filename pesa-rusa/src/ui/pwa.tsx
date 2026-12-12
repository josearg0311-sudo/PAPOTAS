import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

interface EventoInstalar extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let eventoGuardado: EventoInstalar | null = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    eventoGuardado = e as EventoInstalar;
  });
}

export function useInstalar() {
  const [evento, setEvento] = useState<EventoInstalar | null>(eventoGuardado);
  const instalada = typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches;
  useEffect(() => {
    const f = (e: Event) => {
      e.preventDefault();
      eventoGuardado = e as EventoInstalar;
      setEvento(eventoGuardado);
    };
    window.addEventListener('beforeinstallprompt', f);
    return () => window.removeEventListener('beforeinstallprompt', f);
  }, []);
  return {
    instalada,
    puedeInstalar: !!evento,
    instalar: async () => {
      if (!evento) return;
      await evento.prompt();
      await evento.userChoice;
      eventoGuardado = null;
      setEvento(null);
    },
  };
}

/** Aviso de "lista sin conexión" y de nueva versión disponible. */
export function AvisoPWA() {
  const {
    offlineReady: [listaOffline, setListaOffline],
    needRefresh: [hayNueva, setHayNueva],
    updateServiceWorker,
  } = useRegisterSW();
  useEffect(() => {
    if (!listaOffline) return;
    const t = setTimeout(() => setListaOffline(false), 4000);
    return () => clearTimeout(t);
  }, [listaOffline, setListaOffline]);
  if (!listaOffline && !hayNueva) return null;
  return (
    <div className="toast" role="status">
      {hayNueva ? (
        <>
          <span>Hay una versión nueva.</span>
          <button type="button" className="boton boton-primario boton-chico" onClick={() => void updateServiceWorker(true)}>Actualizar</button>
          <button type="button" className="boton boton-fantasma boton-chico" onClick={() => setHayNueva(false)}>Luego</button>
        </>
      ) : (
        <span>Lista para usar sin internet.</span>
      )}
    </div>
  );
}
