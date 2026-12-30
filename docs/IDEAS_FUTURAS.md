# Ideas futuras — Galactic Empire: Conquest

Documento de ideas y diseño para próximas versiones. **Nada de esto está
implementado todavía**; sirve como referencia para cuando se aborde cada
función. Para el estado actual y el resto de tareas pendientes, consulta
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

Añadir una **Fábrica de Nanobots** que reduzca el **tiempo de producción de
las tecnologías** (investigaciones).

### Estado actual del código

- `researchTimeForLevel()` ya divide el tiempo por
  `(1 + nivel_lab * 0.10)`: el laboratorio ya acelera las investigaciones un
  10 % aditivo por nivel. La idea de que «más laboratorio = menos tiempo de
  investigación» **ya está aplicada**, aunque no se muestra de forma explícita
  al jugador.

### Enfoque propuesto

- Nueva entrada en `BUILDINGS` (clave tentativa `nanobot_factory`), con
  requisitos de Laboratorio y Fábrica de Robots (o Computación), consumo de
  energía y campos.
- Efecto por nivel: reducir el tiempo de investigación en
  `researchTimeForLevel()`, con tope máximo; decidir si se suma con el
  laboratorio o se multiplica.
- Hacer visible la bonificación total en la vista de Investigaciones y en la
  cola del laboratorio.
- Opcional: arte o animación de nanobots en la tarjeta del edificio.

### Preguntas abiertas

- ¿Es un edificio planetario, una investigación o una mejora lunar?
- ¿Reduce todas las investigaciones o solo algunas?
- ¿Qué tope de reducción se aplica para no romper el equilibrio?

---

## 4. Laboratorio de investigación y tiempos

### Idea

Que **cuanto más desarrollado esté el Laboratorio, menor sea el tiempo de
investigación**.

### Nota importante

Como se indica arriba, el código actual ya hace que cada nivel de
Laboratorio reduzca el tiempo de investigación un 10 % aditivo
(`researchTimeForLevel()`), y además reduce el tiempo de construcción de
edificios un 5 % por nivel (`buildTimeForLevel()`). Lo que falta es:

- Mostrar claramente esa reducción en la interfaz (por ejemplo, «Tiempo base:
  X · Laboratorio nivel N: −Y %»).
- Decidir si se mantiene el 10 % por nivel o se ajusta junto con la Fábrica de
  Nanobots.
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

- Las imágenes y las nuevas naves/fábricas van después de pulir la v1 actual.
- El multijugador, la base de datos y las alertas en tiempo real siguen siendo
  la línea futura principal (ver [ROADMAP.md](ROADMAP.md)); estas ideas de
  contenido pueden entrar antes o en paralelo como mejoras de la v1.x.
- Cuando se implemente cualquiera de estas ideas, actualizar este documento,
  `ROADMAP.md`, `GUIA_DE_JUEGO.md` y `ARQUITECTURA.md`.
