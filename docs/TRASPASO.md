# Hoja de traspaso — Galactic Empire: Conquest

Fecha: 2027-01-01

## 1. La meta

Integrar y pulir en **Galactic Empire: Conquest** el contenido de la wiki visual
`../wikixnova` (imágenes, edificios, investigaciones, naves, defensas, recursos
y mecánicas) en HTML/CSS/JS puro, offline (`file://`), sin CDN ni dependencias
externas, mobile-first sobre MobilKit y sin ralentizar bucles ni render.

Requisitos vigentes:
- **No incluir a los 5 oficiales** en esta versión.
- **IA reducida a 4** imperios (`AI_COUNT = 4`), con migración de partidas
  antiguas que tenían 12.
- Mantener la velocidad actual del juego para testear.
- Aplicar los 4 ajustes estilo xnova: reportes con enemigo/origen, alertas con
  tipo y nº de naves, satélites solares con energía/combustible y escombros en
  el mapa con envío automático de recicladores.
- Responder siempre en español; usar imágenes locales de `assets/img/` con emoji
  de respaldo, `loading="lazy"` y `alt` descriptivo.

## 2. En qué punto vamos

- **Último commit publicado de juego:** `d4ee913` (*Ajustes estilo xnova:
  reportes, alertas, satélites y escombros en galaxia*), sincronizado con
  `origin/main` (`https://github.com/elemyzh/GALACTIC.git`).
- **Documentación:** los 4 ajustes xnova están documentados en
  `docs/GUIA_DE_JUEGO.md`, `docs/ARQUITECTURA.md`, `README.md`,
  `presentacion/index.html` y esta hoja de traspaso.
- **Pruebas:** `node --check js/script.js` y el harness
  `/data/data/com.termux/files/usr/tmp/opencode/test_harness.js` pasan todas
  (incluidas las nuevas pruebas de reportes, alertas, satélites y escombros).
- **Estado general del juego:** 18 edificios, 3 lunares, 22 investigaciones
  (21 wiki + `colonization`), 19 naves, 13 defensas/misiles, 3 razas jugables
  (Terran, Protoss, Zerg), 74 imágenes PNG de la wiki + SVG propios de razas y
  colonización.
- **Pendiente inmediato:** validación visual/funcional del usuario en navegador
  y, si reporta algún ajuste, corregirlo y volver a publicar.

## 3. Archivos que usa

### Proyecto (`/storage/emulated/0/Download/proyectos/Termux/Galaxia`)
- `index.html`: vistas del juego, topbar, barra de alertas, flota, sidebar,
  modales (incluido el nuevo `#debris-modal`) y carga de scripts.
- `js/script.js`: lógica completa del juego (datos wiki, economía, colas,
  requisitos, flotas, combate con fuego rápido, reportes, alertas, galaxia,
  escombros, lunas, razas, IA, comercio, alianzas y ranking).
- `js/mobilkit.min.js`: framework UI local offline.
- `css/style.css`: estilos generales, tarjetas, razas, flota, galaxia, reportes,
  alertas y diálogos.
- `assets/img/`: 74 PNG de la wiki más `race_terran.svg`, `race_protoss.svg`,
  `race_zerg.svg` y `colonization.svg`.
- `README.md`, `docs/GUIA_DE_JUEGO.md`, `docs/ARQUITECTURA.md`,
  `docs/ROADMAP.md`, `docs/IDEAS_FUTURAS.md`, `presentacion/index.html`:
  documentación del proyecto.
- `docs/TRASPASO.md`: esta hoja de traspaso.

### Apoyo fuera del repo
- `/data/data/com.termux/files/usr/tmp/opencode/test_harness.js`: harness Node
  con stubs DOM para pruebas de humo (partida nueva, construcción,
  investigación, naves, defensas, lunas, combate, migración, razas y los 4
  ajustes xnova).
- `/data/data/com.termux/files/usr/tmp/opencode/gen_data.js` y
  `gen_data_out.js`: generador de tablas wiki.
- Fuente original de datos/wiki: `../wikixnova/index.html` (JSON `#nova-data`).
- Entorno: Android/Termux, `node` v26.3.1, sin `python3`. No usar `node -e`
  concatenado; escribir scripts en el directorio temporal y ejecutarlos con
  `node archivo.js`.

## 4. Qué cambió

