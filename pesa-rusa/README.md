# Pesa Rusa — entrena en casa

PWA para entrenar con **una pesa rusa de 16 kg** (y, opcionalmente, mancuernas y balón medicinal).
Reproductor guiado con figura animada, generador de rutinas con criterio de entrenador, progresión sin
subir de peso, historial y estadísticas. Funciona **100 % sin internet** después de la primera carga y
los datos **no salen del teléfono**.

## Qué trae

- **Inicio**: le dices qué hiciste hoy en el gym (pecho y hombros / espalda y bíceps / piernas) y si hay
  fútbol cerca; te recomienda la sesión del día y la puedes empezar con un toque.
- **Generador** (5 a 60 min): objetivo (fuerza, hipertrofia, potencia, acondicionamiento, core, movilidad,
  completo), nivel, duración. Calentamiento → bloque principal → finalizador → vuelta a la calma, ajustado
  al minuto. Puedes cambiar cualquier ejercicio por otro del mismo patrón, pedir “otra” o guardarla.
- **Reproductor**: figura animada al ritmo del tempo, contador de repeticiones o cuenta atrás, fase del
  tempo (baja / pausa / sube), lado izquierdo/derecho (la figura se refleja), descansos con
  “siguiente ejercicio”, ±segundos de descanso, AMRAP con contador de rondas, pitidos, voz en español,
  vibración y pantalla siempre encendida. Modo “reps a mi ritmo”: la serie espera a que toques *Hecho*.
- **Biblioteca**: 110 ejercicios con filtros (patrón, grupo muscular, equipo, nivel, impacto en piernas,
  unilateral), técnica, errores comunes, variante más fácil/difícil, tu nivel de progresión y tu récord.
- **Rutinas**: 15 rutinas fijas pensadas para tu semana (post-pecho, post-espalda, post-piernas,
  pre y post fútbol, EMOM de swings, get-up, AMRAP…) y un editor para crear las tuyas.
- **Progreso**: sesiones y minutos por semana, racha, volumen por grupo muscular, historial.
- **Ajustes**: equipo opcional, sonidos/voz/vibración, preparación, descanso extra, tema claro/oscuro,
  ejercicios excluidos, exportar/importar respaldo JSON.

## Correr en local

Requisitos: Node 20 o superior.

```bash
cd pesa-rusa
npm install
npm run dev        # http://localhost:5173
npm test           # pruebas del núcleo (vitest)
npm run build      # compila a dist/ (incluye comprobación de tipos)
npm run preview    # sirve dist/ para probar la PWA y el modo sin conexión
```

> El service worker solo se activa en el build (`npm run build && npm run preview`), no en `npm run dev`.

## Subir a Netlify

El archivo `netlify.toml` está en la **raíz del repositorio** y apunta a esta carpeta (`base = "pesa-rusa"`),
así que no hay que configurar nada a mano:

1. En Netlify: **Add new site → Import an existing project** y elige este repositorio.
2. Netlify lee `netlify.toml`: base `pesa-rusa`, comando `npm run build`, publica `dist`.
3. Deploy. Abre la URL en Chrome de Android → menú ⋮ → **Instalar app**.

Alternativa sin Git: `npm run build` y arrastra la carpeta `dist/` a <https://app.netlify.com/drop>
(en ese caso el redireccionamiento de rutas lo resuelve el service worker tras la primera visita; con el
`netlify.toml` también funciona entrando directo a cualquier URL).

Si mueves la app a un repositorio propio, copia `netlify.toml` a su raíz y **borra la línea `base`**.

## Estructura

```
pesa-rusa/
├── index.html
├── vite.config.ts            # Vite + React + PWA (manifest y service worker)
├── public/icons/             # favicon.svg y PNG de la app (npm run icons los regenera)
├── scripts/generar-iconos.mjs
├── tests/core.test.ts        # pruebas del núcleo: biblioteca, temporizador, generador, progresión
└── src/
    ├── core/                 # LÓGICA PURA (sin React ni navegador)
    │   ├── types.ts          # tipos del dominio
    │   ├── compilar.ts       # rutina (bloques/formatos) → lista lineal de pasos
    │   ├── temporizador.ts   # motor del reproductor (reloj inyectable, eventos)
    │   ├── generador.ts      # generador de rutinas con criterio
    │   ├── progreso.ts       # escalera de progresión y estadísticas
    │   ├── recomendacion.ts  # qué toca hoy
    │   ├── poses.ts          # figura: cuadros clave + cinemática 2D
    │   └── azar.ts           # aleatorio con semilla
    ├── data/
    │   ├── ejercicios.ts     # biblioteca (110 ejercicios tipados)
    │   └── rutinas.ts        # rutinas fijas
    ├── db/                   # IndexedDB con Dexie (sesiones, progresión, rutinas, ajustes) + respaldo
    ├── store/                # Zustand: ajustes (persistidos en IndexedDB) y sesión en curso
    ├── servicios/avisos.ts   # pitidos (WebAudio), voz, vibración, wake lock
    ├── ui/                   # componentes, páginas y formato de textos
    ├── App.tsx               # rutas
    └── estilos.css           # CSS propio con variables, claro/oscuro automático
```

