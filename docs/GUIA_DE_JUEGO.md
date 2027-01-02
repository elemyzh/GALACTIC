# Guía de juego — Galactic Empire: Conquest

Guía práctica para entender y disfrutar el juego. Si buscas detalles técnicos,
consulta [ARQUITECTURA.md](ARQUITECTURA.md). Si quieres saber qué viene después,
consulta [ROADMAP.md](ROADMAP.md).

## 1. Concepto

**Galactic Empire: Conquest** es un juego de estrategia espacial 4X (explorar,
expandir, explotar y exterminar) para un solo jugador contra **4 imperios**
controlados por la IA. Empiezas con un planeta, una pequeña economía y mucho
espacio por conquistar: **3 galaxias, 10 sistemas por galaxia y 9 posiciones
por sistema (270 planetas en total)**.

El objetivo es crecer más rápido que la IA: producir recursos, investigar
tecnología, construir naves y defensas, colonizar nuevos mundos, comerciar,
aliarte con otros imperios y dominar la clasificación galáctica.

## 2. Primeros pasos

1. **Crea tu perfil**: elige un nombre de comandante y una de las tres razas
   (**Terran**: −10 % tiempo de construcción; **Protoss**: +10 % producción de
   energía; **Zerg**: +10 % producción de recursos). La partida se guarda
   automáticamente en el navegador (IndexedDB con respaldo en `localStorage`).
2. **Mira tu planeta**: en *Visión general* verás temperatura, campos libres,
   producción, materia oscura y el balance de energía.
3. **Construye minas y energía**: empieza por la **Mina de Niobio**, la **Mina
   de Germanio**, el **Sintetizador de Deuterio** y la **Planta de Energía
   Solar**. Si la energía consumida supera la producida, la producción se
   ralentiza y aparece una alerta.
4. **Construye almacenes** para no perder producción cuando los recursos llegan
   al tope (el contador se marca en amarillo).
5. **Investiga** en el laboratorio: las tecnologías desbloquean naves, defensas
   y mejoras de producción, velocidad, ataque, escudo y blindaje.
6. **Levanta la Fábrica de Robots y el Hangar**: el Hangar fabrica naves,
   defensas y misiles; la Fábrica de Robots acelera la construcción.
7. **Explora la galaxia**: cambia entre galaxias y sistemas, revisa planetas
   vacíos y envía un **colonizador** si tienes campos y recursos suficientes.

> La partida avanza en tiempo real mientras el juego está abierto (producción,
> colas de construcción, flotas, IA...). Al volver a entrar se aplica la
> producción offline.

## 3. Recursos y energía

| Recurso | Símbolo | Uso principal |
|---|---|---|
| Niobio | ⛏ | Estructuras, naves y defensas |
| Germanio | 💎 | Investigación, naves y edificios avanzados |
| Deuterio | ⚗ | Naves avanzadas, investigación, combustible y planta de energía |
| Norio | ⬢ | Tecnología y estructuras de alto nivel |
| Materia oscura | 🌑 | Defensas avanzadas (Plataforma Orbital) y hallazgos de expedición |
| Energía | ⚡ | Limita la producción de minas y el consumo de instalaciones |

- **Capacidad**: cada recurso tiene un límite que crece con su almacén.
- **Temperatura**: el planeta define bonificaciones a la **Planta Solar**
  (planetas calientes) y al **Sintetizador de Deuterio** (planetas fríos).
- **Campos**: cada planeta tiene un número limitado de campos. Cada nivel de
  edificio ocupa campos; el **Terraformer** añade +7 campos por nivel.
- **Materia oscura**: se obtiene con **Recolectores de Materia Oscura** si el
  planeta tiene luna, y en expediciones de nivel alto.

### Temperaturas y bonificaciones

| Posición | Clima | Solar | Deuterio |
|---|---|---|---|
| 1 | Extremadamente caliente | +35 % | −25 % |
| 2 | Muy caliente | +25 % | −15 % |
| 3 | Caliente | +15 % | −5 % |
| 4–5 | Templado | +5 % | +5 % |
| 6 | Fresco | −5 % | +15 % |
| 7 | Frío | −10 % | +25 % |
| 8 | Muy frío | −15 % | +35 % |
| 9 | Extremadamente frío | −20 % | +45 % |

## 4. Edificios (18)

### Producción y energía

