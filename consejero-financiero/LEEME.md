# Consejero financiero

Para salir de tus deudas y llevar el control de tus pagos. Se ve como un quipu:
cada deuda es un cordel y cada pago ata un nudo.

- **Hoy**: qué toca pagar, botón «Ya pagué», y a qué deuda meter lo que sobre.
- **Pagos**: calendario, historial y recordatorios (`.ics`) para el celular.
- **Ruta**: las fechas de cada logro, qué hacer por orden y una nota de 0 a 100.
- **Números**: ingresos, gastos y ahorros. Lee el respaldo JSON de *Cuentas*.
- **Deudas**: cuándo sales de cada una y tres maneras de pagarlas.
- **Metas**: cuánto apartar y si llegas a la fecha.
- **Futuro**: viaje en el tiempo, simulacro de golpes y crecimiento del ahorro.
- **Dudas**: ¿me lo puedo comprar? y preguntas con tus números.

Los cordeles son de cuatro tipos: fondo, deudas, metas e inversión.

## Reglas que usa

El dinero libre va, en este orden: un mes de gastos necesarios guardado →
deudas desde 20 % anual (`TASA_CARA`) → fondo de 3 meses, o 6 si los ingresos
varían → metas por fecha → resto de deudas → inversión, que se supone al 4 %
anual por encima de la inflación (`RINDE`). Los consejos salen de reglas fijas
sobre tus números, no de una inteligencia artificial.

Las tasas son anuales efectivas (TEA). No se cuentan comisiones ni seguros.

## Cómo lleva la cuenta

El saldo no se guarda: sale de `base` (lo que dijiste deber, en la fecha
`desde`) menos los pagos, con interés por días. Corregir «Debes hoy» pone una
base nueva y cierra los pagos anteriores, que quedan solo como historial.

## Datos

Publicado en https://josearg0311-sudo.github.io/PAPOTAS/consejero/

Viven en el navegador (`consejero_v1`) y no se envían a ningún sitio.

## Archivos

    index.html   pantalla
    motor.js     cálculos, sin pantalla
    pruebas.js   node pruebas.js
    letra/       Alegreya Sans, licencia OFL
