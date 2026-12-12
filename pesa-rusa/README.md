# Pesa Rusa — entrena en casa

PWA para entrenar **solo con pesa rusa**: cada ejercicio de la app la usa, también el HIIT, el cardio y la
movilidad. Entrenamientos por zona muscular, planes de varias semanas, reproductor guiado por voz con una
figura animada, generador con criterio de entrenador y progresión que no depende de comprar pesas más pesadas.
Funciona **100 % sin internet** después de la primera carga y los datos **no salen del teléfono**.

## Qué trae

- **Inicio**: la sesión de hoy (la siguiente de tu plan o una recomendación que equilibra las zonas que menos
  trabajaste en la semana), mosaico **por zona** (cuerpo completo, tren superior/inferior, pecho, espalda,
  hombros, brazos, piernas, glúteos, abdomen), mosaico **por tipo** (HIIT, cardio, fuerza, hipertrofia,
  potencia, movilidad), rutinas listas, kcal y racha de la semana.
- **Planes** (4–6 semanas): Primeros pasos con pesa rusa, Fuerza total, Quema grasa HIIT, Tonifica por zonas
  y Departamento sin saltos. Cada día del plan se genera siempre igual y se marca al completarlo.
- **Generador** (5 a 60 min): zona + tipo (fuerza, hipertrofia, HIIT 40/20 o Tabata, cardio, potencia
  EMOM, fuerza + HIIT, movilidad) + nivel + “sin saltos”. Prioriza **compuestos que trabajan varias zonas a la
  vez** (thruster, clean-sentadilla-press, swing-sentadilla, complejo…). Calentamiento → bloques → finalizador
  → vuelta a la calma, ajustado al minuto. Puedes cambiar cualquier ejercicio, pedir “otra” o guardarla.
- **Reproductor**: figura animada al ritmo del tempo, pesa sugerida en kg, contador de reps o cuenta atrás,
  fase del tempo, lado izquierdo/derecho, descansos con “siguiente ejercicio”, AMRAP con contador de rondas,
  pitidos, voz en español, vibración y pantalla siempre encendida. Al final: tiempo, reps y kcal estimadas.
- **La figura**: cuerpo con volumen, ropa, cabeza con mirada, zapatillas y sombra que se achica al saltar;
  **resalta los músculos que trabaja** cada ejercicio (principal y secundarios) y late un corazón en los de
  cardio; dibuja el **recorrido de la pesa** en los balísticos; la pesa crece según sus kg y lleva el número.
- **Ejercicios**: 118, todos con pesa rusa, por pestañas de zona, con técnica, errores comunes, variante más
  fácil/difícil, pesa sugerida, tu nivel de progresión y tu récord.
- **Rutinas**: 17 fijas por zona y tipo (Pecho y tríceps, Espalda y bíceps, Piernas y glúteos, Hombros 3D,
  HIIT 20, Tabata, Cardio sin saltos, AMRAP 15, EMOM de swings, Express 7, get-up, estiramientos…) y un editor.
