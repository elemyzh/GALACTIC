# Arquitectura técnica — Galactic Empire: Conquest

## 1. Principios del proyecto

- **HTML, CSS y JavaScript puro**: sin frameworks externos, sin dependencias,
  sin CDN y sin recursos externos.
- **Offline y `file://`**: el juego funciona abriendo `index.html` directamente
  en el navegador; no necesita servidor.
- **Mobile-first**: la interfaz está pensada para pantallas táctiles y se adapta
  a escritorio con rejillas de 1, 2 o 3 columnas.
- **Base MobilKit**: la interfaz usa el framework propio **MobilKit** para
  páginas, panel lateral, diálogos, toasts, componentes y temas.
- **Sin módulos ES ni compilación**: un único `js/script.js` en JavaScript
  clásico con `'use strict'`.

## 2. Estructura de archivos

```
index.html                 Páginas MobilKit, panel lateral y diálogos
README.md                  Presentación y guía rápida del repositorio
CONTRIBUTING.md            Cómo colaborar
css/
  mobilkit.min.css         MobilKit (framework táctil)
  style.css                Estilos del juego sobre tokens de MobilKit
js/
  mobilkit.min.js          MobilKit (API window.MobilKit)
  script.js                Lógica completa del juego y renderizado
docs/
  GUIA_DE_JUEGO.md         Manual de juego
  ARQUITECTURA.md          Este documento
  ROADMAP.md               Futuras versiones y tareas pendientes
  TRASPASO.md              Hoja de traspaso del estado del proyecto
  assets/banner.svg        Banner para README y presentación
presentacion/
  index.html               Página de presentación (MobilKit)
  style.css                Estilos de la presentación
```

## 3. Integración con MobilKit

MobilKit se carga en `index.html` así:

```html
<link rel="stylesheet" href="css/mobilkit.min.css">
<link rel="stylesheet" href="css/style.css">
...
<script src="js/mobilkit.min.js"></script>
<script src="js/script.js"></script>
```

Uso concreto en el juego:

- **Páginas**: `#screen-boot` (perfiles) y `#screen-game` (juego) son
  `.mk-page`; el contenido desplazable es `.mk-content`.
  La navegación se hace con `MobilKit.showPage('#screen-game')` y
  `MobilKit.showPage('#screen-boot')`.
- **Contenido interno del juego**: las 14 vistas (`#view-overview`,
  `#view-resources`, etc.) conviven dentro de `#main.game-content` y se
  muestran/ocultan con la clase `.active` mediante `switchView(view)`.
- **Panel lateral**: `<aside id="sidebar" class="mk-panel">`; se abre con el
  atributo `data-mk-panel="#sidebar"` y se cierra con `MobilKit.closePanel()`.
- **Diálogos**: `#planet-modal`, `#compose-modal`, `#view-msg-modal`,
  `#moon-name-modal` y `#debris-modal` son `.mk-dialog`; se abren/cierran con
  `MobilKit.openDialog()` / `MobilKit.closeDialog()`.
- **Toasts**: `showToast(msg, tipo)` delega en `MobilKit.toast()` con los tipos
  `info`, `success` y `danger`.
- **Temas**: `MobilKit.setTheme()`, `data-mk-theme-toggle` y
  `data-mk-theme-set` (selector de Configuración). Los 8 temas disponibles son
  `dark`, `light`, `midnight`, `aurora`, `sunset`, `ocean`, `forest` y `neon`.
- **Tokens CSS**: `style.css` no usa colores oscuros fijos para la interfaz;
  se apoya en variables `--mk-*` y en alias propios `--g-*` derivados de
  `--mk-rgb-accent`, `--mk-rgb-success`, etc., para que todos los temas
  funcionen.
- **Componentes**: botones (`mk-btn`, `mk-btn-primary`, `mk-btn-soft`,
  `mk-btn-danger`, `mk-btn-icon`, `mk-btn-block`), tarjetas (`mk-card`),
  campos (`mk-input`, `mk-select`, `mk-textarea`, `mk-field`, `mk-label`),
  chips (`mk-chip`), switches (`mk-switch`) e iconos SVG (`data-icon`).

Nota de integración: los botones `.mk-btn` tienen `overflow: hidden` por el
efecto ripple; el badge de notificaciones (`#notif-count`) se coloca dentro
del botón para que no se recorte.

## 4. Estado del juego y persistencia

### Estado global (`state`)

La partida completa vive en el objeto global `state` (declarado en
`js/script.js`). Sus ramas principales son:

- `profile`: datos del comandante (id, nombre, avatar).
- `homeCoord`, `activeCoord`, `playerPlanets`: planeta capital, planeta
  seleccionado y planetas del jugador (clave: coordenada `G:S:P`).
