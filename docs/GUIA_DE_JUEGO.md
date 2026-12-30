# Guía de juego — Galactic Empire: Conquest

Guía práctica para entender y disfrutar el juego. Si buscas detalles técnicos,
consulta [ARQUITECTURA.md](ARQUITECTURA.md). Si quieres saber qué viene después,
consulta [ROADMAP.md](ROADMAP.md).

## 1. Concepto

**Galactic Empire: Conquest** es un juego de estrategia espacial 4X (explorar,
expandir, explotar y exterminar) para un solo jugador contra 12 imperios
controlados por la IA. Empiezas con un planeta, una pequeña economía y mucho
espacio por conquistar: **3 galaxias, 10 sistemas por galaxia y 9 posiciones
por sistema (270 planetas en total)**.

El objetivo es crecer más rápido que la IA: producir recursos, investigar
tecnología, construir naves y defensas, colonizar nuevos mundos, comerciar,
aliarte con otros imperios y dominar la clasificación galáctica.

## 2. Primeros pasos

1. **Crea tu perfil**: elige un nombre de comandante y un avatar. La partida se
   guarda automáticamente en el navegador (IndexedDB con respaldo en
   `localStorage`).
2. **Mira tu planeta**: en *Visión general* verás temperatura, campos libres,
   producción y el balance de energía.
3. **Construye minas y energía**: empieza por la **Mina de Hierro**, la **Mina
   de Cristal** y la **Planta Solar**. Si la energía consumida supera la
   producida, la producción se ralentiza y aparece una alerta.
4. **Construye almacenes** para no perder producción cuando los recursos llegan
   al tope (el contador se marca en amarillo).
5. **Investiga** en el laboratorio: las tecnologías desbloquean naves, defensas
   y mejoras de producción.
6. **Fabrica naves** en la fábrica y el astillero, y **defensas** en el centro
   de defensa.
7. **Explora la galaxia**: cambia entre galaxias y sistemas, revisa planetas
   vacíos y envía un **colonizador** si tienes campos y recursos suficientes.

> La partida avanza en tiempo real mientras el juego está abierto (producción,
> colas de construcción, flotas, IA...). Al volver a entrar se aplica la
> producción offline.

## 3. Recursos y energía

| Recurso | Símbolo | Uso principal |
|---|---|---|
| Hierro | ⛏ | Estructuras, naves y defensas |
| Cristal | 💎 | Investigación, naves y edificios avanzados |
| Deuterio | ⚗ | Naves avanzadas, investigación y combustible |
| Norio | ⬢ | Tecnología y estructuras de alto nivel |
| Energía | ⚡ | Limita la producción de minas y el consumo de instalaciones |

- **Capacidad**: cada recurso tiene un límite que crece con su almacén.
- **Temperatura**: el planeta define bonificaciones a la **Planta Solar**
  (planetas calientes) y a la **Mina de Deuterio** (planetas fríos).
- **Campos**: cada planeta tiene un número limitado de campos. Cada nivel de
  edificio ocupa campos; la **Terraformación** añade +10 campos por nivel.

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

## 4. Edificios (15)

### Producción y energía

| Edificio | Icono | Qué hace |
|---|---|---|
| Mina de Hierro | ⛏ | Produce hierro |
| Mina de Cristal | 💎 | Produce cristal |
| Mina de Deuterio | ⚗ | Produce deuterio (mejor en planetas fríos) |
| Mina de Norio | ⬢ | Produce norio |
| Planta Solar | ⚡ | Genera energía (mejor en planetas calientes) |

### Almacenes

| Edificio | Icono | Qué hace |
|---|---|---|
| Depósito de Hierro | 🏛 | Aumenta la capacidad de hierro |
| Depósito de Cristal | 🏛 | Aumenta la capacidad de cristal |
| Depósito de Deuterio | 🏛 | Aumenta la capacidad de deuterio |
| Depósito de Norio | 🏛 | Aumenta la capacidad de norio |

### Instalaciones

| Edificio | Icono | Qué hace |
|---|---|---|
| Laboratorio | 🔬 | Requisito para investigar |
| Fábrica de Naves | 🏭 | Fabrica naves básicas y de transporte |
| Astillero Avanzado | 🛠 | Desbloquea naves avanzadas |
| Centro de Defensa | 🛡 | Fabrica estructuras defensivas |
| Centro de Comunicaciones | 📡 | Requisito del Radar Interplanetario |
| Terraformación | 🌍 | +10 campos por nivel |

## 5. Investigaciones (12)

| Tecnología | Efecto |
|---|---|
| Tecnología Energética | +5 % de producción solar por nivel |
| Tecnología Minera | +5 % de producción minera por nivel |
| Espionaje | Mejora las sondas de espionaje |
| Computación | +1 ranura de flota por nivel (prevista; ver limitaciones) |
| Combustión | Velocidad de naves básicas |
| Impulso | Velocidad de cruceros |
| Hiperespacial | Velocidad de naves grandes |
| Láser | Requisito de cañones láser |
| Plasma | Requisito de cañón plasma y naves avanzadas |
| Escudos | +10 % de escudo por nivel |
| Blindaje | +10 % de blindaje por nivel |
| Colonización | +1 planeta máximo por nivel |

