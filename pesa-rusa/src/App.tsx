import { useEffect } from 'react';
import { createBrowserRouter, NavLink, Outlet, RouterProvider, ScrollRestoration } from 'react-router-dom';
import { useAjustes } from './store/ajustes';
import { Icono } from './ui/components/comunes';
import { AvisoPWA } from './ui/pwa';
import Ajustes from './ui/pages/Ajustes';
import Biblioteca from './ui/pages/Biblioteca';
import Editor from './ui/pages/Editor';
import EjercicioDetalle from './ui/pages/EjercicioDetalle';
import Generar from './ui/pages/Generar';
import Inicio from './ui/pages/Inicio';
import Planes, { PlanDetalle } from './ui/pages/Planes';
import Progreso from './ui/pages/Progreso';
import Reproductor from './ui/pages/Reproductor';
import RutinaDetalle from './ui/pages/RutinaDetalle';
import Rutinas from './ui/pages/Rutinas';

const NAV = [
  { a: '/', n: 'inicio', t: 'Inicio' },
  { a: '/planes', n: 'planes', t: 'Planes' },
  { a: '/rutinas', n: 'rutinas', t: 'Rutinas' },
  { a: '/biblioteca', n: 'biblioteca', t: 'Ejercicios' },
  { a: '/progreso', n: 'progreso', t: 'Progreso' },
  { a: '/ajustes', n: 'ajustes', t: 'Ajustes' },
];

function useTema() {
  const tema = useAjustes((s) => s.tema);
  useEffect(() => {
    const raiz = document.documentElement;
    if (tema === 'auto') raiz.removeAttribute('data-tema');
    else raiz.setAttribute('data-tema', tema);
    const oscuro = tema === 'oscuro' || (tema === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelector('meta[name="theme-color"]:not([media])')?.remove();
    if (tema !== 'auto') {
      const m = document.createElement('meta');
      m.name = 'theme-color';
      m.content = oscuro ? '#0f1115' : '#f4f1ec';
      document.head.appendChild(m);
    }
  }, [tema]);
}

function Marco() {
  useTema();
  return (
    <>
      <a href="#contenido" className="saltar">Saltar al contenido</a>
      <div id="contenido" className="contenido">
        <Outlet />
      </div>
      <nav className="nav-inferior" aria-label="Navegación principal">
        {NAV.map((x) => (
          <NavLink key={x.a} to={x.a} end={x.a === '/'} className={({ isActive }) => `nav-item ${isActive ? 'activo' : ''}`}>
            <Icono n={x.n} />
            <span>{x.t}</span>
          </NavLink>
        ))}
      </nav>
      <AvisoPWA />
      <ScrollRestoration />
    </>
  );
}

function MarcoCompleto() {
  useTema();
  return (
    <>
      <Outlet />
      <AvisoPWA />
    </>
  );
}

function Error404() {
  return (
    <div className="pagina">
      <div className="vacio">
        <h3>Página no encontrada</h3>
        <NavLink to="/" className="boton boton-primario">Ir al inicio</NavLink>
      </div>
    </div>
  );
}

const router = createBrowserRouter([
  {
    element: <Marco />,
    errorElement: <Error404 />,
    children: [
      { path: '/', element: <Inicio /> },
      { path: '/generar', element: <Generar /> },
      { path: '/rutinas', element: <Rutinas /> },
      { path: '/rutinas/editar/:id', element: <Editor /> },
      { path: '/rutinas/:id', element: <RutinaDetalle /> },
      { path: '/planes', element: <Planes /> },
      { path: '/planes/:id', element: <PlanDetalle /> },
      { path: '/biblioteca', element: <Biblioteca /> },
      { path: '/biblioteca/:id', element: <EjercicioDetalle /> },
      { path: '/progreso', element: <Progreso /> },
      { path: '/ajustes', element: <Ajustes /> },
      { path: '*', element: <Error404 /> },
    ],
  },
  {
    element: <MarcoCompleto />,
    children: [{ path: '/entrenar', element: <Reproductor /> }],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
