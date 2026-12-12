import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { duracionRutina } from '../../core/compilar';
import type { Objetivo } from '../../core/types';
import { RUTINAS } from '../../data/rutinas';
import { db } from '../../db/db';
import { Chips, Encabezado, Etiqueta, Icono, Vacio } from '../components/comunes';
import { minutosTexto, TXT_NIVEL, TXT_OBJETIVO } from '../formato';

type Filtro = 'todas' | Objetivo;

export default function Rutinas() {
  const mias = useLiveQuery(() => db.rutinas.orderBy('actualizada').reverse().toArray(), []);
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const fijas = RUTINAS.filter((r) => filtro === 'todas' || r.objetivo === filtro);
  const objetivos = [...new Set(RUTINAS.map((r) => r.objetivo))];

  return (
    <div className="pagina">
      <Encabezado titulo="Rutinas" sub="Fijas, pensadas para tu semana, y las tuyas." />

      <section>
        <div className="fila-entre">
          <h2 className="seccion-titulo">Mis rutinas</h2>
          <Link to="/rutinas/editar/nueva" className="boton boton-secundario boton-chico"><Icono n="mas" tam={18} /> Crear</Link>
        </div>
        {mias === undefined ? null : mias.length === 0 ? (
          <Vacio titulo="Aún no tienes rutinas propias">
            <p>Guarda una rutina generada o crea una desde cero con los ejercicios de la biblioteca.</p>
          </Vacio>
        ) : (
          <ul className="lista-tarjetas">
            {mias.map((r) => (
              <li key={r.id}>
                <Link to={`/rutinas/${r.id}`} className="tarjeta tarjeta-enlace">
                  <strong>{r.nombre}</strong>
                  <span className="fila-etiquetas">
                    <Etiqueta tono="acento">{minutosTexto(duracionRutina(r))}</Etiqueta>
                    <Etiqueta>{TXT_OBJETIVO[r.objetivo]}</Etiqueta>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="seccion-titulo">Rutinas fijas</h2>
        <Chips<Filtro> etiqueta="Filtrar por objetivo" valor={filtro} onCambio={setFiltro}
          opciones={[{ valor: 'todas', texto: 'Todas' }, ...objetivos.map((o) => ({ valor: o, texto: TXT_OBJETIVO[o] }))]} />
        <ul className="lista-tarjetas">
          {fijas.map((r) => (
            <li key={r.id}>
              <Link to={`/rutinas/${r.id}`} className="tarjeta tarjeta-enlace">
                <strong>{r.nombre}</strong>
                <p className="texto-suave">{r.descripcion}</p>
                <span className="fila-etiquetas">
                  <Etiqueta tono="acento">{minutosTexto(duracionRutina(r))}</Etiqueta>
                  <Etiqueta>{TXT_OBJETIVO[r.objetivo]}</Etiqueta>
                  <Etiqueta>{TXT_NIVEL[r.nivel]}</Etiqueta>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
