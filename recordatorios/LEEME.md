# Recordatorios

Una app de recordatorios donde cada recordatorio puede llevar archivos y
capturas de pantalla. Se instala en el teléfono o el ordenador y funciona sin
conexión. No descarga nada de internet y no tiene servidor: todo vive en el
navegador del aparato (IndexedDB).

Dirección, una vez publicada: `https://josearg0311-sudo.github.io/PAPOTAS/recordatorios/`

## Qué hace

- **Recordatorios** con fecha, hora, repetición (diaria, laborables, semanal,
  mensual, anual) y marca de importante. Al marcar hecho uno que se repite,
  salta a la próxima vez en lugar de tacharse.
- **Listas**: Hoy, Próximos, Vencidos, Importantes, Con archivos, Sin fecha,
  Pendientes, Hechos, y un buscador que también busca en nombres de archivo.
- **Archivos y capturas** en cada recordatorio:
  - subir cualquier archivo (PDF, fotos, vídeo, audio, documentos…), hasta 200 MB cada uno;
  - foto con la cámara o desde la galería;
  - **pegar una captura** con Ctrl+V en cualquier parte: si no hay nada abierto, crea
    un recordatorio nuevo con ella;
  - **capturar la pantalla** desde la propia app (ordenador);
  - arrastrar y soltar archivos en la ventana;
  - en Android, una vez instalada: **Compartir → Recordatorios** desde la galería,
    WhatsApp o cualquier app crea un recordatorio con lo compartido.
- **Visor** de imágenes, vídeo, audio y PDF, con botones de descargar y compartir.
- **Avisos** del sistema a la hora, con botones *Hecho* y *+10 min*, más un aviso
  en pantalla y un pitido si la app está abierta.
- **📅 Al calendario**: descarga un evento `.ics` con alarma (y repetición) para el
  calendario del teléfono.
- **Copia de seguridad** en un solo archivo `.json` con recordatorios y adjuntos, y
  carga de esa copia en otro aparato.

## Lo que conviene saber

- **Los avisos solo llegan mientras la app está abierta o en segundo plano.**
  Ningún navegador deja a una web despertarse sola a una hora con la app cerrada.
  Para lo que no puede fallar, usa *Al calendario*: esa alarma la pone el teléfono.
- **Los datos son de este aparato y de esta dirección.** No se sincronizan solos.
  Para pasarlos a otro aparato: Ajustes → Copia de seguridad → Descargar, y Cargar
  en el otro.
- Capturar pantalla desde la app solo existe en el ordenador; en el teléfono se hace
  la captura con los botones de siempre y se comparte a la app o se sube desde la galería.

## Archivos

```
index.html             la app entera
sw.js                  instalación, sin conexión, «Compartir con» y botones de los avisos
manifest.webmanifest   para instalarla
icon-*.png             iconos
```
