# Hoja de ruta — Galactic Empire: Conquest

Este documento recoge el estado actual y las ideas para próximas versiones.
El orden es orientativo y puede cambiar según el tiempo y las aportaciones de
la comunidad. Las ideas de contenido detalladas (imágenes, Fábrica de Robots,
Fábrica de Nanobots, naves Nova y Supernova con destrucción de planetas)
están en **[IDEAS_FUTURAS.md](IDEAS_FUTURAS.md)**.

## Estado actual (v1.x — un jugador, offline)

| Fase | Estado |
|---|---|
| Fase 1 — Núcleo (perfiles, recursos, energía, edificios, mapa, guardado) | ✅ Completa |
| Fase 2 — Investigación, astillero, defensas, almacenes | ✅ Completa |
| Fase 3 — Flotas, espionaje, alertas, 12 imperios IA | ✅ Completa |
| Fase 4 — Motor de combate y escombros | ✅ Motor completo · ⛔ Simulador cancelado · ⬜ Animación visual pendiente |
| Fase 5 — Colonización, lunas, alianzas, comercio, clasificación | ✅ Completa (con piezas sin efecto, ver abajo) |
| Fase 6 — Misiones, logros, eventos, tutorial | ⬜ Pendiente |

El juego se juega en un único navegador: la partida se guarda en IndexedDB
(con respaldo en `localStorage`) y se exporta/importa en JSON. No hay backend
todavía.

## ⛔ Cancelado (fuera de alcance)

- **Simulador de batallas**: no se va a implementar (ni vista `simulator`, ni
  simulación de 1/100 batallas, ni carga de flotas/espionaje). El motor de
  combate `simulateCombat()` se mantiene porque lo usa el juego real.
- La **animación visual de batallas** es algo distinto y sigue como opcional
  pendiente.

## Próximas mejoras (v1.x — single-player)

### Contenido y progresión

- [ ] **Misiones diarias** (se reinician cada 24 h): mejorar una mina,
      investigar una tecnología, fabricar naves, enviar un espionaje, construir
      defensas, explorar otro sistema, etc. Recompensas en recursos. Requiere
      vista `missions`, estado en `state`, render y botón en el menú.
- [ ] **Logros permanentes** guardados en `state`.
- [ ] **Eventos galácticos** con efecto real: tormentas solares (reducen
      producción solar temporalmente), lluvias de meteoritos (dañan defensas),
      descubrimiento de recursos (bonus instantáneo), expediciones especiales,
      bonificaciones temporales de producción, anomalías espaciales.
- [ ] **Tutorial interactivo** de primeros pasos (minas, energía,
      investigación, flotas, mapa galáctico).
- [ ] **Imágenes realistas** para naves, minas, tecnologías y fábricas
      (recursos locales, sin CDN; ver [IDEAS_FUTURAS.md](IDEAS_FUTURAS.md)).
- [ ] **Fábrica de Robots planetaria**: reduce el tiempo de construcción de
      minas, demás edificios y naves. La Fábrica de Robots lunar actual solo
      afecta a la luna.
- [ ] **Fábrica de Nanobots**: mejora avanzada que reduce el tiempo de
      construcción de naves, minas y demás edificios; se activa con la
      Fábrica de Robots a nivel alto (7–9) y Computación a nivel alto (6–7).
      No afecta a la investigación: el Laboratorio ya reduce investigaciones
      un 10 % aditivo por nivel.
- [ ] **Nova** y **Supernova**: naves superiores de gran ataque; la Supernova
      podrá destruir planetas (requiere diseñar todos los casos límite).

### Combate y equilibrio

- [ ] **Animación visual de batallas**: dos flotas enfrentadas con CSS/SVG/
      Canvas local, disparos, impactos, escudos, explosiones sencillas,
      contadores y rondas; controles INICIAR / PAUSAR / ACELERAR / SALTAR
      ANIMACIÓN / VER INFORME; resultado calculado antes de animar.
- [ ] **Recursos protegidos en saqueos**: revisar si se añade un porcentaje
      configurable. Ahora el botín máximo está limitado al 50 % del total y a
      la capacidad de carga de los supervivientes.
- [ ] **Defensas y escombros**: decidir si las defensas destruidas deben
      generar escombros (hoy solo las naves).

