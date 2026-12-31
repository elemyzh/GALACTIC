# Ideas futuras — Galactic Empire: Conquest

Documento de ideas y diseño. Las secciones 1 (imágenes locales de la wiki),
2 (Fábrica de Robots), 3 (Fábrica de Nanobots), 4 (tiempos de laboratorio) y
la Nova de la sección 5 ya se implementaron en la versión actual y se conservan
como referencia. La Supernova y los **oficiales** de la wiki siguen pendientes.
Para el estado actual y el resto de tareas pendientes, consulta
[ROADMAP.md](ROADMAP.md).

---

## 1. Imágenes para naves, minas, tecnologías y fábricas

### Idea

Sustituir (o complementar) los iconos emoji actuales por **imágenes propias
de aspecto realista** para:

- Naves (incluidas las nuevas Nova y Supernova).
- Minas y planta solar.
- Tecnologías / investigaciones.
- Fábricas, astillero y edificios en general.
- Opcionalmente: defensas, lunas, recursos y avatares.

### Enfoque propuesto

- Guardar las imágenes **dentro del repositorio** (por ejemplo en
  `assets/img/ships/`, `assets/img/buildings/`, `assets/img/research/`), sin
  CDN ni recursos externos, para mantener el funcionamiento offline y con
  `file://`.
- Usar formatos ligeros y modernos (WebP o AVIF con respaldo PNG/SVG si hace
  falta) y tamaños adaptados a móvil; precargar solo lo necesario o usar
  `loading="lazy"` donde aplique.
- Mantener el emoji como **respaldo** si una imagen falta o no carga, y
  conservar `alt`/`aria-label` descriptivos.
- Revisar que se vean bien en los 8 temas de MobilKit (fondos oscuros y
  claros) y que no aumenten demasiado el peso del repositorio.

### Preguntas abiertas

- ¿Ilustraciones realistas generadas por IA, arte propio o una mezcla?
- ¿Se usan también en la vista de galaxia o solo en tarjetas, colas y
  diálogos?
- ¿Las imágenes sustituyen al emoji en todas las vistas o conviven con él?

---

## 2. Fábrica de Robots (planetaria)

### Idea

Añadir una **Fábrica de Robots** construible en planetas (no solo en lunas)
que, al desarrollarla, **reduce el tiempo de construcción de las minas y de
las naves**.

### Estado actual del código

- Ya existe una **Fábrica de Robots lunar** (`MOON_BUILDINGS.robot_factory`)
  que acelera las construcciones de la luna.
- El tiempo de construcción de edificios planetarios se calcula en
  `buildTimeForLevel()` y actualmente ya baja con el nivel del laboratorio
  (`1 + nivel_lab * 0.05`).
- El tiempo de naves se calcula en `shipTimeForLevel()` con la fábrica de
  naves y el astillero (`1 + fábrica * 0.05 + astillero * 0.10`).

### Enfoque propuesto

- Nueva entrada en `BUILDINGS` (clave tentativa `robot_factory` o
  `robot_plant` para no confundirla con la lunar; habría que renombrar la
  lunar a «Fábrica de Robots Lunar» en la interfaz).
- Requisitos tentativos: Laboratorio y Fábrica de Naves a cierto nivel;
  consume energía y campos.
- Efecto por nivel: reducir el tiempo de las **minas** (y edificios de
  producción) y de las **naves**; por ejemplo, un porcentaje acumulativo con
  tope máximo para que nunca llegue a cero.
- Aplicarlo en `buildTimeForLevel()` (solo cuando el edificio sea mina o
  edificio de producción) y en `shipTimeForLevel()`.
- Mostrar la reducción en la interfaz (por ejemplo, «−X % por Fábrica de
  Robots») y en la cola de construcción.

### Preguntas abiertas

- ¿Reduce solo minas y naves, o también defensas y el resto de edificios?
- ¿Afecta a la Fábrica de Naves/Astillero o solo a la producción?
- ¿Se acumula con el laboratorio? ¿Qué tope máximo de reducción se pone?

---

## 3. Fábrica de Nanobots

### Idea

Añadir una **Fábrica de Nanobots** que reduzca el tiempo de construcción de
las **naves, las minas y los demás edificios**, como hace la Fábrica de
Robots pero como mejora avanzada. Se activa cuando la Fábrica de Robots y la
investigación de **Computación** alcanzan niveles altos.

### Activación / requisitos

- **Fábrica de Robots** (planetaria) a nivel alto: orientativo **nivel 7–9**
  (falta decidir el valor exacto).
- **Computación** a nivel alto: orientativo **nivel 6–7** (falta decidir el
  valor exacto).
- Además: coste alto, consumo de energía y campos; es un edificio de fase
  avanzada.
- Hasta cumplir ambos requisitos, la Fábrica de Nanobots aparece bloqueada
  indicando qué nivel falta de cada requisito.

### Efecto propuesto