| Edificio | Qué hace |
|---|---|
| Mina de Niobio | Produce niobio (mejor con Producción de Metales) |
| Mina de Germanio | Produce germanio (mejor con Producción de Cristales) |
| Sintetizador de Deuterio | Produce deuterio (mejor en planetas fríos y con Producción de Hidrógenos) |
| Mina de Norio | Produce norio (mejor con Producción de Semi Cristales) |
| Planta de Energía Solar | Genera energía (mejor en planetas calientes y con tecnología Energía) |
| Planta de Energía | Genera mucha energía consumiendo deuterio |

### Almacenes

| Edificio | Qué hace |
|---|---|
| Almacén de Niobio | Aumenta la capacidad de niobio |
| Almacén de Germanio | Aumenta la capacidad de germanio |
| Almacén de Deuterio | Aumenta la capacidad de deuterio |
| Almacén de Norio | Aumenta la capacidad de norio |

### Instalaciones

| Edificio | Qué hace |
|---|---|
| Laboratorio de Investigación | Requisito para investigar; −10 % de tiempo de investigación por nivel |
| Fábrica de Robots | −8 % de tiempo de construcción de estructuras por nivel |
| Hangar | Fabrica naves, defensas y misiles; −10 % de tiempo por nivel |
| Fábrica de Nanobots | −15 % de tiempo en estructuras, naves y defensas por nivel |
| Universidad | −8 % de tiempo de investigación por nivel |
| Terraformer | +7 campos por nivel |
| Embajada | +10.000 deuterio/h por nivel |
| Silo | Almacena 5 misiles interplanetarios o 10 de intercepción por nivel |

Cada edificio tiene su propia imagen y descripción extraídas de la wiki, y su
coste crece según su factor de nivel (×2 en la mayoría, ×1.8 en la Planta de
Energía, ×2.2 en la Universidad, etc.).

## 5. Investigaciones (22)

| Tecnología | Efecto principal |
|---|---|
| Espionaje | Mejora el nivel de información y reduce la detección de sondas |
| Computación | Requisito de naves y edificios avanzados |
| Militar | +10 % de ataque de naves y defensas por nivel |
| Defensa | +10 % de escudo de naves y defensas por nivel |
| Blindaje | +10 % de blindaje de naves y defensas por nivel |
| Energía | +5 % de producción de energía por nivel; requisito de tecnologías avanzadas |
| Hiperespacio | Requisito de motores y naves avanzadas |
| Motores de Combustión | +10 % de velocidad para naves con motor de combustión por nivel |
| Motores de Impulso | +20 % de velocidad para naves con motor de impulso por nivel |
| Propulsores Hiperespaciales | +30 % de velocidad para naves con motor hiperespacial por nivel |
| Láser | Requisito de defensas láser y naves avanzadas |
| Iónica | Requisito de Cañones Iónicos y tecnología Plasma |
| Plasma | Requisito de Cañones de Plasma y naves avanzadas |
| Redes Intergalácticas | Enlaza laboratorios de otros planetas (+1 por nivel) |
| Expedición | Desbloquea la misión de exploración y mejora sus hallazgos |
| Producción de Metales | +2 % de producción de niobio por nivel |
| Producción de Cristales | +2 % de producción de germanio por nivel |
| Producción de Hidrógenos | +2 % de producción de deuterio por nivel |
| Producción de Semi Cristales | +2 % de producción de norio por nivel |
| Manipulación de la Materia | Máximo nivel 5; requisito del Recolector de Materia Oscura |
| Tecnología de Gravitón | Cuesta 300.000 de energía por nivel (×3); requisito de naves y defensas de final de partida |
| Colonización | +1 planeta máximo por nivel (tecnología propia del juego) |

> Las investigaciones se realizan en la cola del laboratorio y se pueden ver
> desde la vista *Investigaciones*. Cada planeta tiene su propia copia de las
> investigaciones; la Universidad y los laboratorios enlazados por Redes
> reducen el tiempo.

## 6. Naves (19) y misiones de flota

### Naves