- `universe`: los 270 planetas generados de forma determinista.
- `aiPlayers`: 4 imperios IA con tipo, economía, flota y agresividad.
- `fleets`, `debris` (escombros por coordenada `{ iron, crystal }`),
  `reports` (batalla/espionaje con enemigo y origen), `alerts` (tipo de
  misión, naves y llegada), `messages`, `alliance`, `market`, `moons`,
  `pendingMoons`.
- `protectionUntil`: protección inicial tras crear la partida.

### Guardado

- **IndexedDB**: base `galactic_empire_conquest`, versión 1, almacén
  `profiles` (clave `id`). Cada perfil guarda metadatos y la partida completa
  en `profile.game`.
- **Respaldo en `localStorage`**: clave `gec_profiles_fallback` con la lista
  de perfiles. Se usa si IndexedDB no está disponible y para no perder datos
  si falla la transacción.
- **Autoguardado**: `saveGame()` se llama cada 30 segundos si hay partida y en
  los eventos `visibilitychange` (oculto) y `beforeunload`.
- **Exportar / importar**: desde Configuración se descarga un JSON con el
  objeto `state` y se puede volver a cargar (se valida que tenga
  `playerPlanets` y `universe`).
- **Preferencias**: claves `gec_anim_bg`, `gec_reduce_motion` y las claves
  propias de MobilKit (`mk-theme`, `mk-theme-last-dark`).

### Migración y compatibilidad

`migrateGameIfNeeded()` completa campos que falten en partidas antiguas
(flotas, reportes, alianzas, mercado, lunas, edificios/investigaciones por
defecto), **recorta las IA sobrantes hasta 4** liberando sus planetas, migra
claves antiguas (`factory`/`shipyard`/`defense_center` → `hangar`,
`comm_center` → `lab`, `mining` → `metal_prod`, `weapons` → `military`,
`explorador` → `sonda_espionaje`, `recolector` → `reciclador`), retira
naves/defensas que ya no existen y elimina lunas huérfanas de planetas que ya
no son del jugador.

## 5. Flujo de arranque

1. `domcontentloaded`: `initUIEvents()` registra los listeners de la interfaz e
   `initBoot()` abre IndexedDB y muestra los perfiles guardados.
2. Al crear un perfil (`createNewGame`) o cargar uno existente
   (`loadGameFromProfile`), se prepara `state`, se aplican la producción
   offline y las colas, y se llama a `enterGame()`.
3. `enterGame()` navega con `MobilKit.showPage('#screen-game')`, inicializa
   la vista *Visión general*, arranca el `tick` de 1 segundo y el refresco de
   alertas/flotas de 1 segundo.
4. `switchView(view)` actualiza la vista activa, marca el elemento del menú y
   llama al `render*` correspondiente.
5. Al salir (`#btn-exit`) se guarda, se paran los temporizadores, se limpia
   `state` y se vuelve a `#screen-boot` con `MobilKit.showPage`.

## 6. Organización de `js/script.js`

El archivo está dividido en bloques comentados:

- **Utilidades**: `$`, `$$`, `fmt`, `fmtTime`, `escapeHtml`, generador
  determinista `mulberry32`.
- **Constantes de datos**: `TEMP_TABLE`, `FIELD_RANGES`, `RESOURCES`,
  `BUILDINGS` (18), `MOON_BUILDINGS` (3), `RESEARCH` (22), `SHIPS` (19),
  `DEFENSES` (13), `AVATARS`, `AI_TYPES`.
- **Universo e IA**: `generateUniverse()`, `createNewGameState()`,
  `buildAIPlayer()`, tick de IA y ataques enemigos.
- **Economía**: energía, producción por nivel, costes, requisitos, colas de
  construcción/investigación/naves/defensas y lunas.
- **Flotas y combate**: `sendFleet()`, llegada de flotas, `simulateCombat()`
  por rondas, botín, escombros, espionaje, colonización, reciclaje,
  exploración, regreso y cancelación.
- **Lunas**: `tryCreateMoon()`, `queueMoonFormation()`,
  `createMoonFromPending()`.
- **Mercado, alianzas, mensajes y ranking**: ofertas de comerciantes IA,
  creación/disolución de alianzas, bandeja y reportes.
- **Interfaz**: `renderOverview`, `renderResourceCards`,
  `renderFacilities`, `renderResearch`, `renderShipyard`, `renderDefenses`,
  `renderFleetView`, `renderGalaxyView`, `renderMoonView`,
  `renderAllianceView`, `renderMarketView`, `renderRankingView`,
  `renderMessagesView`, `renderAlertsBar`, `updateTopbar`, `showToast`.
- **Escombros y reciclaje**: `debrisAt`, `findRecyclerOrigin`,
  `planDebrisRecyclers`, `openDebrisModal`, `sendRecyclersToPendingDebris`.
