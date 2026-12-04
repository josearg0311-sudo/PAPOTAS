# Legal Management 1.0

Sistema integral de gestión para estudios jurídicos peruanos.
SPA en **React + TypeScript + Vite**, alojada en **Netlify**, con datos en **JSONBin.io**
a través de una **Netlify Function** (la Master Key nunca llega al navegador).

## Módulos

Dashboard · Clientes · Asuntos jurídicos · Expedientes judiciales · Procedimientos
administrativos · Actuaciones procesales · Notificaciones · Plazos procesales ·
Calendario y audiencias · Documentos · Finanzas y honorarios · Equipo de trabajo ·
Tareas · Reportes · Configuración · Seguridad y auditoría.

Cada expediente reúne: número, cliente, materia, órgano jurisdiccional, juez,
responsable, contraparte, estado, actuaciones, resoluciones, notificaciones, plazos,
audiencias, documentos, honorarios y pagos, y tareas.

Los plazos se calculan en días hábiles (o calendario) desde el día siguiente a la
notificación, excluyendo fines de semana, feriados nacionales del Perú (incluidos
Jueves y Viernes Santo) y los días inhábiles que agregues en Configuración.

## Publicar en Netlify

1. En Netlify: **Add new site → Import an existing project** y elige este repositorio.
   El archivo `netlify.toml` de la raíz ya indica la carpeta `legal-management`,
   el comando de compilación, la carpeta `dist` y las funciones.
2. En **Site configuration → Environment variables** crea:
   - `JSONBIN_MASTER_KEY` = tu Master Key de JSONBin (privada).
   - `JSONBIN_BIN_ID` = `6b131fab9ae09061bb98484c`
   - `LM_SETUP_PIN` (opcional, recomendado) = un PIN que se pedirá para crear el
     espacio de trabajo la primera vez, así nadie más puede hacerlo antes que tú.
3. Despliega. Abre el sitio en tu computadora → **Empezar un estudio nuevo** →
   píldora de sincronización (arriba a la derecha) → **Crear espacio de trabajo**.
   Copia el **código de vinculación**.
4. En el celular/tablet: **Ya uso Legal Management en otro dispositivo** → pega el código.

### El Bin existente no se pierde

Antes de escribir, la función lee el Bin. Si ya contiene datos que no son de Legal
Management, los guarda **intactos** dentro del mismo Bin en la clave `legacy`
(Configuración → Respaldo y datos → «Descargar datos previos»). El espacio de trabajo
solo se crea una vez: un segundo intento se rechaza.

## Cómo funciona la sincronización

- Cada dispositivo guarda todo localmente (funciona sin internet) y sube solo los
  registros que cambió.
- El servidor fusiona **registro por registro** (gana la edición más reciente); dos
  dispositivos que guardan a la vez no se pisan, y nada se duplica porque cada
  registro tiene un identificador único.
- Los borrados son lógicos para que se propaguen; se purgan a los 120 días.
- Sincroniza al guardar, cada 30 s, al volver a la pestaña y al recuperar conexión.
- El código de vinculación se guarda en el Bin solo como hash SHA-256. «Cambiar
  código» invalida el anterior en todos los dispositivos.

## Seguridad

- Roles: Administrador, Socio, Asociado, Practicante, Asistente (Seguridad → Roles).
  Los roles controlan lo que ofrece la aplicación; el acceso a los datos lo protege el
  código de vinculación en el servidor.
- PIN por usuario (Equipo de trabajo → icono de llave) y bloqueo automático por
  inactividad.
- Auditoría de altas, cambios, borrados, inicios de sesión y eventos de sincronización,
  con usuario y dispositivo, exportable a CSV.

## Desarrollo

```bash
npm install
npm run dev      # API simulada con un Bin local (.dev-bin.json)
npm test         # cómputo de plazos, fusión y API
npm run build
```

Con `JSONBIN_MASTER_KEY` y `JSONBIN_BIN_ID` en el entorno, `npm run dev` usa el Bin real.

## Límites a tener en cuenta

- JSONBin limita el tamaño de cada Bin según el plan. Los documentos se registran con
  un **enlace** (Drive, OneDrive, Dropbox), no se suben al Bin.
- La auditoría guarda los últimos 1500 eventos.
