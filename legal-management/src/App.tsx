import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, MemoryRouter, Route, Routes, Navigate } from 'react-router';
import { PREVIEW } from './lib/storage-polyfill.ts';

const Router = PREVIEW ? MemoryRouter : BrowserRouter;
import { liveOf, store, useCurrentUser, useData } from './lib/store.ts';
import { can } from './lib/auth.ts';
import { Layout } from './components/Layout.tsx';
import { Dashboard } from './pages/Dashboard.tsx';
import { ActionsPage, CasesPage, ClientsPage, DeadlinesPage, DocumentsPage, MattersPage, NotificationsPage, ProceduresPage } from './pages/Lists.tsx';
import { FileDetail } from './pages/FileDetail.tsx';
import { ClientDetail } from './pages/ClientDetail.tsx';
import { CalendarPage } from './pages/Calendar.tsx';
import { FinancePage } from './pages/Finance.tsx';
import { TeamPage } from './pages/Team.tsx';
import { TasksPage } from './pages/Tasks.tsx';
import { ReportsPage } from './pages/Reports.tsx';
import { SettingsPage } from './pages/Settings.tsx';
import { SecurityPage } from './pages/Security.tsx';
import { Onboarding, PinScreen, UserSelect, isOnboarded } from './pages/Gate.tsx';
import { Empty } from './components/ui.tsx';
import { useSync } from './lib/sync.ts';
import { Gavel } from 'lucide-react';

const UNLOCK_KEY = 'lm:unlocked';

export function App() {
  const data = useData();
  const user = useCurrentUser();
  const team = liveOf(data, 'team');
  const syncState = useSync();
  const [onboarded, setOnboarded] = useState(isOnboarded() || team.length > 0);
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem(UNLOCK_KEY) === store.currentUserId);

  const lock = useCallback(() => {
    sessionStorage.removeItem(UNLOCK_KEY);
    setUnlocked(false);
    if (!store.currentUser?.pinHash) store.setCurrentUser(null);
  }, []);

  // Bloqueo automático por inactividad (solo usuarios con PIN).
  useEffect(() => {
    const minutes = data.settings.lockMinutes;
    if (!user?.pinHash || !minutes || !unlocked) return;
    let timer = window.setTimeout(lock, minutes * 60000);
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(lock, minutes * 60000);
    };
    const evs = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    evs.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      evs.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [user?.pinHash, data.settings.lockMinutes, unlocked, lock]);

  if (!syncState.ready && team.length === 0) {
    return (
      <div className="splash">
        <div style={{ textAlign: 'center', color: '#dde4ea' }}>
          <div className="brand-mark" style={{ margin: '0 auto 14px', width: 52, height: 52, color: 'var(--gold-2)' }}><Gavel size={26} /></div>
          Cargando los datos del estudio…
        </div>
      </div>
    );
  }
  if (!onboarded && team.length === 0) return <Onboarding onDone={() => setOnboarded(true)} />;
  if (team.length > 0 && !user) {
    return (
      <UserSelect
        onDone={(m) => {
          store.setCurrentUser(m.id);
          if (!m.pinHash) {
            sessionStorage.setItem(UNLOCK_KEY, m.id);
            setUnlocked(true);
            store.logEvent('Inicio de sesión', `${m.name} inició sesión`);
          } else setUnlocked(false);
        }}
      />
    );
  }
  if (user?.pinHash && !unlocked) {
    return (
      <PinScreen
        member={user}
        onUnlock={() => {
          sessionStorage.setItem(UNLOCK_KEY, user.id);
          setUnlocked(true);
        }}
        onSwitch={() => store.setCurrentUser(null)}
      />
    );
  }

  const guard = (perm: Parameters<typeof can>[1], el: React.ReactNode) =>
    can(user, perm) ? el : <div className="card"><Empty title="Sin permiso" text="Tu rol no tiene acceso a este módulo. Pide a un administrador que lo habilite." /></div>;

  return (
    <Router>
      <Layout onLock={lock}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/clientes" element={<ClientsPage />} />
          <Route path="/clientes/:id" element={<ClientDetail />} />
          <Route path="/asuntos" element={<MattersPage />} />
          <Route path="/asuntos/:id" element={<FileDetail kind="matter" />} />
          <Route path="/expedientes" element={<CasesPage />} />
          <Route path="/expedientes/:id" element={<FileDetail kind="case" />} />
          <Route path="/procedimientos" element={<ProceduresPage />} />
          <Route path="/procedimientos/:id" element={<FileDetail kind="procedure" />} />
          <Route path="/actuaciones" element={<ActionsPage />} />
          <Route path="/notificaciones" element={<NotificationsPage />} />
          <Route path="/plazos" element={<DeadlinesPage />} />
          <Route path="/calendario" element={<CalendarPage />} />
          <Route path="/documentos" element={<DocumentsPage />} />
          <Route path="/finanzas" element={guard('finance', <FinancePage />)} />
          <Route path="/equipo" element={<TeamPage />} />
          <Route path="/tareas" element={<TasksPage />} />
          <Route path="/reportes" element={<ReportsPage />} />
          <Route path="/configuracion" element={<SettingsPage />} />
          <Route path="/seguridad" element={guard('security', <SecurityPage onLock={lock} />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
}
