import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate } from 'react-router-dom';
import { duracionRutina } from '../../core/compilar';
import { progresoPlan, siguienteSesion } from '../../core/planes';
import { kcalSemana, rachaSemanas, resumenSemanas } from '../../core/progreso';
import { recomendar } from '../../core/recomendacion';
import type { Enfoque, Objetivo } from '../../core/types';
import { planPorId } from '../../data/planes';
import { RUTINAS } from '../../data/rutinas';
import { db } from '../../db/db';
import { textoPesas, useAjustes } from '../../store/ajustes';
import { useSesion } from '../../store/sesion';
import { Icono } from '../components/comunes';
import { FiguraPose } from '../components/FiguraPose';
import { fecha, minutosTexto, TXT_ENFOQUE, TXT_OBJETIVO } from '../formato';
import { useEntrenar, useGenerar, useRutinaPlan } from '../hooks';

/** Ejercicio que representa cada zona en las tarjetas. */
export const ICONO_ZONA: Record<Enfoque, string> = {
  'cuerpo completo': 'swing-ruso',
  'tren superior': 'press-militar',
  'tren inferior': 'sentadilla-goblet',
  pecho: 'flexion',
  espalda: 'remo-una-mano',
  hombros: 'tiron-sumo',
  brazos: 'curl-pesa',
  piernas: 'zancada-atras',
  gluteos: 'hip-thrust-pesa',
  core: 'giro-ruso-pesa',
};

const TIPOS: { o: Objetivo; id: string; sub: string }[] = [
  { o: 'hiit', id: 'burpee', sub: 'Intervalos intensos' },
  { o: 'cardio', id: 'rodillas-altas', sub: 'Pulsaciones arriba' },
  { o: 'fuerza', id: 'sentadilla-goblet', sub: 'Compuestos pesados' },
  { o: 'hipertrofia', id: 'press-suelo', sub: 'Músculo y forma' },
  { o: 'potencia', id: 'swing-ruso', sub: 'EMOM de balísticos' },
  { o: 'movilidad', id: 'mejor-estiramiento', sub: 'Estira y recupera' },
];

const DESTACADAS = ['hiit-20', 'piernas-gluteos', 'core-acero', 'cardio-sin-saltos', 'complejo-total', 'tabata'];