### Funciones construibles que aún no tienen efecto

- [ ] **Edificios lunares** `lunar_shipyard`, `jump_gate` y `phalanx`: se
      construyen y gastan recursos, pero aún no hacen nada. (Sí funcionan
      `lunar_base`, `robot_factory`, `lunar_terraform` y el consumo de energía).
- [ ] **Alianzas**: `wars` y `pacts` existen en los datos; faltan interfaz y
      efecto. Los rangos (Fundador, Líder, General, Oficial, Miembro) son
      nominales.
- [ ] **Radar Interplanetario** (`radar`) y **Centro de Comunicaciones**
      (`comm_center`): el radar no tiene vista ni efecto todavía.
- [ ] **Investigación Computación** (`computer`): promete "+1 ranura de
      flota/nv" pero no existe límite de ranuras de flota; por ahora solo es
      requisito del Explorador.
- [ ] **Satélite Solar**: figura en la lista de naves de diseño pero no está
      implementado en `script.js` (hay 15 naves reales). Añadirlo o retirarlo
      de la lista.

### Deuda técnica y bugs conocidos

- [ ] `saveGame()` se ejecuta cada 30 s aunque no haya cambios: añadir flag
      `dirty`/debounce.
- [ ] `resolveEnemyFleetArrival` no usa las tecnologías de la IA atacante;
      las defensas del jugador sí usan su investigación.
- [ ] `findPlanetOwner` devuelve una vista simplificada para IAs: los informes
      de espionaje a IA muestran edificios e investigación vacíos.
- [ ] La IA no tiene modelo completo de edificios/investigación: su economía
      es abstracta y crece con el tick.
- [ ] Muchas notificaciones del sistema en Mensajes (obras terminadas, flotas,
      mercado...): valorar agruparlas o marcarlas como leídas.
- [ ] `state.notifications` y `state.market.deliveries` son estructuras legadas
      sin uso real (se mantienen por compatibilidad/migración).
- [ ] `localStorage` como respaldo puede llenarse con partidas grandes; el
      error de cuota se captura y se ignora.
- [ ] Probar en navegadores móviles reales que no hay errores de JavaScript ni
      desbordamientos en ninguna vista/tema.
- [ ] Añadir una batería de pruebas automáticas al repositorio (por ejemplo,
      con jsdom) para sostener las futuras versiones.

## Futuras versiones (v2+ — online y multijugador)

> Estas funciones **no están implementadas** todavía. Son la dirección prevista
> para convertir el juego en una experiencia compartida.

### Multijugador

- [ ] **Backend y base de datos real** (API + base de datos): cuentas de
      jugador, autenticación, partidas persistentes en servidor y mundo
      compartido.
- [ ] **Sincronización en tiempo real** del estado del juego: producción,
      flotas, combates, mercado y ranking calculados/validados en servidor.
- [ ] **Imperios jugadores** en el mismo universo: alianzas entre jugadores
      reales, chats, pactos/guerras, comercio global y clasificación en vivo.
- [ ] **Alertas de ataques en tiempo real**: notificaciones push/WebSocket/SSE
      cuando otro jugador lanza una flota contra tus planetas.
- [ ] **Protección de novatos y anti-trampas**: límites de saqueo, periodos de
      protección, validación de acciones en servidor y moderación.
- [ ] **Mercado y alianzas multijugador**: ofertas entre jugadores, roles y
      permisos reales, guerras y pactos con efecto de juego.
- [ ] **Migración de partidas locales**: forma de subir una partida offline al
      servidor (por ejemplo, mediante el JSON de exportación).

### Mejoras de plataforma

- [ ] **PWA instalable** con funcionamiento offline y sincronización cuando
      vuelva la conexión.
- [ ] **Notificaciones push** para avisos de ataques y flotas terminadas.
- [ ] **Tutorial y ayuda dentro del juego**.
- [ ] **Animaciones visuales de combate** y mejoras de accesibilidad.

## Cómo contribuir

Las ideas, reportes de bugs y pull requests son bienvenidos. Antes de empezar,
lee [CONTRIBUTING.md](../CONTRIBUTING.md). Si quieres proponer una función
grande (por ejemplo, parte del multijugador), abre primero un issue para
acordar el enfoque.