### En el commit `46177f9` (ya publicado)
- Datos wiki integrados en `BUILDINGS`, `MOON_BUILDINGS`, `RESEARCH`, `SHIPS` y
  `DEFENSES`, con costes, crecimiento (`def.growth`), requisitos, estadísticas,
  motores, fuego rápido (`rf`), descripciones e imágenes locales.
- Factores de coste `costForLevel` con `def.growth`.
- `AI_COUNT = 4` y `trimAIPlayersToState()` con migración de IA sobrantes.
- Fuego rápido en `fireVolley` usando `def.rf[target.def.key]`.
- Razas Terran (`-10%` tiempo de construcción), Protoss (`+10%` energía) y Zerg
  (`+10%` producción de recursos), con guardado y migración de `profile.race`.
- Tarjetas compactas a 2 líneas, iconos 46×46 px, sidebar con iconos SVG y
  selector de cantidad de naves en Flota (`ui.selectedShips`).

### Ajustes xnova publicados en `d4ee913`
- **Reportes:** `handleSpyMission`, `handleAttackMission` y
  `resolveEnemyFleetArrival` guardan `from`, `to`, `enemyName` y coordenadas
  de atacante/defensor; `renderReportsTab` muestra enemigo, coordenadas de
  origen y coordenadas del combate/destino.
- **Alertas:** `addAlertForEnemyFleet` guarda `mission`, `alertType`, `ships` y
  `shipsCount`; `renderAlertsBar` muestra tipo (`Ataque`/`Espionaje`), enemigo,
  ruta y número de naves. Se añadió `aiAttemptSpy(ai)` para espionaje IA con
  alerta propia y manejo al llegar en `resolveEnemyFleetArrival`.
- **Satélites solares:** constantes `SATELLITE_BASE_ENERGY = 40` y
  `SATELLITE_FUEL_PER_UNIT = 1`; `satelliteEnergyForPlanet` escala con
  temperatura; `getPlanetEconomy` suma energía por satélite y `deutUse` por
  combustible; `tick()` ahora usa `applyProductionFor` (descuenta combustible y
  produce materia oscura en vivo); topbar muestra tasa neta de deuterio; visión
  general muestra satélites y combustible; tarjeta del astillero detalla
  energía/combustible por unidad y total en propiedad.
- **Escombros en galaxia:** nuevas funciones `debrisAt`, `findRecyclerOrigin`,
  `planDebrisRecyclers`, `openDebrisModal` y `sendRecyclersToPendingDebris`.
  `renderGalaxyView` envuelve cada fila en `.orbit-row` y añade botón `.orb-debris`
  (♻ + total) si hay escombros; al pulsarlo abre `#debris-modal` con detalle,
  cálculo de recicladores necesarios y envío automático (o todos los disponibles
  si no alcanzan). `processFleets` refresca la galaxia si cambia mientras está
  abierta.
- **Estilos:** `.orbit-row`, `.orb-debris`, `.debris-info` y variante
  `.alert-red.alert-spy`.
- **Documentación:** `docs/GUIA_DE_JUEGO.md`, `docs/ARQUITECTURA.md`, `README.md`
  y `presentacion/index.html` actualizados con reportes, alertas, satélites y
  escombros en galaxia.
- **Pruebas:** harness ampliado con 4 grupos de aserciones para los ajustes.

## 5. Qué falló

- **Sin fallos bloqueantes.** Todas las pruebas pasan y `node --check` no da
  errores.
- Durante el desarrollo se detectó que el tick en vivo no aplicaba
  `deutUse`/`matterProd` (solo la producción offline lo hacía); se corrigió
  haciendo que `tick()` use `applyProductionFor`.
- El primer `git push` de `d4ee913` falló por un DNS temporal
  (`Could not resolve host: github.com`); el reintento inmediato funcionó.
- No se ha probado aún en navegador real por el asistente; la validación visual
  y de interacción móvil queda en manos del usuario.

## 6. Qué sigue

1. Esperar la prueba del usuario en el navegador (especialmente el modal de
   escombros, la barra de alertas y las tarjetas de satélites en móvil).
2. Corregir cualquier detalle visual o de balance que reporte el usuario.
3. Mantener la documentación y la página de presentación al día con cada
   cambio y publicar los commits en `origin/main`.
4. Futuras mejoras opcionales ya contempladas en `docs/ROADMAP.md`:
   notificaciones push/tiempo real, multijugador, más equilibrio de IA, etc.
   Mantener siempre offline, sin oficiales y con `AI_COUNT = 4`.