> Las investigaciones se realizan en la cola del laboratorio y se pueden ver
> desde la vista *Investigaciones*. Cada planeta tiene su propia copia de la
> investigación.

## 6. Naves (15) y misiones de flota

### Naves

| Nave | Categoría | Rol |
|---|---|---|
| Carguero Pequeño | Transporte | Transporte básico de recursos |
| Carguero Grande | Transporte | Gran capacidad de carga |
| Cazador Ligero | Militar | Nave de combate básica |
| Cazador Pesado | Militar | Combate medio |
| Crucero | Militar | Nave equilibrada y rápida |
| Nave de Batalla | Militar | Combate pesado |
| Acorazado | Militar | Gran potencia ofensiva |
| Bombardero | Militar | Ataque pesado contra defensas |
| Destructor | Militar | Nave de línea avanzada |
| Estrella de la Muerte | Militar | Supernave de final de partida |
| Sonda de Espionaje | Especial | Obtiene informes de planetas |
| Colonizador | Especial | Coloniza planetas vacíos |
| Reciclador | Especial | Recoge escombros de combate |
| Explorador | Especial | Explora sistemas y encuentra recursos |
| Recolector | Especial | Alternativa económica para reciclar escombros |

Cada nave consume **combustible** (deuterio) según la distancia y tiene
requisitos de edificios e investigación. El tiempo de viaje depende de la
velocidad de la flota y de la distancia entre coordenadas.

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
- **Reciclaje**: recoge escombros de un planeta con reciclador o recolector.
- **Exploración**: busca recursos o hallazgos en el sistema.

Las flotas activas muestran el tiempo restante, la ruta y el progreso; se
pueden **cancelar** antes de que lleguen (salvo las de regreso). La barra de
alertas de la parte superior avisa de ataques enemigos en curso.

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

Cuando combates en un planeta tuyo (defendiéndolo o atacando desde él) y se
acumulan **escombros suficientes (a partir de 50 000)** puede formarse una
luna con cierta probabilidad. Si se forma, el juego te pide ponerle un nombre.
La luna tiene sus propios campos y edificios:

| Edificio lunar | Efecto actual |
|---|---|
| Base Lunar | Estructura base; +5 campos por nivel |
| Fábrica de Robots | Acelera la construcción lunar |
| Astillero Lunar | Previsto para fabricar naves en la luna (sin efecto aún) |
| Puerta de Salto | Prevista para teletransportar flotas (sin efecto aún) |
| Sensor Fásico | Previsto para detectar flotas (sin efecto aún) |
| Terraformación Lunar | +10 campos lunares por nivel |

## 8. Defensas (8)

Las defensas se construyen en el Centro de Defensa y se usan automáticamente
cuando te atacan:

Lanzamisiles, Láser Ligero, Láser Pesado, Cañón Plasma, Cúpula Escudo
Pequeña, Cúpula Escudo Grande, Antiespionaje y Radar Interplanetario.

> El Radar Interplanetario y el Centro de Comunicaciones son requisitos de
> construcción; el radar todavía no tiene una vista propia en juego.

## 9. Alianza, comercio y clasificación

- **Alianza**: puedes crear una alianza con nombre, etiqueta de 2–5 letras y
  emblema, e invitar a imperios IA. Los rangos (Fundador, Líder, General,
  Oficial, Miembro) son nominales por ahora. Las guerras y pactos son datos
  reservados para versiones futuras.
- **Comercio galáctico**: publica ofertas de trueque entre recursos o acepta
  ofertas de comerciantes IA. Las ofertas de IA se renuevan con el tiempo.
- **Clasificación**: ranking por puntuación general, económica, militar o de
  investigación. Aparecen tu imperio y los 12 imperios IA.
- **Mensajes**: bandeja de entrada, enviados y reportes de combate con detalle
  por ronda. Puedes redactar mensajes a otros imperios y borrar conversación.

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

## 11. Consejos rápidos

1. Sube primero las minas y la planta solar; sin energía la economía se frena.
2. No dejes recursos sin capacidad de almacén: revisa el color amarillo en la
   barra superior.
3. Un colonizador temprano te da más campos y más producción a largo plazo.
4. Las sondas de espionaje son baratas: úsalas antes de atacar un planeta con
   defensas.
5. Reciclar escombros con reciclador o recolector es una fuente extra de
   recursos después de un combate.
6. Las defensas no generan escombros al ser destruidas, pero protegen tu
   planeta y hacen que los ataques enemigos sean más costosos.
7. Exporta tu partida de vez en cuando si juegas en un dispositivo donde
   puedas borrar datos del navegador.