export default function Inicio() {
  const ajustes = useAjustes();
  const sesiones = useLiveQuery(() => db.sesiones.orderBy('fecha').reverse().toArray(), []) ?? [];
  const generar = useGenerar();
  const rutinaPlan = useRutinaPlan();
  const setGenerada = useSesion((s) => s.setGenerada);
  const entrenar = useEntrenar();
  const navegar = useNavigate();

  const plan = planPorId(ajustes.planActivo ?? undefined);
  const sig = plan ? siguienteSesion(plan, sesiones) : null;
  const prog = plan ? progresoPlan(plan, sesiones) : null;
  const rec = recomendar(sesiones, ajustes.minutos);
  const semana = resumenSemanas(sesiones, 1)[0];
  const racha = rachaSemanas(sesiones);
  const kcal = kcalSemana(sesiones);
  const ultima = sesiones[0];
  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';

  const abrirPlan = (empezar: boolean) => {
    if (!plan || !sig) return;
    const r = rutinaPlan(plan, sig.indice);
    setGenerada(r);
    if (empezar) entrenar(r);
    else navegar('/generar');
  };

  const porZona = (z: Enfoque) => {
    ajustes.cambiar('enfoque', z);
    const objetivo = ajustes.objetivo === 'movilidad' ? 'mixto' : ajustes.objetivo;
    generar({ enfoque: z, objetivo });
  };
  const porTipo = (o: Objetivo) => {
    ajustes.cambiar('objetivo', o);
    generar({ objetivo: o });
  };

  return (
    <div className="pagina">
      <header className="inicio-cabecera">
        <div>
          <p className="inicio-fecha">{fecha(Date.now())}</p>
          <h1>{saludo}</h1>
        </div>
        <div className="inicio-stats" aria-label="Resumen de la semana">
          <div><strong>{semana?.sesiones ?? 0}</strong><small>sesiones esta semana</small></div>
          <div><strong>{kcal}</strong><small>kcal esta semana</small></div>
          <div><strong>{racha}</strong><small>{racha === 1 ? 'semana seguida' : 'semanas seguidas'}</small></div>
        </div>
      </header>

      {plan && sig && prog ? (
        <section className="tarjeta tarjeta-acento hoy">
          <div className="hoy-texto">
            <p className="sobretitulo">Tu plan · semana {sig.semana} de {plan.semanas}</p>
            <h2 className="recomendacion-titulo">{sig.sesion.titulo}</h2>
            <p className="recomendacion-motivo">{TXT_OBJETIVO[sig.sesion.objetivo]} · {sig.sesion.minutos} min · día {sig.dia} de {plan.diasPorSemana}</p>
            <div className="progreso-plan" role="progressbar" aria-valuenow={prog.porcentaje} aria-valuemin={0} aria-valuemax={100} aria-label={`Progreso del plan ${plan.nombre}`}>
              <span style={{ width: `${prog.porcentaje}%` }} />
            </div>
            <small className="texto-suave">{plan.nombre} · {prog.hechas}/{prog.total} sesiones</small>
          </div>
          <FiguraPose ejercicioId={ICONO_ZONA[sig.sesion.enfoque]} className="hoy-figura" />
          <div className="fila-botones hoy-botones">
            <button type="button" className="boton boton-primario boton-grande" onClick={() => abrirPlan(true)}>
              <Icono n="play" /> Empezar
            </button>
            <button type="button" className="boton boton-secundario" onClick={() => abrirPlan(false)}>Ver sesión</button>
          </div>
        </section>
      ) : (
        <section className="tarjeta tarjeta-acento hoy">
          <div className="hoy-texto">
            <p className="sobretitulo">{plan && !sig ? '¡Plan terminado! · Recomendado hoy' : 'Recomendado para hoy'}</p>
            <h2 className="recomendacion-titulo">{TXT_OBJETIVO[rec.objetivo]} · {TXT_ENFOQUE[rec.enfoque]}</h2>
            <p className="recomendacion-motivo">{rec.motivo} {rec.minutos} min.</p>
          </div>
          <FiguraPose ejercicioId={ICONO_ZONA[rec.enfoque]} className="hoy-figura" />
          <div className="fila-botones hoy-botones">
            <button type="button" className="boton boton-primario boton-grande" onClick={() => generar({ objetivo: rec.objetivo, enfoque: rec.enfoque, minutos: rec.minutos }, true)}>
              <Icono n="play" /> Empezar ya
            </button>
            <button type="button" className="boton boton-secundario" onClick={() => generar({ objetivo: rec.objetivo, enfoque: rec.enfoque, minutos: rec.minutos })}>
              Ver rutina
            </button>
          </div>
          {!plan && <Link to="/planes" className="enlace">Seguir un plan de varias semanas →</Link>}
        </section>
      )}

      <section>
        <div className="fila-entre">
          <h2 className="seccion-titulo">Entrena por zona</h2>
          <small className="texto-suave">{TXT_OBJETIVO[ajustes.objetivo === 'movilidad' ? 'mixto' : ajustes.objetivo]} · {ajustes.minutos} min</small>
        </div>
        <div className="mosaico">
          {(Object.keys(ICONO_ZONA) as Enfoque[]).map((z) => (
            <button key={z} type="button" className="mosaico-item" onClick={() => porZona(z)}>
              <FiguraPose ejercicioId={ICONO_ZONA[z]} className="mosaico-figura" />
              <span>{TXT_ENFOQUE[z]}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="seccion-titulo">Por tipo de entrenamiento</h2>
        <div className="mosaico mosaico-tipos">
          {TIPOS.map((t) => (
            <button key={t.o} type="button" className="mosaico-item" onClick={() => porTipo(t.o)}>
              <FiguraPose ejercicioId={t.id} className="mosaico-figura" />
              <span>{TXT_OBJETIVO[t.o]}</span>
              <small>{t.sub}</small>
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="fila-entre">
          <h2 className="seccion-titulo">Rutinas listas</h2>
          <Link to="/rutinas" className="enlace">Ver todas</Link>
        </div>
        <div className="carrusel">
          {DESTACADAS.map((id) => {
            const r = RUTINAS.find((x) => x.id === id);
            if (!r) return null;
            return (
              <Link key={id} to={`/rutinas/${id}`} className="tarjeta tarjeta-mini">
                <strong>{r.nombre}</strong>
                <small>{minutosTexto(duracionRutina(r))} · {TXT_OBJETIVO[r.objetivo]}</small>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="tarjeta">
        <div className="fila-entre">
          <div>
            <p className="sobretitulo">Tu equipo</p>
            <strong>Pesa rusa: {textoPesas(ajustes.pesas)}</strong>
            <p className="texto-suave">{ajustes.sinSaltos ? 'Sin saltos · ' : ''}Nivel {ajustes.nivel}</p>
          </div>
          <Link to="/ajustes" className="enlace">Cambiar</Link>
        </div>
      </section>

      {ultima && (
        <section className="tarjeta">
          <p className="sobretitulo">Última sesión</p>
          <div className="fila-entre">
            <div>
              <strong>{ultima.rutinaNombre}</strong>
              <p className="texto-suave">
                {fecha(ultima.fecha)} · {minutosTexto(ultima.segundos)}{ultima.kcal ? ` · ${ultima.kcal} kcal` : ''}
              </p>
            </div>
            <Link to="/progreso" className="enlace">Progreso</Link>
          </div>
        </section>
      )}
    </div>
  );
}

