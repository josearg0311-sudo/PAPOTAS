# Consejero financiero

Tu dinero como una línea de metro: cada logro es una estación con su fecha.
Se abre con `index.html`; no necesita instalar nada ni conexión.

- **Ruta**: las fechas de cada estación, qué hacer por orden y una nota de 0 a 100.
- **Números**: ingresos, gastos y ahorros. Lee el respaldo JSON de *Cuentas*.
- **Deudas**: cuándo sales de cada una y tres maneras de pagarlas.
- **Metas**: cuánto apartar y si llegas a la fecha.
- **Futuro**: viaje en el tiempo, simulacro de golpes y crecimiento del ahorro.
- **Dudas**: ¿me lo puedo comprar? y preguntas con tus números.

La ruta tiene cuatro líneas: fondo, deudas, metas e inversión. Dos paletas,
Chicha y Cobalto, que se eligen en Números.

## Reglas que usa

El dinero libre va, en este orden: un mes de gastos necesarios guardado →
deudas desde 20 % anual (`TASA_CARA`) → fondo de 3 meses, o 6 si los ingresos
varían → metas por fecha → resto de deudas → inversión, que se supone al 4 %
anual por encima de la inflación (`RINDE`). Los consejos salen de reglas fijas
sobre tus números, no de una inteligencia artificial.

Las tasas son anuales efectivas (TEA). No se cuentan comisiones ni seguros.

## Datos

Publicado en https://josearg0311-sudo.github.io/PAPOTAS/consejero/

Viven en el navegador (`consejero_v1`) y no se envían a ningún sitio.

## Archivos

    index.html   pantalla
    motor.js     cálculos, sin pantalla
    pruebas.js   node pruebas.js