| Nave | Categoría | Rol |
|---|---|---|
| Fragatas Pequeñas | Transporte | Transporte básico; mejora su motor con Impulso 5 |
| Fragatas Medianas | Transporte | Gran capacidad de carga |
| Cazadores Ligeros | Militar | Nave de combate básica |
| Cazadores Pesados | Militar | Combate medio |
| Cruceros Ligeros | Militar | Nave equilibrada y rápida |
| Cruceros Pesados | Militar | Combate pesado |
| Acorazados | Militar | Gran potencia ofensiva |
| Bombarderos | Militar | Ataque pesado contra defensas; mejora con Hiperespacio 8 |
| Destructores | Militar | Nave de línea avanzada |
| Estrellas de la Muerte | Militar | Supernave de final de partida |
| Novas | Militar | Nave capital de guerra |
| Nodras | Militar | Nave capital de destrucción masiva |
| Sondas de Espionaje | Especial | Obtienen informes de planetas |
| Colonizadores | Especial | Colonizan planetas vacíos |
| Recicladores | Especial | Recogen escombros de combate |
| Recicladores Grandes | Especial | Recicladores de gran capacidad |
| Satélites Solares | Especial | Aportan 40 energía/h por unidad ajustada por temperatura y consumen 1 deuterio/h cada uno |
| Recolectores de Materia Oscura | Especial | Producen materia oscura si el planeta tiene luna |
| Fragatas Grandes | Transporte | Gran transporte de alto nivel |

Cada ficha muestra **ataque, escudo, casco, velocidad, carga, consumo, motor y
fuego rápido** contra otras naves o defensas. El fuego rápido permite repetir
disparos contra el tipo de objetivo indicado. Cada nave consume **combustible**
(deuterio) según la distancia y tiene requisitos de Hangar e investigación. El
tiempo de viaje depende del motor, la velocidad de la flota y la distancia.

### Misiones

En la vista *Flota* seleccionas las naves disponibles, el destino `G:S:P`, la
misión y la carga a transportar:

- **Ataque**: combate contra las naves y defensas del planeta. Si ganas,
  saqueas recursos (hasta un 50 % del total y la capacidad de carga de los
  supervivientes) y generas escombros.
- **Espionaje**: envía una sonda para obtener un informe del planeta objetivo.
- **Transporte**: envía recursos a otro planeta tuyo.
- **Despliegue**: mueve naves propias a otro planeta tuyo.
- **Colonización**: un colonizador convierte un planeta vacío en colonia.
- **Reciclaje**: recoge escombros con un reciclador o reciclador grande.
- **Exploración**: requiere tecnología Expedición 1 y devuelve recursos
  (posible materia oscura en niveles altos).

Las flotas activas muestran el tiempo restante, la ruta y el progreso; se
pueden **cancelar** antes de que lleguen (salvo las de regreso). La barra de
alertas de la parte superior avisa de flotas enemigas en curso e indica el
tipo (**Ataque** o **Espionaje**) y el número de naves que llegan. Los
reportes de batalla y espionaje muestran el enemigo y las coordenadas de
origen de la flota.

## 7. Galaxia, colonización y lunas

### Mapa galáctico

Desde *Galaxia* eliges galaxia (1–3) y sistema (1–10). El mapa lista las 9
posiciones del sistema con dueño, campos y temperatura. Al tocar un planeta
puedes ver su información y fijar destino para la flota.

### Colonización

Necesitas un **Colonizador** y que el planeta esté vacío. El máximo de planetas
crece con la tecnología de **Colonización**. Los planetas colonizados aparecen
en el selector del planeta activo (icono de ubicación en la barra superior).

### Lunas

Cuando combates en un planeta tuyo y se acumulan **escombros suficientes (a
partir de 50 000)** puede formarse una luna con cierta probabilidad. Si se
forma, el juego te pide ponerle un nombre. La luna obtiene el 50 % de la
energía del planeta y tiene sus propios campos y edificios:

| Edificio lunar | Efecto actual |
|---|---|
| Base Lunar | Estructura base; +5 campos por nivel |
| Sensor Phalanx | Estructura avanzada (efecto de escaneo pendiente) |
| Salto Cuántico | Estructura avanzada (efecto de teletransporte pendiente) |

Las construcciones lunares se pagan desde el planeta base. Los
**Recolectores de Materia Oscura** solo producen si el planeta tiene luna.

## 8. Defensas (13) y misiles

Las defensas se construyen en el Hangar y se usan automáticamente cuando te
atacan:

