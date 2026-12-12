import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { rutinaFija } from '../../data/rutinas';
import { guardarRutina } from '../../db/acciones';
import { db } from '../../db/db';
import { Dialogo, Encabezado, Icono, Vacio } from '../components/comunes';
import { RutinaVista } from '../components/RutinaVista';
import { useEntrenar } from '../hooks';

export default function RutinaDetalle() {
  const { id = '' } = useParams();
  const navegar = useNavigate();
  const entrenar = useEntrenar();
  const fija = rutinaFija(id);
  const mia = useLiveQuery(() => (fija ? undefined : db.rutinas.get(id)), [id]);
  const rutina = fija ?? mia;
  const [borrar, setBorrar] = useState(false);

  if (!rutina) {
    return (
      <div className="pagina">
        <Encabezado titulo="Rutina" izquierda={<BotonAtras />} />
        {mia === undefined && !fija ? null : <Vacio titulo="No encontramos esta rutina"><Link to="/rutinas" className="enlace">Volver a rutinas</Link></Vacio>}
      </div>
    );
  }

  const duplicar = async () => {
    const g = await guardarRutina({ ...rutina, id: `copia-${rutina.id}` }, `${rutina.nombre} (mía)`);
    navegar(`/rutinas/editar/${g.id}`);
  };

  return (
    <div className="pagina">
      <Encabezado titulo={rutina.nombre} izquierda={<BotonAtras />} />
      <RutinaVista rutina={rutina} />
      <div className="barra-acciones">
        {fija ? (
          <button type="button" className="boton boton-secundario" onClick={() => void duplicar()}>
            <Icono n="editar" /> Personalizar
          </button>
        ) : (
          <>
            <button type="button" className="boton boton-secundario boton-icono-solo" onClick={() => setBorrar(true)} aria-label="Eliminar rutina">
              <Icono n="basura" />
            </button>
            <Link to={`/rutinas/editar/${rutina.id}`} className="boton boton-secundario"><Icono n="editar" /> Editar</Link>
          </>
        )}
        <button type="button" className="boton boton-primario boton-flex" onClick={() => entrenar(rutina)}>
          <Icono n="play" /> Empezar
        </button>
      </div>
      <Dialogo abierto={borrar} onCerrar={() => setBorrar(false)} titulo="¿Eliminar esta rutina?">
        <p>Se borra de Mis rutinas. Tu historial de sesiones no se toca.</p>
        <div className="fila-botones">
          <button type="button" className="boton boton-secundario" onClick={() => setBorrar(false)}>Cancelar</button>
          <button type="button" className="boton boton-peligro" onClick={() => void db.rutinas.delete(rutina.id).then(() => navegar('/rutinas'))}>Eliminar</button>
        </div>
      </Dialogo>
    </div>
  );
}

export function BotonAtras() {
  const navegar = useNavigate();
  return (
    <button type="button" className="boton-icono" onClick={() => (window.history.length > 1 ? navegar(-1) : navegar('/'))} aria-label="Volver">
      <Icono n="atras" />
    </button>
  );
}