- **Progreso**: sesiones, minutos y kcal por semana, racha, volumen por grupo muscular, historial.
- **Ajustes**: **las pesas rusas que tienes** (4 a 40 kg; con varias, la app elige cuál usar en cada
  ejercicio), peso corporal para las kcal, sin saltos, sonidos/voz/vibración, tema, excluidos y respaldo JSON.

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
    │   ├── progreso.ts       # escalera de progresión, kcal, pesa sugerida y estadísticas
    │   ├── recomendacion.ts  # qué toca hoy (equilibrio de zonas)
    │   ├── planes.ts         # avance de un plan: qué sesión toca
    │   ├── poses.ts          # figura: cuadros clave + cinemática 2D
    │   └── azar.ts           # aleatorio con semilla
    ├── data/
    │   ├── ejercicios.ts     # biblioteca (118 ejercicios con pesa rusa, tipados)
    │   ├── planes.ts         # planes de varias semanas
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
  impactoPiernas: 'bajo',            // impacto en rodillas/piernas
  unilateral: true,                  // se hace por lado (la figura se refleja)
  agarre: 'bajo',                    // exigencia de agarre
  modo: 'reps', base: 6,             // o modo: 'tiempo', base: 40 (segundos)
  tempo: T.fuerza,                   // [baja, pausa abajo, sube, pausa arriba] en segundos
  animacion: 'press',                // una de las animaciones de src/core/poses.ts
  claves: ['…'], errores: ['…'],
  regresion: 'press-arrodillado', progresion: 'press-bottoms-up',
  calentamiento: false, enfriamiento: false,
}),
```

Todos los ejercicios llevan `equipo: 'pesa rusa'`. Si sube pulsaciones, añade su id a `METABOLICOS`
(aparece en HIIT y cardio); si tiene saltos, a `SALTOS` (se filtra con “sin saltos”). Ambos están al final
del archivo.

Corre `npm test`: comprueba ids únicos, que regresión/progresión existan y que la animación sea válida.
Si quieres una animación nueva, añade sus cuadros clave en `ANIMACIONES` (`src/core/poses.ts`) y su nombre
en el tipo `Animacion` (`src/core/types.ts`).

## Añadir una rutina fija

En `src/data/rutinas.ts`, copia una entrada del arreglo `RUTINAS`:

```ts
{
  id: 'mi-rutina', nombre: 'Mi rutina', descripcion: '…',
  objetivo: 'hipertrofia', nivel: 'basico', minutos: 15, enfoque: 'core', etiquetas: ['abdomen'],
  bloques: [
    b('Core', 'principal', 'circuito', 3, 45, [   // título, tipo, formato, rondas, descanso entre rondas
      x('plancha', 40, { descanso: 15 }),          // id, cantidad (reps o s), opciones
      x('deadbug-pesa', 10),
    ]),
  ],
},
```

Formatos: `series`, `circuito`, `emom` (ventana en s), `amrap` (ventana = duración total), `intervalos`,
`escalera` (la cantidad se multiplica por el número de peldaño). La duración se calcula sola.
También puedes crear rutinas desde la app (Rutinas → Crear) sin tocar código.

## Añadir un plan

En `src/data/planes.ts`, copia una entrada de `PLANES`: le das la **semana tipo** (título, tipo, zona y minutos
de cada día), las semanas y cuántos minutos sube cada semana. Las sesiones se generan con el generador usando
una semilla fija por día, así la sesión 5 del plan siempre sale igual.

## Decisiones

- **Solo pesa rusa.** Es una app de pesa rusa: todo ejercicio la usa (en la mano, en copa, sobre la cadera o
  como apoyo/arrastre en el suelo). Los clásicos de peso corporal se convirtieron en su variante con pesa
  (escaladores con manos en la pesa, rodillas arriba con pesa en copa, flexión con arrastre…) y se quitó lo
  que no tenía sentido con una pesa (jumping jacks, boxeo de sombra, mancuernas, balón medicinal).
- **El peso de la pesa no está fijo.** Marcas las pesas que tienes. Con una, la progresión va por reps, tempo
  y densidad. Con varias, cada ejercicio tiene una categoría de carga (pesada: bisagra, sentadilla y balísticos
  a dos manos; media: remos, cargadas, swing a una mano; ligera: press, aislamiento, get-up, molino, snatch)
  y al tope de la escalera se sugiere la siguiente pesa.
- **Escalera de progresión.** 7 niveles por ejercicio: base → +reps → +más reps → tempo 3-1-1 → pausa
  isométrica de 2 s → −25 % de descanso → variante más difícil (el generador la usa sola). Los balísticos
  nunca se hacen lentos. La sensación de la sesión mueve el nivel: muy fácil +2, fácil +1, justo +1 cada dos
  sesiones, duro se mantiene, al límite −1; una sesión incompleta no sube.
- **Criterio del generador.** Cada ejercicio tiene una *relevancia* para la zona pedida (grupo principal 3,
  cada secundario +1, más un plus si además trabaja otras regiones del cuerpo), y se pondera también por nivel
  y por variedad de patrón. Fuerza = series de compuestos sin aislamiento ni saltos; hipertrofia = superseries;
  HIIT = 30/30, 40/20, 45/15 o Tabata con ejercicios metabólicos; cardio = intervalos largos de bajo impacto o
  AMRAP; potencia = EMOM de balísticos; mixto = fuerza + HIIT. El tiempo se ajusta en tres fases (rondas,
  luego descansos y segundos de trabajo).
- **Recomendación del día**: elige la zona menos trabajada en los últimos 7 días (sin repetir la de la última
  sesión) y alterna fuerza con HIIT; si ya entrenaste hoy, propone movilidad.
- **Calorías** = MET × peso corporal × horas (fuerza 5, potencia 6, mixto 6,5, cardio 7, HIIT 8, movilidad
  2,5). Es una estimación y así se indica.
- **El motor del temporizador no cuenta ticks**: calcula el tiempo a partir de marcas del reloj. Si el
  teléfono congela la pestaña, al volver salta exactamente adonde debe. El reloj es inyectable, por eso
  está probado con tests deterministas.
- **Las repeticiones son tiempo guiado**: duración = reps × tempo. El contador y la figura siguen ese
  ritmo; con “reps a mi ritmo” la serie espera a *Hecho*. Así un mismo motor sirve para reps, tiempo,
  EMOM, intervalos y AMRAP.
- **Figura con cinemática propia** (vista lateral, ángulos por articulación, apoyo automático en el suelo)
  en vez de vídeos o GIF: pesa unos KB, funciona sin internet, sigue el tempo exacto y se refleja por lado.
  Los músculos resaltados salen de los datos del ejercicio (principal/secundarios), no de dibujos aparte.
- **Datos solo en el dispositivo** (IndexedDB vía Dexie). Los ajustes también, con un almacenamiento de
  Zustand sobre Dexie. Respaldo manual en JSON desde Ajustes.
- **Rutas con `createBrowserRouter`** (URLs limpias). En Netlify el `netlify.toml` redirige todo a
  `index.html`; sin conexión lo resuelve el service worker (`navigateFallback`). Durante el entrenamiento
  se bloquea la navegación accidental (botón atrás) con un diálogo para guardar o descartar.
- **Sin dependencias de UI**: CSS propio con variables y `prefers-color-scheme`; íconos SVG en línea; voz
  con `speechSynthesis` (prefiere es-PE) y pitidos generados con WebAudio, sin archivos de audio.
- **Nombres**: los ejercicios conocidos van en inglés con el nombre en español debajo.
