import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { describir, hechasDelPlan, progresoPlan, siguienteSesion } from '../../core/planes';
import { PLANES, planPorId } from '../../data/planes';
import { db } from '../../db/db';
import { useAjustes } from '../../store/ajustes';
import { useSesion } from '../../store/sesion';
import { Encabezado, Etiqueta, Icono, Vacio } from '../components/comunes';
import { FiguraPose } from '../components/FiguraPose';
import { TXT_NIVEL, TXT_OBJETIVO } from '../formato';
import { useEntrenar, useRutinaPlan } from '../hooks';
import { ICONO_ZONA } from './Inicio';
import { BotonAtras } from './RutinaDetalle';

export default function Planes() {
  const { planActivo } = useAjustes();
  const sesiones = useLiveQuery(() => db.sesiones.toArray(), []) ?? [];
  return (
    <div className="pagina">
      <Encabezado titulo="Planes" sub="Programas de varias semanas: la app te dice qué toca cada día." />
      <ul className="lista-planes">
        {PLANES.map((p) => {
          const prog = progresoPlan(p, sesiones);
          const activo = planActivo === p.id;
          const primera = p.sesiones[0];
          return (
            <li key={p.id}>
              <Link to={`/planes/${p.id}`} className={`tarjeta tarjeta-plan ${activo ? 'tarjeta-acento' : ''}`}>
                {primera && <FiguraPose ejercicioId={ICONO_ZONA[primera.enfoque]} className="plan-figura" />}
                <div className="plan-textos">
                  {activo && <p className="sobretitulo">En curso</p>}
                  <strong>{p.nombre}</strong>
                  <small className="texto-suave">{p.semanas} semanas · {TXT_NIVEL[p.nivel]}</small>
                  <span className="fila-etiquetas">{p.etiquetas.map((t) => <Etiqueta key={t}>{t}</Etiqueta>)}</span>
                  {prog.hechas > 0 && (
                    <div className="progreso-plan" aria-label={`${prog.porcentaje}% completado`}><span style={{ width: `${prog.porcentaje}%` }} /></div>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function PlanDetalle() {
  const { id = '' } = useParams();
  const plan = planPorId(id);
  const ajustes = useAjustes();
  const sesiones = useLiveQuery(() => db.sesiones.toArray(), []) ?? [];
  const rutinaPlan = useRutinaPlan();
  const setGenerada = useSesion((s) => s.setGenerada);
  const entrenar = useEntrenar();
  const navegar = useNavigate();

  if (!plan) {
    return (
      <div className="pagina">
        <Encabezado titulo="Plan" izquierda={<BotonAtras />} />
        <Vacio titulo="Plan no encontrado"><Link to="/planes" className="enlace">Ver planes</Link></Vacio>
      </div>
    );
  }
  const hechas = hechasDelPlan(plan, sesiones);
  const sig = siguienteSesion(plan, sesiones);
  const prog = progresoPlan(plan, sesiones);
  const activo = ajustes.planActivo === plan.id;

  const abrir = (indice: number, empezar: boolean) => {
    if (!activo) ajustes.cambiar('planActivo', plan.id);
    const r = rutinaPlan(plan, indice);
    setGenerada(r);
    if (empezar) entrenar(r);
    else navegar('/generar');
  };

  return (
    <div className="pagina">
      <Encabezado titulo={plan.nombre} sub={`${plan.semanas} semanas · ${plan.diasPorSemana} días por semana · ${TXT_NIVEL[plan.nivel]}`} izquierda={<BotonAtras />} />
      <p>{plan.descripcion}</p>
      <section className="tarjeta">
        <div className="fila-entre">
          <strong>{prog.hechas} de {prog.total} sesiones</strong>
          <span className="texto-suave">{prog.porcentaje}%</span>
        </div>
        <div className="progreso-plan"><span style={{ width: `${prog.porcentaje}%` }} /></div>
        <div className="fila-botones">
          {sig ? (
            <button type="button" className="boton boton-primario boton-grande" onClick={() => abrir(sig.indice, true)}>
              <Icono n="play" /> {prog.hechas === 0 ? 'Empezar plan' : `Semana ${sig.semana} · día ${sig.dia}`}
            </button>
          ) : (
            <p className="texto-suave">¡Plan completado! Puedes repetirlo o elegir otro.</p>
          )}
          {activo ? (
            <button type="button" className="boton boton-fantasma" onClick={() => ajustes.cambiar('planActivo', null)}>Dejar plan</button>
          ) : (
            <button type="button" className="boton boton-secundario" onClick={() => ajustes.cambiar('planActivo', plan.id)}>Seguir este plan</button>
          )}
        </div>
      </section>

      {Array.from({ length: plan.semanas }, (_, s) => (
        <section key={s} className="tarjeta">
          <h2 className="tarjeta-titulo">Semana {s + 1}</h2>
          <ol className="lista-sesiones-plan">
            {plan.sesiones.slice(s * plan.diasPorSemana, (s + 1) * plan.diasPorSemana).map((_, k) => {
              const i = s * plan.diasPorSemana + k;
              const d = describir(plan, i);
              const hecha = hechas.has(i);
              const esSig = sig?.indice === i;
              return (
                <li key={i} className={`sesion-plan ${hecha ? 'hecha' : ''} ${esSig ? 'siguiente' : ''}`}>
                  <button type="button" className="sesion-plan-boton" onClick={() => abrir(i, false)}>
                    <span className="sesion-plan-check" aria-hidden="true">{hecha ? <Icono n="check" tam={16} /> : d.dia}</span>
                    <span className="sesion-plan-textos">
                      <strong>{d.sesion.titulo}</strong>
                      <small>{TXT_OBJETIVO[d.sesion.objetivo]} · {d.sesion.minutos} min{hecha ? ' · hecha' : esSig ? ' · toca ahora' : ''}</small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