- Reduce el tiempo de construcción de **naves** en `shipTimeForLevel()` y de
  **minas y demás edificios** en `buildTimeForLevel()`, con un porcentaje por
  nivel y un tope máximo para que el tiempo nunca llegue a cero.
- Se acumula con la Fábrica de Robots (y con la fábrica de naves, el
  astillero y el laboratorio); decidir si la reducción se suma o se multiplica.
- **No reduce el tiempo de investigación**: eso corresponde al Laboratorio.
- Mostrar la reducción total en la cola de construcción y en las tarjetas de
  naves y edificios.

### Preguntas abiertas

- Nivel exacto de Fábrica de Robots (¿7 o 9?) y de Computación (¿6 o 7?).
- ¿Reduce también el tiempo de defensas y del resto de edificios, o solo
  minas, edificios de producción y naves?
- ¿Qué tope máximo de reducción se aplica y cómo se combina con la Fábrica de
  Robots?
- ¿Es un edificio planetario (uno por planeta) o una mejora global?

---

## 4. Laboratorio de investigación y tiempos

### Idea

Que **cuanto más desarrollado esté el Laboratorio, menor sea el tiempo de
investigación**.

### Nota importante

El código actual ya hace que cada nivel de Laboratorio reduzca el tiempo de
investigación un 10 % aditivo (`researchTimeForLevel()`), y además reduce el
tiempo de construcción de edificios un 5 % por nivel (`buildTimeForLevel()`).
La Fábrica de Nanobots no toca la investigación, así que el Laboratorio queda
como único modificador de los tiempos de investigación. Lo que falta es:

- Mostrar claramente esa reducción en la interfaz (por ejemplo, «Tiempo base:
  X · Laboratorio nivel N: −Y %»).
- Decidir si se mantiene el 10 % por nivel o se ajusta.
- Revisar que el tope mínimo (`8000 ms` en investigaciones) siga teniendo
  sentido con las nuevas reducciones.

---

## 5. Naves Nova y Supernova

### Idea

Añadir dos naves superiores con **gran poder de ataque**:

| Nave | Clave tentativa | Concepto |
|---|---|---|
| **Nova** | `nova` | Nave de combate de élite, superior a las actuales. |
| **Supernova** | `supernova` | Nave definitiva; además de un ataque enorme, **puede destruir un planeta**. |

### Enfoque propuesto (borrador, sin equilibrar)

- Añadirlas a `SHIPS` con coste alto (hierro, cristal, deuterio y norio),
  requisitos exigentes (Astillero Avanzado, Hiperespacial, Plasma, etc.) y
  tiempos de construcción largos.
- Situarlas por encima de la Estrella de la Muerte en ataque, con coste y
  tiempo acordes; revisar que no dejen sin sentido a las naves actuales.
- **Nova**: ataque muy alto, escudo y blindaje altos, poca capacidad de carga
  y velocidad baja.
- **Supernova**: aún más potente y lenta; su ataque podría tener un efecto
  especial contra planetas.
- Iconos provisionales y, más adelante, imágenes propias (ver sección 1).
- Añadir textos de ayuda en la vista Astillero explicando su rol.

### Destrucción de planetas con la Supernova

Mecánica propuesta a diseñar antes de implementar:

- La Supernova solo puede destruir un planeta si sobrevive al combate (o si
  forma parte de la flota atacante victoriosa).
- El planeta objetivo queda destruido: se eliminan sus edificios, colas,
  luna y defensas; los recursos y escombros se calculan según reglas.
- **Casos límite a decidir**:
  - ¿Se puede destruir la capital? ¿Y el último planeta de un jugador o de
    una IA?
  - ¿Se puede destruir un planeta propio o aliado? (probablemente no).
  - ¿Qué pasa con las flotas estacionadas o en tránsito desde/hacia ese
    planeta?
  - ¿Cuánto tarda la Supernova en «cargar» la destrucción? ¿Consume recursos
    extra o queda destruida tras usarla?
  - ¿Hay protección para jugadores nuevos o planetas con protección inicial?
  - ¿Cómo se refleja en el ranking, los reportes de combate y la galaxia?
- Requiere adaptar `state.playerPlanets`, `state.moons`, `state.universe`,
  colas, flotas, IA, ranking, mensajes y la vista de galaxia. Es la parte más
  delicada de la idea, por lo que conviene hacerla en una fase propia con
  pruebas específicas.

---

## 6. Relación con el resto del roadmap

- Las imágenes locales de la wiki, las fábricas y las nuevas naves ya están
  integradas; quedan la Supernova y los oficiales como ideas de contenido.
- El multijugador, la base de datos y las alertas en tiempo real siguen siendo
  la línea futura principal (ver [ROADMAP.md](ROADMAP.md)); estas ideas de
  contenido pueden entrar antes o en paralelo como mejoras de la v1.x.
- Cuando se implemente cualquiera de estas ideas, actualizar este documento,
  `ROADMAP.md`, `GUIA_DE_JUEGO.md` y `ARQUITECTURA.md`.
