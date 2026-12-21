# Agenda · recordatorios

Tu agenda como un chat contigo mismo, igual que usar un chat de «mensajes a
mí mismo» para apuntar cosas, pero con avisos. Escribes, pegas una captura,
mandas un documento o grabas una nota de voz; todo queda en orden, separado por
días. Y a cualquier mensaje le puedes poner un ⏰ para que te avise.

Se instala en el teléfono o el ordenador y funciona sin conexión. No tiene
servidor: todo vive en el navegador del aparato (IndexedDB).

Dirección, una vez publicada: `https://josearg0311-sudo.github.io/PAPOTAS/recordatorios/`

## Cómo se usa

- **Escribir**: abajo, como en cualquier chat. En el ordenador Enter envía
  (se puede cambiar en Ajustes); en el teléfono Enter es salto de línea.
- **📎** cualquier archivo (Word, PDF, Excel, fotos, vídeos…, hasta 200 MB cada uno).
- **📷** foto o vídeo con la cámara.
- **🎤** con la caja vacía, el botón verde graba una **nota de voz**; se toca otra vez para enviarla, 🗑 para descartarla.
- **Pegar una captura** (Ctrl+V) o **arrastrar archivos** a la ventana: quedan
  listos encima de la caja y se envían con el texto que escribas.
- **Compartir → Agenda** desde la galería, WhatsApp o cualquier app (Android,
  con la app instalada): llega a la caja lista para enviar.
- **⏰ antes de enviar**: el mensaje sale ya con recordatorio.
- **Tocar un mensaje**: Recordarme, Marcar como hecho, Editar, Copiar, Compartir,
  Añadir al calendario del teléfono, Borrar.
- **Tocar una imagen o un documento** lo abre; desde ahí se descarga o se comparte.
- **⏰ de arriba**: la lista de recordatorios (vencidos, hoy, mañana, más adelante,
  hechos). Tocar uno te lleva a su mensaje.
- **🔍** busca en los textos y en los nombres de archivo.

Los recordatorios se pueden repetir (cada día, lun–vie, cada semana, cada mes,
cada año). Al marcar hecho uno que se repite, salta a la próxima vez.

## Lo que conviene saber

- **Los avisos solo llegan mientras la app está abierta o en segundo plano.**
  Ningún navegador deja a una web despertarse sola con la app cerrada. Para lo
  que no puede fallar: mensaje → *📅 Añadir al calendario del teléfono*; esa
  alarma la pone el teléfono y suena siempre.
- **Los datos son de este aparato y de esta dirección.** No se sincronizan solos.
  Ajustes (⋮) → Copia de seguridad → Descargar, y Cargar en el otro aparato.

## Archivos

```
index.html             la app entera
sw.js                  instalación, sin conexión, «Compartir con» y botones de los avisos
manifest.webmanifest   para instalarla
icon-*.png             iconos
```
