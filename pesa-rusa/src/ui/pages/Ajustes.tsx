import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Nivel } from '../../core/types';
import { ejercicio } from '../../data/ejercicios';
import { borrarTodo, exportarTodo, importarTodo, validarRespaldo } from '../../db/db';
import { decir, desbloquearAudio, sonidos } from '../../servicios/avisos';
import { useAjustes, type Tema } from '../../store/ajustes';
import { Chips, Dialogo, Encabezado, Icono, Interruptor } from '../components/comunes';
import { TXT_NIVEL } from '../formato';
import { useInstalar } from '../pwa';

export default function Ajustes() {
  const a = useAjustes();
  const archivo = useRef<HTMLInputElement>(null);
  const [mensaje, setMensaje] = useState('');
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);
  const { puedeInstalar, instalar, instalada } = useInstalar();

  const exportar = async () => {
    const datos = await exportarTodo();
    const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `pesa-rusa-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMensaje(`Respaldo descargado: ${datos.sesiones.length} sesiones.`);
  };

  const importar = async (f: File | undefined) => {
    if (!f) return;
    try {
      const datos: unknown = JSON.parse(await f.text());
      if (!validarRespaldo(datos)) throw new Error('formato');
      await importarTodo(datos);
      setMensaje(`Respaldo importado: ${datos.sesiones.length} sesiones. Recargando…`);
      setTimeout(() => window.location.reload(), 800);
    } catch {
      setMensaje('Ese archivo no es un respaldo válido de esta app.');
    } finally {
      if (archivo.current) archivo.current.value = '';
    }
  };

  const probarAvisos = () => {
    desbloquearAudio();
    if (a.sonido) sonidos.inicio();
    if (a.voz) decir('Swing. Quince repeticiones.');
  };

  return (
    <div className="pagina">
      <Encabezado titulo="Ajustes" sub="Todo se guarda solo en este teléfono." />

      <section className="tarjeta">
        <h2 className="tarjeta-titulo">Tu nivel</h2>
        <Chips<Nivel> etiqueta="Nivel" valor={a.nivel} onCambio={(v) => a.cambiar('nivel', v)} columnas={3}
          opciones={(Object.keys(TXT_NIVEL) as Nivel[]).map((n) => ({ valor: n, texto: TXT_NIVEL[n] }))} />
        <p className="texto-suave">Define qué ejercicios aparecen y los descansos. La progresión de cada ejercicio va aparte y sube sola.</p>
      </section>

      <section className="tarjeta">
        <h2 className="tarjeta-titulo">Equipo</h2>
        <Interruptor activo texto="Pesa rusa de 16 kg" sub="Equipo principal (siempre activo)" onCambio={() => undefined} />
        <Interruptor activo={a.mancuernas} onCambio={(v) => a.cambiar('mancuernas', v)} texto="Mancuernas" sub="Si está apagado, esos ejercicios no aparecen." />
        <Interruptor activo={a.balon} onCambio={(v) => a.cambiar('balon', v)} texto="Balón medicinal" sub="Lanzamientos a la pared o al suelo." />
      </section>

      <section className="tarjeta">
        <h2 className="tarjeta-titulo">Durante el entrenamiento</h2>
        <Interruptor activo={a.sonido} onCambio={(v) => a.cambiar('sonido', v)} texto="Pitidos" sub="Cuenta atrás 3-2-1 y cambios de ejercicio." />
        <Interruptor activo={a.sonidoRep} onCambio={(v) => a.cambiar('sonidoRep', v)} texto="Clic en cada repetición" />
        <Interruptor activo={a.voz} onCambio={(v) => a.cambiar('voz', v)} texto="Voz" sub="Anuncia ejercicio, repeticiones y descansos." />
        <Interruptor activo={a.vibracion} onCambio={(v) => a.cambiar('vibracion', v)} texto="Vibración" />
        <Interruptor activo={a.repsManual} onCambio={(v) => a.cambiar('repsManual', v)} texto="Repeticiones a mi ritmo" sub="La serie no avanza sola: espera a que toques “Hecho”." />
        <button type="button" className="boton boton-secundario boton-chico" onClick={probarAvisos}><Icono n="sonido" tam={18} /> Probar sonido y voz</button>
        <h3 className="tarjeta-subtitulo">Cuenta de preparación</h3>
        <Chips etiqueta="Preparación" valor={String(a.preparacion)} onCambio={(v) => a.cambiar('preparacion', Number(v))} columnas={4}
          opciones={['0', '5', '10', '15'].map((v) => ({ valor: v, texto: `${v} s` }))} />
        <h3 className="tarjeta-subtitulo">Descanso extra en cada pausa</h3>
        <Chips etiqueta="Descanso extra" valor={String(a.descansoExtra)} onCambio={(v) => a.cambiar('descansoExtra', Number(v))} columnas={4}
          opciones={['0', '10', '20', '30'].map((v) => ({ valor: v, texto: v === '0' ? 'No' : `+${v} s` }))} />
      </section>

      <section className="tarjeta">
        <h2 className="tarjeta-titulo">Apariencia</h2>
        <Chips<Tema> etiqueta="Tema" valor={a.tema} onCambio={(v) => a.cambiar('tema', v)} columnas={3}
          opciones={[{ valor: 'auto', texto: 'Automático' }, { valor: 'claro', texto: 'Claro' }, { valor: 'oscuro', texto: 'Oscuro' }]} />
      </section>

      <section className="tarjeta">
        <h2 className="tarjeta-titulo">Ejercicios excluidos</h2>
        {a.excluidos.length === 0 ? (
          <p className="texto-suave">Ninguno. Puedes excluir un ejercicio desde su ficha en la biblioteca.</p>
        ) : (
          <ul className="lista-simple">
            {a.excluidos.map((id) => (
              <li key={id}>
                <Link to={`/biblioteca/${id}`}>{ejercicio(id)?.nombre ?? id}</Link>
                <button type="button" className="boton-icono" onClick={() => a.alternarExcluido(id)} aria-label="Volver a incluir"><Icono n="cerrar" tam={18} /></button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="tarjeta">
        <h2 className="tarjeta-titulo">Tus datos</h2>
        <p className="texto-suave">No hay cuentas ni servidor: tu historial vive en este navegador. Descarga un respaldo de vez en cuando.</p>
        <div className="columna-botones">
          <button type="button" className="boton boton-secundario" onClick={() => void exportar()}>Descargar respaldo (JSON)</button>
          <button type="button" className="boton boton-secundario" onClick={() => archivo.current?.click()}>Importar respaldo</button>
          <input ref={archivo} type="file" accept="application/json,.json" hidden onChange={(e) => void importar(e.target.files?.[0])} />
          <button type="button" className="boton boton-peligro" onClick={() => setConfirmarBorrado(true)}>Borrar todos los datos</button>
        </div>
        {mensaje && <p className="aviso" role="status">{mensaje}</p>}
      </section>

      <section className="tarjeta">
        <h2 className="tarjeta-titulo">App</h2>
        {instalada ? (
          <p className="texto-suave">Instalada. Funciona sin internet.</p>
        ) : puedeInstalar ? (
          <button type="button" className="boton boton-primario" onClick={() => void instalar()}>Instalar en el teléfono</button>
        ) : (
          <p className="texto-suave">Para instalarla: menú del navegador (⋮) → “Instalar app” o “Agregar a la pantalla principal”. Después funciona sin internet.</p>
        )}
        <p className="texto-suave">Versión {__VERSION__}</p>
      </section>

      <Dialogo abierto={confirmarBorrado} onCerrar={() => setConfirmarBorrado(false)} titulo="¿Borrar todos los datos?">
        <p>Se eliminan sesiones, progresión, rutinas propias y ajustes de este dispositivo. No se puede deshacer.</p>
        <div className="fila-botones">
          <button type="button" className="boton boton-secundario" onClick={() => setConfirmarBorrado(false)}>Cancelar</button>
          <button type="button" className="boton boton-peligro" onClick={() => void borrarTodo().then(() => { localStorage.clear(); sessionStorage.clear(); window.location.reload(); })}>Borrar todo</button>
        </div>
      </Dialogo>
    </div>
  );
}
