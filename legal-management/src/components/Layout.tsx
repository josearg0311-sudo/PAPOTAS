import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';
import {
  BarChart3, Bell, Briefcase, CalendarDays, FolderOpen, Hourglass, Landmark, LayoutDashboard, ListChecks, Lock, Menu, Scale,
  ScrollText, Search, Settings, ShieldCheck, UserCog, Users, Wallet, Gavel, RefreshCw,
} from 'lucide-react';
import { liveOf, store, useCurrentUser, useData } from '../lib/store.ts';
import { useSync } from '../lib/sync.ts';
import { can, type Permission } from '../lib/auth.ts';
import { initials, normalize } from '../lib/format.ts';
import type { Dataset } from '../../shared/model.ts';
import { deadlineState } from '../lib/deadlines.ts';
import { findById } from '../lib/entities.ts';
import { Avatar, Modal, Toasts } from './ui.tsx';
import { STATUS_TEXT, SyncPanel } from './SyncPanel.tsx';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  perm?: Permission;
  count?: number;
  danger?: boolean;
}

export function Layout({ children, onLock }: { children: ReactNode; onLock: () => void }) {
  const data = useData();
  const user = useCurrentUser();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);

  const extra = data.settings.extraHolidays;
  const pendingNotifs = liveOf(data, 'notifications').filter((n) => n.status === 'Pendiente de revisión').length;
  const urgentDeadlines = liveOf(data, 'deadlines').filter((d) => {
    const s = deadlineState(d, extra);
    return d.status === 'Pendiente' && (s.overdue || s.left <= 2);
  }).length;

  const recent = recentClients(data, loc.pathname);
  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: 'General',
      items: [
        { to: '/', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
        { to: '/clientes', label: 'Clientes', icon: <Users size={18} />, count: liveOf(data, 'clients').filter((c) => c.status === 'Activo').length },
      ],
    },
    ...(recent.length
      ? [{ title: 'Clientes recientes', items: recent.map((c) => ({ to: `/clientes/${c.id}`, label: String(c.name), icon: <span className="mini-av">{initials(String(c.name))}</span> })) }]
      : []),
    {
      title: 'Por módulo (todos los clientes)',
      items: [
        { to: '/asuntos', label: 'Asuntos jurídicos', icon: <Briefcase size={18} /> },
        { to: '/expedientes', label: 'Expedientes judiciales', icon: <Scale size={18} /> },
        { to: '/procedimientos', label: 'Proced. administrativos', icon: <Landmark size={18} /> },
        { to: '/actuaciones', label: 'Actuaciones procesales', icon: <ScrollText size={18} /> },
        { to: '/notificaciones', label: 'Notificaciones', icon: <Bell size={18} />, count: pendingNotifs, danger: true },
        { to: '/plazos', label: 'Plazos procesales', icon: <Hourglass size={18} />, count: urgentDeadlines, danger: true },
        { to: '/calendario', label: 'Calendario y audiencias', icon: <CalendarDays size={18} /> },
        { to: '/documentos', label: 'Documentos', icon: <FolderOpen size={18} /> },
      ],
    },
    {
      title: 'Estudio',
      items: [
        { to: '/finanzas', label: 'Finanzas y honorarios', icon: <Wallet size={18} />, perm: 'finance' },
        { to: '/equipo', label: 'Equipo de trabajo', icon: <UserCog size={18} /> },
        { to: '/tareas', label: 'Tareas', icon: <ListChecks size={18} /> },
        { to: '/reportes', label: 'Reportes', icon: <BarChart3 size={18} /> },
      ],
    },
    {
      title: 'Sistema',
      items: [
        { to: '/configuracion', label: 'Configuración', icon: <Settings size={18} /> },
        { to: '/seguridad', label: 'Seguridad y auditoría', icon: <ShieldCheck size={18} />, perm: 'security' },
      ],
    },
  ];

  return (
    <div className={`app ${open ? 'nav-open' : ''}`}>
      <aside className="sidebar" aria-label="Navegación principal">
        <div className="brand">
          <div className="brand-mark">
            <Gavel size={20} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="brand-name">Legal Management</div>
            <div className="brand-sub" title={data.settings.firmName}>
              {data.settings.firmName.length > 24 ? data.settings.firmName.slice(0, 23) + '…' : data.settings.firmName}
            </div>
          </div>
        </div>
        <nav className="nav">
          {groups.map((g) => (
            <div key={g.title}>
              <div className="nav-group">{g.title}</div>
              {g.items
                .filter((i) => !i.perm || can(user, i.perm))
                .map((i) => (
                  <NavLink key={i.to} to={i.to} end={i.to === '/'}>
                    {i.icon}
                    <span className="nav-label">{i.label}</span>
                    {!!i.count && <span className={`count ${i.danger ? 'danger' : ''}`}>{i.count}</span>}
                  </NavLink>
                ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot small" style={{ color: '#7f8fa0' }}>
          Legal Management 1.0 · {store.device.name}
        </div>
      </aside>
      <div className="overlay" onClick={() => setOpen(false)} />
      <div className="main">
        <header className="topbar">
          <button className="btn ghost icon menu-btn" aria-label="Abrir menú" onClick={() => setOpen(true)}>
            <Menu size={20} />
          </button>
          <GlobalSearch />
          <div className="spacer" />
          <SyncPill />
          <UserMenu onLock={onLock} />
        </header>
        <main className="content">{children}</main>
      </div>
      <Toasts />
    </div>
  );
}

function SyncPill() {
  const s = useSync();
  const [open, setOpen] = useState(false);
  const st = STATUS_TEXT[s.status];
  return (
    <>
      <button className="sync-pill" onClick={() => setOpen(true)} title="Sincronización entre dispositivos" data-testid="sync-pill">
        {s.status === 'syncing' ? <RefreshCw size={14} className="spin" /> : <span className={`dot ${st.dot}`} />}
        <span className="txt">{s.backend === 'local' ? 'Solo en este equipo' : st.label}</span>
        {s.pending > 0 && (s.code || s.backend === 'artifact') && <span className="badge gold">{s.pending}</span>}
      </button>
      {open && (
        <Modal title="Sincronización entre dispositivos" onClose={() => setOpen(false)}>
          <SyncPanel />
        </Modal>
      )}
    </>
  );
}

function UserMenu({ onLock }: { onLock: () => void }) {
  const user = useCurrentUser();
  const data = useData();
  const [open, setOpen] = useState(false);
  const team = liveOf(data, 'team').filter((m) => m.active !== false);
  return (
    <>
      <button className="user-chip" onClick={() => setOpen(true)} aria-label="Usuario">
        <Avatar name={String(user?.name ?? 'Invitado')} color={String(user?.color ?? '')} />
        <span className="txt">
          <div className="nm">{String(user?.name ?? 'Sin usuario')}</div>
          <div className="rl">{String(user?.role ?? 'Configura tu equipo')}</div>
        </span>
      </button>
      {open && (
        <Modal title="Sesión" onClose={() => setOpen(false)} size="sm">
          <div className="stack">
            {user && (
              <div className="row">
                <Avatar name={String(user.name)} color={String(user.color ?? '')} size="lg" />
                <div>
                  <b>{String(user.name)}</b>
                  <div className="small muted">
                    {String(user.role)} · {String(user.position ?? '')}
                  </div>
                </div>
              </div>
            )}
            <button
              className="btn"
              onClick={() => {
                setOpen(false);
                onLock();
              }}
            >
              <Lock size={16} /> Bloquear / cambiar de usuario
            </button>
            {team.length === 0 && <div className="small muted">Registra a los integrantes en «Equipo de trabajo» para identificar quién hace cada cambio.</div>}
            {team.length > 0 && !findById(data, 'team', store.currentUserId) && <div className="callout warn">Selecciona tu usuario para que la auditoría registre tu nombre.</div>}
          </div>
        </Modal>
      )}
    </>
  );
}

const SEARCH_SOURCES = [
  { col: 'clients', kind: 'Cliente', path: '/clientes', label: (r: Record<string, unknown>) => `${r.name}`, sub: (r: Record<string, unknown>) => `${r.docType ?? ''} ${r.docNumber ?? ''}` },
  { col: 'cases', kind: 'Expediente', path: '/expedientes', label: (r: Record<string, unknown>) => `${r.number}`, sub: (r: Record<string, unknown>) => `${r.court ?? ''}` },
  { col: 'procedures', kind: 'Procedimiento', path: '/procedimientos', label: (r: Record<string, unknown>) => `${r.number}`, sub: (r: Record<string, unknown>) => `${r.entity ?? ''}` },
  { col: 'matters', kind: 'Asunto', path: '/asuntos', label: (r: Record<string, unknown>) => `${r.title}`, sub: (r: Record<string, unknown>) => `${r.kind ?? ''}` },
] as const;

function GlobalSearch() {
  const data = useData();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);
  const [sel, setSel] = useState(0);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const results = useMemo(() => {
    const nq = normalize(q.trim());
    if (nq.length < 2) return [];
    const out: { key: string; label: string; sub: string; kind: string; url: string }[] = [];
    for (const s of SEARCH_SOURCES) {
      for (const r of liveOf(data, s.col)) {
        const hay = normalize(Object.values(r).filter((v) => typeof v === 'string').join(' '));
        if (hay.includes(nq)) {
          const client = s.col !== 'clients' ? findById(data, 'clients', r.clientId)?.name : '';
          out.push({ key: r.id, label: s.label(r), sub: [s.sub(r), client].filter(Boolean).join(' · '), kind: s.kind, url: `${s.path}/${r.id}` });
        }
        if (out.length > 30) break;
      }
    }
    return out.slice(0, 12);
  }, [q, data]);

  const go = (url: string) => {
    nav(url);
    setQ('');
    ref.current?.blur();
  };

  return (
    <div className="search">
      <Search size={17} />
      <input
        ref={ref}
        value={q}
        placeholder="Buscar cliente, expediente, DNI/RUC…" title="Búsqueda global (Ctrl+K)"
        aria-label="Búsqueda global"
        onChange={(e) => {
          setQ(e.target.value);
          setSel(0);
        }}
        onFocus={() => setFocus(true)}
        onBlur={() => setTimeout(() => setFocus(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') setSel((s) => Math.min(s + 1, results.length - 1));
          if (e.key === 'ArrowUp') setSel((s) => Math.max(s - 1, 0));
          if (e.key === 'Enter' && results[sel]) go(results[sel].url);
          if (e.key === 'Escape') setQ('');
        }}
      />
      {focus && q.trim().length >= 2 && (
        <div className="search-results">
          {results.length === 0 && <div className="small muted" style={{ padding: 10 }}>Sin coincidencias.</div>}
          {results.map((r, i) => (
            <button key={r.kind + r.key} className={i === sel ? 'sel' : ''} onMouseDown={() => go(r.url)}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.label}</div>
                <div className="small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.sub}</div>
              </div>
              <span className="kind">{r.kind}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Clientes vistos hace poco (por dispositivo) para volver a ellos en un toque.
const RECENT_KEY = 'lm:recent-clients';
function recentClients(data: Dataset, path: string) {
  let ids: string[] = [];
  try { ids = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]'); } catch { ids = []; }
  const m = path.match(/^\/clientes\/([^/]+)/);
  if (m && ids[0] !== m[1]) {
    ids = [m[1], ...ids.filter((x) => x !== m[1])].slice(0, 5);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(ids)); } catch { /* sin almacenamiento */ }
  }
  return ids.map((id) => findById(data, 'clients', id)).filter((c): c is NonNullable<typeof c> => !!c).slice(0, 5);
}