| Defensa | Rol |
|---|---|
| Lanzamisiles | Defensa básica barata |
| Láseres Pequeños | Defensa láser ligera |
| Láseres Grandes | Defensa láser media |
| Cañones Iónicos | Defensa iónica |
| Cañones de Plasma | Defensa de plasma |
| Cañones Gauss | Defensa pesada |
| Cúpula Pequeña de Protección | Escudo planetario (máx. 1) |
| Cúpula Grande de Protección | Escudo planetario avanzado (máx. 1) |
| Cúpula Externa de Protección | Escudo planetario de alto nivel (máx. 1) |
| Cañón de Gravitón | Defensa de final de partida |
| Plataforma de Defensa Orbital | Defensa gigante (máx. 1; cuesta 10.000 de materia oscura) |
| Misil de Intercepción | Misil defensivo; ocupa 1 espacio de silo |
| Misil Interplanetario | Misil de ataque; ocupa 2 espacios de silo |

El **Silo** aporta 10 espacios por nivel: caben 5 misiles interplanetarios o 10
misiles de intercepción. Los misiles no combaten como unidades normales; se
almacenan en el silo. Los misiles interplanetarios requieren Silo 4 y Motores
de Impulso 1.

## 9. Alianza, comercio, ranking y oficiales

- **Alianza**: puedes crear una alianza con nombre, etiqueta de 2–5 letras y
  emblema, e invitar a imperios IA. Los rangos (Fundador, Líder, General,
  Oficial, Miembro) son nominales por ahora.
- **Comercio galáctico**: publica ofertas de trueque entre recursos o acepta
  ofertas de comerciantes IA. Las ofertas de IA se renuevan con el tiempo.
- **Clasificación**: ranking por puntuación general, económica, militar o de
  investigación. Aparecen tu imperio y los **4 imperios IA**.
- **Mensajes**: bandeja de entrada, enviados y reportes de combate/espionaje
  con enemigo, coordenadas de origen y detalle por ronda. Puedes redactar
  mensajes a otros imperios y borrar conversación.
- **Escombros en la galaxia**: los planetas con escombros muestran un icono ♻
  junto a su fila; al pulsarlo se ofrece enviar los recicladores necesarios y,
  si no hay suficientes, se envían todos los disponibles.
- **Oficiales**: los 5 oficiales de la wiki (Comandante, Geólogo, Almirante,
  Ingeniero y Tecnócrata) **no están incluidos en esta versión**.

## 10. Interfaz

- **Barra superior**: menú lateral, planeta activo (toca el icono de ubicación
  para cambiar de planeta), mensajes sin leer y barra de recursos con
  producción por hora.
- **Panel lateral**: navegación entre las 14 vistas: Visión general, Recursos,
  Instalaciones, Investigaciones, Astillero, Defensas, Flota, Galaxia, Luna,
  Alianza, Comercio, Clasificación, Mensajes y Configuración. Incluye el botón
  de cambio de tema y *Salir al inicio*.
- **Configuración**: exportar e importar la partida en JSON, elegir uno de los
  8 temas de MobilKit, activar o desactivar animaciones de fondo y reducir
  movimiento, o reiniciar la partida.
- **Guardado**: automático cada 30 segundos y al ocultar o cerrar la pestaña.
  También puedes exportar tu partida como archivo JSON desde Configuración.
- **Imágenes**: cada ficha (recursos, instalaciones, investigaciones, naves,
  defensas y luna) muestra su imagen local de `assets/img/` con carga diferida
  y emoji de respaldo si la imagen no está disponible.

## 11. Consejos rápidos

1. Sube primero las minas y la planta solar; sin energía la economía se frena.
2. No dejes recursos sin capacidad de almacén: revisa el color amarillo en la
   barra superior.
3. Un colonizador temprano te da más campos y más producción a largo plazo.
4. Las sondas de espionaje son baratas: úsalas antes de atacar un planeta con
   defensas.
5. Reciclar escombros con reciclador o reciclador grande es una fuente extra de
   recursos después de un combate.
6. Las defensas no generan escombros al ser destruidas, pero protegen tu
   planeta y hacen que los ataques enemigos sean más costosos.
7. La Universidad, la Fábrica de Robots y los Nanobots reducen mucho los
   tiempos; constrúyelos en cuanto puedas.
8. Exporta tu partida de vez en cuando si juegas en un dispositivo donde
   puedas borrar datos del navegador.
