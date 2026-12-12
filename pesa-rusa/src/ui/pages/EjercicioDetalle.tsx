import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams } from 'react-router-dom';
import { DESCRIPCION_NIVEL, mejoresMarcas, NIVEL_MAX, pesaSugerida, prescribir } from '../../core/progreso';
import { ejercicio } from '../../data/ejercicios';
import { ajustarNivel } from '../../db/acciones';
import { db } from '../../db/db';
import { useAjustes } from '../../store/ajustes';
import { Encabezado, Etiqueta, Icono, Interruptor, Vacio } from '../components/comunes';
import { Figura } from '../components/Figura';
import { cantidadTexto, fecha, tempoTexto, TXT_EQUIPO, TXT_GRUPO, TXT_IMPACTO, TXT_NIVEL, TXT_PATRON } from '../formato';
import { useNiveles } from '../hooks';
import { BotonAtras } from './RutinaDetalle';

export default function EjercicioDetalle() {
  const { id = '' } = useParams();
  const e = ejercicio(id);
  const niveles = useNiveles();
  const ajustes = useAjustes();
  const { excluidos, alternarExcluido } = ajustes;
  const marcas = useLiveQuery(async () => mejoresMarcas(await db.sesiones.toArray()), []);

  if (!e) {
    return (
      <div className="pagina">
        <Encabezado titulo="Ejercicio" izquierda={<BotonAtras />} />
        <Vacio titulo="Ejercicio no encontrado"><Link to="/biblioteca" className="enlace">Ir a la biblioteca</Link></Vacio>
      </div>
    );
  }
  const nivel = niveles[e.id] ?? 0;
  const actual = prescribir(e, 'fuerza', nivel);
  const kg = pesaSugerida(e, ajustes.pesas, nivel);
  const marca = marcas?.[e.id];
  const reg = e.regresion ? ejercicio(e.regresion) : undefined;
  const prog = e.progresion ? ejercicio(e.progresion) : undefined;

  return (
    <div className="pagina">
      <Encabezado titulo={e.nombre} sub={e.alterno} izquierda={<BotonAtras />} />

      <div className="detalle-figura">
        <Figura animacion={e.animacion} tempo={actual.tempo} isometrico={actual.isometrico} ejercicioId={e.id} kg={kg} etiqueta={`Demostración: ${e.nombre}`} />
      </div>

      <div className="fila-etiquetas">
        <Etiqueta tono="acento">{TXT_PATRON[e.patron]}</Etiqueta>
        {kg !== undefined && <Etiqueta tono="acento">Pesa sugerida: {kg} kg</Etiqueta>}
        <Etiqueta>{TXT_EQUIPO[e.equipo]}</Etiqueta>
        <Etiqueta>{TXT_NIVEL[e.nivel]}</Etiqueta>
        {e.unilateral && <Etiqueta>Unilateral</Etiqueta>}
        <Etiqueta tono={e.impactoPiernas === 'bajo' ? 'calma' : 'aviso'}>Impacto piernas: {TXT_IMPACTO[e.impactoPiernas].toLowerCase()}</Etiqueta>
        {e.agarre === 'alto' && <Etiqueta tono="aviso">Agarre exigente</Etiqueta>}
      </div>

      <section className="tarjeta">
        <h2 className="tarjeta-titulo">Músculos</h2>
        <p><strong>{TXT_GRUPO[e.principal]}</strong>{e.secundarios.length > 0 && <span className="texto-suave"> · {e.secundarios.map((g) => TXT_GRUPO[g]).join(', ')}</span>}</p>
      </section>

      <section className="tarjeta">
        <h2 className="tarjeta-titulo">Técnica</h2>
        <ul className="lista-claves">{e.claves.map((c) => <li key={c}>{c}</li>)}</ul>
        <h2 className="tarjeta-titulo">Errores comunes</h2>
        <ul className="lista-errores">{e.errores.map((c) => <li key={c}>{c}</li>)}</ul>
      </section>

      <section className="tarjeta">
        <div className="fila-entre">
          <h2 className="tarjeta-titulo">Tu progresión</h2>
          <span className="texto-suave">Nivel {nivel}/{NIVEL_MAX}</span>
        </div>
        <div className="barra-nivel" aria-hidden="true">
          {Array.from({ length: NIVEL_MAX + 1 }, (_, i) => <span key={i} className={i <= nivel ? 'lleno' : ''} />)}
        </div>
        <p><strong>{DESCRIPCION_NIVEL[nivel]}</strong></p>
        <p className="texto-suave">
          Ahora mismo: {cantidadTexto(actual)}{actual.modo === 'reps' ? ` · tempo ${tempoTexto(actual.tempo)}` : ''}{actual.isometrico ? ` · pausa ${actual.isometrico} s` : ''}.
          {actual.nota ? ` ${actual.nota}` : ''}
        </p>
        <p className="texto-suave">Sin necesidad de una pesa más pesada se progresa así: más reps → tempo lento → pausas → menos descanso → variante más difícil. Sube sola según cómo califiques tus sesiones.</p>
        <div className="fila-botones">
          <button type="button" className="boton boton-secundario boton-chico" disabled={nivel <= 0} onClick={() => void ajustarNivel(e.id, nivel - 1)}><Icono n="menos" tam={16} /> Bajar</button>
          <button type="button" className="boton boton-secundario boton-chico" disabled={nivel >= NIVEL_MAX} onClick={() => void ajustarNivel(e.id, nivel + 1)}><Icono n="mas" tam={16} /> Subir</button>
        </div>
        {marca && <p className="texto-suave">Mejor marca en una sesión: <strong>{marca.cantidad} {e.modo === 'tiempo' ? 's' : 'reps'}</strong> ({fecha(marca.fecha)})</p>}
      </section>

      {(reg || prog) && (
        <section className="tarjeta">
          <h2 className="tarjeta-titulo">Variantes</h2>
          <div className="variantes">
            {reg && <Link to={`/biblioteca/${reg.id}`} className="variante"><small>Más fácil</small><strong>{reg.nombre}</strong></Link>}
            {prog && <Link to={`/biblioteca/${prog.id}`} className="variante"><small>Más difícil</small><strong>{prog.nombre}</strong></Link>}
          </div>
        </section>
      )}

      <section className="tarjeta">
        <Interruptor activo={excluidos.includes(e.id)} onCambio={() => alternarExcluido(e.id)} texto="Excluir del generador" sub="Útil si te molesta alguna articulación o no tienes espacio." />
      </section>
    </div>
  );
}