## Añadir un ejercicio

Edita `src/data/ejercicios.ts` y copia una entrada:

```ts
def({
  id: 'press-militar',               // único, minúsculas y guiones
  nombre: 'Kettlebell press',        // nombre principal (puede ir en inglés)
  alterno: 'Press militar a una mano',
  principal: 'hombros', secundarios: ['triceps', 'core'],
  patron: 'empuje vertical',
  equipo: 'pesa rusa', nivel: 'basico',
  impactoPiernas: 'bajo',            // filtra tras día de pierna / alrededor del fútbol
  unilateral: true,                  // se hace por lado (la figura se refleja)
  agarre: 'bajo',                    // 'alto' se evita después de espalda y bíceps
  modo: 'reps', base: 6,             // o modo: 'tiempo', base: 40 (segundos)
  tempo: T.fuerza,                   // [baja, pausa abajo, sube, pausa arriba] en segundos
  animacion: 'press',                // una de las animaciones de src/core/poses.ts
  claves: ['…'], errores: ['…'],
  regresion: 'press-arrodillado', progresion: 'press-bottoms-up',
  calentamiento: false, enfriamiento: false,
}),
```

Corre `npm test`: comprueba ids únicos, que regresión/progresión existan y que la animación sea válida.
Si quieres una animación nueva, añade sus cuadros clave en `ANIMACIONES` (`src/core/poses.ts`) y su nombre
en el tipo `Animacion` (`src/core/types.ts`).

## Añadir una rutina fija

En `src/data/rutinas.ts`, copia una entrada del arreglo `RUTINAS`:

```ts
{
  id: 'mi-rutina', nombre: 'Mi rutina', descripcion: '…',
  objetivo: 'core', nivel: 'basico', minutos: 15, etiquetas: ['core'],
  bloques: [
    b('Core', 'principal', 'circuito', 3, 45, [   // título, tipo, formato, rondas, descanso entre rondas
      x('plancha', 40, { descanso: 15 }),          // id, cantidad (reps o s), opciones
      x('dead-bug', 10),
    ]),
  ],
},
```

Formatos: `series`, `circuito`, `emom` (ventana en s), `amrap` (ventana = duración total), `intervalos`,
`escalera` (la cantidad se multiplica por el número de peldaño). La duración se calcula sola.
También puedes crear rutinas desde la app (Rutinas → Crear) sin tocar código.

## Decisiones

- **Progresión con una sola pesa.** No hay “sube el peso”. Cada ejercicio tiene una escalera de 7 niveles:
  base → +reps → +más reps → tempo 3-1-1 → pausa isométrica de 2 s → −25 % de descanso → pasar a la
  variante más difícil (el generador la usa automáticamente). Los balísticos (swing, snatch…) nunca se
  hacen lentos: suben reps y densidad. La sensación de cada sesión mueve el nivel: muy fácil +2,
  fácil +1, justo +1 cada dos sesiones, duro se mantiene, al límite −1; una sesión incompleta no sube.
- **Criterio del generador.** Prioriza tren superior y core (pesos por patrón). Tras pecho y hombros casi
  no hay press; tras espalda y bíceps casi no hay tracción y se limita el agarre; tras piernas solo
  impacto bajo en piernas; con fútbol mañana u hoy/ayer, nada de alto impacto y menos pierna. Los bloques
  de fuerza e hipertrofia ordenan los patrones por prioridad del día (así el press o el remo llegan
  primero) y los de fuerza no usan ejercicios de aislamiento. El tiempo se ajusta en tres fases (rondas,
  luego descansos y segundos de trabajo) con un desvío medio de ~3 %.
- **El motor del temporizador no cuenta ticks**: calcula el tiempo a partir de marcas del reloj. Si el
  teléfono congela la pestaña, al volver salta exactamente adonde debe. El reloj es inyectable, por eso
  está probado con tests deterministas.
- **Las repeticiones son tiempo guiado**: duración = reps × tempo. El contador y la figura siguen ese
  ritmo; con “reps a mi ritmo” la serie espera a *Hecho*. Así un mismo motor sirve para reps, tiempo,
  EMOM, intervalos y AMRAP.
- **Figura con cinemática propia** (vista lateral, ángulos por articulación, apoyo automático en el suelo)
  en vez de vídeos o GIF: pesa unos KB, funciona sin internet, sigue el tempo exacto y se refleja por lado.
- **Datos solo en el dispositivo** (IndexedDB vía Dexie). Los ajustes también, con un almacenamiento de
  Zustand sobre Dexie. Respaldo manual en JSON desde Ajustes.
- **Rutas con `createBrowserRouter`** (URLs limpias). En Netlify el `netlify.toml` redirige todo a
  `index.html`; sin conexión lo resuelve el service worker (`navigateFallback`). Durante el entrenamiento
  se bloquea la navegación accidental (botón atrás) con un diálogo para guardar o descartar.
- **Sin dependencias de UI**: CSS propio con variables y `prefers-color-scheme`; íconos SVG en línea; voz
  con `speechSynthesis` (prefiere es-PE) y pitidos generados con WebAudio, sin archivos de audio.
- **Nombres**: los ejercicios conocidos van en inglés con el nombre en español debajo.
