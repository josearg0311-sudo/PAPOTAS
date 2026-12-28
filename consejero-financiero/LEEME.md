# CrediCero

Anotas lo que debes (bancos, personas, tratos, la casa) y el dinero que tienes
o podrías conseguir. Te dice qué pagar, cuándo y con qué.

- **Hoy**: una orden concreta, cuánto puedes gastar y la semana que viene. Cada
  pila de monedas es algo que debes; al pagar, baja.
- **Debo**: deudas y cuentas por pagar juntas, por urgencia.
- **Tengo**: efectivo, ingresos, dinero posible y gastos.
- **Plan**: tres estrategias, pasos por fecha, mensajes para negociar y las
  demás herramientas (calendario, metas, futuro, compras).

## Archivos

- `motor.js`: solo cálculos. `node pruebas.js` los comprueba.
- `app.js`: pantallas y datos. `estilo.css`: el aspecto. `index.html`: la estructura.

`M.estrategia` simula el dinero día por día. Si no alcanza, paga antes lo que
se corta o se pierde, luego lo que genera mora y al final lo que puede esperar.
Solo adelanta deudas si los tres meses siguientes aguantan.

## Cómo lleva la cuenta

El saldo no se guarda: sale de `base` (lo que dijiste deber, en la fecha
`desde`) menos los pagos, con interés por días. Corregir «Debes hoy» pone una
base nueva y cierra los pagos anteriores, que quedan solo como historial.

Las cuotas salen todas de `M.cronograma`: qué toca, cuándo y de cuánto. Hoy,
Debo, el calendario, los avisos y el plan leen esa misma lista. `cuota` es lo
que sale al mes; `pago`, lo que se da cada vez (mes, quincena, semana o día).

## Actualizar

En cada cambio se sube el número en `sw.js` (`CACHE`) y al pie de `index.html`.
La app busca la versión nueva al abrir y al volver, y recarga si no hay una ficha abierta.

## Lo que me deben

`cobros` y `recibos` son el espejo de `deudas` y `pagos`: usan el mismo libro y
las mismas cuotas. Al plan solo entra lo seguro que aún no vence.

## Avisos al celular

La app escribe la lista de avisos de los próximos 90 días en `recordatorios`.
Una tarea de Supabase (`avisos.sql`, cada hora) llama a la función `avisar/`,
que manda a cada persona el suyo, cifrado, a la hora que eligió. Las llaves del
envío se crean solas en `avisos_config` y no salen de ahí. Al cerrar sesión, el
equipo deja de recibir. En iPhone hace falta instalar la app.

## Datos

Publicado en https://josearg0311-sudo.github.io/PAPOTAS/consejero/

Viven en el navegador (`consejero_v1`). Sin cuenta, no se envían a ningún sitio.

Con cuenta, `nube.js` los sincroniza con un proyecto de Supabase propio de
la app (`nube.sql`). Una fila por persona; las reglas de la base impiden ver
o tocar la de otro. La clave que aparece en `nube.js` es pública a propósito.
Si dos equipos cambian cosas a la vez, se juntan (`node pruebas-nube.js`).

Para que se registre cualquiera, en Supabase hay que apagar «Confirm email» o
conectar un servicio de correo (SMTP). «Olvidé mi clave» necesita el SMTP y la
dirección de la app en Authentication → URL Configuration.

La letra es Alegreya Sans, con licencia OFL (`letra/`).
