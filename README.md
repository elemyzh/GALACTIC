<div align="center">
  <img src="docs/assets/banner.svg" alt="Galactic Empire: Conquest — estrategia espacial 4X hecha con HTML, CSS, JavaScript y MobilKit" width="100%">
</div>

# Galactic Empire: Conquest

**Estrategia espacial 4X mobile-first** hecha con **HTML, CSS y JavaScript
puro**, sin dependencias externas, sin CDN y sin recursos externos. Funciona
offline abriendo `index.html` en el navegador.

Empiezas con un solo planeta y tienes que crecer más rápido que **4 imperios
IA**: produce recursos, gestiona la energía, investiga tecnología, construye
naves y defensas, coloniza mundos, forma lunas, comerciantes y alianzas, y
domina la clasificación de las **3 galaxias (270 planetas)**.

- 🎮 **Jugar offline**: abre `index.html` en cualquier navegador moderno.
- 🌐 **Jugar online**: [https://elemyzh.github.io/GALACTIC/](https://elemyzh.github.io/GALACTIC/) *(con GitHub Pages activado)*
- ✨ **Página de presentación**: [presentacion/index.html](presentacion/index.html) · [ver online](https://elemyzh.github.io/GALACTIC/presentacion/) *(con GitHub Pages activado)*
- 📖 **Guía de juego**: [docs/GUIA_DE_JUEGO.md](docs/GUIA_DE_JUEGO.md)
- 🧭 **Hoja de ruta**: [docs/ROADMAP.md](docs/ROADMAP.md)

---

## ✨ Características

- **Estrategia 4X completa para un jugador**: economía, energía, campos,
  edificios, investigación, astillero, defensas, flotas, combate por rondas,
  escombros, espionaje, colonización, lunas, comercio, alianzas y ranking.
- **4 imperios IA** con personalidad propia (pacífico, minero, investigador,
  militar) que producen, comercian y atacan.
- **3 galaxias × 10 sistemas × 9 posiciones = 270 planetas** con temperatura,
  bonificaciones y campos diferentes.
- **18 edificios**, **3 edificios lunares**, **22 investigaciones**,
  **19 naves**, **13 defensas** e **imágenes locales de la wiki** para todas
  las fichas (con emoji de respaldo).
- **Recursos ampliados**: niobio, germanio, deuterio, norio, materia oscura y
  energía, con plantas de energía, silos de misiles y fuego rápido en combate.
- **Ajustes estilo xnova**: reportes con enemigo y coordenadas de origen,
  alertas con tipo (ataque/espionaje) y número de naves, satélites solares que
  aportan energía y consumen deuterio, y escombros visibles en la galaxia con
  envío automático de recicladores (o todos los disponibles si no alcanzan).
- **Guardado automático** en IndexedDB con respaldo en `localStorage`, más
  exportación e importación de la partida en JSON.
- **Interfaz táctil** con panel lateral, diálogos, avisos toast, iconos SVG y
  **8 temas** seleccionables.
- **100 % offline y portable**: sin instalación, sin servidor y sin conexión.

## 🚀 Cómo jugar

1. Abre `index.html` (o la demo online si GitHub Pages está activado).
2. Crea tu perfil con un nombre y un avatar.
3. Construye minas y planta solar; vigila el balance de energía y los
   almacenes.
4. Investiga en el laboratorio y construye naves y defensas.
5. Sal a la galaxia: explora sistemas, coloniza planetas vacíos y envía flotas
   a atacar, espiar, transportar, desplegar, reciclar o explorar.
6. Revisa Mensajes y la Clasificación para seguir tu progreso frente a la IA.

La guía completa (recursos, edificios, naves, misiones, lunas y consejos) está
en **[docs/GUIA_DE_JUEGO.md](docs/GUIA_DE_JUEGO.md)**.

## 🧩 Hecho con MobilKit

La interfaz está montada sobre **[MobilKit](https://github.com/elemyzh/MobilKit)**,
el framework táctil de **HTML, CSS y JavaScript nativo creado por el mismo autor
del juego**. MobilKit no tiene dependencias y aporta a Galactic Empire:

- Páginas `.mk-page` y contenido desplazable `.mk-content`.
- Panel lateral, diálogos modales, toasts y backdrop con accesibilidad.
- Componentes `mk-*`: botones, tarjetas, campos, chips, switches y utilidades.
- **8 temas** (`dark`, `light`, `midnight`, `aurora`, `sunset`, `ocean`,
  `forest` y `neon`) seleccionables desde Configuración → Apariencia.
- 57 iconos SVG integrados mediante `data-icon` y variables de diseño `--mk-*`.

El juego incluye MobilKit en `css/mobilkit.min.css` y `js/mobilkit.min.js`, y
solo añade su propia capa de estilos (`css/style.css`) y lógica
(`js/script.js`).

## 📊 Estado del proyecto

| Fase | Estado |
|---|---|
| Fase 1 — Núcleo (perfiles, recursos, energía, edificios, mapa, guardado) | ✅ Completa |
| Fase 2 — Investigación, astillero, defensas, almacenes | ✅ Completa |
| Fase 3 — Flotas, espionaje, alertas, 4 imperios IA | ✅ Completa |
| Fase 4 — Motor de combate y escombros | ✅ Motor completo · ⛔ Simulador cancelado · ⬜ Animación visual pendiente |
| Fase 5 — Colonización, lunas, alianzas, comercio, clasificación | ✅ Completa (con piezas sin efecto, ver roadmap) |
| Fase 6 — Misiones, logros, eventos, tutorial | ⬜ Pendiente |

> El **simulador de batallas** está cancelado y no se implementará. El motor de
> combate real (`simulateCombat`) se mantiene porque lo usa el juego.

## 🛣️ Futuras versiones

Ideas y funciones planeadas para después, detalladas en
**[docs/ROADMAP.md](docs/ROADMAP.md)**:

- 🎯 Misiones diarias, logros, eventos galácticos y tutorial.
- 🌟 **Supernova**, nave superior capaz de destruir planetas.
- 🧑‍🚀 **Oficiales** de la wiki (Comandante, Geólogo, Almirante, Ingeniero y
  Tecnócrata), no incluidos en esta versión.
- 🌐 **Redes Intergalácticas**, **Embajada** y **Silo** ya tienen efecto; faltan
  efectos para el Sensor Phalanx y el Salto Cuántico lunares.
- ⚔️ Animación visual de los combates.
- 🌐 **Multijugador**: backend y **base de datos**, cuentas, mundo compartido,
  alianzas y comercio entre jugadores reales.
- 🚨 **Alertas de ataques en tiempo real** (WebSocket/SSE/push).
- 📱 PWA instalable, notificaciones y sincronización offline.
- 🔧 Mejoras de equilibrio y piezas pendientes (Sensor Phalanx, Salto Cuántico,
  lanzamiento de misiles, guerras/pactos de alianza...).

## 📁 Estructura del proyecto

```
index.html                 Juego: páginas MobilKit, panel lateral y diálogos
README.md                  Presentación del repositorio
CONTRIBUTING.md            Guía para colaborar
css/
  mobilkit.min.css         MobilKit (framework táctil)
  style.css                Estilos del juego sobre los tokens de MobilKit
js/
  mobilkit.min.js          MobilKit (API window.MobilKit)
  script.js                Lógica completa del juego
docs/
  GUIA_DE_JUEGO.md         Manual de juego
  ARQUITECTURA.md          Documentación técnica
  ROADMAP.md               Futuras versiones y tareas pendientes
  IDEAS_FUTURAS.md         Ideas de contenido: imágenes, fábricas, Nova/Supernova
  TRASPASO.md              Hoja de traspaso del estado del proyecto
  assets/banner.svg        Banner del proyecto
presentacion/
  index.html               Página de presentación (MobilKit)
  style.css                Estilos de la presentación
```

## 📚 Documentación

- [Guía de juego](docs/GUIA_DE_JUEGO.md): cómo jugar, recursos, edificios,
  naves, defensas, misiones, lunas y consejos.
- [Arquitectura técnica](docs/ARQUITECTURA.md): estructura, MobilKit, guardado,
  flujo de arranque y limitaciones conocidas.
- [Hoja de ruta](docs/ROADMAP.md): estado actual, pendientes y futuras
  versiones (multijugador, alertas en tiempo real, base de datos...).
- [Ideas futuras](docs/IDEAS_FUTURAS.md): referencia de imágenes, fábricas y
  Nova/Supernova; pendientes oficiales y Supernova.
- [Hoja de traspaso](docs/TRASPASO.md): meta, estado actual, archivos, cambios,
  incidencias y siguientes pasos del proyecto.
- [Contribuir](CONTRIBUTING.md): cómo reportar bugs, proponer ideas y enviar
  pull requests.

## 🤝 Comunidad y contribuciones

**Las contribuciones de la comunidad son bienvenidas**: reportes de bugs,
pruebas en móviles reales, ideas de equilibrio, mejoras de documentación,
traducciones o código. Si encuentras algo raro, abre un issue; si quieres
aportar código, lee primero [CONTRIBUTING.md](CONTRIBUTING.md) y envía tu pull
request.

## 📄 Licencia

- **MobilKit** se distribuye bajo licencia MIT por su autor, el mismo creador
  del juego.
- La licencia del código del juego está pendiente de definir.

---

Hecho con cariño por **elemyzh** · Galactic Empire: Conquest · MobilKit.