- **Persistencia**: `openDB`, `dbSaveProfile`, `dbGetLocalProfiles`,
  `saveGame`, `exportGame`, `importGame`.
- **Arranque**: `initUIEvents()`, `initBoot()`, `enterGame()`.

### Ajustes estilo xnova (commit `d4ee913`)

- **Reportes**: `handleAttackMission`, `handleSpyMission` y
  `resolveEnemyFleetArrival` guardan `from`, `to`, `enemyName`,
  `enemyCoord` y coordenadas de atacante/defensor. `renderReportsTab` muestra
  el enemigo, las coordenadas de origen y las coordenadas del combate/destino.
- **Alertas**: `addAlertForEnemyFleet` guarda `mission` (`attack` o `spy`),
  `alertType`, `ships` y `shipsCount`. `renderAlertsBar` muestra el tipo, el
  enemigo, la ruta y el número de naves; las alertas de espionaje usan la
  variante visual `.alert-spy`. `aiAttemptSpy()` crea misiones de espionaje IA
  y `resolveEnemyFleetArrival()` las resuelve sin combate.
- **Satélites solares**: constantes `SATELLITE_BASE_ENERGY = 40` y
  `SATELLITE_FUEL_PER_UNIT = 1`. Cada satélite aporta
  `40 × (1 + bonificación solar de temperatura)` de energía/h y consume
  `1 deuterio/h` (`deutUse`). `getPlanetEconomy()` devuelve `satelliteEnergy` y
  `satelliteFuel`; el `tick()` usa `applyProductionFor()` para descontar
  combustible y producir materia oscura en vivo; la topbar muestra la tasa
  neta de deuterio y la visión general/astillero detallan satélites y consumo.
- **Escombros en galaxia**: `renderGalaxyView()` agrupa cada planeta en
  `.orbit-row` y añade el botón `.orb-debris` (♻ + total) si `debrisAt(coord)`
  tiene recursos. Al pulsarlo, `openDebrisModal()` muestra el detalle y
  `planDebrisRecyclers()` calcula los recicladores necesarios (pequeños primero
  y grandes para el resto); si no alcanzan, envía todos los disponibles.
  `sendRecyclersToPendingDebris()` lanza la misión `recycle`. El diálogo vive
  en `#debris-modal` y `processFleets()` refresca la galaxia si está abierta.

### Convenciones DOM

- Los elementos que usa el JS se localizan por `id` (`#r-iron`, `#view-fleet`,
  `#btn-upgrade` mediante listeners de clase, etc.).
- Los botones de acción generados dinámicamente llevan clases específicas
  (`btn-upgrade`, `btn-upgrade-fac`, `btn-research`, `btn-build-ship`,
  `btn-build-def`, `btn-moon-upgrade`, `btn-cancel-fleet`, etc.) para enlazar
  sus listeners después de renderizar.
- El menú lateral usa `.menu-item[data-view="..."]` y `.view#view-...`.

## 7. Verificación y pruebas

Comprobaciones recomendadas antes de subir un cambio:

```bash
node --check js/script.js
node --check js/mobilkit.min.js
```

Prueba manual en navegador (idealmente móvil y escritorio):

1. Abrir `index.html` con `file://` o con un servidor local.
2. Crear perfil, entrar al juego y recorrer las 14 vistas.
3. Comprobar el panel lateral, los 4 diálogos, los toasts y el cambio de tema.
4. Recargar la página y verificar que el perfil y la partida siguen guardados.
5. Probar exportar/importar y salir al inicio.

Durante el desarrollo se usó además un arnés headless con jsdom (no incluido
en el repositorio) que recorre vistas y flujos principales. En Termux se puede
ejecutar el arnés local `test_harness.js` (fuera del repositorio) con pruebas
de humo de economía, colas, naves, defensas, lunas, combate, razas, reportes,
alertas, satélites y escombros.

## 8. Limitaciones conocidas de la arquitectura actual

- **Un solo jugador**: no hay servidor, cuentas ni sincronización; toda la
  partida vive en el navegador.
- **Tiempo real local**: los ataques IA y las alertas se calculan en el
  cliente mientras la pestaña está abierta; no hay notificaciones externas.
- **`localStorage` como respaldo** puede llenarse con partidas grandes; el
  error de cuota se captura y se ignora.
- **Autoguardado cada 30 s** sin detección de cambios (`dirty`/debounce).
- **Simulador de batallas cancelado**: no se implementará; el motor
  `simulateCombat()` se mantiene porque lo usa el juego real.
- **Piezas sin efecto completo** (Sensor Phalanx, Salto Cuántico, lanzamiento
  de misiles interplanetarios, computación, guerras/pactos de alianza): ver
  [ROADMAP.md](ROADMAP.md).
- **Sin backend de base de datos**: el modo multijugador y las alertas en
  tiempo real reales están planificados para versiones futuras.
