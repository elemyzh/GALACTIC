/* ============================================================
   GALACTIC EMPIRE: CONQUEST — FASE 5.7
   Correcciones: escombros/combate, IA activa, mercado, flotas,
   refresco de vistas y lunas
   ============================================================ */
'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const now = () => Date.now();

function mulberry32(seed) {
  return function() {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const UNIVERSE_SEED = 20250101;

const fmt = n => {
  n = Math.floor(n);
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K';
  return n.toLocaleString('es-ES');
};
const fmtTime = ms => {
  if (ms < 0) ms = 0;
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const pad = x => String(x).padStart(2, '0');
  if (h > 0) return `${pad(h)}:${pad(m)}:${pad(sec)}`;
  return `${pad(m)}:${pad(sec)}`;
};
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

const GALAXIES = 3, SYSTEMS = 10, POSITIONS = 9;
const AI_COUNT = 4;
const SATELLITE_BASE_ENERGY = 40;
const SATELLITE_FUEL_PER_UNIT = 1;

const TEMP_TABLE = {
  1: { name: 'Extremadamente caliente', solarBonus: 0.35, deutBonus: -0.25, color: '#ff6a3d' },
  2: { name: 'Muy caliente',            solarBonus: 0.25, deutBonus: -0.15, color: '#ff8a4d' },
  3: { name: 'Caliente',                solarBonus: 0.15, deutBonus: -0.05, color: '#ffb06a' },
  4: { name: 'Templado',                solarBonus: 0.05, deutBonus: 0.05,  color: '#8fd6a0' },
  5: { name: 'Templado',                solarBonus: 0.05, deutBonus: 0.05,  color: '#8fd6a0' },
  6: { name: 'Fresco',                  solarBonus: -0.05, deutBonus: 0.15, color: '#7fc4ff' },
  7: { name: 'Frío',                    solarBonus: -0.10, deutBonus: 0.25, color: '#7aa8ff' },
  8: { name: 'Muy frío',                solarBonus: -0.15, deutBonus: 0.35, color: '#8f8fff' },
  9: { name: 'Extremadamente frío',     solarBonus: -0.20, deutBonus: 0.45, color: '#b08fff' }
};
const FIELD_RANGES = { 1:[300,400], 2:[350,450], 3:[500,650], 4:[550,700], 5:[550,700], 6:[500,650], 7:[400,500], 8:[350,450], 9:[300,400] };
const RESOURCES = ['iron','crystal','deuterium','norio'];
const RES_META = { iron:{icon:'⛏'}, crystal:{icon:'💎'}, deuterium:{icon:'⚗'}, norio:{icon:'⬢'}, matter:{icon:'🌑'}, energy:{icon:'⚡'} };

const BUILDINGS = {
  "iron": { key:"iron", wikiId:1, name:"Mina de Niobio", img:"assets/img/1.png", desc:"El Niobio es un metal dúctil, gris brillante y muy resistente al calor, este tipo de metal es muy abundante en tu planeta y lo usarás como materia prima, es excelente para la elaboración de estructuras resistentes a altas temperaturas como para cascos blindados. Para la extracción de éste elemento es necesario una mina con potentes motores, la mina de Niobio te ayudará en esta labor. El niobio es el material más barato disponible y requiere poca energía para su recolección, pero se usa mucho más frecuentemente que el resto de los recursos. Se encuentra en profundidad, debajo de la superficie, lo que conduce a minas cada vez más profundas que necesitan más energía para funcionar.", category:"mine", icon:"⛏", baseProd:1500, baseEnergy:10, tempAffinity:"neutral", baseCost:{"iron":60,"crystal":15}, growth:1.5 },
  "crystal": { key:"crystal", wikiId:2, name:"Mina de Germanio", img:"assets/img/2.png", desc:"El Germanio es un metaloide sólido duro, variante de la familia de los cristales, de color blanco azulado lustroso, quebradizo, que conserva el brillo a temperaturas ordinarias, es un recurso abundante en tu planeta y lo usarás como materia prima, es excelente para la construcción de circuitos electrónicos y ciertas aleaciones. Para la extracción de éste elemento es necesario una mina con potentes motores, la mina de Germanio te ayudará en esta labor. Comparado con el proceso de producción del niobio, el proceso de conversión de estructuras cristalinas en cristales industriales, requiere aproximadamente el doble de energía; por lo que el germanio es más caro al comerciar. Cada nave y edificio necesita una cierta cantidad de cristales, pero los apropiados son muy escasos y se encuentran en grandes profundidades. Las minas necesarias para recolectarlos, por ello, se vuelven más caras al alcanzar mayores profundidades, pero, ciertamente, proveen de más cristales que minas menos profundas.", category:"mine", icon:"💎", baseProd:1000, baseEnergy:10, tempAffinity:"neutral", baseCost:{"iron":48,"crystal":24}, growth:1.6 },
  "deuterium": { key:"deuterium", wikiId:3, name:"Sintetizador de Deuterio", img:"assets/img/3.png", desc:"El Deuterio es un isótopo de Hidrógeno y está presente en las aguas de tu planeta. Es excelente para ser utilizado como combustible para naves y algunas estructuras que necesiten quemar combustible. Es una sustancia un poco escasa, y por ello, relativamente cara. El sintetizador de deuterio funciona con energía solar y deben instalarse en el mar profundo que es en donde más abunda el Deuterio. Debido a su peso molecular, mejorar el sintetizador de deuterio, permite la recolección de este recurso.", category:"mine", icon:"⚗", baseProd:600, baseEnergy:20, tempAffinity:"cold", baseCost:{"iron":225,"crystal":75}, growth:1.5 },
  "solar": { key:"solar", wikiId:4, name:"Planta de Energía Solar", img:"assets/img/4.png", desc:"Para proporcionar la energía necesaria para el funcionamiento de los edificios, se requieren enormes plantas de energía. Una planta solar es una forma de crear energía, puesto que utiliza semiconductores de celulas fotovoltaicas, que convierten los fotones en corriente electrica. Cuanto más se mejore la planta solar, mayor será el area para convertir la luz solar en energía y por tanto mayor será la generada. Las plantas de energía solar son la espina dorsal de cualquier infraestructura planetaria.", category:"energy", icon:"⚡", baseProd:1250, tempAffinity:"hot", baseCost:{"iron":75,"crystal":30}, growth:1.5 },
  "university": { key:"university", wikiId:6, name:"Universidad", img:"assets/img/6.png", desc:"Las universidad es una estructura civil en donde se preparan cientificos para tu imperio, mientras mayor sea el nivel, más cientificos capacitados podrán colaborar con el desarrollo delas investigaciones en tu imperio. Cada nivel de la universidad reduce el tiempo de investigación en un 8%.", category:"facility", icon:"🎓", energyUse:5, baseCost:{"iron":100000000,"crystal":50000000,"deuterium":25000000}, growth:2.2, req:{"robot_factory":20,"nanobots":4,"lab":22,"computer":12,"network":3} },
  "norio": { key:"norio", wikiId:7, name:"Mina de Norio", img:"assets/img/7.png", desc:"El Norio es un elemento que abunda en tu planeta, se extrae desde muy cerca del núcleo del planeta y es un elemento con propiedades muy útiles, es de la familia de los Semi Cristales ya que posee la resistencia al calor de un metal y es muy buen conductor de electricidad. La Mina de Norio es lo suficientemente sofisticada como para llegar hacia los bordes del núcleo de tu planeta y extraer éste elemento.", category:"mine", icon:"⬢", baseProd:300, baseEnergy:35, tempAffinity:"neutral", baseCost:{"iron":500,"crystal":150}, growth:1.5 },
  "energy_plant": { key:"energy_plant", wikiId:12, name:"Planta de Energía", img:"assets/img/12.png", desc:"En una planta de energía nuclear, los núcleos de hidrógeno son fusionados en núcleos de helio bajo una enorme temperatura y presión, despidiendo tremendas cantidades de energía. Por cada gramo de Deuterio consumido se pueden producir hasta 41,32*10^-13 Julios de energía; con 1 gramo eres capaz de producir 172MWh de energía.", category:"energy", icon:"⚡", baseProd:4000, deutUse:30, baseCost:{"iron":900,"crystal":360,"deuterium":180}, growth:1.8, req:{"deuterium":5,"energy":3} },
  "robot_factory": { key:"robot_factory", wikiId:14, name:"Fábrica de Robots", img:"assets/img/14.png", desc:"Las fábricas de robots proporcionan unidades baratas y de fácil construcción que pueden ser usadas para mejorar o construir cualquier estructura planetaria. Cada nivel de mejora de la fábrica aumenta la eficiencia y el numero de unidades robóticas que ayudan en la construcción de estructuras planetarias.", category:"facility", icon:"🤖", energyUse:8, baseCost:{"iron":400,"crystal":120,"deuterium":200}, growth:2 },
  "nanobots": { key:"nanobots", wikiId:15, name:"Fábrica de Nanobots", img:"assets/img/15.png", desc:"Los nanobots son realmente unidades robóticas minúsculas, con un tamaño medio de apenas unos pocos nanómetros. Estos microbios mecánicos son conectados en red y programados para una tarea de construcción, ofrecen una velocidad de producción anteriormente desconocida. Los nanobots operan en niveles moleculares, y son inmensamente útiles para construir naves, puesto que permanecen como parte de su estructura y de esta forma sus capacidades de reparación pueden ser usadas para el control de daño y reparar lo que fuera necesario si consiguen suficiente energía y recursos, cada actualización disminuye significativamente el tiempo de producción para las estructuras, naves y estructuras defensivas.", category:"facility", icon:"🧬", energyUse:12, baseCost:{"iron":1000000,"crystal":500000,"deuterium":100000}, growth:2, req:{"robot_factory":10,"computer":10} },
  "hangar": { key:"hangar", wikiId:21, name:"Hangar", img:"assets/img/21.png", desc:"El hangar planetario es responsable de la construcción de naves espaciales y sistemas de defensa. Según va aumentando, puede producir una mayor variedad de naves a velocidades más altas. Si además existe una fábrica de nanobots en el planeta, la velocidad a la que se completan las unidades, aumenta considerablemente.", category:"facility", icon:"🏭", energyUse:8, baseCost:{"iron":400,"crystal":200,"deuterium":100}, growth:2, req:{"robot_factory":2} },
  "store_iron": { key:"store_iron", wikiId:22, name:"Almacén de Niobio", img:"assets/img/22.png", desc:"Bodegas enormes para almacenar el niobio sin procesar. Mientras más grande sea el almacen, más aumentará la capacidad de almacenaje del planeta. La recolección de Niobio se detendrá cuando el almacen este lleno.", category:"storage", icon:"🏛", storageResource:"iron", baseStorage:50000, baseCost:{"iron":2000}, growth:2 },
  "store_crystal": { key:"store_crystal", wikiId:23, name:"Almacén de Germanio", img:"assets/img/23.png", desc:"Bodegas enormes para almacenar germanio sin procesar. Mientras más grande sea el almacen, más aumentará la capacidad de almacenaje. La recolección de Germanio se detendrá cuando el almacen este lleno.", category:"storage", icon:"🏛", storageResource:"crystal", baseStorage:50000, baseCost:{"iron":2000,"crystal":1000}, growth:2 },
  "store_deuterium": { key:"store_deuterium", wikiId:24, name:"Almacén de Deuterio", img:"assets/img/24.png", desc:"Contenedores enormes para almacenar deuterio. Los contenedores se encuentran a menudo cerca del hangar. Los contenedores grandes son capaces de almacenar más deuterio. La recolección de deuterio se detendrá cuando el contenedor este lleno.", category:"storage", icon:"🏛", storageResource:"deuterium", baseStorage:30000, baseCost:{"iron":2000,"crystal":2000}, growth:2 },
  "store_norio": { key:"store_norio", wikiId:25, name:"Almacén de Norio", img:"assets/img/25.png", desc:"Bodegas enormes para almacenar norio sin procesar. Mientras más grande sea el almacen, más aumentará la capacidad de almacenaje. La recolección de norio se detendrá cuando el almacen este lleno.", category:"storage", icon:"🏛", storageResource:"norio", baseStorage:10000, baseCost:{"iron":1000,"crystal":3000}, growth:2 },
  "lab": { key:"lab", wikiId:31, name:"Laboratorio de Investigación", img:"assets/img/31.png", desc:"Para poder investigar en nuevas áreas de una tecnología, se necesita un laboratorio de investigación planetario. El nivel de mejoras de ese laboratorio, no solo incrementa la velocidad a la que se descubren nuevas tecnologías, sino que tambien abre nuevos campos para investigar. Para conducir una investigación en el menor tiempo posible, todos los científicos del imperio son enviados al planeta donde se inició el trabajo de investigación. En cuanto el trabajo se haya completado, volverán a sus planetas y llevarán con ellos la nueva tecnología descubierta. De este modo, el conocimiento sobre nuevas tecnologías puede ser fácilmente divulgado a traves del imperio. Cada nivel reduce el tiempo de las investigaciones.", category:"facility", icon:"🔬", energyUse:5, baseCost:{"iron":200,"crystal":400,"deuterium":200}, growth:2 },
  "terraform": { key:"terraform", wikiId:33, name:"Terraformer", img:"assets/img/33.png", desc:"La pregunta sobre cómo disponer de más espacio para las estructuras en los planetas surgió durante el proceso de crecimiento de las infraestructuras de los mismos a traves de las galaxias. Los metodos de construcción e ingenería tradicional eran insuficientes debido a la enorme necesidad de espacio edificable. Un pequeño grupo de físicos de alta energía y nanotecnicos finalmente encontraron una solución: el Terraforming.", category:"facility", icon:"🌍", energyUse:5, fieldsPerLevel:7, baseCost:{"crystal":50000,"deuterium":100000}, growth:2, req:{"nanobots":1,"energy":12} },
  "embassy": { key:"embassy", wikiId:34, name:"Embajada", img:"assets/img/34.png", desc:"La embajada es útil para mantenerte en contacto político con los planetas de tus aliados. Ofrece la posibilidad de repostar a las flotas aliadas que esten estacionadas en la órbita ayudando a defender. Cada mejora del depósito de alianza permite proveer de 10.000 unidades adicionales de deuterio, por hora, a las flotas estacionadas en la órbita.", category:"facility", icon:"🏛", energyUse:5, baseCost:{"iron":20000,"crystal":40000}, growth:2 },
  "silo": { key:"silo", wikiId:44, name:"Silo", img:"assets/img/44.png", desc:"El silo es un lugar de almacenamiento y lanzamiento de misiles planetarios. Por cada nivel de tu silo, tienes espacio para 5 misiles interplanetarios o 10 misiles de intercepción. Es posible mezclar los tipos de misil; 1 interplanetario usa el espacio equivalente a 2 de intercepción.", category:"facility", icon:"🚀", energyUse:2, baseCost:{"iron":20000,"crystal":20000,"deuterium":1000}, growth:2, req:{"hangar":1} },
};

const MOON_BUILDINGS = {
  "lunar_base": { key:"lunar_base", wikiId:41, name:"Base Lunar", img:"assets/img/41.png", desc:"Dado que la luna no tiene atmósfera, se necesita una base lunar para generar espacio habitable. La base lunar no solo provee el oxígeno necesario, tambien la gravedad artificial, temperatura y protección necesarias. Cuanto más se mejore la base lunar, mayor es el área para construir estructuras. Cada nivel de la base lunar proporciona 3 campos lunares, hasta que la luna este totalmente llena.", icon:"🌕", energyUse:5, baseCost:{"iron":20000,"crystal":40000,"deuterium":20000}, growth:2 },
  "phalanx": { key:"phalanx", wikiId:42, name:"Sensor Phalanx", img:"assets/img/42.png", desc:"Una cadena de sensores de alta resolución se usa para escanear un enorme espectro de frecuencia. Las unidades de proceso paralelo masivo analizan entonces las señales recibidas para detectar incluso la más mínima anomalía en la frecuencia o fortalecimiento, para detectar maniobras de flotas en imperios distantes. Debido a la complejidad del sistema, cada escaneo necesita una cantidad moderada de deuterio para proporcionar la energía necesaria.", icon:"📡", energyUse:15, baseCost:{"iron":20000,"crystal":40000,"deuterium":20000}, growth:2, req:{"lunar_base":1} },
  "jump_gate": { key:"jump_gate", wikiId:43, name:"Salto Cuántico", img:"assets/img/43.png", desc:"El Salto cuántico es un sistema de transceptores gigante capaz de enviar incluso las flotas más grandes a otro Salto cuántico en cualquier lugar del universo sin perdida de tiempo. Este transmisor no necesita Deuterio, pero ha de pasar 1 hora entre dos saltos, de lo contrario se sobrecalentaría. Transportar recursos a traves del salto no es posible. Toda la acción requiere tecnología muy desarrollada.", icon:"🌀", energyUse:30, baseCost:{"iron":2000000,"crystal":4000000,"deuterium":2000000}, growth:2, req:{"lunar_base":1,"hyperspace":7} },
};

const RESEARCH = {
  "espionage": { key:"espionage", wikiId:106, name:"Espionaje", img:"assets/img/106.png", desc:"La tecnología de espionaje es un avance en la tecnología de sensores. Cuanto más avanzada está la tecnología más informarción puedes obtener sobre un planeta enemigo. Las diferencias entre tu nivel de espionaje y el nivel de espionaje de tu oponente es crucial para las sondas. Contra más nivel de espionaje tengas más información obtendrás de tus enemigos y menos lo harán ellos de ti. Además tendrás menos posibilidades que descubran tus sondas y tu tendrás más de descubrir las suyas.", icon:"🕵", maxLevel:255, baseCost:{"iron":200,"crystal":1000,"deuterium":200,"norio":100}, growth:2, req:{"lab":3} },
  "computer": { key:"computer", wikiId:108, name:"Computación", img:"assets/img/108.png", desc:"El desarrollo de tecnología computacional es indispensable para elaborar maquinas inteligentes cada vez mejores, el desarrollo de esta tecnología decide en gran parte a que nivel estará la tecnología de tu imperio frente a otros. Cuanto más elevado sea el nivel de tecnología de computación, más flotas podrás controlar simultaneamente. Cada nivel adicional de esta tecnologia, aumenta el numero de flotas en 1.", icon:"💻", maxLevel:255, baseCost:{"iron":100,"crystal":400,"deuterium":600}, growth:2, req:{"lab":1} },
  "military": { key:"military", wikiId:109, name:"Militar", img:"assets/img/109.png", desc:"El desarrollo de la tecnología militar es necesario para el desarrollo de armas cada vez mas potentes, las cuales serán de provecho en armamento para naves y estructura defensiva. Esta tecnología juega un papel importante en los tiempos de guerra. Este tipo de tecnología incrementa la eficiencia de tus sistemas de armamento. Cada mejora de la tecnología militar añade un 10% de potencia a la base de daño de cualquier arma disponible.", icon:"⚔", maxLevel:255, baseCost:{"iron":800,"crystal":200}, growth:2, req:{"lab":4} },
  "shield": { key:"shield", wikiId:110, name:"Defensa", img:"assets/img/110.png", desc:"Al mejorar la tecnología de defensas, mejoras las posibilidades del desarrollo de defensas planetarias cada vez más exactas y elaboradas, mejores escudos para naves y mejor resistencia en los ataques. Se usa para generar un escudo de partículas protectoras alrededor de tus estructuras. Cada nivel de esta tecnología aumenta el escudo efectivo en un 10% (basado en el nivel de una estructura dada).", icon:"🛡", maxLevel:255, baseCost:{"iron":200,"crystal":600}, growth:2, req:{"lab":6,"energy":3} },
  "armor": { key:"armor", wikiId:111, name:"Blindaje", img:"assets/img/111.png", desc:"Las aleaciones complicadas son responsables del aumento del blindaje de las naves. Para una aleación que se ha demostrado ser efectiva, la estructura molecular puede ser alterada para manipular el comportamiento en situación de combate y para incorporar los últimos descubrimientos tecnológicos. Las aleaciones altamente sofisticadas ayudan a incrementar el blindaje de una nave añadiendo el 10% de su fuerza en cada nivel a la fuerza base.", icon:"🪨", maxLevel:255, baseCost:{"iron":1000}, growth:2, req:{"lab":2} },
  "energy": { key:"energy", wikiId:113, name:"Energía", img:"assets/img/113.png", desc:"La tecnología de energía se ocupa del conocimiento y refinamiento de las fuentes de energía, soluciones de almacenamiento, y tecnologías que proporcionan la cosa más básica hoy en día. Entendiendo la tecnología de diferentes tipos de energía, muchas investigaciones nuevas y avanzadas pueden ser adaptadas. La tecnología de energía es de gran importancia para un laboratorio de investigación moderno.", icon:"⚡", maxLevel:255, baseCost:{"iron":100,"crystal":800,"deuterium":400,"norio":50}, growth:2, req:{"lab":1} },
  "hyperspace": { key:"hyperspace", wikiId:114, name:"Hiperespacio", img:"assets/img/114.png", desc:"Incorporando la cuarta y quinta dimensión en la tecnología de propulsión, se puede disponer de un nuevo tipo de motor; que es más eficiente y usa menos combustible que los convencionales.", icon:"🌌", maxLevel:255, baseCost:{"iron":100,"crystal":4000,"deuterium":2000}, growth:2, req:{"lab":7,"shield":5,"energy":5} },
  "combustion": { key:"combustion", wikiId:115, name:"Motores de Combustión", img:"assets/img/115.png", desc:"Ejecutar investigaciones en esta tecnología proporciona motores de combustión siempre más rapido, aunque cada nivel aumenta solamente la velocidad en un 10% de la velocidad base de una nave dada. Los motores de combustión pertenecen a los más antiguos en funcionamiento y se basan en la repulsión. Las partículas son aceleradas y abandonan el motor generando una fuerza de repuslión que mueve la nave en la dirección opuesta.", icon:"🔥", maxLevel:255, baseCost:{"iron":400,"crystal":100,"deuterium":600,"norio":200}, growth:2, req:{"lab":1,"energy":1} },
  "impulse": { key:"impulse", wikiId:117, name:"Motores de Impulso", img:"assets/img/117.png", desc:"El sistema del motor de impulso se basa en el principio de la repulsión de partículas. La materia repelida es basura generada por el reactor de fusión usado para proporcionar la energía necesaria para este tipo de motor de propulsión.", icon:"💫", maxLevel:255, baseCost:{"iron":2000,"crystal":4000,"deuterium":600,"norio":500}, growth:2, req:{"lab":2,"energy":1} },
  "hyperdrive": { key:"hyperdrive", wikiId:118, name:"Propulsores Hiperespaciales", img:"assets/img/118.png", desc:"Los motores de hiperespacio permiten entrar al mismo a traves de una ventana hiperespacial para reducir drásticamente el tiempo de viaje. El hiperespacio es un espacio alternativo con más de 3 dimensiones. A traves de la curvatura del espacio-tiempo en el entorno inmediato de las naves viajantes, el espacio se comprime hasta tal grado que las distancias más grandes pueden ser cubiertas en un corto período de tiempo.", icon:"🚀", maxLevel:255, baseCost:{"iron":10000,"crystal":20000,"deuterium":6000,"norio":5000}, growth:2, req:{"lab":7,"hyperspace":3} },
  "laser": { key:"laser", wikiId:120, name:"Láser", img:"assets/img/120.png", desc:"La Tecnología láser es un importante conocimiento; conduce a la luz monocromática firmemente enfocada sobre un objetivo. El daño puede ser ligero o moderado dependiendo de la potencia del rayo... El láser (amplificación de luz por emisión estimulada de radiación), es un rayo de fotones monocromático coherente con excelentes capacidades de enfoque.", icon:"🔴", maxLevel:255, baseCost:{"iron":200,"crystal":100}, growth:2, req:{"lab":1,"energy":2} },
  "ion": { key:"ion", wikiId:121, name:"Iónica", img:"assets/img/121.png", desc:"La tecnología iónica enfoca un rayo de iones acelerados en un objetivo, lo que puede provocar un gran daño debido a su naturaleza de electrones cargados de energía. Los rayos iónicos son superiores a los rayos láser, pero requieren un mayor coste de investigación.", icon:"🔵", maxLevel:255, baseCost:{"iron":1000,"crystal":300,"deuterium":100}, growth:2, req:{"lab":4,"energy":4,"laser":5} },
  "plasma": { key:"plasma", wikiId:122, name:"Plasma", img:"assets/img/122.png", desc:"Las armas de plasma son incluso más peligrosas que cualquier otro sistema de armamento conocido, debido a la naturaleza agresiva del plasma. Es uno de los cuatro estados de la materia (sólido, líquido, gas, plasma), y consiste en un numero igual de partículas de gas cargadas positiva y negativamente.", icon:"🟣", maxLevel:255, baseCost:{"iron":2000,"crystal":4000,"deuterium":1000}, growth:2, req:{"lab":5,"energy":8,"laser":10,"ion":5} },
  "network": { key:"network", wikiId:123, name:"Redes Intergalácticas", img:"assets/img/123.png", desc:"Los científicos de tus planetas pueden comunicarse entre ellos a traves de esta red. Con cada nivel investigado, uno de tus laboratorios de investigación del nivel más alto, será enlazado a la red. Sus niveles se añadirán cuando la red se establezca.", icon:"🌐", maxLevel:255, baseCost:{"iron":240000,"crystal":400000,"deuterium":160000}, growth:2, req:{"lab":10,"computer":8,"hyperspace":8} },
  "expedition": { key:"expedition", wikiId:124, name:"Expedición", img:"assets/img/124.png", desc:"La Expedición incluye diversas tecnologías de exploración y permite dotar a las naves espaciales de diferentes tamaños con un módulo de investigación. Estos incluyen una base de datos y un laboratorio móvil completamente equipado.", icon:"🔭", maxLevel:255, baseCost:{"iron":4000,"crystal":8000,"deuterium":4000}, growth:2, req:{"lab":3,"espionage":3,"impulse":3} },
  "metal_prod": { key:"metal_prod", wikiId:131, name:"Producción de Metales", img:"assets/img/131.png", desc:"Se sabe que la materia prima algún día se acabará, esta tecnología desarrolla mejores formas de extracción de metales y a su vez mejora el procesamiento de los metales. Aumenta la producción de la mina de niobio en 2%", icon:"⛏", maxLevel:255, baseCost:{"iron":750,"crystal":500,"deuterium":250,"norio":300}, growth:2, req:{"lab":8,"energy":5} },
  "crystal_prod": { key:"crystal_prod", wikiId:132, name:"Producción de Cristales", img:"assets/img/132.png", desc:"Se sabe que la materia prima algún día se acabará, esta tecnología desarrolla mejores formas de extracción de cristales y a su vez mejora el procesamiento de los cristales. Aumenta la producción de la mina de germanio en 2%", icon:"💎", maxLevel:255, baseCost:{"iron":1000,"crystal":750,"deuterium":500,"norio":600}, growth:2, req:{"lab":8,"energy":5} },
  "hydrogen_prod": { key:"hydrogen_prod", wikiId:133, name:"Producción de Hidrógenos", img:"assets/img/133.png", desc:"Solamente el 0.015% de las aguas de tu planeta contiene Deuterio, con el desarrollo de esta tecnología incrementas el aprovechamiento de esta materia prima. Aumenta la producción del sintetizador de deuterio en 2%", icon:"⚗", maxLevel:255, baseCost:{"iron":1250,"crystal":1000,"deuterium":750}, growth:2, req:{"lab":8,"energy":5} },
  "matter": { key:"matter", wikiId:134, name:"Manipulación de la Materia", img:"assets/img/134.png", desc:"La materia oscura es un recurso demasiado caro, y aquel que lo posea en grandes cantidades será millonario. Pero su conservación necesita de tecnología de punta, con esta tecnología desarrollarás métodos de extracción de materia oscura en la luna y mejorarás los métodos ya existentes para su mantenimiento y almacenamiento.", icon:"🌑", maxLevel:5, baseCost:{"iron":100,"crystal":50000,"deuterium":40000}, growth:2, req:{"lab":13,"energy":9} },
  "semicrystal_prod": { key:"semicrystal_prod", wikiId:135, name:"Producción de Semi Cristales", img:"assets/img/135.png", desc:"Es dificil llegar cerca del núcleo del planeta y luego conservar el Norio recolectado hasta la superficie, el Norio se extrae desde las profundidades en estado líquido y cuando llega a la superficie se vuelve sólido. Gran parte de este se pierde en éste proceso, con el desarrollo de esta tecnología se evita en lo posible esas perdidas. Aumenta la producción de la mina de norio en 2%", icon:"⬢", maxLevel:255, baseCost:{"iron":1000,"crystal":850,"deuterium":610}, growth:2, req:{"lab":8,"energy":5} },
  "graviton": { key:"graviton", wikiId:199, name:"Tecnología de Gravitón", img:"assets/img/199.png", desc:"Un gravitón es una partícula elemental responsable de los efectos de la gravedad. Es su propia antipartícula, tiene masa cero y carece de carga, tambien posee un giro de 2. A traves del disparo de partículas concentradas de gravitón se genera un campo gravitacional artificial con suficiente potencia y poder de atracción para destruir no solo naves, sino lunas enteras.", icon:"🕳", maxLevel:255, baseCost:{"energy":300000}, growth:3, req:{"lab":12} },
  "colonization": { key:"colonization", wikiId:null, name:"Colonización", img:"assets/img/colonization.svg", icon:"🚀", desc:"Permite colonizar planetas deshabitados y aumenta el máximo de planetas en +1 por nivel.", baseCost:{"iron":4000,"crystal":8000,"deuterium":4000}, growth:2, req:{"lab":3,"impulse":1}, maxLevel:255 },
};

const SHIPS = {
  "carguero_pequeño": { key:"carguero_pequeño", wikiId:202, name:"Fragatas Pequeñas", img:"assets/img/202.png", desc:"Las fragatas pequeñas son ágiles naves con un tamaño aproximado para 5 personas y con almacenes lo suficientemente grande como para transportar recursos de un planeta a otro.", icon:"📦", category:"transport", time:20, attack:5, shield:10, armor:800, speed:5000, speedImproved:10000, cargo:5000, fuel:10, fuelImproved:20, motorText:"Combustión / Impulso 5+", engine:"combustion", cost:{"iron":4000,"crystal":4000}, req:{"hangar":2,"combustion":2}, rf:{"satelite_solar":5,"sonda_espionaje":5} },
  "carguero_grande": { key:"carguero_grande", wikiId:203, name:"Fragatas Medianas", img:"assets/img/203.png", desc:"Las frafatas medianas son una version mejorada de las pequeñas, tienen un tamaño aproximado para 10 personas y almacenes mucho más grandes y aprovechables, su sistema de propulsión está mejorado para los viajes más largos.", icon:"📦", category:"transport", time:45, attack:5, shield:25, armor:1600, speed:7500, speedImproved:undefined, cargo:25000, fuel:50, fuelImproved:undefined, motorText:"Combustión", engine:"combustion", cost:{"iron":8000,"crystal":8000}, req:{"hangar":4,"combustion":6}, rf:{"satelite_solar":5,"sonda_espionaje":5} },
  "cazador_ligero": { key:"cazador_ligero", wikiId:204, name:"Cazadores Ligeros", img:"assets/img/204.png", desc:"El cazador ligero es una nave maniobrable que puedes encontrar en casi cualquier planeta. El coste no es particularmente alto, pero asimismo el escudo y la capacidad de carga son muy bajas. Tienen un tamaño aproximado para 2 personas, un piloto y el co-piloto, son naves de asalto pequeñas cargadas de armas para dañar naves de poco escudo.", icon:"🛩", category:"military", time:15, attack:50, shield:10, armor:700, speed:12500, speedImproved:undefined, cargo:50, fuel:20, fuelImproved:undefined, motorText:"Combustión", engine:"combustion", cost:{"iron":5000,"crystal":2000}, req:{"hangar":1,"combustion":1}, rf:{"satelite_solar":5,"sonda_espionaje":5,"carguero_pequeño":2} },
  "cazador_pesado": { key:"cazador_pesado", wikiId:205, name:"Cazadores Pesados", img:"assets/img/205.png", desc:"Durante el progreso del cazador ligero, los investigadores llegaron al punto en el que la tecnología convencional alcanzaba su límite. Para proporcionar más agilidad al nuevo cazador, se uso en primer momento un potente motor de impulso. El cazador pesado es la evolución lógica del ligero, ofrece escudos reforzados y una mayor potencia de ataque, su sistema de propulsión también mejora pero su tamaño se mantiene.", icon:"✈", category:"military", time:25, attack:150, shield:25, armor:1400, speed:10000, speedImproved:15000, cargo:100, fuel:75, fuelImproved:undefined, motorText:"Impulso", engine:"impulse", cost:{"iron":8000,"crystal":6000}, req:{"hangar":3,"armor":2,"impulse":2}, rf:{"satelite_solar":5,"sonda_espionaje":5,"carguero_pequeño":4,"carguero_grande":1} },
  "crucero": { key:"crucero", wikiId:206, name:"Cruceros Ligeros", img:"assets/img/206.png", desc:"Los cruceros de combate tienen un escudo casi tres veces más fuerte que el de los cazadores pesados y más del doble de potencia de ataque. El crucero ligero es una nave de buen blindaje, muy rápida y bien armada capaz de detener en caso de guerra el tráfico mercante enemigo, con lásers pesados y cañones iónicos emergiendo en los campos de batalla, los cazadores estaban cada vez más y más obsoletos. A pesar de muchas modificaciones en el sistema de armamento y escudos, no se lograba aumentar lo suficiente para soportar ante los nuevos sistemas de defensa. Este es el motivo por el que se eligió desarrollar un nuevo tipo de nave que poseyera más blindaje y armás más potentes. Así nació el crucero.", icon:"🚀", category:"military", time:60, attack:400, shield:50, armor:3300, speed:15000, speedImproved:undefined, cargo:800, fuel:300, fuelImproved:undefined, motorText:"Impulso", engine:"impulse", cost:{"iron":20000,"crystal":7000,"deuterium":3000,"norio":6000}, req:{"hangar":5,"impulse":4,"ion":2}, rf:{"rocket":10,"cazador_ligero":6,"satelite_solar":5,"sonda_espionaje":5} },
  "nave_batalla": { key:"nave_batalla", wikiId:207, name:"Cruceros Pesados", img:"assets/img/207.png", desc:"El crucero pesado posee un armamento superior al de todos los construidos hasta ahora, sin sacrificar su protección, y además, con su planta propulsora alcanza una velocidad que no tiene ningun otro crucero existente.", icon:"⚔", category:"military", time:120, attack:1000, shield:200, armor:8800, speed:10000, speedImproved:undefined, cargo:1500, fuel:250, fuelImproved:undefined, motorText:"Hiperespacio", engine:"hyperspace", cost:{"iron":55000,"crystal":23000,"deuterium":5000,"norio":10000}, req:{"hangar":7,"hyperdrive":4}, rf:{"satelite_solar":5,"sonda_espionaje":5,"cazador_pesado":2} },
  "colonizador": { key:"colonizador", wikiId:208, name:"Colonizadores", img:"assets/img/208.png", desc:"El colonizador es una nave especialmente bien preparada para su propósito: permitir a un imperio expandirse y poblar nuevos mundos. En una maniobra muy inteligente, la estructura de las naves se usa como base para los primeros recursos que permiten crear las nuevas estructuras planetarias.", icon:"🌍", category:"special", time:180, attack:50, shield:100, armor:5000, speed:2500, speedImproved:undefined, cargo:7500, fuel:1000, fuelImproved:undefined, motorText:"Impulso", engine:"impulse", cost:{"iron":20000,"crystal":30000,"deuterium":15000}, req:{"hangar":4,"impulse":3}, rf:{"satelite_solar":5,"sonda_espionaje":5} },
  "reciclador": { key:"reciclador", wikiId:209, name:"Recicladores", img:"assets/img/209.png", desc:"Los combates espaciales parecen estar aumentando constantemente y en una simple batalla, pueden destruirse miles de naves, con los consiguientes escombros que se perderán para siempre. Las naves estándar de carga no tienen los medios para recolectar recursos útiles, ni siquiera para acercarse a ellos.", icon:"♻", category:"special", time:60, attack:1, shield:10, armor:3000, speed:2000, speedImproved:undefined, cargo:20000, fuel:300, fuelImproved:undefined, motorText:"Combustión", engine:"combustion", cost:{"iron":20000,"crystal":8000,"deuterium":3000,"norio":2000}, req:{"hangar":4,"combustion":6}, rf:{"satelite_solar":5,"sonda_espionaje":5} },
  "sonda_espionaje": { key:"sonda_espionaje", wikiId:210, name:"Sondas de Espionaje", img:"assets/img/210.png", desc:"Las sondas de espionaje son pequeños droides no tripulados con un sistema de propulsión excepcionalmente rápido usado para espiar en planetas extranjeros. Con su avanzado sistema de comunicación, estas sondas pueden enviar de vuelta, a gran distancia, información inteligente.", icon:"🛰", category:"special", time:20, attack:0.001, shield:0.001, armor:210, speed:1000000, speedImproved:undefined, cargo:10, fuel:1, fuelImproved:undefined, motorText:"Combustión", engine:"combustion", cost:{"iron":100,"crystal":2000}, req:{"hangar":3,"espionage":2,"combustion":3} },
  "bombardero": { key:"bombardero", wikiId:211, name:"Bombarderos", img:"assets/img/211.png", desc:"El Bombardero es una nave de propósito especial, desarrollado para atravesar las defensas planetarias más pesadas. Gracias a un sistema de ataque guiado por láser, las bombas de plasma pueden ser lanzadas con gran precisión sobre el objetivo, causando una inmensa devastación en los sistemas de defensa planetaria.", icon:"💣", category:"military", time:200, attack:1000, shield:500, armor:12500, speed:4000, speedImproved:5000, cargo:500, fuel:1000, fuelImproved:undefined, motorText:"Impulso / Hiperespacio 8+", engine:"impulse", cost:{"iron":60000,"crystal":35000,"deuterium":25000,"norio":30000}, req:{"hangar":8,"impulse":6,"plasma":5}, rf:{"rocket":20,"ll":20,"ion":10,"hl":10,"satelite_solar":5,"sonda_espionaje":5} },
  "satelite_solar": { key:"satelite_solar", wikiId:212, name:"Satélites Solares", img:"assets/img/212.png", desc:"Los satelites solares son simples satelites en órbita equipados con celulas fotovoltaicas y transmisores para llevar la energía al planeta. Se transmite por este medio a la tierra usando un rayo láser especial. La eficiencia de estas plataformas está relacionada con la cantidad de luz solar, haciendolos más o menos eficientes dependiendo de la distancia de los planetas respecto al sol.", icon:"🛰", category:"special", time:20, attack:0.001, shield:0.001, armor:410, speed:0, speedImproved:undefined, cargo:0, fuel:0, fuelImproved:undefined, motorText:"Sin motor", engine:"none", cost:{"iron":100,"crystal":3000,"deuterium":500,"norio":1000}, req:{"hangar":1} },
  "destructor": { key:"destructor", wikiId:213, name:"Destructores", img:"assets/img/213.png", desc:"El destructor es una nave insignia pesada, posee un potencial de ataque sin precedentes, una buena capacidad y escudos lo suficientemente fuertes para llevar el frente de una batalla. Su sistemas de armamento multi-phalanx consisten en cañones gauss, de plasma e iónicos armados en torretas de respuesta rápida, lo que permite eliminar a los cazadores operativos con una probabilidad del 99%.", icon:"💥", category:"military", time:240, attack:2000, shield:500, armor:18000, speed:5000, speedImproved:undefined, cargo:2000, fuel:1000, fuelImproved:undefined, motorText:"Hiperespacio", engine:"hyperspace", cost:{"iron":80000,"crystal":60000,"deuterium":25000,"norio":40000}, req:{"hangar":9,"hyperspace":5,"hyperdrive":6}, rf:{"ll":10,"satelite_solar":5,"sonda_espionaje":5,"acorazado":2} },
  "estrella_muerte": { key:"estrella_muerte", wikiId:214, name:"Estrellas de la Muerte", img:"assets/img/214.png", desc:"Las estrellas de la muerte estan equipadas con grandes cantidades de cañónes gauss, capaces de destruir cualquier cosa con un sólo disparo, sean destructores o lunas. Para proveer la energía necesaria a este arma, se utilizan grandes áreas de las estrellas de la muerte para generadores de energía. El tamaño de la nave tambien limita su velocidad de viaje, que es realmente baja. Las estrellas de la muerte son naves capitales por su gran tamaño, son naves de fuego lento, es decir necesitan tomar un tiempo para atacar, por lo tanto estas deben estar acompañadas de al menos 10 cruceros y 5 naves insignia cada una para enviarlas a alguna misión.", icon:"☠", category:"military", time:3600, attack:200000, shield:50000, armor:2600000, speed:200, speedImproved:undefined, cargo:1000000, fuel:1, fuelImproved:undefined, motorText:"Hiperespacio", engine:"hyperspace", cost:{"iron":10000000,"crystal":7000000,"deuterium":2000000,"norio":9000000}, req:{"hangar":12,"hyperspace":6,"hyperdrive":7,"graviton":1}, rf:{"satelite_solar":1250,"sonda_espionaje":1250,"colonizador":250,"carguero_grande":250,"carguero_pequeño":250,"reciclador":250,"cazador_ligero":200,"rocket":200,"ll":200,"ion":100,"cazador_pesado":100,"hl":100,"gauss":50,"crucero":33,"nave_batalla":30,"bombardero":25,"acorazado":15,"destructor":5} },
  "acorazado": { key:"acorazado", wikiId:215, name:"Acorazados", img:"assets/img/215.png", desc:"Estas nave, son toda una filigrana tecnológica, son increíblemente eficaz a la hora de destruir flotas atacantes. Con sus cañones láser altamente desarrollados, ocupan una posición de privilegio en las batallas a gran escala, donde puede tumbar a varias naves con bastante facilidad. Dado su diseño pequeño y su enorme armamento, la capacidad de carga es reducida, pero esto se ve equilibrado gracias al bajo consumo de su propulsor hiperespacial.", icon:"🛸", category:"military", time:180, attack:700, shield:8000, armor:5500, speed:10000, speedImproved:undefined, cargo:750, fuel:250, fuelImproved:undefined, motorText:"Hiperespacio", engine:"hyperspace", cost:{"iron":40000,"crystal":15000,"deuterium":10000}, req:{"hangar":8,"hyperspace":5,"hyperdrive":5,"laser":12}, rf:{"nave_batalla":10,"satelite_solar":5,"sonda_espionaje":5,"cazador_pesado":4,"crucero":4,"carguero_grande":3,"carguero_pequeño":3} },
  "nova": { key:"nova", wikiId:216, name:"Novas", img:"assets/img/216.png", desc:"La nova es una nave capital de guerra, tiene escudos increiblemente fuertes por lo tanto es muy dura de derribar, para que esta nave pueda ser movida necesita estar acompañada de al menos 10 cruceros y 5 naves insignia para enviarla a alguna misión.", icon:"🌟", category:"military", time:1800, attack:150000, shield:70000, armor:1000000, speed:900, speedImproved:undefined, cargo:15000000, fuel:250, fuelImproved:undefined, motorText:"Hiperespacio", engine:"hyperspace", cost:{"iron":8000000,"crystal":2000000,"deuterium":1500000}, req:{"hangar":15,"espionage":12,"military":14,"shield":14,"armor":15,"hyperspace":10,"laser":20,"graviton":3}, rf:{"satelite_solar":1250,"sonda_espionaje":1250,"rocket":400,"colonizador":250,"carguero_grande":250,"carguero_pequeño":250,"reciclador":250,"cazador_ligero":200,"ll":200,"ion":100,"cazador_pesado":100,"hl":100,"gauss":50,"crucero":33,"nave_batalla":30,"bombardero":25,"acorazado":15,"destructor":5,"estrella_muerte":1} },
  "fragata_grande": { key:"fragata_grande", wikiId:217, name:"Fragatas Grandes", img:"assets/img/217.png", desc:"Es la fragata más grande de todas, posee un gran sistema de producción y su tamaño es realmente grande, el 90% de su estructura está ocupada por enormes almacenes para contener recursos, es una nave necesaria para los imperios mineros extremadamente grandes.", icon:"🚢", category:"transport", time:300, attack:50, shield:120, armor:9500, speed:6000, speedImproved:undefined, cargo:400000000, fuel:90, fuelImproved:undefined, motorText:"Hiperespacio", engine:"hyperspace", cost:{"iron":35000,"crystal":20000,"deuterium":1500,"norio":40000}, req:{"hangar":14,"hyperspace":10,"impulse":15}, rf:{"satelite_solar":5,"sonda_espionaje":5} },
  "nodra": { key:"nodra", wikiId:218, name:"Nodras", img:"assets/img/218.png", desc:"Es una nave capital de destrucción masiva, un ataque de esta nave significa la victoria, solo los imperios mas poderosos del universo son los que poseen la tecnología de punta para crear dicha nave, necesita estar acompañada de al menos 10 cruceros y 5 naves insignia para enviarla a alguna misión.", icon:"💀", category:"military", time:3600, attack:35000000, shield:2000000, armor:52500000, speed:10, speedImproved:undefined, cargo:50000000, fuel:10000, fuelImproved:undefined, motorText:"Hiperespacio", engine:"hyperspace", cost:{"iron":275000000,"crystal":130000000,"deuterium":60000000,"norio":120000000}, req:{"hangar":18,"military":20,"shield":20,"armor":20,"hyperspace":15,"hyperdrive":20,"laser":25,"graviton":8}, rf:{"satelite_solar":1250,"sonda_espionaje":1250,"rocket":400,"colonizador":250,"carguero_grande":250,"carguero_pequeño":250,"reciclador":250,"cazador_ligero":200,"ll":200,"ion":100,"cazador_pesado":100,"hl":100,"gauss":50,"crucero":33,"nave_batalla":30,"bombardero":25,"acorazado":15,"destructor":5} },
  "reciclador_grande": { key:"reciclador_grande", wikiId:219, name:"Recicladores Grandes", img:"assets/img/219.png", desc:"Lo mismo sucedió con los recicladores, a medida que pasaban los años las batallas en todo el universo eran cada vez mas grandes, y los recicladores se quedaban chicos como para recoltectar todos los escombros que quedaban en órbita, los ingenieros construyeron una version mucho más grande y veloz.", icon:"♻", category:"special", time:240, attack:1, shield:1000, armor:190000, speed:7500, speedImproved:undefined, cargo:200000000, fuel:300, fuelImproved:undefined, motorText:"Hiperespacio", engine:"hyperspace", cost:{"iron":1000000,"crystal":600000,"deuterium":200000,"norio":300000}, req:{"hangar":15,"hyperdrive":8}, rf:{"satelite_solar":5,"sonda_espionaje":5} },
  "recolector_mo": { key:"recolector_mo", wikiId:220, name:"Recolectores de Materia Oscura", img:"assets/img/220.png", desc:"Despues de muchos largos años de investigación porfin consiguieron dotar una nave con la tecnología necesaria para recolectar materia oscura de la luna. Son pequeñas y lentas y no tienen ni buen escudo ni poder de ataque, son naves civiles que están hechas para recolectar materia oscura.", icon:"🌑", category:"special", time:120, attack:5, shield:25, armor:260, speed:100, speedImproved:undefined, cargo:6000000, fuel:100000, fuelImproved:undefined, motorText:"Hiperespacio", engine:"hyperspace", cost:{"iron":100,"crystal":2500,"deuterium":800}, req:{"hangar":9,"hyperspace":5,"hyperdrive":6,"matter":5}, rf:{"satelite_solar":5,"sonda_espionaje":5} },
};

const DEFENSES = {
  "rocket": { key:"rocket", wikiId:401, name:"Lanzamisiles", img:"assets/img/401.png", desc:"El lanzamisiles es un sistema de defensa sencillo, pero barato. Puede ser muy efectivo si se construye en grandes números, no necesita tecnología alguna puesto que es una sencilla arma balística.", icon:"🚀", time:10, attack:80, shield:20, armor:200, cost:{"iron":2000}, req:{"hangar":1} },
  "ll": { key:"ll", wikiId:402, name:"Láseres Pequeños", img:"assets/img/402.png", desc:"Para mantener el ritmo con el aumento notable de la velocidad de desarrollo en terminos de tecnología especial, los científicos tuvieron que llegar a un nuevo sistema de defensa, capaz de aguantar contra naves y flotas más fuertes y mejor equipadas. De este modo, rápidamente nació el láser pequeño, que era capaz de disparar un rayo láser altamente concentrado contra el objetivo y provocar un daño mucho más elevado que el impacto de los mísiles balísticos.", icon:"🔫", time:12, attack:100, shield:25, armor:200, cost:{"iron":1500,"crystal":500}, req:{"hangar":2,"energy":1,"laser":3} },
  "hl": { key:"hl", wikiId:403, name:"Láseres Grandes", img:"assets/img/403.png", desc:"El láser grande es la evolución lógica del pequeño, en este, la integridad estructural ha sido aumentada y se han adoptado nuevos materiales. De esta manera el blindaje podía ser mejorado, con la nueva energía y sistemas de ordenadores a bordo, se libera mucha más potencia sobre un objetivo que usando un láser pequeño.", icon:"🔴", time:25, attack:250, shield:100, armor:800, cost:{"iron":6000,"crystal":2000}, req:{"hangar":4,"energy":3,"laser":6} },
  "gauss": { key:"gauss", wikiId:404, name:"Cañón Gauss", img:"assets/img/404.png", desc:"Un Cañón Gauss actualmente no es nada más que un acelerador de partículas masivo de gran tamaño, donde los proyectiles con un peso de varias toneladas son acelerados usando enormes bobinas electromagneticas. La velocidad de salida de estas enormes partículas es tan grande que las partículas de polvo en el aire circundante se queman y la repulsión del disparo sacude la tierra.", icon:"🧲", time:90, attack:1100, shield:200, armor:3800, cost:{"iron":20000,"crystal":15000,"deuterium":2000,"norio":3000}, req:{"hangar":6,"military":3,"shield":1,"energy":6} },
  "ion": { key:"ion", wikiId:405, name:"Cañones Iónicos", img:"assets/img/405.png", desc:"En el siglo 21 había una tecnología, denominada EMP, relacionada con los impulsos electromagneticos. Tal impulso de energía es peligroso principalmente para los sistemas que usan energía electrica o son sensibles a el. En aquellos días, estas armas eran transportadas en bombas o misiles, pero con el desarrollo continuado del area del EMP es actualmente posible montar estas unidades en cañones sencillos. El cañón iónico, es de lejos, el mejor equipado con estas armas.", icon:"🔵", time:60, attack:150, shield:500, armor:1000, cost:{"iron":2000,"crystal":6000,"deuterium":1000,"norio":2000}, req:{"hangar":4,"ion":4} },
  "plasma": { key:"plasma", wikiId:406, name:"Cañones de Plasma", img:"assets/img/406.png", desc:"La tecnología láser había sido llevada casi a la perfección, la tecnología iónica parecía haber alcanzado su tope, y en general, no había una visión sobre como llegar a conseguir mejorar los sistemas de armamento existentes. Pero esto cambió cuando nació la idea de unir estas dos tecnologías, mientras que el láser se utiliza para calentar las partículas de deuterio varios millones de grados, la tecnología iónica, entonces, carga esas partículas sobrecalentadas electricamente, el conocimiento de la electromagnetica era imprescindible para contener este peligroso plasma.", icon:"🟣", time:120, attack:3000, shield:300, armor:12000, cost:{"iron":50000,"crystal":50000,"deuterium":30000,"norio":20000}, req:{"hangar":8,"plasma":7} },
  "sdome": { key:"sdome", wikiId:407, name:"Cúpula Pequeña de Protección", img:"assets/img/407.png", desc:"Mucho antes de que los generadores de escudos fueran integrados y portátiles, había grandes y viejos generadores en la superficie de los planetas. Estos eran capaces de crear un enorme escudo alrdedor de la superficie del planeta, capaz de absorber grandes cantidades de energía cuando eran atacados.", icon:"🛡", time:60, max:1, attack:1, shield:2000, armor:2000, cost:{"iron":10000,"crystal":10000}, req:{"hangar":1,"shield":2} },
  "ldome": { key:"ldome", wikiId:408, name:"Cúpula Grande de Protección", img:"assets/img/408.png", desc:"Esta es una versión avanzada de la cúpula de protección, y su característica principal es el aumento de su capacidad para absorber energia. Está basado en el mismo conocimiento tecnológico que la cúpula pequeña. Pero, los generadores son menos ruidosos al estar en funcionamiento.", icon:"🛡", time:180, max:1, attack:1, shield:10000, armor:10000, cost:{"iron":50000,"crystal":50000}, req:{"hangar":6,"shield":6} },
  "odome": { key:"odome", wikiId:409, name:"Cúpula Externa de Protección", img:"assets/img/409.png", desc:"Es una barrera que cubre todo el planeta y generalmente activa sus escudos cuando hay un ataque, sus escudos intentan protejer en lo posible las defensas planetarias.", icon:"🛡", time:600, max:1, attack:1, shield:1000000, armor:1500000, cost:{"iron":10000000,"crystal":5000000,"deuterium":2500000}, req:{"hangar":8,"shield":8} },
  "graviton": { key:"graviton", wikiId:410, name:"Cañón de Gravitón", img:"assets/img/410.png", desc:"Despues de años de investigación en la fuerza de la gravedad, los investigadores fueron capaces de desarrollar un cañón Graviation que generan pequeño campo Gravition concentrado que puede ser disparar al enemigo.", icon:"🕳", time:1200, attack:500000, shield:80000, armor:3000000, cost:{"iron":15000000,"crystal":15000000}, req:{"hangar":18,"military":20,"graviton":7} },
  "orbital": { key:"orbital", wikiId:411, name:"Plataforma de Defensa Orbital", img:"assets/img/411.png", desc:"Esta plataforma de proporciones gigantescas, es la más grande del universo jamás haya visto. Es una plataforma de defensa inmuebles. No tiene mando directo y se realiza por gravedad en una órbita estable del planeta. El inicio de este proceso requiere de grandes misas de la energía. Los investigadores están trabajando en maneras de construir los buques en esta plataforma con el fin de utilizarlos como un cinturón defensivo exterior, lo que permite una defensa más planetaria. Debido a la enorme escala, es posible tener sólo uno de estos monstruos.", icon:"🛰", time:3600, max:1, attack:400000000, shield:2000000000, armor:780000000, cost:{"iron":5000000000,"crystal":2000000000,"deuterium":500000000,"norio":800000000,"matter":10000}, req:{"hangar":20,"computer":15,"shield":22,"armor":25,"energy":20,"plasma":20,"graviton":10} },
  "interceptor": { key:"interceptor", wikiId:502, name:"Misil de Intercepción", img:"assets/img/502.png", desc:"Los misiles de intercepción destruyen los misiles interplanetarios. Cada misíl de intercepción destruye un misíl interplanetario.", icon:"🚀", time:20, missile:true, space:1, attack:1, shield:1, armor:810, cost:{"iron":8000,"crystal":100,"deuterium":2000}, req:{"hangar":1,"silo":2} },
  "ipm": { key:"ipm", wikiId:503, name:"Misil Interplanetario", img:"assets/img/503.png", desc:"Los misiles interplanetarios destruyen los sistemas de defensa del enemigo. Los sistemas de defensa destruidos por los misiles interplanetarios no serán reparados.", icon:"🚀", time:40, missile:true, space:2, attack:12000, shield:1, armor:1500, cost:{"iron":12500,"crystal":2500,"deuterium":10000}, req:{"hangar":1,"silo":4,"impulse":1} },
};


function blankBuildings(overrides = {}) {
  const o = {};
  for (const k in BUILDINGS) o[k] = 0;
  return Object.assign(o, overrides);
}
function blankResearch(overrides = {}) {
  const o = {};
  for (const k in RESEARCH) o[k] = 0;
  return Object.assign(o, overrides);
}
function blankMoonBuildings(overrides = {}) {
  const o = {};
  for (const k in MOON_BUILDINGS) o[k] = 0;
  return Object.assign(o, overrides);
}

function getPlayerRace() {
  const key = state && state.profile && state.profile.race;
  return RACES[key] || RACES.terran;
}
function raceAvatarHtml(profile) {
  const race = profile && RACES[profile.race];
  if (race) return `<img class="race-avatar-img" src="${race.img}" alt="Raza ${race.name}" loading="lazy">`;
  return escapeHtml((profile && profile.avatar) || '🚀');
}

function getMoonEconomy(moon, planet) {
  const planetEco = planet ? getPlanetEconomy(planet) : { energyProduced: 0 };
  const energyFromPlanet = Math.floor(planetEco.energyProduced * 0.5);
  let energyConsumed = 0;
  for (const k in MOON_BUILDINGS) {
    energyConsumed += (moon.buildings[k] || 0) * (MOON_BUILDINGS[k].energyUse || 0);
  }
  let efficiency = 1;
  if (energyConsumed > 0 && energyConsumed > energyFromPlanet) efficiency = energyFromPlanet / energyConsumed;
  return {
    energyProduced: energyFromPlanet,
    energyConsumed,
    energyBalance: energyFromPlanet - energyConsumed,
    efficiency,
    prod: { iron: 0, crystal: 0, deuterium: 0, norio: 0 }
  };
}

const RACES = {
  terran: {
    key: 'terran', name: 'Terran', subtitle: 'Dominio humano', emoji: '🛡️',
    img: 'assets/img/race_terran.svg', accent: '#4f9dff',
    trait: '−10 % tiempo de construcción',
    desc: 'Ingeniería robusta y logística implacable: reduce un 10 % el tiempo de construcción.'
  },
  protoss: {
    key: 'protoss', name: 'Protoss', subtitle: 'Legado estelar', emoji: '🔷',
    img: 'assets/img/race_protoss.svg', accent: '#f4c542',
    trait: '+10 % producción de energía',
    desc: 'Tecnología psiónica y energía cristalina: aumenta un 10 % la producción de energía.'
  },
  zerg: {
    key: 'zerg', name: 'Zerg', subtitle: 'Enjambre voraz', emoji: '🧬',
    img: 'assets/img/race_zerg.svg', accent: '#b25cff',
    trait: '+10 % producción de recursos',
    desc: 'Adaptación biológica y expansión rápida: aumenta un 10 % la producción de recursos.'
  }
};
const ALLIANCE_RANKS = ['founder','leader','general','officer','member'];
const ALLIANCE_RANK_NAMES = { founder:'Fundador', leader:'Líder', general:'General', officer:'Oficial', member:'Miembro' };

let state = null;
let db = null;
let ui = { currentView: 'overview', galaxySel: 1, systemSel: 1, selectedShips: {}, rankingTab: 'general', msgTab: 'inbox', activeMoonCoord: null, pendingDebrisCoord: null };
let tickTimer = null;
let selectedRace = null;
let alertsTickTimer = null;
// Las lunas pendientes de nombrar se guardan en state.pendingMoons (persistente)

/* ============================================================
   INDEXEDDB
   ============================================================ */
const DB_NAME = 'galactic_empire_conquest';
const DB_VERSION = 1;
const STORE_PROFILES = 'profiles';
const LS_KEY = 'gec_profiles_fallback';

function openDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) { reject(new Error('IndexedDB no disponible')); return; }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains(STORE_PROFILES)) d.createObjectStore(STORE_PROFILES, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function dbGetAllProfiles() {
  if (!db) return lsGetProfiles();
  return new Promise(resolve => {
    try {
      const tx = db.transaction(STORE_PROFILES, 'readonly');
      const req = tx.objectStore(STORE_PROFILES).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve(lsGetProfiles());
    } catch { resolve(lsGetProfiles()); }
  });
}
async function dbSaveProfile(profile) {
  const list = lsGetProfiles();
  const idx = list.findIndex(p => p.id === profile.id);
  if (idx >= 0) list[idx] = profile; else list.push(profile);
  try { localStorage.setItem(LS_KEY, JSON.stringify(list)); } catch {}
  if (!db) return;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(STORE_PROFILES, 'readwrite');
      tx.objectStore(STORE_PROFILES).put(profile);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch { resolve(false); }
  });
}
async function dbDeleteProfile(id) {
  const list = lsGetProfiles().filter(p => p.id !== id);
  try { localStorage.setItem(LS_KEY, JSON.stringify(list)); } catch {}
  if (!db) return true;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(STORE_PROFILES, 'readwrite');
      tx.objectStore(STORE_PROFILES).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch { resolve(false); }
  });
}
function lsGetProfiles() {
  try { const raw = localStorage.getItem(LS_KEY); return raw ? JSON.parse(raw) : []; }
  catch { return []; }
}

/* ============================================================
   UNIVERSO DETERMINISTA + IA
   ============================================================ */
function generateAIName() {
  const rng = mulberry32(Math.random() * 1e9 | 0);
  const p = ['Almirante','Comodoro','General','Capitán','Barón','Duque','Señor','Maestro'];
  const n = ['Vex','Kroll','Zanath','Morv','Drak','Sylas','Kael','Thrax','Vorn','Ixar','Zor','Ryn','Nax','Oryx','Pyx'];
  const s = ['el Terrible','el Silencioso','el Rojo','de las Sombras','el Conquistador','el Eterno','el Feroz','el Sabio'];
  return `${p[Math.floor(rng()*p.length)]} ${n[Math.floor(rng()*n.length)]} ${s[Math.floor(rng()*s.length)]}`;
}
const AI_TYPES = ['pacific','miner','researcher','military','aggressive','defensive','colonizer'];
const AI_TYPE_NAMES = { pacific:'Pacífico', miner:'Minero', researcher:'Investigador', military:'Militar', aggressive:'Agresivo', defensive:'Defensivo', colonizer:'Colonizador' };

function generateUniverse() {
  let seed = UNIVERSE_SEED;
  const rng = mulberry32(seed);
  const r = (min, max) => Math.floor(rng() * (max - min + 1)) + min;
  const pickR = arr => arr[Math.floor(rng() * arr.length)];
  const universe = [];
  const prefixes = ['Terra','Nova','Alpha','Beta','Gamma','Delta','Epsilon','Zeta','Omega','Kepler','Proxima','Sirius','Vega','Altair','Rigel','Orion','Lyra','Draco','Aquila','Cygnus','Taurus','Perseus','Hydra','Corvus'];
  const suffixes = ['Prime','II','III','IV','V','Major','Minor','Nova','X','Z','Alpha','Beta'];
  for (let g = 1; g <= GALAXIES; g++) {
    for (let s = 1; s <= SYSTEMS; s++) {
      for (let p = 1; p <= POSITIONS; p++) {
        const t = TEMP_TABLE[p];
        const range = FIELD_RANGES[p];
        const fields = r(range[0], range[1]);
        const hue = r(0, 360);
        const name = pickR(prefixes) + ' ' + pickR(suffixes);
        universe.push({
          coord: `${g}:${s}:${p}`, galaxy: g, system: s, position: p,
          name, temp: p, tempName: t.name, fieldsMax: fields,
          color: `hsl(${hue}, 60%, 50%)`, color2: `hsl(${(hue+40)%360}, 70%, 35%)`,
          ownerId: null, ownerName: null, isPlayer: false, isAI: false, aiType: null
        });
      }
    }
  }
  return universe;
}

function sysKeyOf(planet) { return planet ? `${planet.galaxy}:${planet.system}` : null; }
function buildAIPlayer(index, candidate, existingAIs) {
  let name;
  let guard = 0;
  do { name = generateAIName(); guard++; } while (guard < 50 && existingAIs.some(a => a.name === name));
  const ai = {
    id: 'ai_' + index,
    name,
    type: AI_TYPES[index % AI_TYPES.length],
    avatar: pick(['👽','🤖','🐲','🦾','👾','☠','👹']),
    homeCoord: candidate.coord, planets: [candidate.coord],
    economy: { iron: rand(2000,8000), crystal: rand(1500,6000), deuterium: rand(800,4000), norio: rand(100,800) },
    fleet: {}, defenses: {}, lastAction: now(), aggression: 0.55
  };
  if (ai.type === 'military' || ai.type === 'aggressive') {
    ai.fleet['cazador_ligero'] = rand(20,60);
    ai.fleet['cazador_pesado'] = rand(5,20);
    ai.fleet['crucero'] = rand(0,8);
  } else {
    ai.fleet['cazador_ligero'] = rand(5,20);
  }
  candidate.ownerId = ai.id; candidate.ownerName = ai.name;
  candidate.isAI = true; candidate.aiType = ai.type;
  return ai;
}
function generateAIPlayers(universe, playerCoord) {
  const usedSystems = new Set();
  const playerPlanet = universe.find(p => p.coord === playerCoord);
  if (playerPlanet) usedSystems.add(sysKeyOf(playerPlanet));
  const aIs = [];
  let attempts = 0;
  while (aIs.length < AI_COUNT && attempts < 500) {
    attempts++;
    const candidate = universe[Math.floor(Math.random() * universe.length)];
    if (candidate.ownerId) continue;
    const sk = sysKeyOf(candidate);
    if (usedSystems.has(sk)) continue;
    usedSystems.add(sk);
    aIs.push(buildAIPlayer(aIs.length, candidate, aIs));
  }
  return aIs;
}
// Recorta imperios IA sobrantes (migración de partidas antiguas con 12 IAs)
function trimAIPlayersToState() {
  if (!state || !state.universe) return;
  if (!state.aiPlayers) state.aiPlayers = [];
  while (state.aiPlayers.length > AI_COUNT) {
    const removed = state.aiPlayers.pop();
    if (!removed) break;
    for (const p of state.universe) {
      if (p.ownerId === removed.id) {
        p.ownerId = null; p.ownerName = null; p.isAI = false; p.aiType = null;
      }
    }
    if (state.fleets) {
      const removedFleetIds = new Set(state.fleets.filter(f => f.ownerId === removed.id).map(f => f.id));
      state.fleets = state.fleets.filter(f => f.ownerId !== removed.id);
      if (state.alerts) state.alerts = state.alerts.filter(a => !removedFleetIds.has(a.fleetId));
    }
    if (state.alliance) state.alliance.members = state.alliance.members.filter(m => m.id !== removed.id);
    if (state.market && state.market.offers) state.market.offers = state.market.offers.filter(o => o.sellerId !== removed.id);
  }
}
// Añade imperios IA que falten (migración de partidas antiguas con menos IAs)
function addMissingAIPlayersToState() {
  if (!state || !state.universe) return;
  if (!state.aiPlayers) state.aiPlayers = [];
  trimAIPlayersToState();
  const ownedSystems = new Set();
  for (const ai of state.aiPlayers) {
    const p = state.universe.find(u => u.coord === ai.homeCoord);
    if (p) ownedSystems.add(sysKeyOf(p));
  }
  for (const coord of Object.keys(state.playerPlanets || {})) {
    const p = state.universe.find(u => u.coord === coord);
    if (p) ownedSystems.add(sysKeyOf(p));
  }
  let guard = 0;
  while (state.aiPlayers.length < AI_COUNT && guard < 500) {
    guard++;
    const candidates = state.universe.filter(p => !p.ownerId && !ownedSystems.has(sysKeyOf(p)));
    if (!candidates.length) break;
    const candidate = pick(candidates);
    ownedSystems.add(sysKeyOf(candidate));
    state.aiPlayers.push(buildAIPlayer(state.aiPlayers.length, candidate, state.aiPlayers));
  }
}

function maxPlanetsForPlayer(planet) {
  const level = planet.research.colonization || 0;
  if (level <= 0) return 1;
  return 1 + level;
}

/* ============================================================
   LUNAS
   ============================================================ */
function getMoonByPlanet(coord) {
  if (!state || !state.moons) return null;
  return state.moons[coord] || null;
}
function getMoonTotalFields(moon) {
  return moon.fieldsMax + (moon.buildings.lunar_base || 0) * 5;
}
function getMoonUsedFields(moon) {
  let u = 0;
  for (const k in moon.buildings) u += moon.buildings[k] || 0;
  return u;
}
function tryCreateMoon(coord, debris) {
  if (!state) return null;
  if (!state.moons) state.moons = {};
  if (state.moons[coord]) return null;
  // Solo pueden formarse lunas sobre planetas del jugador
  const planet = state.universe.find(p => p.coord === coord);
  if (!planet || planet.ownerId !== state.id || !state.playerPlanets[coord]) return null;
  if ((state.pendingMoons || []).some(m => m.coord === coord)) return null;
  const totalDebris = (debris.iron || 0) + (debris.crystal || 0);
  if (totalDebris < 50000) return null;
  const probPercent = Math.min(20, Math.floor(totalDebris / 50000));
  const roll = rand(1, 100);
  if (roll > probPercent) return null;
  let fields = 20 + rand(0, Math.min(30, Math.floor(totalDebris / 200000) * 5));
  return { coord, fields };
}
function createMoonFromPending(coord, fields, name) {
  if (!state || !state.moons) state.moons = {};
  const planet = state.universe.find(p => p.coord === coord);
  const moon = {
    coord, name: name || 'Luna sin nombre',
    planetName: planet ? planet.name : '???',
    ownerId: state.id, ownerName: state.profile.name,
    fieldsMax: fields, createdAt: now(),
    color: '#d8d0ff', color2: '#7070a0',
    buildings: blankMoonBuildings(),
    buildQueue: [], lastTick: now(), ships: {}, defenses: {}
  };
  state.moons[coord] = moon;
  return moon;
}

/* ============================================================
   CREACIÓN DE PARTIDA
   ============================================================ */
function createNewGameState(profile) {
  const universe = generateUniverse();
  const candidates = universe.filter(p => !p.ownerId);
  const preferred = candidates.filter(p => p.position === 4 || p.position === 5);
  const startPlanet = pick(preferred.length ? preferred : candidates);

  startPlanet.ownerId = profile.id;
  startPlanet.ownerName = profile.name;
  startPlanet.isPlayer = true;

  const aIs = generateAIPlayers(universe, startPlanet.coord);

  const playerPlanet = {
    coord: startPlanet.coord, name: startPlanet.name, temp: startPlanet.temp,
    fieldsMax: startPlanet.fieldsMax, color: startPlanet.color, color2: startPlanet.color2,
    capital: true,
    resources: { iron: 1000, crystal: 800, deuterium: 500, norio: 100, matter: 0 },
    buildings: blankBuildings({ iron: 1, crystal: 1, solar: 1 }),
    research: blankResearch(),
    ships: { cazador_ligero: 3, carguero_pequeño: 1 },
    defenses: {},
    buildQueue: [], researchQueue: [], shipQueue: [], defenseQueue: [],
    lastTick: now()
  };

  return {
    id: profile.id, createdAt: now(), lastSaved: now(),
    profile: {
      ...profile,
      race: RACES[profile.race] ? profile.race : 'terran',
      avatar: profile.avatar || (RACES[profile.race] || RACES.terran).emoji
    },
    universe: universe.map(p => ({
      coord: p.coord, galaxy: p.galaxy, system: p.system, position: p.position,
      name: p.name, temp: p.temp, tempName: p.tempName, fieldsMax: p.fieldsMax,
      color: p.color, color2: p.color2,
      ownerId: p.ownerId, ownerName: p.ownerName, isPlayer: p.isPlayer,
      isAI: p.isAI, aiType: p.aiType
    })),
    aiPlayers: aIs,
    homeCoord: startPlanet.coord,
    activeCoord: startPlanet.coord,
    playerPlanets: { [startPlanet.coord]: playerPlanet },
    moons: {},
    fleets: [], reports: [], alerts: [],
    debris: {},
    notifications: [],
    aiLastTick: now(),
    protectionUntil: now() + 60 * 60 * 1000,
    pendingMoons: [],
    alliance: null,
    market: { offers: [], deliveries: [] },
    messages: [],
    aiAllianceTries: 0
  };
}

/* ============================================================
   CÁLCULOS
   ============================================================ */
function costForLevel(def, level) {
  const c = {};
  const growth = def.growth || 1.5;
  for (const k in def.baseCost) c[k] = Math.floor(def.baseCost[k] * Math.pow(growth, level));
  return c;
}
function getResearch(planet, key) { return planet.research[key] || 0; }
function satelliteEnergyForPlanet(planet) {
  const t = TEMP_TABLE[planet.temp];
  const bonus = t ? t.solarBonus : 0;
  return Math.max(1, Math.round(SATELLITE_BASE_ENERGY * (1 + bonus)));
}
function productionForLevel(def, level, tempBonus, miningTech = 0, energyTech = 0) {
  if (level <= 0) return 0;
  let base = def.baseProd * level * Math.pow(def.growth || 1.35, level - 1);
  if (tempBonus) base *= (1 + tempBonus);
  if (def.category === 'mine') base *= (1 + miningTech * 0.05);
  if (def.category === 'energy') base *= (1 + energyTech * 0.05);
  return Math.round(base * 10) / 10;
}
function energyForLevel(def, level) {
  if (level <= 0 || !def.baseEnergy) return 0;
  return Math.round(def.baseEnergy * 15 * level * Math.pow(def.growth || 1.35, level - 1) * 10) / 10;
}
function effectiveLabLevel(planet) {
  let base = (planet && planet.buildings && planet.buildings.lab) || 0;
  const net = (planet && planet.research && planet.research.network) || 0;
  if (net <= 0 || !state || !state.playerPlanets) return base;
  const labs = Object.values(state.playerPlanets)
    .filter(p => p && p !== planet && p.buildings)
    .map(p => p.buildings.lab || 0)
    .sort((a, b) => b - a);
  return base + labs.slice(0, net).reduce((s, v) => s + v, 0);
}
function planetBuildCtx(planet) {
  return { lab: (planet && planet.buildings && planet.buildings.lab) || 0, robot: (planet && planet.buildings && planet.buildings.robot_factory) || 0, nano: (planet && planet.buildings && planet.buildings.nanobots) || 0 };
}
function planetResearchCtx(planet) {
  return { lab: effectiveLabLevel(planet), university: (planet && planet.buildings && planet.buildings.university) || 0 };
}
function planetHangarCtx(planet) {
  return { hangar: (planet && planet.buildings && planet.buildings.hangar) || 0, robot: (planet && planet.buildings && planet.buildings.robot_factory) || 0, nano: (planet && planet.buildings && planet.buildings.nanobots) || 0 };
}
function buildTimeForLevel(def, level, ctx = {}) {
  const lab = ctx.lab || 0, robot = ctx.robot || 0, nano = ctx.nano || 0;
  const div = (1 + lab * 0.05) * (1 + robot * 0.08 + nano * 0.15);
  const raceMult = getPlayerRace().key === 'terran' ? 0.9 : 1;
  return Math.max(4000, Math.round((10 * Math.pow(1.45, level)) / div * 1000 * raceMult));
}
function researchTimeForLevel(def, level, ctx = {}) {
  const lab = ctx.lab || 0, uni = ctx.university || 0;
  const div = (1 + lab * 0.10) * (1 + uni * 0.08);
  return Math.max(8000, Math.round((20 * Math.pow(1.6, level)) / div * 1000));
}
function shipTimeForLevel(def, ctx = {}) {
  const hangar = ctx.hangar || 0, robot = ctx.robot || 0, nano = ctx.nano || 0;
  const div = (1 + hangar * 0.10) * (1 + robot * 0.05 + nano * 0.15);
  const raceMult = getPlayerRace().key === 'terran' ? 0.9 : 1;
  return Math.max(2000, Math.round((def.time * 1000) / div * raceMult));
}
function defenseTimeForLevel(def, ctx = {}) {
  const hangar = ctx.hangar || 0, robot = ctx.robot || 0, nano = ctx.nano || 0;
  const div = (1 + hangar * 0.10) * (1 + robot * 0.05 + nano * 0.15);
  const raceMult = getPlayerRace().key === 'terran' ? 0.9 : 1;
  return Math.max(1500, Math.round((def.time * 1000) / div * raceMult));
}
function usedFields(planet) { let u = 0; for (const k in planet.buildings) u += planet.buildings[k] || 0; return u; }
function totalFields(planet) { return planet.fieldsMax + (planet.buildings.terraform || 0) * ((BUILDINGS.terraform && BUILDINGS.terraform.fieldsPerLevel) || 7); }
function getTempBonusForBuilding(planet, def) {
  const t = TEMP_TABLE[planet.temp]; if (!t) return 0;
  if (def.tempAffinity === 'hot') return t.solarBonus;
  if (def.tempAffinity === 'cold') return t.deutBonus;
  if (planet.temp === 4 || planet.temp === 5) return 0.05;
  return 0;
}
const STORAGE_LEVEL0 = { iron: 5000, crystal: 5000, deuterium: 3000, norio: 1000 };
function storageCapacityForLevel(def, res, level) {
  if (res === 'matter') return 1e9;
  if (level === 0) return STORAGE_LEVEL0[res] || 5000;
  return Math.floor((def.baseStorage || 5000) * Math.pow(def.growth || 2, level));
}
function storageCapacity(planet, res) {
  if (res === 'matter') return 1e9;
  const key = 'store_' + res;
  const def = BUILDINGS[key];
  if (!def) return 5000;
  return storageCapacityForLevel(def, res, planet.buildings[key] || 0);
}
function getPlanetEconomy(planet) {
  const prod = { iron: 0, crystal: 0, deuterium: 0, norio: 0 };
  let energyProduced = 0, energyConsumed = 0, deutUse = 0, matterProd = 0;
  const energyTech = getResearch(planet, 'energy');
  const prodTech = { iron: 'metal_prod', crystal: 'crystal_prod', deuterium: 'hydrogen_prod', norio: 'semicrystal_prod' };
  for (const key of RESOURCES) {
    const def = BUILDINGS[key];
    const level = planet.buildings[key] || 0;
    const bonus = getTempBonusForBuilding(planet, def);
    prod[key] = productionForLevel(def, level, bonus, 0, 0) * (1 + getResearch(planet, prodTech[key]) * 0.02);
    energyConsumed += energyForLevel(def, level);
  }
  const solarLevel = planet.buildings.solar || 0;
  const solarBonus = getTempBonusForBuilding(planet, BUILDINGS.solar);
  energyProduced += productionForLevel(BUILDINGS.solar, solarLevel, solarBonus, 0, energyTech);
  const epDef = BUILDINGS.energy_plant;
  const epLevel = planet.buildings.energy_plant || 0;
  if (epDef && epLevel > 0) {
    energyProduced += productionForLevel(epDef, epLevel, 0, 0, energyTech);
    deutUse += (epDef.deutUse || 0) * epLevel;
  }
  const sats = (planet.ships && planet.ships.satelite_solar) || 0;
  let satelliteEnergy = 0, satelliteFuel = 0;
  if (sats > 0) {
    satelliteEnergy = sats * satelliteEnergyForPlanet(planet);
    satelliteFuel = sats * SATELLITE_FUEL_PER_UNIT;
    energyProduced += satelliteEnergy;
    deutUse += satelliteFuel;
  }
  for (const k in BUILDINGS) {
    const def = BUILDINGS[k];
    if (def.energyUse) energyConsumed += (planet.buildings[k] || 0) * def.energyUse;
  }
  const raceKey = getPlayerRace().key;
  if (raceKey === 'protoss') energyProduced *= 1.1;
  let efficiency = 1;
  if (energyConsumed > 0 && energyConsumed > energyProduced) efficiency = energyProduced / energyConsumed;
  for (const key of RESOURCES) prod[key] *= efficiency;
  const embassyLevel = planet.buildings.embassy || 0;
  if (embassyLevel > 0) prod.deuterium += embassyLevel * 10000;
  const collectors = (planet.ships && planet.ships.recolector_mo) || 0;
  if (collectors > 0 && state && state.moons && state.moons[planet.coord]) matterProd = collectors * 5;
  if (raceKey === 'zerg') for (const key of RESOURCES) prod[key] *= 1.1;
  return { prod, energyProduced, energyConsumed, efficiency, energyBalance: energyProduced - energyConsumed, deutUse, matterProd, satelliteEnergy, satelliteFuel };
}
function applyProductionFor(planet, dt, eco) {
  if (dt <= 0) return;
  eco = eco || getPlanetEconomy(planet);
  for (const key of RESOURCES) {
    const cap = storageCapacity(planet, key);
    planet.resources[key] = Math.min(cap, Math.floor((planet.resources[key] || 0) + eco.prod[key] * dt));
  }
  if (eco.deutUse > 0) planet.resources.deuterium = Math.max(0, Math.floor((planet.resources.deuterium || 0) - eco.deutUse * dt));
  if (eco.matterProd > 0) planet.resources.matter = Math.floor((planet.resources.matter || 0) + eco.matterProd * dt);
}
function applyOfflineProduction(planet) {
  const t = now();
  const dt = Math.max(0, t - planet.lastTick) / 3600000;
  planet.lastTick = t;
  if (dt <= 0) return;
  if (!planet.resources) planet.resources = {};
  if (planet.resources.matter === undefined) planet.resources.matter = 0;
  applyProductionFor(planet, dt);
}

function checkRequirements(planet, req) {
  if (!req) return { ok: true };
  for (const k in req) {
    if (k in BUILDINGS) {
      const lvl = k === 'lab' && planet.buildings && planet.research ? Math.max(planet.buildings.lab || 0, effectiveLabLevel(planet)) : (planet.buildings[k] || 0);
      if (lvl < req[k]) return { ok: false, msg: `Requiere ${BUILDINGS[k].name} nv ${req[k]}` };
    }
    else if (k in MOON_BUILDINGS) { if ((planet.buildings[k] || 0) < req[k]) return { ok: false, msg: `Requiere ${MOON_BUILDINGS[k].name} nv ${req[k]}` }; }
    else if (k in RESEARCH) { if ((planet.research[k] || 0) < req[k]) return { ok: false, msg: `Requiere ${RESEARCH[k].name} nv ${req[k]}` }; }
  }
  return { ok: true };
}
function hasResourceForCost(planet, k, amount) {
  if (k === 'energy') {
    try { return getPlanetEconomy(planet).energyProduced >= amount; } catch { return false; }
  }
  return (planet.resources[k] || 0) >= amount;
}
function canAfford(planet, cost) {
  for (const k in cost) if (cost[k] > 0 && !hasResourceForCost(planet, k, cost[k])) return false;
  return true;
}
function payCost(planet, cost) {
  for (const k in cost) if (cost[k] > 0 && k !== 'energy') planet.resources[k] = Math.floor((planet.resources[k] || 0) - cost[k]);
}
function missileSpaceUsed(planet, includeQueue = false) {
  let used = 0;
  for (const k in planet.defenses) {
    const d = DEFENSES[k];
    if (d && d.missile) used += (planet.defenses[k] || 0) * (d.space || 1);
  }
  if (includeQueue && planet.defenseQueue) {
    for (const job of planet.defenseQueue) {
      const d = DEFENSES[job.defense];
      if (d && d.missile) used += (job.qty || 0) * (d.space || 1);
    }
  }
  return used;
}

function startBuildingUpgrade(planet, key) {
  const def = BUILDINGS[key]; if (!def) return { ok: false, msg: 'Edificio desconocido' };
  const rc = checkRequirements(planet, def.req); if (!rc.ok) return rc;
  if (planet.buildQueue.some(q => q.building === key)) return { ok: false, msg: 'Ya en cola' };
  const level = planet.buildings[key] || 0;
  if (def.maxLevel && level >= def.maxLevel) return { ok: false, msg: 'Nivel máximo alcanzado' };
  if (usedFields(planet) + 1 > totalFields(planet)) return { ok: false, msg: 'Sin campos' };
  const cost = costForLevel(def, level);
  if (!canAfford(planet, cost)) return { ok: false, msg: 'Recursos insuficientes' };
  payCost(planet, cost);
  const timeMs = buildTimeForLevel(def, level, planetBuildCtx(planet));
  planet.buildQueue.push({ type: 'building', building: key, levelFrom: level, levelTo: level + 1, startAt: now(), finishAt: now() + timeMs });
  return { ok: true };
}
function startResearch(planet, key) {
  const def = RESEARCH[key]; if (!def) return { ok: false, msg: 'Investigación desconocida' };
  if (planet.researchQueue.length > 0) return { ok: false, msg: 'Laboratorio ocupado' };
  const rc = checkRequirements(planet, def.req); if (!rc.ok) return rc;
  const level = planet.research[key] || 0;
  if (def.maxLevel && level >= def.maxLevel) return { ok: false, msg: 'Nivel máximo alcanzado' };
  const cost = costForLevel(def, level);
  if (!canAfford(planet, cost)) return { ok: false, msg: cost.energy ? 'Energía insuficiente' : 'Recursos insuficientes' };
  payCost(planet, cost);
  const timeMs = researchTimeForLevel(def, level, planetResearchCtx(planet));
  planet.researchQueue.push({ type: 'research', research: key, levelFrom: level, levelTo: level + 1, startAt: now(), finishAt: now() + timeMs });
  return { ok: true };
}
function startShipBuild(planet, key, qty) {
  const def = SHIPS[key]; if (!def) return { ok: false, msg: 'Nave desconocida' };
  qty = Math.max(1, Math.floor(qty || 1));
  const rc = checkRequirements(planet, def.req); if (!rc.ok) return rc;
  const total = {}; for (const k in def.cost) total[k] = def.cost[k] * qty;
  if (!canAfford(planet, total)) return { ok: false, msg: 'Recursos insuficientes' };
  payCost(planet, total);
  const perUnit = shipTimeForLevel(def, planetHangarCtx(planet));
  planet.shipQueue.push({ type: 'ships', ship: key, qty, startAt: now(), finishAt: now() + perUnit * qty, perUnitMs: perUnit });
  return { ok: true };
}
function startDefenseBuild(planet, key, qty) {
  const def = DEFENSES[key]; if (!def) return { ok: false, msg: 'Defensa desconocida' };
  qty = Math.max(1, Math.floor(qty || 1));
  const owned = planet.defenses[key] || 0;
  if (def.max && owned + qty > def.max) return { ok: false, msg: `Máximo ${def.max} por planeta` };
  if (def.missile) {
    const silo = planet.buildings.silo || 0;
    if (silo <= 0) return { ok: false, msg: 'Requiere Silo' };
    const cap = silo * 10;
    const used = missileSpaceUsed(planet, true);
    if (used + qty * (def.space || 1) > cap) return { ok: false, msg: `Silo lleno (${used}/${cap})` };
  }
  const rc = checkRequirements(planet, def.req); if (!rc.ok) return rc;
  const total = {}; for (const k in def.cost) total[k] = def.cost[k] * qty;
  if (!canAfford(planet, total)) return { ok: false, msg: 'Recursos insuficientes' };
  payCost(planet, total);
  const perUnit = defenseTimeForLevel(def, planetHangarCtx(planet));
  planet.defenseQueue.push({ type: 'defense', defense: key, qty, startAt: now(), finishAt: now() + perUnit * qty, perUnitMs: perUnit });
  return { ok: true };
}
function processQueues(planet) {
  const t = now();
  let changed = false;
  while (planet.buildQueue.length && planet.buildQueue[0].finishAt <= t) {
    const job = planet.buildQueue.shift();
    if (BUILDINGS[job.building]) {
      planet.buildings[job.building] = job.levelTo; changed = true;
      addSystemMessage(`✅ ${BUILDINGS[job.building].name} mejorada a nivel ${job.levelTo}`, 'construccion');
    }
  }
  while (planet.researchQueue.length && planet.researchQueue[0].finishAt <= t) {
    const job = planet.researchQueue.shift();
    if (RESEARCH[job.research]) {
      planet.research[job.research] = job.levelTo; changed = true;
      addSystemMessage(`🔬 ${RESEARCH[job.research].name} investigada a nivel ${job.levelTo}`, 'investigacion');
    }
  }
  while (planet.shipQueue.length && planet.shipQueue[0].finishAt <= t) {
    const job = planet.shipQueue.shift();
    const def = SHIPS[job.ship];
    if (def) {
      planet.ships[job.ship] = (planet.ships[job.ship] || 0) + job.qty; changed = true;
      addSystemMessage(`🚀 ${job.qty} × ${def.name} fabricadas en ${planet.coord}`, 'astillero');
    }
  }
  while (planet.defenseQueue.length && planet.defenseQueue[0].finishAt <= t) {
    const job = planet.defenseQueue.shift();
    if (DEFENSES[job.defense]) {
      planet.defenses[job.defense] = (planet.defenses[job.defense] || 0) + job.qty; changed = true;
      addSystemMessage(`🛡 ${job.qty} × ${DEFENSES[job.defense].name} construidas en ${planet.coord}`, 'defensa');
    }
  }
  return changed;
}

function startMoonBuildingUpgrade(coord, key) {
  if (!state || !state.moons) return { ok: false, msg: 'Sin lunas' };
  const moon = state.moons[coord];
  if (!moon) return { ok: false, msg: 'Luna no encontrada' };
  const def = MOON_BUILDINGS[key];
  if (!def) return { ok: false, msg: 'Edificio lunar desconocido' };
  const rc = checkRequirements(moon, def.req); if (!rc.ok) return rc;
  if (moon.buildQueue.some(q => q.building === key)) return { ok: false, msg: 'Ya en cola' };
  const level = moon.buildings[key] || 0;
  if (getMoonUsedFields(moon) + 1 > getMoonTotalFields(moon)) return { ok: false, msg: 'Sin campos lunares' };
  const cost = costForLevel(def, level);
  const planet = state.playerPlanets[coord];
  if (!planet) return { ok: false, msg: 'No tienes el planeta base' };
  if (!canAfford(planet, cost)) return { ok: false, msg: 'Recursos insuficientes (se pagan desde el planeta base)' };
  payCost(planet, cost);
  const timeMs = buildTimeForLevel(def, level, planetBuildCtx(planet));
  moon.buildQueue.push({ type: 'moon_building', building: key, levelFrom: level, levelTo: level + 1, startAt: now(), finishAt: now() + timeMs });
  return { ok: true };
}
function processMoonQueues(moon) {
  const t = now();
  let changed = false;
  while (moon.buildQueue.length && moon.buildQueue[0].finishAt <= t) {
    const job = moon.buildQueue.shift();
    if (MOON_BUILDINGS[job.building]) {
      moon.buildings[job.building] = job.levelTo; changed = true;
      addSystemMessage(`🌙 ${MOON_BUILDINGS[job.building].name} lunar a nivel ${job.levelTo}`, 'luna');
    }
  }
  return changed;
}

/* ============================================================
   MENSAJERÍA
   ============================================================ */
function addSystemMessage(text, category = 'sistema') {
  if (!state) return;
  if (!state.messages) state.messages = [];
  state.messages.unshift({
    id: 'msg_' + now() + '_' + Math.random().toString(36).slice(2, 6),
    fromId: 'system', fromName: 'Sistema', fromAvatar: '⚙',
    isSystem: true, category,
    toId: state.id, toName: state.profile.name,
    subject: 'Notificación del sistema',
    body: text,
    time: now(), read: false, folder: 'inbox'
  });
  if (state.messages.length > 200) state.messages.length = 200;
  updateNotifBadge();
}
function sendMessageTo(toId, subject, body) {
  if (!state) return { ok: false, msg: 'Sin partida' };
  if (!subject || !subject.trim()) return { ok: false, msg: 'Falta asunto' };
  if (!body || !body.trim()) return { ok: false, msg: 'Falta mensaje' };
  if (!state.messages) state.messages = [];
  let toName = 'Desconocido', toIsAI = false, ai = null;
  if (toId === 'system') { toName = 'Sistema'; }
  else {
    ai = state.aiPlayers.find(a => a.id === toId);
    if (ai) { toName = ai.name; toIsAI = true; }
  }
  const msg = {
    id: 'msg_' + now() + '_' + Math.random().toString(36).slice(2, 6),
    fromId: state.id, fromName: state.profile.name, fromAvatar: state.profile.avatar,
    isSystem: false, toId, toName,
    subject: subject.trim(), body: body.trim(),
    time: now(), read: true, folder: 'sent'
  };
  state.messages.unshift(msg);
  if (toIsAI && ai) scheduleAIReply(ai, subject, body);
  return { ok: true };
}
function deleteMessage(msgId) {
  if (!state || !state.messages) return false;
  const idx = state.messages.findIndex(m => m.id === msgId);
  if (idx < 0) return false;
  state.messages.splice(idx, 1);
  updateNotifBadge();
  return true;
}
function clearInbox() {
  if (!state || !state.messages) return 0;
  const before = state.messages.length;
  state.messages = state.messages.filter(m => m.folder !== 'inbox');
  updateNotifBadge();
  return before - state.messages.length;
}
function scheduleAIReply(ai, subject, body) {
  const delay = rand(8000, 25000);
  const replies = {
    pacific: ['Gracias por tu mensaje, comandante. Busquemos la paz entre nuestros imperios.', 'Aprecio tus palabras. La cooperación siempre es bienvenida.'],
    miner: ['Interesante. Si tienes recursos que ofrecer, siempre estoy dispuesto a comerciar.', 'Los recursos son la base del poder. ¿Qué propones?'],
    researcher: ['Curioso. Tu mensaje plantea preguntas interesantes. Investigaré al respecto.', 'El conocimiento es poder. Gracias por compartir.'],
    military: ['Tu mensaje ha sido recibido. Nuestras flotas están preparadas si es necesario.', 'Las palabras son baratas. Las naves, no.'],
    aggressive: ['No me impresionas con tus palabras. Veremos qué tal luchas.', 'Si buscas problemas, los has encontrado.'],
    defensive: ['Estamos preparados para cualquier amenaza. Gracias por el aviso.', 'Nuestras defensas son sólidas. No te preocupes por nosotros.'],
    colonizer: ['Estamos expandiendo nuestro territorio. Quizá seamos vecinos pronto.', 'El espacio es vasto, hay sitio para todos.']
  };
  const options = replies[ai.type] || replies.pacific;
  const replyText = pick(options);
  const gameRef = state;
  setTimeout(() => {
    // No publicar la respuesta si el jugador salió o cargó otra partida
    if (!state || state !== gameRef) return;
    const stillThere = state.aiPlayers.find(a => a.id === ai.id);
    if (!stillThere) return;
    state.messages.unshift({
      id: 'msg_' + now() + '_' + Math.random().toString(36).slice(2, 6),
      fromId: ai.id, fromName: ai.name, fromAvatar: ai.avatar,
      isSystem: false, toId: state.id, toName: state.profile.name,
      subject: 'Re: ' + subject.trim(), body: replyText,
      time: now(), read: false, folder: 'inbox'
    });
    updateNotifBadge();
    if (ui.currentView === 'messages') renderMessagesView();
  }, delay);
}
function unreadCount() {
  if (!state || !state.messages) return 0;
  return state.messages.filter(m => m.folder === 'inbox' && !m.read).length;
}
function updateNotifBadge() {
  const badge = $('#notif-count'); if (!badge) return;
  const unread = unreadCount();
  if (unread > 0) { badge.textContent = unread > 99 ? '99+' : unread; badge.classList.remove('hidden'); }
  else badge.classList.add('hidden');
}

/* ============================================================
   FLOTAS — VIAJE Y VALIDACIÓN
   ============================================================ */
function parseCoord(c) { const [g,s,p] = c.split(':').map(Number); return { g, s, p }; }
function distanceBetween(origin, dest) {
  const o = parseCoord(origin), d = parseCoord(dest);
  return Math.max(1, Math.abs(o.g-d.g)*200 + Math.abs(o.s-d.s)*10 + Math.abs(o.p-d.p));
}
function fleetSpeed(ships, planet) {
  const combustion = planet.research.combustion || 0;
  const impulse = planet.research.impulse || 0;
  const hyperdrive = planet.research.hyperdrive || 0;
  let minSpeed = Infinity;
  for (const k in ships) {
    if (!(ships[k] > 0) || !SHIPS[k]) continue;
    const def = SHIPS[k];
    if (!(def.speed > 0)) continue;
    let baseSpeed = def.speed;
    let engine = def.engine;
    if (k === 'carguero_pequeño' && impulse >= 5) { baseSpeed = def.speedImproved || 10000; engine = 'impulse'; }
    else if (k === 'cazador_pesado' && impulse >= 5 && def.speedImproved) { baseSpeed = def.speedImproved; engine = 'impulse'; }
    else if (k === 'bombardero' && hyperdrive >= 8) { baseSpeed = def.speedImproved || 5000; engine = 'hyperspace'; }
    let mult = 1;
    if (engine === 'combustion') mult += combustion * 0.1;
    else if (engine === 'impulse') mult += impulse * 0.2;
    else if (engine === 'hyperspace') mult += hyperdrive * 0.3;
    minSpeed = Math.min(minSpeed, baseSpeed * mult);
  }
  if (minSpeed === Infinity) return 10000;
  return Math.round(minSpeed);
}
function fleetTravelTimeMs(ships, originCoord, destCoord, planet) {
  const dist = distanceBetween(originCoord, destCoord);
  const speed = fleetSpeed(ships, planet);
  return Math.max(5000, Math.round(((dist * 10 * 10000) / speed) * 1000));
}
function fleetFuelConsumption(ships, distance) {
  let total = 0;
  for (const k in ships) if (ships[k] > 0 && SHIPS[k]) total += (SHIPS[k].fuel || 0) * ships[k];
  return Math.max(1, Math.ceil(total * distance / 100));
}
function fleetCargoCapacity(ships) {
  let cap = 0;
  for (const k in ships) if (ships[k] > 0 && SHIPS[k]) cap += (SHIPS[k].cargo || 0) * ships[k];
  return cap;
}
function fleetShipCount(ships) { let c = 0; for (const k in ships) c += ships[k] || 0; return c; }
function missionName(m) { return { attack:'Ataque', spy:'Espionaje', transport:'Transporte', deploy:'Despliegue', colonize:'Colonización', recycle:'Reciclaje', explore:'Exploración', return:'Regreso' }[m] || m; }
function isProtected() { return state && now() < (state.protectionUntil || 0); }

function sendFleet(fromPlanet, targetCoord, mission, ships, cargo) {
  // Normalizar naves: solo naves conocidas, cantidades enteras positivas
  const cleanShips = {};
  if (ships) for (const k in ships) {
    if (!SHIPS[k]) return { ok: false, msg: 'Nave desconocida' };
    const n = Math.floor(Number(ships[k]) || 0);
    if (n < 0) return { ok: false, msg: 'Cantidad de naves inválida' };
    if (n > 0) cleanShips[k] = n;
  }
  ships = cleanShips;
  if (fleetShipCount(ships) === 0) return { ok: false, msg: 'Selecciona al menos una nave' };
  for (const k in ships) if ((fromPlanet.ships[k] || 0) < ships[k]) return { ok: false, msg: `No tienes suficientes ${SHIPS[k].name}` };
  const targetPlanet = state.universe.find(p => p.coord === targetCoord);
  if (!targetPlanet) return { ok: false, msg: 'Coordenadas inválidas' };
  if (targetCoord === fromPlanet.coord) return { ok: false, msg: 'El destino es tu planeta actual' };
  let allZero = true;
  for (const k in ships) if (ships[k] > 0 && SHIPS[k] && SHIPS[k].speed > 0) allZero = false;
  if (allZero) return { ok: false, msg: 'Esas naves no pueden viajar (velocidad 0)' };
  if (mission === 'spy') { if (!ships.sonda_espionaje) return { ok: false, msg: 'Necesitas sonda de espionaje' }; }
  if (mission === 'colonize') {
    if (!ships.colonizador) return { ok: false, msg: 'Necesitas colonizador' };
    if (targetPlanet.ownerId) return { ok: false, msg: 'El planeta ya está ocupado' };
    if ((fromPlanet.research.colonization || 0) < 1) return { ok: false, msg: 'Requiere Tecnología de Colonización' };
    const ownedPlanets = Object.keys(state.playerPlanets).length;
    const maxAllowed = maxPlanetsForPlayer(fromPlanet);
    if (ownedPlanets >= maxAllowed) return { ok: false, msg: `Límite de planetas alcanzado (${ownedPlanets}/${maxAllowed})` };
  }
  if (mission === 'recycle') { if (!ships.reciclador && !ships.reciclador_grande) return { ok: false, msg: 'Necesitas un reciclador o un reciclador grande' }; }
  if (mission === 'explore') { if ((fromPlanet.research.expedition || 0) < 1) return { ok: false, msg: 'Requiere tecnología Expedición nivel 1' }; }
  if (mission === 'deploy') {
    if (!targetPlanet.ownerId || targetPlanet.ownerId !== state.id || !state.playerPlanets[targetCoord]) return { ok: false, msg: 'Solo puedes desplegar en un planeta tuyo' };
  }
  if (mission === 'attack') {
    if (!targetPlanet.ownerId) return { ok: false, msg: 'No hay enemigo en ese planeta' };
    if (targetPlanet.ownerId === state.id) return { ok: false, msg: 'No puedes atacarte a ti mismo' };
  }
  // Limpiar carga: solo recursos válidos, enteros y nunca negativos
  const cleanCargo = {};
  if (cargo) for (const k of RESOURCES) {
    const v = Math.floor(Number(cargo[k]) || 0);
    if (v < 0) return { ok: false, msg: 'Cantidad de recursos inválida' };
    if (v > 0) cleanCargo[k] = v;
  }
  const dist = distanceBetween(fromPlanet.coord, targetCoord);
  const fuel = fleetFuelConsumption(ships, dist);
  if ((fromPlanet.resources.deuterium || 0) < fuel) return { ok: false, msg: `Necesitas ${fuel} deuterio para el viaje` };
  const cargoCap = fleetCargoCapacity(ships);
  let cargoTotal = 0;
  for (const k of RESOURCES) cargoTotal += cleanCargo[k] || 0;
  if (cargoTotal > cargoCap) return { ok: false, msg: `Capacidad insuficiente (${cargoTotal}/${cargoCap})` };
  for (const k of RESOURCES) if ((cleanCargo[k] || 0) > (fromPlanet.resources[k] || 0)) return { ok: false, msg: `No tienes suficiente ${RES_META[k].icon} ${k}` };
  for (const k in ships) if (ships[k] > 0) fromPlanet.ships[k] -= ships[k];
  fromPlanet.resources.deuterium = Math.floor((fromPlanet.resources.deuterium || 0) - fuel);
  for (const k of RESOURCES) if (cleanCargo[k] > 0) fromPlanet.resources[k] = Math.floor((fromPlanet.resources[k] || 0) - cleanCargo[k]);
  const timeMs = fleetTravelTimeMs(ships, fromPlanet.coord, targetCoord, fromPlanet);
  const fleet = {
    id: 'fl_' + now() + '_' + Math.random().toString(36).slice(2, 6),
    from: fromPlanet.coord, to: targetCoord, mission,
    ships: { ...ships }, cargo: cleanCargo,
    fuel, startAt: now(), arriveAt: now() + timeMs,
    returnAt: null, returning: false, resolved: false,
    ownerId: state.id, resolvedAt: null
  };
  state.fleets.push(fleet);
  addSystemMessage(`🚀 Flota enviada a ${targetCoord} (${missionName(mission)})`, 'flota');
  return { ok: true, fleet };
}

function resolveFleetArrival(fleet) {
  if (fleet.resolved) return;
  fleet.resolved = true;
  fleet.resolvedAt = now();
  const targetPlanet = state.universe.find(p => p.coord === fleet.to);
  const homePlanet = state.playerPlanets[fleet.from];
  switch (fleet.mission) {
    case 'spy': handleSpyMission(fleet, targetPlanet, homePlanet); break;
    case 'attack': handleAttackMission(fleet, targetPlanet); break;
    case 'transport': handleTransportMission(fleet, targetPlanet, homePlanet); break;
    case 'deploy': handleDeployMission(fleet, targetPlanet, homePlanet); break;
    case 'colonize': handleColonizeMission(fleet, targetPlanet); break;
    case 'recycle': handleRecycleMission(fleet, targetPlanet); break;
    case 'explore': handleExploreMission(fleet, targetPlanet); break;
  }
}

function scheduleReturn(fleet, planet, survivingShips, survivingCargo) {
  if (fleetShipCount(survivingShips) === 0) return;
  const timeMs = fleetTravelTimeMs(survivingShips, fleet.to, fleet.from, planet);
  state.fleets.push({
    id: 'fl_' + now() + '_' + Math.random().toString(36).slice(2, 6),
    from: fleet.to, to: fleet.from, mission: 'return',
    ships: { ...survivingShips }, cargo: { ...(survivingCargo || {}) },
    fuel: 0, startAt: now(), arriveAt: now() + timeMs,
    returnAt: now() + timeMs, returning: true, resolved: false,
    ownerId: state.id, resolvedAt: null
  });
}
function handleReturnArrival(fleet) {
  const home = state.playerPlanets[fleet.to]; if (!home) return;
  for (const k in fleet.ships) if (fleet.ships[k] > 0) home.ships[k] = (home.ships[k] || 0) + fleet.ships[k];
  for (const k of RESOURCES) if (fleet.cargo[k]) { const cap = storageCapacity(home, k); home.resources[k] = Math.min(cap, (home.resources[k] || 0) + fleet.cargo[k]); }
  addSystemMessage(`↩ Flota regresó a ${fleet.to}`, 'flota');
}

/* === FIN DE LA PARTE 1 === */

/* === INICIO DE LA PARTE 2 === */

function handleSpyMission(fleet, targetPlanet, homePlanet) {
  const spyCount = fleet.ships.sonda_espionaje || 0;
  const tech = homePlanet.research.espionage || 0;
  let detectionChance = 0.2 + (spyCount <= 2 ? 0.15 : 0) - tech * 0.05;
  if (targetPlanet.ownerId) {
    const targetOwner = findPlanetOwnerById(targetPlanet.ownerId, targetPlanet.coord);
    const targetEsp = targetOwner && targetOwner.research ? (targetOwner.research.espionage || 0) : 0;
    detectionChance += (targetEsp - tech) * 0.03;
  }
  detectionChance = clamp(detectionChance, 0.05, 0.95);
  const detected = Math.random() < detectionChance;
  const revealLevel = Math.min(4, tech + 1);
  const intel = { coord: targetPlanet.coord, name: targetPlanet.name, owner: targetPlanet.ownerName || 'Vacío', detected, revealLevel, resources:null, defenses:null, ships:null, buildings:null, research:null, spies: spyCount, production: null, lastLogin: null, allianceTag: null, moon: null };
  if (targetPlanet.ownerId) {
    const ownerPlanet = findPlanetOwnerById(targetPlanet.ownerId, targetPlanet.coord);
    if (ownerPlanet) {
      if (revealLevel >= 1) intel.resources = { ...ownerPlanet.resources };
      if (revealLevel >= 2) intel.defenses = { ...ownerPlanet.defenses };
      if (revealLevel >= 3) intel.ships = { ...ownerPlanet.ships };
      if (revealLevel >= 4) {
        intel.buildings = { ...ownerPlanet.buildings };
        intel.research = { ...ownerPlanet.research };
        if (ownerPlanet.resources && ownerPlanet.buildings) {
          try { const eco = getPlanetEconomy(ownerPlanet); intel.production = eco.prod; } catch {}
        }
      }
      if (state.alliance && state.alliance.members.some(m => m.id === targetPlanet.ownerId)) {
        intel.allianceTag = state.alliance.tag;
      }
      if (targetPlanet.isAI) {
        const ai = state.aiPlayers.find(a => a.id === targetPlanet.ownerId);
        if (ai) intel.lastLogin = ai.lastAction || null;
      }
      if (state.moons && state.moons[targetPlanet.coord]) {
        const moon = state.moons[targetPlanet.coord];
        intel.moon = { name: moon.name, fields: getMoonTotalFields(moon), buildings: { ...moon.buildings } };
      }
    }
  }
  state.reports.unshift({ id: 'rep_' + now() + '_' + Math.random().toString(36).slice(2,6), type:'spy', time: now(), title: detected ? '🕵 Espionaje detectado' : '🕵 Informe de espionaje', fleetId: fleet.id, from: fleet.from, to: targetPlanet.coord, enemyName: targetPlanet.ownerName || 'Vacío', intel });
  if (state.reports.length > 50) state.reports.length = 50;
  addSystemMessage(`🕵 Espionaje a ${targetPlanet.coord} completado${detected ? ' (detectado)' : ''}`, 'espionaje');
  scheduleReturn(fleet, homePlanet, fleet.ships, {});
}
function findPlanetOwnerById(ownerId, coord) {
  if (ownerId === state.id && state.playerPlanets[coord]) return state.playerPlanets[coord];
  const ai = state.aiPlayers.find(a => a.id === ownerId);
  if (ai) return { resources: ai.economy, defenses: ai.defenses || {}, ships: ai.fleet || {}, buildings: {}, research: {} };
  return null;
}
function findPlanetOwner(ownerId) {
  if (ownerId === state.id) return state.playerPlanets[state.homeCoord] || null;
  const ai = state.aiPlayers.find(a => a.id === ownerId);
  if (ai) return { defenses: ai.defenses || {}, ships: ai.fleet || {}, resources: ai.economy };
  return null;
}
function handleAttackMission(fleet, targetPlanet) {
  const attackerShips = { ...fleet.ships };
  let defenderShips = {}, defenderDefenses = {};
  if (targetPlanet.ownerId === state.id && state.playerPlanets[targetPlanet.coord]) {
    defenderShips = { ...state.playerPlanets[targetPlanet.coord].ships };
    defenderDefenses = { ...state.playerPlanets[targetPlanet.coord].defenses };
  } else if (targetPlanet.isAI) {
    const ai = state.aiPlayers.find(a => a.id === targetPlanet.ownerId);
    if (ai) { defenderShips = { ...(ai.fleet || {}) }; defenderDefenses = { ...(ai.defenses || {}) }; }
  }
  const attackerTech = state.playerPlanets[fleet.from]?.research || {};
  const result = simulateCombat(attackerShips, defenderShips, defenderDefenses, attackerTech, {});
  const attackerSurv = result.attackerSurvivors;
  const defenderSurv = result.defenderSurvivors;
  let loot = { iron:0, crystal:0, deuterium:0, norio:0 };
  const debris = result.debris;
  if (result.winner === 'attacker') {
    let targetResources = { iron:0, crystal:0, deuterium:0, norio:0 };
    if (targetPlanet.ownerId === state.id && state.playerPlanets[targetPlanet.coord]) targetResources = { ...state.playerPlanets[targetPlanet.coord].resources };
    else if (targetPlanet.isAI) { const ai = state.aiPlayers.find(a => a.id === targetPlanet.ownerId); if (ai) targetResources = { ...ai.economy }; }
    const cap = fleetCargoCapacity(attackerSurv);
    const totalRes = RESOURCES.reduce((s,k) => s + targetResources[k], 0);
    const protectedTotal = Math.floor(totalRes * 0.5);
    const lootable = Math.max(0, totalRes - protectedTotal);
    const maxLoot = Math.min(cap, lootable);
    for (const k of RESOURCES) { if (maxLoot <= 0) break; const share = Math.floor(maxLoot * (targetResources[k] / totalRes)); loot[k] = Math.min(targetResources[k], share); targetResources[k] -= loot[k]; }
    if (targetPlanet.ownerId === state.id && state.playerPlanets[targetPlanet.coord]) state.playerPlanets[targetPlanet.coord].resources = targetResources;
    else if (targetPlanet.isAI) { const ai = state.aiPlayers.find(a => a.id === targetPlanet.ownerId); if (ai) ai.economy = targetResources; }
  }
  if (!state.debris) state.debris = {};
  if (!state.debris[targetPlanet.coord]) state.debris[targetPlanet.coord] = { iron:0, crystal:0 };
  state.debris[targetPlanet.coord].iron += debris.iron || 0;
  state.debris[targetPlanet.coord].crystal += debris.crystal || 0;

  const moonAttempt = tryCreateMoon(targetPlanet.coord, debris);
  let moonFormed = null;
  if (moonAttempt) {
    moonFormed = moonAttempt;
    queueMoonFormation(moonAttempt);
  }

  if (targetPlanet.ownerId === state.id && state.playerPlanets[targetPlanet.coord]) {
    state.playerPlanets[targetPlanet.coord].ships = defenderSurv;
    state.playerPlanets[targetPlanet.coord].defenses = result.defenderDefensesSurvivors || state.playerPlanets[targetPlanet.coord].defenses;
  } else if (targetPlanet.isAI) {
    const ai = state.aiPlayers.find(a => a.id === targetPlanet.ownerId);
    if (ai) { ai.fleet = defenderSurv; ai.defenses = result.defenderDefensesSurvivors || ai.defenses || {}; }
  }

  const report = {
    id: 'rep_' + now() + '_' + Math.random().toString(36).slice(2,6),
    type:'battle', time: now(),
    title: result.winner === 'attacker' ? '⚔ Victoria en ' + targetPlanet.coord : result.winner === 'draw' ? '⚖ Combate sin vencedor en ' + targetPlanet.coord : '💀 Derrota en ' + targetPlanet.coord,
    winner: result.winner, coord: targetPlanet.coord, from: fleet.from, to: targetPlanet.coord,
    enemyName: targetPlanet.ownerName || 'IA', enemyCoord: targetPlanet.coord,
    attacker: { initial: fleet.ships, survivors: attackerSurv, ownerName: state.profile.name, coord: fleet.from },
    defender: { initial: defenderShips, survivors: defenderSurv, ownerName: targetPlanet.ownerName || 'IA', coord: targetPlanet.coord },
    defenderDefenses: { initial: defenderDefenses, survivors: result.defenderDefensesSurvivors || {} },
    loot, debris, rounds: result.rounds,
    moonFormed: moonFormed
  };
  state.reports.unshift(report);
  if (state.reports.length > 50) state.reports.length = 50;
  addSystemMessage(report.title, 'combate');
  if (moonFormed) {
    addSystemMessage(`🌙 ¡Se ha formado una luna en ${targetPlanet.coord} con ${moonFormed.fields} campos!`, 'luna');
  }
  scheduleReturn(fleet, state.playerPlanets[fleet.from] || state.playerPlanets[state.homeCoord], attackerSurv, loot);
  if (targetPlanet.isAI && result.winner === 'attacker') {
    const ai = state.aiPlayers.find(a => a.id === targetPlanet.ownerId);
    if (ai) ai.aggression = Math.min(1, (ai.aggression || 0.5) + 0.1);
  }
}
function handleTransportMission(fleet, targetPlanet, homePlanet) {
  if (targetPlanet.ownerId === state.id && state.playerPlanets[targetPlanet.coord]) {
    const dp = state.playerPlanets[targetPlanet.coord];
    for (const k of RESOURCES) if (fleet.cargo[k]) { const cap = storageCapacity(dp, k); dp.resources[k] = Math.min(cap, (dp.resources[k] || 0) + fleet.cargo[k]); }
    addSystemMessage(`📦 Transporte recibido en ${targetPlanet.coord}`, 'flota');
    scheduleReturn(fleet, homePlanet, fleet.ships, {});
  } else if (targetPlanet.isAI) {
    const ai = state.aiPlayers.find(a => a.id === targetPlanet.ownerId);
    if (ai) for (const k of RESOURCES) if (fleet.cargo[k]) ai.economy[k] = (ai.economy[k] || 0) + fleet.cargo[k];
    addSystemMessage(`📦 Transporte entregado a ${targetPlanet.ownerName}`, 'flota');
    scheduleReturn(fleet, homePlanet, fleet.ships, {});
  } else {
    addSystemMessage(`📦 Transporte perdido en planeta vacío`, 'flota');
    scheduleReturn(fleet, homePlanet, fleet.ships, {});
  }
}
function handleDeployMission(fleet, targetPlanet, homePlanet) {
  if (!targetPlanet.ownerId || targetPlanet.ownerId !== state.id) {
    addSystemMessage(`🔁 Despliegue fallido: ${targetPlanet.coord} no es tu planeta`, 'flota');
    scheduleReturn(fleet, homePlanet, fleet.ships, fleet.cargo);
    return;
  }
  const dp = state.playerPlanets[targetPlanet.coord];
  if (!dp) {
    addSystemMessage(`🔁 Despliegue fallido: planeta no encontrado`, 'flota');
    scheduleReturn(fleet, homePlanet, fleet.ships, fleet.cargo);
    return;
  }
  for (const k in fleet.ships) if (fleet.ships[k] > 0) {
    dp.ships[k] = (dp.ships[k] || 0) + fleet.ships[k];
  }
  for (const k of RESOURCES) if (fleet.cargo[k]) {
    const cap = storageCapacity(dp, k);
    dp.resources[k] = Math.min(cap, (dp.resources[k] || 0) + fleet.cargo[k]);
  }
  addSystemMessage(`🔁 Flota desplegada en ${targetPlanet.coord}: ${fleetShipCount(fleet.ships)} naves`, 'flota');
  fleet.ships = {};
  fleet.cargo = {};
}
function handleColonizeMission(fleet, targetPlanet) {
  if (targetPlanet.ownerId) {
    addSystemMessage(`🌍 Colonización fallida: planeta ocupado`, 'colonia');
    scheduleReturn(fleet, state.playerPlanets[state.homeCoord], fleet.ships, fleet.cargo);
    return;
  }
  const ownedPlanets = Object.keys(state.playerPlanets).length;
  const maxAllowed = maxPlanetsForPlayer(state.playerPlanets[state.homeCoord]);
  if (ownedPlanets >= maxAllowed) {
    addSystemMessage(`🌍 Colonización fallida: límite de planetas (${maxAllowed})`, 'colonia');
    scheduleReturn(fleet, state.playerPlanets[state.homeCoord], fleet.ships, fleet.cargo);
    return;
  }
  const colony = {
    coord: targetPlanet.coord, name: targetPlanet.name, temp: targetPlanet.temp,
    fieldsMax: targetPlanet.fieldsMax, color: targetPlanet.color, color2: targetPlanet.color2,
    capital: false,
    resources: { iron:500, crystal:500, deuterium:200, norio:0, matter:0 },
    buildings: blankBuildings(),
    research: Object.assign(blankResearch(), state.playerPlanets[state.homeCoord]?.research || {}),
    ships: {}, defenses: {},
    buildQueue: [], researchQueue: [], shipQueue: [], defenseQueue: [],
    lastTick: now()
  };
  state.playerPlanets[targetPlanet.coord] = colony;
  targetPlanet.ownerId = state.id;
  targetPlanet.ownerName = state.profile.name;
  targetPlanet.isPlayer = true;
  addSystemMessage(`🌍 Colonia fundada en ${targetPlanet.coord}`, 'colonia');
  const remaining = { ...fleet.ships };
  delete remaining.colonizador;
  if (fleetShipCount(remaining) > 0) scheduleReturn(fleet, state.playerPlanets[state.homeCoord], remaining, fleet.cargo);
}
function handleRecycleMission(fleet, targetPlanet) {
  if (!state.debris) state.debris = {};
  if (!state.debris[targetPlanet.coord]) state.debris[targetPlanet.coord] = { iron:0, crystal:0 };
  const available = state.debris[targetPlanet.coord];
  const cap = fleetCargoCapacity(fleet.ships);
  const collected = { iron:0, crystal:0 };
  let remaining = cap;
  for (const k of ['iron','crystal']) { if (remaining <= 0) break; const take = Math.min(available[k] || 0, remaining); collected[k] = take; remaining -= take; }
  available.iron = Math.max(0, (available.iron || 0) - collected.iron);
  available.crystal = Math.max(0, (available.crystal || 0) - collected.crystal);
  if (state.debris[targetPlanet.coord].iron === 0 && state.debris[targetPlanet.coord].crystal === 0) delete state.debris[targetPlanet.coord];
  addSystemMessage(`♻ Reciclaje: ${fmt(collected.iron)} hierro, ${fmt(collected.crystal)} cristal`, 'flota');
  scheduleReturn(fleet, state.playerPlanets[fleet.from] || state.playerPlanets[state.homeCoord], fleet.ships, collected);
}
function handleExploreMission(fleet, targetPlanet) {
  const home = state.playerPlanets[fleet.from] || state.playerPlanets[state.homeCoord];
  const lvl = Math.max(1, (home && home.research && home.research.expedition) || 1);
  const mult = 1 + (lvl - 1) * 0.5;
  const found = { iron: Math.round(rand(0,3000) * mult), crystal: Math.round(rand(0,2000) * mult), deuterium: Math.round(rand(0,500) * mult) };
  if (home && lvl >= 3 && Math.random() < 0.1 + lvl * 0.02) {
    const gained = rand(5, 20) * lvl;
    home.resources.matter = Math.floor((home.resources.matter || 0) + gained);
    addSystemMessage(`🔭 Exploración: hallaste ${fmt(gained)} de materia oscura`, 'flota');
  }
  addSystemMessage(`🔭 Exploración: ${fmt(found.iron)} niobio, ${fmt(found.crystal)} germanio`, 'flota');
  scheduleReturn(fleet, home, fleet.ships, found);
}

function simulateCombat(attackerShips, defenderShips, defenderDefenses, attackerTech, defenderTech) {
  attackerTech = attackerTech || {};
  defenderTech = defenderTech || {};
  const atk = unitsFromShips(attackerShips, attackerTech);
  const def = unitsFromShips(defenderShips, defenderTech);
  const defDef = unitsFromDefenses(defenderDefenses, defenderTech);
  // Potencia inicial de cada bando (para decidir ganador si ambos sobreviven a las 6 rondas)
  const powerOf = u => u.attack + u.shieldMax + u.armorMax;
  const alivePower = units => units.reduce((s, u) => s + (u.dead ? 0 : (u.attack + u.shield + Math.max(0, u.armor))), 0);
  const initAtkPower = atk.reduce((s, u) => s + powerOf(u), 0);
  const initDefPower = def.concat(defDef).reduce((s, u) => s + powerOf(u), 0);
  const rounds = [];
  let winner = 'draw';
  for (let r = 1; r <= 6; r++) {
    if (totalUnits(atk) === 0 || (totalUnits(def) === 0 && totalUnits(defDef) === 0)) break;
    regenShields(atk); regenShields(def); regenShields(defDef);
    const dmgA = fireVolley(atk, def, defDef);
    const defAll = def.concat(defDef);
    const dmgD = fireVolley(defAll, atk, []);
    removeDead(atk); removeDead(def); removeDead(defDef);
    rounds.push({
      round: r,
      attackerCount: totalUnits(atk),
      defenderCount: totalUnits(def) + totalUnits(defDef),
      attackerDamage: dmgD,
      defenderDamage: dmgA,
      attackerUnits: shipsFromUnits(atk),
      defenderUnits: shipsFromUnits(def),
      defenderDefUnits: defensesFromUnits(defDef)
    });
  }
  const atkAlive = totalUnits(atk) > 0;
  const defAlive = totalUnits(def) + totalUnits(defDef) > 0;
  if (atkAlive && !defAlive) winner = 'attacker';
  else if (!atkAlive && defAlive) winner = 'defender';
  else if (!atkAlive && !defAlive) winner = 'draw';
  else {
    // Ambos bandos conservan unidades tras 6 rondas: gana quien conservó
    // una mayor proporción de su fuerza inicial (empate si es casi igual).
    const atkRatio = initAtkPower > 0 ? alivePower(atk) / initAtkPower : 0;
    const defRatio = initDefPower > 0 ? alivePower(def.concat(defDef)) / initDefPower : 0;
    if (atkRatio > defRatio + 0.1) winner = 'attacker';
    else if (defRatio > atkRatio + 0.1) winner = 'defender';
    else winner = 'draw';
  }
  const attackerSurv = shipsFromUnits(atk);
  const defenderSurv = shipsFromUnits(def);
  const defenderDefSurv = defensesFromUnits(defDef);
  // Escombros: 30% del coste de las naves destruidas (ambos bandos)
  const debris = { iron: 0, crystal: 0 };
  for (const u of atk.concat(def)) {
    if (u.dead) {
      debris.iron += Math.floor((u.def.cost?.iron || 0) * 0.3);
      debris.crystal += Math.floor((u.def.cost?.crystal || 0) * 0.3);
    }
  }
  return { winner, rounds, debris, attackerSurvivors: attackerSurv, defenderSurvivors: defenderSurv, defenderDefensesSurvivors: defenderDefSurv };
}
function regenShields(units) { for (const u of units) if (!u.dead && u.shieldMax > 0) u.shield = Math.min(u.shieldMax, u.shield + u.shieldMax * 0.3); }
function fireVolley(attackers, targets1, targets2) {
  const aliveAtk = attackers.filter(u => !u.dead);
  if (!aliveAtk.length) return 0;
  let pool = targets1.filter(u => !u.dead);
  if (!pool.length) pool = targets2.filter(u => !u.dead);
  if (!pool.length) return 0;
  // Peso por blindaje/escudo MÁXIMOS (constante): si se usara el blindaje actual,
  // las naves dañadas casi dejarían de recibir disparos y sería imposible destruirlas.
  const weights = pool.map(u => Math.max(1, (u.armorMax || u.armor) + (u.shieldMax || u.shield)));
  const totalWeight = weights.reduce((s, w) => s + w, 0);
  let totalDamage = 0;
  for (const a of aliveAtk) {
    if (a.attack <= 0) continue;
    let rnd = Math.random() * totalWeight;
    let idx = 0;
    for (let i = 0; i < weights.length; i++) { rnd -= weights[i]; if (rnd <= 0) { idx = i; break; } }
    const target = pool[idx];
    if (!target || target.dead) continue;
    const applyShot = (tgt, baseDmg) => {
      let dmg = baseDmg;
      if (tgt.shield > 0) { const absorbed = Math.min(tgt.shield, dmg); tgt.shield -= absorbed; dmg -= absorbed; }
      if (dmg > 0) { tgt.armor -= dmg; if (tgt.armor <= 0) tgt.dead = true; }
      return baseDmg;
    };
    totalDamage += applyShot(target, Math.max(1, a.attack));
    // Fuego rápido: probabilidad (1 - 1/rf) de repetir disparo contra el mismo tipo de objetivo
    const rf = a.def && a.def.rf && target.def ? (a.def.rf[target.def.key] || 0) : 0;
    if (rf > 1) {
      let extraShots = 0;
      while (!target.dead && extraShots < 12 && Math.random() < 1 - 1 / rf) {
        totalDamage += applyShot(target, Math.max(1, a.attack));
        extraShots++;
      }
    }
  }
  return totalDamage;
}
// Escala de daño: con blindajes de 4.000+ y solo 6 rondas, sin este multiplicador
// casi ninguna nave llega a destruirse (ni hay escombros, botín ni bajas).
const COMBAT_ATTACK_MULT = 5;
function unitsFromShips(ships, tech) {
  const units = []; tech = tech || {};
  for (const k in ships) {
    if (ships[k] > 0 && SHIPS[k]) {
      const def = SHIPS[k];
      const armorMult = 1 + ((tech.armor || 0) * 0.1);
      const shieldMult = 1 + ((tech.shield || 0) * 0.1);
      const attackMult = (1 + ((tech.military || 0) * 0.1)) * COMBAT_ATTACK_MULT;
      for (let i = 0; i < ships[k]; i++) units.push({ key:k, def, attack: def.attack*attackMult, shield: def.shield*shieldMult, shieldMax: def.shield*shieldMult, armor: def.armor*armorMult, armorMax: def.armor*armorMult, dead: false, isDefense: false });
    }
  }
  return units;
}
function unitsFromDefenses(defenses, tech) {
  const units = []; tech = tech || {};
  for (const k in defenses) {
    if (defenses[k] > 0 && DEFENSES[k]) {
      const def = DEFENSES[k];
      if (def.missile) continue;
      const armorMult = 1 + ((tech.armor || 0) * 0.1);
      const shieldMult = 1 + ((tech.shield || 0) * 0.1);
      const attackMult = (1 + ((tech.military || 0) * 0.1)) * COMBAT_ATTACK_MULT;
      for (let i = 0; i < defenses[k]; i++) units.push({ key:k, def, attack: def.attack*attackMult, shield: def.shield*shieldMult, shieldMax: def.shield*shieldMult, armor: def.armor*armorMult, armorMax: def.armor*armorMult, dead: false, isDefense: true });
    }
  }
  return units;
}
function totalUnits(units) { let c = 0; for (const u of units) if (!u.dead) c++; return c; }
function totalAttack(units) { let a = 0; for (const u of units) if (!u.dead) a += u.attack; return a; }
function removeDead(units) { for (const u of units) if (u.armor <= 0) u.dead = true; }
function shipsFromUnits(units) { const counts = {}; for (const u of units) if (!u.dead && !u.isDefense) counts[u.key] = (counts[u.key] || 0) + 1; return counts; }
function defensesFromUnits(units) { const counts = {}; for (const u of units) if (!u.dead && u.isDefense) counts[u.key] = (counts[u.key] || 0) + 1; return counts; }

function tickAI() {
  if (!state) return;
  const t = now();
  const elapsed = (t - (state.aiLastTick || t)) / 1000;
  if (elapsed < 5) return;
  state.aiLastTick = t;
  // Progreso offline: se escala con el tiempo transcurrido (máx. 6 horas por carga)
  const capped = Math.min(elapsed, 6 * 3600);
  const factor = Math.max(1, capped / 5);
  const steps = Math.min(60, Math.max(1, Math.floor(capped / 5)));
  for (const ai of state.aiPlayers) {
    const prodMult = ai.type === 'miner' ? 1.5 : ai.type === 'pacific' ? 1.2 : 1.0;
    ai.economy.iron = Math.floor(ai.economy.iron + rand(4, 10) * prodMult * factor);
    ai.economy.crystal = Math.floor(ai.economy.crystal + rand(2, 6) * prodMult * factor);
    ai.economy.deuterium = Math.floor(ai.economy.deuterium + rand(1, 3) * prodMult * factor);
    if (ai.type === 'researcher') ai.economy.norio = Math.floor(ai.economy.norio + rand(1, 2) * factor);
  }
  let acceptedOffers = 0;
  for (let s = 0; s < steps; s++) {
    for (const ai of state.aiPlayers) {
      if (ai.type === 'colonizer' && Math.random() < 0.05) aiTryColonize(ai);
      if (Math.random() < 0.15) aiTakeAction(ai);
    }
    if (Math.random() < 0.05) aiTryMarketOffer();
    acceptedOffers += aiAcceptPlayerOffers();
    if (state.alliance && Math.random() < 0.02) aiTryJoinAlliance();
  }
  processMarketDeliveries();
  if (acceptedOffers > 0 && ui.currentView === 'market') renderMarketView();
}
function aiTryColonize(ai) {
  if (ai.planets.length >= 2) return;
  const candidates = state.universe.filter(p => !p.ownerId);
  if (!candidates.length) return;
  if (ai.economy.iron < 2500 || ai.economy.crystal < 3500 || ai.economy.deuterium < 1000) return;
  const target = pick(candidates);
  ai.economy.iron -= 2500; ai.economy.crystal -= 3500; ai.economy.deuterium -= 1000;
  target.ownerId = ai.id; target.ownerName = ai.name; target.isAI = true; target.aiType = ai.type;
  ai.planets.push(target.coord);
  addSystemMessage(`🌍 ${ai.name} fundó colonia en ${target.coord}`, 'ia');
}
function aiTakeAction(ai) {
  ai.fleet = ai.fleet || {}; ai.defenses = ai.defenses || {};
  if (Math.random() < 0.03) aiAttemptSpy(ai);
  if (ai.type === 'military' || ai.type === 'aggressive') {
    const maxBuild = Math.min(5, Math.floor(Math.min((ai.economy.iron || 0) / 3000, (ai.economy.crystal || 0) / 1000)));
    if (maxBuild > 0) {
      ai.economy.iron -= 3000 * maxBuild; ai.economy.crystal -= 1000 * maxBuild;
      ai.fleet['cazador_ligero'] = (ai.fleet['cazador_ligero'] || 0) + maxBuild;
    }
    if (Math.random() < 0.2 * (ai.aggression || 0.55)) aiAttemptAttack(ai);
  } else if (ai.type === 'defensive') {
    const maxDef = Math.min(5, Math.floor((ai.economy.iron || 0) / 2000));
    if (maxDef > 0) {
      ai.economy.iron -= 2000 * maxDef;
      ai.defenses.rocket = (ai.defenses.rocket || 0) + maxDef;
    }
  }
}
function aiAttemptAttack(ai) {
  if (isProtected()) return;
  if (!ai.fleet) return;
  if ((state.fleets || []).filter(f => f.isEnemy && !f.resolved).length >= 3) return; // máx. 3 ataques en camino
  const lf = ai.fleet['cazador_ligero'] || 0, hf = ai.fleet['cazador_pesado'] || 0;
  if (lf + hf < 3) return;
  if (Math.random() > 0.06) return;
  const owned = Object.keys(state.playerPlanets);
  if (!owned.length) return;
  const targetCoord = pick(owned);
  const lfSend = Math.min(lf, rand(2, 6));
  const hfSend = Math.min(hf, rand(0, 2));
  if (lfSend + hfSend < 2) return;
  const travelMs = rand(60000, 180000);
  const ships = {};
  if (lfSend > 0) ships.cazador_ligero = lfSend;
  if (hfSend > 0) ships.cazador_pesado = hfSend;
  const enemyFleet = {
    id: 'enemy_' + now() + '_' + Math.random().toString(36).slice(2,6),
    from: ai.homeCoord, to: targetCoord, mission: 'attack',
    ships, cargo: {},
    startAt: now(), arriveAt: now() + travelMs,
    returning: false, resolved: false,
    ownerId: ai.id, ownerName: ai.name, isEnemy: true
  };
  ai.fleet['cazador_ligero'] = Math.max(0, lf - lfSend);
  ai.fleet['cazador_pesado'] = Math.max(0, hf - hfSend);
  state.fleets.push(enemyFleet);
  addAlertForEnemyFleet(enemyFleet);
  addSystemMessage(`⚠ Flota enemiga detectada: ${ai.name} → ${targetCoord}`, 'combate');
}
function aiAttemptSpy(ai) {
  if (isProtected()) return;
  if ((state.fleets || []).filter(f => f.isEnemy && !f.resolved).length >= 3) return;
  const owned = Object.keys(state.playerPlanets || {});
  if (!owned.length) return;
  const targetCoord = pick(owned);
  const spyCount = rand(1, 3);
  const travelMs = rand(30000, 90000);
  const enemyFleet = {
    id: 'enemy_' + now() + '_' + Math.random().toString(36).slice(2,6),
    from: ai.homeCoord, to: targetCoord, mission: 'spy',
    ships: { sonda_espionaje: spyCount }, cargo: {},
    startAt: now(), arriveAt: now() + travelMs,
    returning: false, resolved: false,
    ownerId: ai.id, ownerName: ai.name, isEnemy: true
  };
  state.fleets.push(enemyFleet);
  addAlertForEnemyFleet(enemyFleet);
  addSystemMessage(`🕵 Espionaje enemigo detectado: ${ai.name} → ${targetCoord} (${spyCount} sondas)`, 'espionaje');
}

function createAlliance(name, tag, emblem) {
  if (!state) return { ok: false, msg: 'Sin partida' };
  if (state.alliance) return { ok: false, msg: 'Ya tienes alianza' };
  if (!name || name.length < 3) return { ok: false, msg: 'Nombre demasiado corto' };
  if (!tag || tag.length < 2 || tag.length > 5) return { ok: false, msg: 'Etiqueta 2-5 caracteres' };
  state.alliance = {
    id: 'aln_' + now(), name, tag: tag.toUpperCase(),
    emblem: emblem || '⭐', createdBy: state.id, createdAt: now(),
    members: [{ id: state.id, name: state.profile.name, avatar: state.profile.avatar, rank: 'founder', isPlayer: true, joinedAt: now() }],
    wars: [], pacts: []
  };
  addSystemMessage(`🤝 Alianza ${name} [${tag.toUpperCase()}] creada`, 'alianza');
  return { ok: true };
}
function dissolveAlliance() { if (!state.alliance) return; state.alliance = null; addSystemMessage('🤝 Alianza disuelta', 'alianza'); }
function inviteAIToAlliance(aiId) {
  if (!state.alliance) return { ok: false, msg: 'Sin alianza' };
  const ai = state.aiPlayers.find(a => a.id === aiId);
  if (!ai) return { ok: false, msg: 'IA no encontrada' };
  if (state.alliance.members.some(m => m.id === aiId)) return { ok: false, msg: 'Ya es miembro' };
  const acceptChance = ai.type === 'pacific' ? 0.8 : ai.type === 'miner' ? 0.7 : ai.type === 'aggressive' ? 0.2 : 0.5;
  if (Math.random() > acceptChance) return { ok: false, msg: `${ai.name} rechazó la invitación` };
  state.alliance.members.push({ id: ai.id, name: ai.name, avatar: ai.avatar, rank: 'member', isPlayer: false, joinedAt: now() });
  addSystemMessage(`🤝 ${ai.name} se unió a la alianza`, 'alianza');
  return { ok: true };
}
function expelFromAlliance(memberId) {
  if (!state.alliance) return;
  const idx = state.alliance.members.findIndex(m => m.id === memberId);
  if (idx < 0) return;
  if (state.alliance.members[idx].isPlayer) return;
  const name = state.alliance.members[idx].name;
  state.alliance.members.splice(idx, 1);
  addSystemMessage(`🚪 ${name} expulsado de la alianza`, 'alianza');
}
function setMemberRank(memberId, rank) {
  if (!state.alliance) return;
  const m = state.alliance.members.find(x => x.id === memberId);
  if (!m || m.isPlayer) return;
  if (!ALLIANCE_RANKS.includes(rank)) return;
  m.rank = rank;
  addSystemMessage(`📋 ${m.name} ascendido a ${ALLIANCE_RANK_NAMES[rank]}`, 'alianza');
}
function aiTryJoinAlliance() {
  if (!state.alliance) return;
  const candidates = state.aiPlayers.filter(ai => !state.alliance.members.some(m => m.id === ai.id));
  if (!candidates.length) return;
  const ai = pick(candidates);
  const acceptChance = ai.type === 'pacific' ? 0.3 : ai.type === 'aggressive' ? 0.05 : 0.15;
  if (Math.random() < acceptChance) {
    state.alliance.members.push({ id: ai.id, name: ai.name, avatar: ai.avatar, rank: 'member', isPlayer: false, joinedAt: now() });
    addSystemMessage(`🤝 ${ai.name} solicitó unirse y fue aceptado`, 'alianza');
  }
}

function createMarketOffer(sellResource, sellAmount, buyResource, buyAmount) {
  if (!state) return { ok: false, msg: 'Sin partida' };
  if (!RESOURCES.includes(sellResource) || !RESOURCES.includes(buyResource)) return { ok: false, msg: 'Recurso inválido' };
  if (sellResource === buyResource) return { ok: false, msg: 'Recursos iguales' };
  sellAmount = Math.floor(sellAmount); buyAmount = Math.floor(buyAmount);
  if (!Number.isFinite(sellAmount) || !Number.isFinite(buyAmount) || sellAmount <= 0 || buyAmount <= 0) return { ok: false, msg: 'Cantidades inválidas' };
  const planet = getCurrentPlanet(); if (!planet) return { ok: false, msg: 'Sin planeta' };
  if ((planet.resources[sellResource] || 0) < sellAmount) return { ok: false, msg: 'No tienes suficientes recursos' };
  planet.resources[sellResource] -= sellAmount;
  const offer = { id: 'off_' + now() + '_' + Math.random().toString(36).slice(2, 6), sellerId: state.id, sellerName: state.profile.name, sellResource, sellAmount, buyResource, buyAmount, planetCoord: planet.coord, createdAt: now(), isPlayer: true };
  state.market.offers.push(offer);
  addSystemMessage(`💱 Oferta publicada: ${sellAmount} ${RES_META[sellResource].icon} por ${buyAmount} ${RES_META[buyResource].icon}`, 'mercado');
  return { ok: true, offer };
}
function cancelMarketOffer(offerId) {
  if (!state || !state.market) return { ok: false, msg: 'Sin mercado' };
  const idx = state.market.offers.findIndex(o => o.id === offerId);
  if (idx < 0) return { ok: false, msg: 'Oferta no encontrada' };
  const offer = state.market.offers[idx];
  if (!offer.isPlayer || offer.sellerId !== state.id) return { ok: false, msg: 'No es tu oferta' };
  const planet = state.playerPlanets[offer.planetCoord] || getCurrentPlanet();
  if (planet) {
    const cap = storageCapacity(planet, offer.sellResource);
    if ((planet.resources[offer.sellResource] || 0) + offer.sellAmount > cap) return { ok: false, msg: 'Sin espacio en el almacén para recuperar los recursos' };
    planet.resources[offer.sellResource] = Math.floor((planet.resources[offer.sellResource] || 0) + offer.sellAmount);
  }
  state.market.offers.splice(idx, 1);
  return { ok: true };
}
// Los comerciantes IA pueden comprar las ofertas publicadas por el jugador
function aiAcceptPlayerOffers() {
  if (!state || !state.market || !state.market.offers) return 0;
  let accepted = 0;
  const offers = state.market.offers.filter(o => o.isPlayer && o.sellerId === state.id);
  for (const offer of offers) {
    if (Math.random() > 0.15) continue;
    const buyers = state.aiPlayers.filter(ai => (ai.economy[offer.buyResource] || 0) >= offer.buyAmount);
    if (!buyers.length) continue;
    const planet = state.playerPlanets[offer.planetCoord] || state.playerPlanets[state.homeCoord];
    if (!planet) continue;
    const cap = storageCapacity(planet, offer.buyResource);
    if ((planet.resources[offer.buyResource] || 0) + offer.buyAmount > cap) continue;
    const idx = state.market.offers.findIndex(o => o.id === offer.id);
    if (idx < 0) continue;
    const ai = pick(buyers);
    state.market.offers.splice(idx, 1);
    ai.economy[offer.buyResource] = (ai.economy[offer.buyResource] || 0) - offer.buyAmount;
    ai.economy[offer.sellResource] = (ai.economy[offer.sellResource] || 0) + offer.sellAmount;
    planet.resources[offer.buyResource] = Math.floor((planet.resources[offer.buyResource] || 0) + offer.buyAmount);
    addSystemMessage(`💱 ${ai.name} aceptó tu oferta: +${fmt(offer.buyAmount)} ${RES_META[offer.buyResource].icon} a cambio de ${fmt(offer.sellAmount)} ${RES_META[offer.sellResource].icon}`, 'mercado');
    accepted++;
  }
  return accepted;
}
function acceptMarketOffer(offerId) {
  const idx = state.market.offers.findIndex(o => o.id === offerId);
  if (idx < 0) return { ok: false, msg: 'Oferta no encontrada' };
  const offer = state.market.offers[idx];
  if (offer.sellerId === state.id) return { ok: false, msg: 'No puedes aceptar tu propia oferta' };
  const planet = getCurrentPlanet(); if (!planet) return { ok: false, msg: 'Sin planeta' };
  if ((planet.resources[offer.buyResource] || 0) < offer.buyAmount) return { ok: false, msg: 'No tienes suficientes recursos para pagar' };
  if (!offer.isPlayer) {
    const cap = storageCapacity(planet, offer.sellResource);
    if ((planet.resources[offer.sellResource] || 0) + offer.sellAmount > cap) return { ok: false, msg: `Sin espacio en el almacén de ${RES_META[offer.sellResource].icon} (capacidad ${fmt(cap)})` };
    planet.resources[offer.buyResource] -= offer.buyAmount;
    planet.resources[offer.sellResource] = Math.min(cap, (planet.resources[offer.sellResource] || 0) + offer.sellAmount);
    const ai = state.aiPlayers.find(a => a.id === offer.sellerId);
    if (ai) ai.economy[offer.buyResource] = (ai.economy[offer.buyResource] || 0) + offer.buyAmount;
    state.market.offers.splice(idx, 1);
    addSystemMessage(`💱 Intercambio aceptado con ${offer.sellerName}`, 'mercado');
    return { ok: true };
  }
  state.market.offers.splice(idx, 1);
  return { ok: true };
}
function aiTryMarketOffer() {
  if (!state.aiPlayers.length) return;
  const ai = pick(state.aiPlayers);
  const have = RESOURCES.filter(r => (ai.economy[r] || 0) > 5000);
  const want = RESOURCES.filter(r => (ai.economy[r] || 0) < 5000);
  if (!have.length || !want.length) return;
  const sellRes = pick(have), buyRes = pick(want);
  if (sellRes === buyRes) return;
  const sellAmount = rand(500, 3000);
  const buyAmount = Math.floor(sellAmount * (0.8 + Math.random() * 0.4));
  if ((ai.economy[sellRes] || 0) < sellAmount) return;
  ai.economy[sellRes] -= sellAmount;
  state.market.offers.push({ id: 'off_ai_' + now() + '_' + Math.random().toString(36).slice(2, 6), sellerId: ai.id, sellerName: ai.name, sellResource: sellRes, sellAmount, buyResource: buyRes, buyAmount, createdAt: now(), isPlayer: false });
  const aiOffers = state.market.offers.filter(o => !o.isPlayer);
  if (aiOffers.length > 10) {
    aiOffers.sort((a,b) => a.createdAt - b.createdAt);
    const toRemove = aiOffers[0];
    const idx = state.market.offers.findIndex(o => o.id === toRemove.id);
    if (idx >= 0) state.market.offers.splice(idx, 1);
  }
}
function processMarketDeliveries() {
  if (!state.market || !state.market.deliveries) return;
  const t = now();
  for (let i = state.market.deliveries.length - 1; i >= 0; i--) {
    const d = state.market.deliveries[i];
    if (d.arriveAt <= t && !d.resolved) { d.resolved = true; state.market.deliveries.splice(i, 1); }
  }
}

function calculatePoints() {
  const players = [];
  const playerPoints = { general: 0, economy: 0, research: 0, military: 0 };
  for (const coord in state.playerPlanets) {
    const p = state.playerPlanets[coord];
    for (const k in p.buildings) playerPoints.economy += (p.buildings[k] || 0) * 10;
    for (const k in p.research) playerPoints.research += (p.research[k] || 0) * 20;
    for (const k in p.ships) playerPoints.military += (p.ships[k] || 0) * (SHIPS[k]?.attack || 1);
    for (const k in p.defenses) playerPoints.military += (p.defenses[k] || 0) * (DEFENSES[k]?.attack || 1);
  }
  playerPoints.general = playerPoints.economy + playerPoints.research + playerPoints.military;
  players.push({ id: state.id, name: state.profile.name, avatar: state.profile.avatar, allianceTag: state.alliance ? state.alliance.tag : null, points: playerPoints, isPlayer: true });
  for (const ai of state.aiPlayers) {
    const ecoPoints = Math.floor((ai.economy.iron + ai.economy.crystal + ai.economy.deuterium + ai.economy.norio) / 100);
    const researchPts = (ai.planets.length) * 100;
    const militaryPts = Object.values(ai.fleet || {}).reduce((s, v) => s + v * 50, 0) + Object.values(ai.defenses || {}).reduce((s, v) => s + v * 50, 0);
    const genPts = ecoPoints + researchPts + militaryPts;
    let allianceTag = null;
    if (state.alliance && state.alliance.members.some(m => m.id === ai.id)) allianceTag = state.alliance.tag;
    players.push({ id: ai.id, name: ai.name, avatar: ai.avatar, allianceTag, points: { general: genPts, economy: ecoPoints, research: researchPts, military: militaryPts }, isPlayer: false });
  }
  return players;
}

async function saveGame() {
  if (!state) return;
  state.lastSaved = now();
  const profile = {
    id: state.id, name: state.profile.name, avatar: state.profile.avatar, race: state.profile.race,
    lastPlayed: now(),
    summary: { coord: state.homeCoord, planetName: state.playerPlanets[state.homeCoord]?.name || '—' },
    game: state
  };
  await dbSaveProfile(profile);
}

async function initBoot() {
  try { db = await openDB(); } catch { db = null; }
  const profiles = await dbGetAllProfiles();
  renderProfileList(profiles);
}
function renderProfileList(profiles) {
  const list = $('#profile-list'); list.innerHTML = '';
  if (!profiles.length) {
    const empty = document.createElement('div');
    empty.className = 'profile-empty';
    empty.textContent = 'No hay perfiles. Crea tu primer imperio.';
    list.appendChild(empty); return;
  }
  profiles.sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0));
  profiles.forEach(p => {
    const item = document.createElement('button');
    item.className = 'profile-item';
    item.type = 'button';
    const raceKey = RACES[p.race] ? p.race : 'terran';
    const race = RACES[raceKey];
    const meta = `${race.name} · ${p.summary?.coord ? 'Planeta ' + p.summary.coord : 'Sin datos'}`;
    item.innerHTML = `<div class="avatar">${raceAvatarHtml({ race: raceKey })}</div><div class="pi-info"><strong>${escapeHtml(p.name)}</strong><small>${escapeHtml(meta)}</small></div><span class="pi-del" data-del="${p.id}">✕</span>`;
    item.addEventListener('click', e => { if (!e.target.dataset.del) loadGameFromProfile(p); });
    item.querySelector('[data-del]').addEventListener('click', async e => { e.stopPropagation(); await dbDeleteProfile(p.id); initBoot(); });
    list.appendChild(item);
  });
}
function showNewProfilePanel() {
  $('#profiles-panel').classList.add('hidden');
  $('#new-profile-panel').classList.remove('hidden');
  selectedRace = null; renderRacePicker();
  $('#inp-name').value = ''; $('#inp-name').focus();
}
function renderRacePicker() {
  const picker = $('#race-picker'); if (!picker) return;
  picker.innerHTML = '';
  Object.values(RACES).forEach(race => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'race-card' + (selectedRace === race.key ? ' selected' : '');
    b.dataset.race = race.key;
    b.style.setProperty('--race-accent', race.accent);
    b.title = race.desc;
    b.innerHTML = `<img src="${race.img}" alt="Raza ${race.name}" loading="lazy"><strong>${race.name}</strong><small>${race.subtitle}</small><span class="race-trait">${race.trait}</span>`;
    b.addEventListener('click', () => { selectedRace = race.key; renderRacePicker(); });
    picker.appendChild(b);
  });
}
async function createNewGame() {
  const name = $('#inp-name').value.trim();
  if (!name) { showToast('Introduce un nombre', 'error'); return; }
  if (name.length < 2) { showToast('Nombre demasiado corto', 'error'); return; }
  const race = RACES[selectedRace];
  if (!race) { showToast('Elige una raza', 'error'); return; }
  const profile = { id: 'p_' + now() + '_' + Math.random().toString(36).slice(2, 7), name, race: race.key, avatar: race.emoji, createdAt: now(), lastPlayed: now() };
  const game = createNewGameState(profile);
  state = game;
  await saveGame();
  enterGame();
}

function migrateGameIfNeeded() {
  if (!state) return;
  if (!state.profile) state.profile = { name: 'Comandante', avatar: '🚀' };
  if (!RACES[state.profile.race]) state.profile.race = 'terran';
  if (!state.profile.avatar) state.profile.avatar = RACES[state.profile.race].emoji;
  if (!state.fleets) state.fleets = [];
  if (!state.reports) state.reports = [];
  if (!state.alerts) state.alerts = [];
  if (!state.aiPlayers) state.aiPlayers = [];
  if (!state.aiLastTick) state.aiLastTick = now();
  if (!state.protectionUntil) state.protectionUntil = now() + 60 * 60 * 1000;
  if (!state.debris) state.debris = {};
  if (state.alliance === undefined) state.alliance = null;
  if (!state.market) state.market = { offers: [], deliveries: [] };
  if (!state.activeCoord) state.activeCoord = state.homeCoord;
  if (!state.messages) state.messages = [];
  if (!state.moons) state.moons = {};
  if (!state.pendingMoons) state.pendingMoons = [];
  // Completar imperios IA si la partida viene de una versión con menos IAs
  addMissingAIPlayersToState();

  if (state.notifications && state.notifications.length > 0) {
    state.notifications.forEach(n => {
      state.messages.unshift({
        id: 'msg_' + now() + '_' + Math.random().toString(36).slice(2, 6),
        fromId: 'system', fromName: 'Sistema', fromAvatar: '⚙',
        isSystem: true, category: n.type || 'sistema',
        toId: state.id, toName: state.profile.name,
        subject: 'Notificación del sistema', body: n.text,
        time: n.time || now(), read: true, folder: 'inbox'
      });
    });
    state.notifications = [];
  }

  for (const coord in state.playerPlanets) {
    const pl = state.playerPlanets[coord];
    if (!pl.research) pl.research = {};
    if (!pl.ships) pl.ships = {};
    if (!pl.defenses) pl.defenses = {};
    if (!pl.buildQueue) pl.buildQueue = [];
    if (!pl.researchQueue) pl.researchQueue = [];
    if (!pl.shipQueue) pl.shipQueue = [];
    if (!pl.defenseQueue) pl.defenseQueue = [];
    if (!pl.buildings) pl.buildings = {};
    if (!pl.resources) pl.resources = {};
    for (const r of RESOURCES) if (!Number.isFinite(pl.resources[r])) pl.resources[r] = 0;
    if (!Number.isFinite(pl.resources.matter)) pl.resources.matter = 0;
    // Migrar claves de versiones anteriores
    const legacyHangar = Math.max(BUILDINGS.hangar ? (pl.buildings.hangar || 0) : 0, pl.buildings.factory || 0, pl.buildings.shipyard || 0, pl.buildings.defense_center || 0);
    if (legacyHangar > (pl.buildings.hangar || 0)) pl.buildings.hangar = legacyHangar;
    const legacyLab = Math.max(pl.buildings.lab || 0, pl.buildings.comm_center || 0);
    if (legacyLab > (pl.buildings.lab || 0)) pl.buildings.lab = legacyLab;
    delete pl.buildings.factory; delete pl.buildings.shipyard; delete pl.buildings.defense_center; delete pl.buildings.comm_center;
    if ((pl.research.metal_prod || 0) < (pl.research.mining || 0)) pl.research.metal_prod = pl.research.mining || 0;
    if ((pl.research.military || 0) < (pl.research.weapons || 0)) pl.research.military = pl.research.weapons || 0;
    delete pl.research.mining; delete pl.research.weapons;
    for (const k in BUILDINGS) if (pl.buildings[k] === undefined) pl.buildings[k] = 0;
    for (const k in RESEARCH) if (pl.research[k] === undefined) pl.research[k] = 0;
    if (pl.ships.explorador) { pl.ships.sonda_espionaje = (pl.ships.sonda_espionaje || 0) + pl.ships.explorador; delete pl.ships.explorador; }
    if (pl.ships.recolector) { pl.ships.reciclador = (pl.ships.reciclador || 0) + pl.ships.recolector; delete pl.ships.recolector; }
    for (const k of Object.keys(pl.ships)) if (!SHIPS[k]) delete pl.ships[k];
    for (const k of Object.keys(pl.defenses)) if (!DEFENSES[k]) delete pl.defenses[k];
    pl.buildQueue = pl.buildQueue.filter(j => j && BUILDINGS[j.building]);
    pl.researchQueue = pl.researchQueue.filter(j => j && RESEARCH[j.research]);
    pl.shipQueue = pl.shipQueue.filter(j => j && SHIPS[j.ship]);
    pl.defenseQueue = pl.defenseQueue.filter(j => j && DEFENSES[j.defense]);
  }
  for (const coord in state.moons) {
    const moon = state.moons[coord];
    if (!moon.buildings) moon.buildings = {};
    for (const k in MOON_BUILDINGS) if (moon.buildings[k] === undefined) moon.buildings[k] = 0;
    for (const k of Object.keys(moon.buildings)) if (!MOON_BUILDINGS[k]) delete moon.buildings[k];
    if (!moon.buildQueue) moon.buildQueue = [];
    moon.buildQueue = moon.buildQueue.filter(j => j && MOON_BUILDINGS[j.building]);
    if (!moon.ships) moon.ships = {};
    if (!moon.defenses) moon.defenses = {};
    for (const k of Object.keys(moon.ships)) if (!SHIPS[k]) delete moon.ships[k];
    for (const k of Object.keys(moon.defenses)) if (!DEFENSES[k]) delete moon.defenses[k];
  }
  for (const f of (state.fleets || [])) {
    if (!f || !f.ships) continue;
    for (const k of Object.keys(f.ships)) if (!SHIPS[k]) delete f.ships[k];
  }
  // Limpiar lunas de planetas que ya no son del jugador (partidas antiguas)
  for (const coord of Object.keys(state.moons)) {
    if (!state.playerPlanets[coord]) delete state.moons[coord];
  }
  // Descartar lunas pendientes que ya no tengan sentido (luna creada o planeta perdido)
  state.pendingMoons = state.pendingMoons.filter(m => m && m.coord && state.playerPlanets[m.coord] && !state.moons[m.coord]);
}
function loadGameFromProfile(profile) {
  if (!profile.game) { showToast('Perfil sin datos', 'error'); return; }
  state = profile.game;
  migrateGameIfNeeded();
  for (const coord in state.playerPlanets) {
    applyOfflineProduction(state.playerPlanets[coord]);
    processQueues(state.playerPlanets[coord]);
  }
  for (const coord in state.moons) {
    processMoonQueues(state.moons[coord]);
  }
  processFleets();
  enterGame();
}

function enterGame() {
  if (window.MobilKit) MobilKit.showPage('#screen-game', { transition: 'slide' });
  const gameMain = $('#main'); if (gameMain) gameMain.scrollTop = 0;
  const playerRace = getPlayerRace();
  $('#sb-avatar').innerHTML = raceAvatarHtml(state.profile);
  $('#sb-name').textContent = state.profile.name;
  const roleEl = $('#sb-role');
  if (roleEl) roleEl.textContent = `${playerRace.name} · ${playerRace.subtitle}`;
  const parts = state.homeCoord.split(':').map(Number);
  ui.galaxySel = parts[0]; ui.systemSel = parts[1];
  $('#sel-galaxy').value = String(ui.galaxySel);
  fillSystemSelect();
  ui.currentView = 'overview';
  renderAll();
  switchView('overview');
  if (state.pendingMoons && state.pendingMoons.length) setTimeout(promptNextPendingMoon, 400);
  if (tickTimer) clearInterval(tickTimer);
  tickTimer = setInterval(tick, 1000);
  if (alertsTickTimer) clearInterval(alertsTickTimer);
  alertsTickTimer = setInterval(() => {
    renderAlertsBar();
    if (ui.currentView === 'fleet') updateFleetActiveTimes();
  }, 1000);
}
function renderAll() {
  updateTopbar();
  renderOverview();
  renderResourceCards();
  renderFacilities();
  renderResearch();
  renderShipyard();
  renderDefenses();
  renderGalaxyView();
  renderAlertsBar();
  updateNotifBadge();
  updateMenuStates();
  // Refrescar también la vista activa que no depende solo del planeta base
  const v = ui.currentView;
  if (v === 'fleet') renderFleetView();
  else if (v === 'moon') renderMoonView();
  else if (v === 'alliance') renderAllianceView();
  else if (v === 'market') renderMarketView();
  else if (v === 'ranking') renderRankingView();
  else if (v === 'messages') renderMessagesView();
}
function updateMenuStates() {
  const available = ['overview','resources','facilities','research','shipyard','defenses','fleet','galaxy','moon','alliance','market','ranking','messages','settings'];
  $$('.menu-item').forEach(btn => {
    const v = btn.dataset.view;
    if (available.includes(v)) { btn.classList.remove('disabled'); btn.disabled = false; }
    else { btn.classList.add('disabled'); btn.disabled = true; }
  });
}
function getCurrentPlanet() {
  if (!state) return null;
  const coord = state.activeCoord || state.homeCoord;
  return state.playerPlanets[coord] || state.playerPlanets[state.homeCoord] || null;
}
function getCurrentMoon() {
  if (!state || !state.moons) return null;
  const planet = getCurrentPlanet();
  if (!planet) return null;
  return state.moons[planet.coord] || null;
}

function openMoonNameModal(moonAttempt) {
  const modal = document.getElementById('moon-name-modal');
  if (!modal) return;
  const coordEl = document.getElementById('moon-name-coord');
  const fieldsEl = document.getElementById('moon-name-fields');
  const input = document.getElementById('moon-name-input');
  if (coordEl) coordEl.textContent = moonAttempt.coord;
  if (fieldsEl) fieldsEl.textContent = moonAttempt.fields;
  if (input) input.value = '';
  if (window.MobilKit) MobilKit.openDialog('#moon-name-modal');
  setTimeout(() => input && input.focus(), 100);
}
// Guarda la luna pendiente en el estado (persiste si se cierra la pestaña)
function queueMoonFormation(moonAttempt) {
  if (!state || !moonAttempt) return;
  if (!state.pendingMoons) state.pendingMoons = [];
  if (state.moons && state.moons[moonAttempt.coord]) return;
  if (state.pendingMoons.some(m => m.coord === moonAttempt.coord)) return;
  state.pendingMoons.push({ coord: moonAttempt.coord, fields: moonAttempt.fields });
  promptNextPendingMoon();
}
function promptNextPendingMoon() {
  if (!state || !state.pendingMoons || !state.pendingMoons.length) return;
  const modal = document.getElementById('moon-name-modal');
  if (!modal) return;
  if (modal.classList.contains('mk-open')) return; // ya hay un nombre pendiente en pantalla
  openMoonNameModal(state.pendingMoons[0]);
}
function confirmMoonName() {
  if (!state || !state.pendingMoons || !state.pendingMoons.length) return;
  const input = document.getElementById('moon-name-input');
  const name = (input?.value || '').trim() || 'Luna sin nombre';
  const pending = state.pendingMoons.shift();
  createMoonFromPending(pending.coord, pending.fields, name);
  addSystemMessage(`🌙 Luna "${name}" creada en ${pending.coord} con ${pending.fields} campos`, 'luna');
  if (window.MobilKit) MobilKit.closeDialog();
  saveGame();
  renderAll();
  showToast(`🌙 Luna "${name}" creada`, 'success');
  if (state.pendingMoons.length) setTimeout(promptNextPendingMoon, 300);
}

function showPlanetModal() {
  if (!state) return;
  const coords = Object.keys(state.playerPlanets);
  if (coords.length <= 1) { showToast('Solo tienes un planeta', 'info'); return; }
  const modal = $('#planet-modal');
  const list = $('#planet-modal-list');
  list.innerHTML = '';
  coords.forEach(coord => {
    const p = state.playerPlanets[coord];
    const isCurrent = coord === (state.activeCoord || state.homeCoord);
    const moon = state.moons[coord];
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'planet-modal-item' + (isCurrent ? ' current' : '');
    item.innerHTML = `<div class="pmi-dot" style="background: radial-gradient(circle at 35% 35%, ${p.color}, ${p.color2})"></div><div class="pmi-info"><strong>${escapeHtml(p.name)}${moon ? ' 🌙' : ''}</strong><small>${p.coord} · ${TEMP_TABLE[p.temp].name}</small></div>${p.capital ? '<span class="pmi-cap">★ Capital</span>' : ''}`;
    item.addEventListener('click', () => {
      state.activeCoord = coord;
      closePlanetModal();
      renderAll();
      saveGame();
      showToast(`Planeta activo: ${p.name}`, 'success');
    });
    list.appendChild(item);
  });
  if (window.MobilKit) MobilKit.openDialog('#planet-modal');
}
function closePlanetModal() { if (window.MobilKit) MobilKit.closeDialog(); }

function updateTopbar() {
  const planet = getCurrentPlanet(); if (!planet) return;
  $('#tb-planet-name').textContent = planet.name + (planet.capital ? ' ★' : '');
  $('#tb-planet-coords').textContent = planet.coord;
  const eco = getPlanetEconomy(planet);
  for (const k of RESOURCES) {
    const cap = storageCapacity(planet, k);
    const cur = planet.resources[k] || 0;
    const netRate = k === 'deuterium' ? (eco.prod[k] - (eco.deutUse || 0)) : eco.prod[k];
    $('#r-' + k).textContent = fmt(cur);
    $('#rr-' + k).textContent = (netRate >= 0 ? '+' : '') + fmt(netRate) + '/h';
    const item = document.querySelector(`.res-item[data-res="${k}"]`);
    if (item) {
      item.classList.toggle('full', cur >= cap * 0.95);
      if (k === 'deuterium') item.classList.toggle('deficit', netRate < 0);
    }
  }
  $('#r-energy').textContent = fmt(eco.energyBalance);
  $('#rr-energy').textContent = fmt(eco.energyProduced) + '/' + fmt(eco.energyConsumed);
  const energyItem = document.querySelector('.res-item[data-res="energy"]');
  if (energyItem) energyItem.classList.toggle('deficit', eco.energyBalance < 0);
}
function renderOverview() {
  const planet = getCurrentPlanet(); if (!planet) return;
  $('#ov-planet-title').textContent = planet.name + (planet.capital ? ' ★' : '');
  const ownedPlanets = Object.keys(state.playerPlanets).length;
  const maxP = maxPlanetsForPlayer(state.playerPlanets[state.homeCoord]);
  const moon = state.moons[planet.coord];
  $('#ov-planet-sub').textContent = `Coordenadas ${planet.coord} · ${planet.capital ? 'Capital imperial' : 'Colonia'} · Planetas ${ownedPlanets}/${maxP}${moon ? ' · 🌙 ' + moon.name : ''}`;
  $('#ov-planet').style.background = `radial-gradient(circle at 35% 35%, ${planet.color}, ${planet.color2} 55%, #0a1020 100%)`;
  const t = TEMP_TABLE[planet.temp];
  $('#ov-temp').textContent = `${t.name} (${planet.temp})`;
  $('#ov-temp').style.color = t.color;
  const bonuses = [];
  if (t.solarBonus) bonuses.push(`☀ Solar ${sign(t.solarBonus)}%`);
  if (t.deutBonus) bonuses.push(`⚗ Deuterio ${sign(t.deutBonus)}%`);
  if (!bonuses.length) bonuses.push('Equilibrado');
  $('#ov-temp-bonus').textContent = bonuses.join(' · ');
  const used = usedFields(planet), total = totalFields(planet);
  $('#ov-fields').textContent = `${used} / ${total} (${total - used} libres)`;
  const eco = getPlanetEconomy(planet);
  $('#ov-energy-prod').textContent = fmt(eco.energyProduced);
  $('#ov-energy-cons').textContent = fmt(eco.energyConsumed);
  $('#ov-energy-bal').textContent = (eco.energyBalance >= 0 ? '+' : '') + fmt(eco.energyBalance);
  $('#ov-energy-eff').textContent = Math.round(eco.efficiency * 100) + '%';
  const satsEl = $('#ov-energy-sats'); if (satsEl) satsEl.textContent = fmt(eco.satelliteEnergy || 0) + '/h';
  const fuelEl = $('#ov-energy-fuel'); if (fuelEl) fuelEl.textContent = fmt(eco.deutUse || 0) + '/h ⚗';
  $('#ov-energy-warn').classList.toggle('hidden', eco.energyBalance >= 0);
  const totalProd = eco.prod.iron + eco.prod.crystal + eco.prod.deuterium + eco.prod.norio;
  $('#ov-prod-total').textContent = fmt(totalProd) + '/h';
  let econLevel = 0; for (const k in planet.buildings) econLevel += planet.buildings[k] || 0;
  $('#ov-econ-level').textContent = econLevel;
  const matterEl = $('#ov-matter'); if (matterEl) matterEl.textContent = fmt(planet.resources.matter || 0);

  const capitalPanel = $('#ov-capital-panel');
  const capitalPlanet = Object.values(state.playerPlanets).find(p => p.capital);
  if (capitalPlanet && Object.keys(state.playerPlanets).length > 1) {
    capitalPanel.classList.remove('hidden');
    const info = $('#ov-capital-info');
    const totalMil = Object.values(state.playerPlanets).reduce((s, p) => s + Object.values(p.ships).reduce((a,b)=>a+b,0) + Object.values(p.defenses).reduce((a,b)=>a+b,0), 0);
    info.innerHTML = `<div class="meta-row"><span>Capital</span><strong>${escapeHtml(capitalPlanet.name)} (${capitalPlanet.coord})</strong></div><div class="meta-row"><span>Total planetas</span><strong>${ownedPlanets} / ${maxP}</strong></div><div class="meta-row"><span>Naves + defensas totales</span><strong>${fmt(totalMil)}</strong></div>`;
  } else {
    capitalPanel.classList.add('hidden');
  }

  const moonPanel = $('#ov-moon-panel');
  const moonInfo = $('#ov-moon-info');
  if (moon && moonPanel && moonInfo) {
    moonPanel.classList.remove('hidden');
    const mEco = getMoonEconomy(moon, planet);
    const mUsed = getMoonUsedFields(moon);
    const mTotal = getMoonTotalFields(moon);
    moonInfo.innerHTML = `
      <div class="moon-head-row">
        <div class="moon-visual" style="margin:0;width:70px;height:70px"></div>
        <div class="moon-info">
          <h3>🌙 ${escapeHtml(moon.name)}</h3>
          <small>Campos: ${mUsed} / ${mTotal}</small>
          <small>Energía: ${fmt(mEco.energyProduced)} prod / ${fmt(mEco.energyConsumed)} cons</small>
        </div>
      </div>
      <button type="button" class="mk-btn mk-btn-primary mk-btn-block mk-btn-sm" onclick="switchView('moon')">Ir a la luna</button>
    `;
  } else if (moonPanel) {
    moonPanel.classList.add('hidden');
  }
}
function sign(n) { return (n >= 0 ? '+' : '') + Math.round(n * 100) + '%'; }

function resIcon(k) { return (RES_META[k] && RES_META[k].icon) || '•'; }
function shortDesc(text) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  const sentence = s.match(/^(.{20,118}?[\.;:])(\s|$)/);
  if (sentence) return sentence[1];
  if (s.length <= 112) return s;
  const cut = s.slice(0, 112);
  const space = cut.lastIndexOf(' ');
  return cut.slice(0, space > 60 ? space : 112).replace(/[,;:.\s]+$/, '') + '…';
}
function cardDescHtml(def) {
  const full = (def && def.desc) || '';
  if (!full) return '';
  return `<div class="card-desc" title="${escapeHtml(full)}">${escapeHtml(shortDesc(full))}</div>`;
}
function defIconHtml(def) {
  if (!def) return '';
  const emoji = `<span class="card-emoji">${def.icon || '❔'}</span>`;
  if (!def.img) return `<div class="card-icon">${emoji}</div>`;
  return `<div class="card-icon has-img"><img src="${def.img}" alt="${escapeHtml(def.name || '')}" loading="lazy" onerror="this.parentElement.classList.remove('has-img');this.remove()">${emoji}</div>`;
}
function costChipsHtml(planet, cost) {
  const out = [];
  for (const k in cost) if (cost[k] > 0) {
    const ok = planet ? hasResourceForCost(planet, k, cost[k]) : false;
    out.push(`<span class="cost-chip ${ok ? 'ok' : 'insufficient'}">${resIcon(k)} ${fmt(cost[k])}</span>`);
  }
  return out.join('');
}
function rapidFireText(def) {
  if (!def || !def.rf) return '';
  const parts = Object.keys(def.rf).map(k => {
    const target = SHIPS[k] || DEFENSES[k];
    return `×${def.rf[k]} ${target ? target.name : k}`;
  });
  return parts.length ? `<div class="card-rf">🎯 Fuego rápido: ${parts.join(' · ')}</div>` : '';
}

function renderResourceCards() {
  const planet = getCurrentPlanet(); if (!planet) return;
  const container = $('#res-cards'); container.innerHTML = '';
  const eco = getPlanetEconomy(planet);
  const prodTech = { iron: 'metal_prod', crystal: 'crystal_prod', deuterium: 'hydrogen_prod', norio: 'semicrystal_prod' };
  ['iron','crystal','deuterium','norio','solar'].forEach(key => {
    const def = BUILDINGS[key]; const level = planet.buildings[key] || 0;
    const cost = costForLevel(def, level);
    const bonus = getTempBonusForBuilding(planet, def);
    const queued = planet.buildQueue.find(q => q.building === key);
    const noFields = usedFields(planet) >= totalFields(planet) && !queued;
    const canAffordNow = canAfford(planet, cost);
    const timeMs = buildTimeForLevel(def, level, planetBuildCtx(planet));
    let actionHtml;
    if (queued) actionHtml = `<div class="card-progress" data-q-building="${key}">Mejorando a nv ${queued.levelTo} · <span class="q-time">${fmtTime(queued.finishAt - now())}</span></div><div class="progress-bar" data-q-bar="${key}"><div style="width:${calcProgress(queued)}%"></div></div>`;
    else { const disabled = !canAffordNow || noFields; let reason = ''; if (noFields) reason = 'Sin campos'; else if (!canAffordNow) reason = 'Recursos insuficientes'; actionHtml = `<div class="card-action"><button type="button" class="mk-btn mk-btn-primary mk-btn-block btn-upgrade" data-building="${key}" ${disabled ? 'disabled' : ''}>${disabled ? reason : 'DESARROLLAR · ' + fmtTime(timeMs)}</button></div>`; }
    let statsHtml;
    if (key === 'solar') {
      const prod = productionForLevel(def, level, bonus, 0, getResearch(planet, 'energy'));
      statsHtml = `<div class="card-stats"><div class="stat"><span>Energía/h</span><strong>${fmt(prod)}</strong></div><div class="stat"><span>Consumo</span><strong>0</strong></div></div>`;
    } else {
      const raw = productionForLevel(def, level, bonus) * (1 + getResearch(planet, prodTech[key]) * 0.02);
      const prod = raw * eco.efficiency;
      const energy = energyForLevel(def, level);
      statsHtml = `<div class="card-stats"><div class="stat"><span>Producción/h</span><strong>${fmt(prod)}/h</strong></div><div class="stat"><span>Consumo energía</span><strong>${fmt(energy)}/h</strong></div></div>`;
    }
    const card = document.createElement('div'); card.className = 'card mk-card';
    card.innerHTML = `<div class="card-head">${defIconHtml(def)}<div class="card-title"><h3>${def.name}</h3><small>Nivel actual</small></div><div class="card-level">Nv ${level}</div></div>${cardDescHtml(def)}${statsHtml}<div class="card-cost"><small style="width:100%;color:var(--mk-muted)">Coste nivel ${level + 1}:</small>${costChipsHtml(planet, cost)}</div>${actionHtml}`;
    container.appendChild(card);
  });
  container.querySelectorAll('.btn-upgrade').forEach(btn => {
    btn.addEventListener('click', () => {
      const planet = getCurrentPlanet();
      const res = startBuildingUpgrade(planet, btn.dataset.building);
      if (!res.ok) showToast(res.msg, 'error'); else { showToast('Construcción iniciada', 'success'); saveGame(); renderAll(); }
    });
  });
}
function renderFacilities() {
  const planet = getCurrentPlanet(); if (!planet) return;
  const container = $('#fac-cards'); container.innerHTML = '';
  const facilityKeys = ['store_iron','store_crystal','store_deuterium','store_norio','lab','robot_factory','hangar','nanobots','university','energy_plant','embassy','silo','terraform'];
  const effectText = {
    lab: 'Cada nivel reduce un 10% el tiempo de investigación.',
    robot_factory: 'Cada nivel reduce un 8% el tiempo de construcción de estructuras.',
    hangar: 'Cada nivel reduce un 10% el tiempo de fabricación de naves y defensas.',
    nanobots: 'Cada nivel reduce un 15% el tiempo de estructuras, naves y defensas.',
    university: 'Cada nivel reduce un 8% el tiempo de investigación.',
    embassy: 'Cada nivel aporta +10.000 deuterio/h.',
    silo: 'Cada nivel almacena 5 misiles interplanetarios o 10 de intercepción.',
    terraform: 'Cada nivel añade +7 campos al planeta.'
  };
  facilityKeys.forEach(key => {
    const def = BUILDINGS[key]; if (!def) return;
    const level = planet.buildings[key] || 0;
    const cost = costForLevel(def, level);
    const queued = planet.buildQueue.find(q => q.building === key);
    const rc = checkRequirements(planet, def.req);
    const noFields = usedFields(planet) >= totalFields(planet) && !queued;
    const canAffordNow = canAfford(planet, cost);
    let statsHtml = '';
    if (def.category === 'storage') {
      const curCap = storageCapacity(planet, def.storageResource);
      const growth = def.growth || 2;
      const nextCap = level === 0 ? def.baseStorage : Math.floor(def.baseStorage * Math.pow(growth, level + 1));
      statsHtml = `<div class="card-stats"><div class="stat"><span>Capacidad actual</span><strong>${fmt(curCap)}</strong></div><div class="stat"><span>Siguiente</span><strong>${fmt(nextCap)}</strong></div></div>`;
    } else if (key === 'terraform') {
      const per = (def.fieldsPerLevel || 7);
      statsHtml = `<div class="card-stats"><div class="stat"><span>Campos extra</span><strong>+${level * per}</strong></div><div class="stat"><span>Siguiente</span><strong>+${(level + 1) * per}</strong></div></div>`;
    } else if (key === 'energy_plant') {
      const prod = productionForLevel(def, level, 0, 0, getResearch(planet, 'energy'));
      statsHtml = `<div class="card-stats"><div class="stat"><span>Energía/h</span><strong>${fmt(prod)}</strong></div><div class="stat"><span>Deuterio/h</span><strong>${fmt((def.deutUse || 0) * level)}</strong></div></div>`;
    } else if (key === 'silo') {
      statsHtml = `<div class="card-stats"><div class="stat"><span>Capacidad de silo</span><strong>${fmt(level * 10)}</strong></div><div class="stat"><span>Usado</span><strong>${fmt(missileSpaceUsed(planet))}</strong></div></div>`;
    } else {
      statsHtml = `<div class="card-stats"><div class="stat"><span>Nivel</span><strong>${level}</strong></div><div class="stat"><span>Siguiente</span><strong>${level + 1}</strong></div></div>`;
    }
    let actionHtml;
    if (queued) actionHtml = `<div class="card-progress" data-q-building="${key}">Mejorando a nv ${queued.levelTo} · <span class="q-time">${fmtTime(queued.finishAt - now())}</span></div><div class="progress-bar" data-q-bar="${key}"><div style="width:${calcProgress(queued)}%"></div></div>`;
    else {
      let disabled = false, reason = '';
      if (!rc.ok) { disabled = true; reason = rc.msg; }
      else if (noFields) { disabled = true; reason = 'Sin campos'; }
      else if (!canAffordNow) { disabled = true; reason = 'Recursos insuficientes'; }
      const timeMs = buildTimeForLevel(def, level, planetBuildCtx(planet));
      actionHtml = `${rc.ok ? '' : `<div class="card-req">⚠ ${rc.msg}</div>`}<div class="card-action"><button type="button" class="mk-btn mk-btn-primary mk-btn-block btn-upgrade-fac" data-building="${key}" ${disabled ? 'disabled' : ''}>${disabled ? reason : 'DESARROLLAR · ' + fmtTime(timeMs)}</button></div>`;
    }
    const effect = effectText[key] ? `<div class="card-effect">${effectText[key]}</div>` : '';
    const card = document.createElement('div'); card.className = 'card mk-card' + (rc.ok ? '' : ' card-locked');
    card.innerHTML = `<div class="card-head">${defIconHtml(def)}<div class="card-title"><h3>${def.name}</h3><small>Nivel actual</small></div><div class="card-level">Nv ${level}</div></div>${cardDescHtml(def)}${effect}${statsHtml}<div class="card-cost"><small style="width:100%;color:var(--mk-muted)">Coste nivel ${level + 1}:</small>${costChipsHtml(planet, cost)}</div>${actionHtml}`;
    container.appendChild(card);
  });
  container.querySelectorAll('.btn-upgrade-fac').forEach(btn => {
    btn.addEventListener('click', () => {
      const planet = getCurrentPlanet();
      const res = startBuildingUpgrade(planet, btn.dataset.building);
      if (!res.ok) showToast(res.msg, 'error'); else { showToast('Construcción iniciada', 'success'); saveGame(); renderAll(); }
    });
  });
}
function renderResearch() {
  const planet = getCurrentPlanet(); if (!planet) return;
  const statusEl = $('#research-status'); statusEl.innerHTML = '';
  if (planet.researchQueue.length === 0) { statusEl.className = 'research-status empty'; statusEl.innerHTML = `<div class="rs-icon">🔬</div><div class="rs-info"><strong>Laboratorio inactivo</strong><small>Sin investigaciones en curso</small></div>`; }
  else { const job = planet.researchQueue[0], def = RESEARCH[job.research]; statusEl.className = 'research-status'; statusEl.innerHTML = `<div class="rs-icon">${def.icon}</div><div class="rs-info"><strong>${def.name} → Nivel ${job.levelTo}</strong><small>${escapeHtml(shortDesc(def.desc || ''))}</small><div class="progress-bar"><div style="width:${calcProgress(job)}%"></div></div></div><div class="rs-time">${fmtTime(job.finishAt - now())}</div>`; }
  const container = $('#research-cards'); container.innerHTML = '';
  Object.keys(RESEARCH).forEach(key => {
    const def = RESEARCH[key]; const level = planet.research[key] || 0;
    const cost = costForLevel(def, level); const rc = checkRequirements(planet, def.req);
    const queued = planet.researchQueue.some(q => q.research === key);
    const labBusy = planet.researchQueue.length > 0 && !queued;
    const canAffordNow = canAfford(planet, cost);
    const maxed = def.maxLevel && def.maxLevel < 255 && level >= def.maxLevel;
    let actionHtml;
    if (queued) { const job = planet.researchQueue.find(q => q.research === key); actionHtml = `<div class="card-progress">Investigando nv ${job.levelTo} · ${fmtTime(job.finishAt - now())}</div><div class="progress-bar"><div style="width:${calcProgress(job)}%"></div></div>`; }
    else {
      let disabled = false, reason = '';
      if (!rc.ok) { disabled = true; reason = rc.msg; }
      else if (maxed) { disabled = true; reason = 'Nivel máximo alcanzado'; }
      else if (labBusy) { disabled = true; reason = 'Laboratorio ocupado'; }
      else if (!canAffordNow) { disabled = true; reason = cost.energy ? 'Energía insuficiente' : 'Recursos insuficientes'; }
      const timeMs = researchTimeForLevel(def, level, planetResearchCtx(planet));
      actionHtml = `${rc.ok ? '' : `<div class="card-req">⚠ ${rc.msg}</div>`}<div class="card-action"><button type="button" class="mk-btn mk-btn-primary mk-btn-block btn-research" data-research="${key}" ${disabled ? 'disabled' : ''}>${disabled ? reason : 'INVESTIGAR · ' + fmtTime(timeMs)}</button></div>`;
    }
    const maxLabel = def.maxLevel && def.maxLevel < 255 ? `<small>Nivel actual · máx ${def.maxLevel}</small>` : '<small>Nivel actual</small>';
    const card = document.createElement('div'); card.className = 'card mk-card' + (rc.ok ? '' : ' card-locked');
    card.innerHTML = `<div class="card-head">${defIconHtml(def)}<div class="card-title"><h3>${def.name}</h3>${maxLabel}</div><div class="card-level">Nv ${level}</div></div>${cardDescHtml(def)}<div class="card-cost"><small style="width:100%;color:var(--mk-muted)">Coste nivel ${level + 1}:</small>${costChipsHtml(planet, cost)}</div>${actionHtml}`;
    container.appendChild(card);
  });
  container.querySelectorAll('.btn-research').forEach(btn => {
    btn.addEventListener('click', () => {
      const planet = getCurrentPlanet();
      const res = startResearch(planet, btn.dataset.research);
      if (!res.ok) showToast(res.msg, 'error'); else { showToast('Investigación iniciada', 'success'); saveGame(); renderAll(); }
    });
  });
}
function renderShipyard() {
  const planet = getCurrentPlanet(); if (!planet) return;
  const statusEl = $('#shipyard-status'); statusEl.innerHTML = '';
  if (planet.shipQueue.length === 0) { statusEl.className = 'research-status empty'; statusEl.innerHTML = `<div class="rs-icon">🚀</div><div class="rs-info"><strong>Hangar inactivo</strong><small>Sin fabricación en curso</small></div>`; }
  else { const job = planet.shipQueue[0], def = SHIPS[job.ship]; if (def) { statusEl.className = 'research-status'; statusEl.innerHTML = `<div class="rs-icon">${def.icon}</div><div class="rs-info"><strong>${job.qty} × ${def.name}</strong><small>En fabricación</small><div class="progress-bar"><div style="width:${calcProgress(job)}%"></div></div></div><div class="rs-time">${fmtTime(job.finishAt - now())}</div>`; } else { statusEl.className = 'research-status empty'; statusEl.innerHTML = `<div class="rs-icon">🚀</div><div class="rs-info"><strong>Hangar inactivo</strong></div>`; } }
  const container = $('#shipyard-cards'); container.innerHTML = '';
  const catNames = { transport: 'Transporte', military: 'Militar', special: 'Especial' };
  Object.keys(SHIPS).forEach(key => {
    const def = SHIPS[key]; const owned = planet.ships[key] || 0;
    const rc = checkRequirements(planet, def.req);
    const canAffordOne = canAfford(planet, def.cost);
    const queued = planet.shipQueue.find(q => q.ship === key);
    const stats = `<div class="card-stats"><div class="stat"><span>Ataque</span><strong>${fmt(def.attack)}</strong></div><div class="stat"><span>Escudo</span><strong>${fmt(def.shield)}</strong></div><div class="stat"><span>Blindaje</span><strong>${fmt(def.armor)}</strong></div><div class="stat"><span>Velocidad</span><strong>${fmt(def.speed)}</strong></div><div class="stat"><span>Carga</span><strong>${fmt(def.cargo)}</strong></div><div class="stat"><span>Consumo</span><strong>${fmt(def.fuel)}</strong></div><div class="stat"><span>Motor</span><strong>${escapeHtml(def.motorText || '—')}</strong></div><div class="stat"><span>En propiedad</span><strong>${owned}</strong></div></div>`;
    let extraHtml = '';
    if (key === 'satelite_solar') {
      const perSatEnergy = satelliteEnergyForPlanet(planet);
      const totalEnergy = owned * perSatEnergy;
      const totalFuel = owned * SATELLITE_FUEL_PER_UNIT;
      extraHtml = `<div class="card-effect">⚡ +${fmt(perSatEnergy)} energía/h por unidad · ⚗ Consume ${fmt(SATELLITE_FUEL_PER_UNIT)} deuterio/h por unidad${owned > 0 ? ` · En propiedad: +${fmt(totalEnergy)} energía/h y −${fmt(totalFuel)} deuterio/h` : ''}</div>`;
    }
    let actionHtml;
    if (queued) actionHtml = `<div class="card-progress">Fabricando ${queued.qty} · ${fmtTime(queued.finishAt - now())}</div><div class="progress-bar"><div style="width:${calcProgress(queued)}%"></div></div>`;
    else if (!rc.ok) actionHtml = `<div class="card-req">⚠ ${rc.msg}</div>`;
    else actionHtml = `<div class="qty-input"><button type="button" data-qty="1" data-target="${key}">1</button><button type="button" data-qty="5" data-target="${key}">5</button><button type="button" data-qty="10" data-target="${key}">10</button><input class="mk-input" type="number" min="1" value="1" inputmode="numeric" data-qty-input="${key}"></div><div class="card-action"><button type="button" class="mk-btn mk-btn-primary mk-btn-block btn-build-ship" data-ship="${key}" ${canAffordOne ? '' : 'disabled'}>${canAffordOne ? 'FABRICAR' : 'Recursos insuficientes'}</button></div>`;
    const card = document.createElement('div'); card.className = 'card mk-card' + (rc.ok ? '' : ' card-locked');
    card.innerHTML = `<div class="card-head">${defIconHtml(def)}<div class="card-title"><h3>${def.name}</h3><small>${catNames[def.category] || def.category || ''}</small></div></div>${cardDescHtml(def)}${stats}${extraHtml}${rapidFireText(def)}<div class="card-cost">${costChipsHtml(planet, def.cost)}</div>${actionHtml}`;
    container.appendChild(card);
  });
  container.querySelectorAll('[data-qty]').forEach(btn => { btn.addEventListener('click', () => { const inp = container.querySelector(`[data-qty-input="${btn.dataset.target}"]`); if (inp) inp.value = btn.dataset.qty; }); });
  container.querySelectorAll('.btn-build-ship').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.ship; const inp = container.querySelector(`[data-qty-input="${key}"]`);
      const qty = Math.max(1, parseInt(inp?.value || '1', 10) || 1);
      const planet = getCurrentPlanet();
      const res = startShipBuild(planet, key, qty);
      if (!res.ok) showToast(res.msg, 'error'); else { showToast(`Fabricando ${qty} × ${SHIPS[key].name}`, 'success'); saveGame(); renderAll(); }
    });
  });
}
function renderDefenses() {
  const planet = getCurrentPlanet(); if (!planet) return;
  const statusEl = $('#def-status'); statusEl.innerHTML = '';
  if (planet.defenseQueue.length === 0) { statusEl.className = 'research-status empty'; statusEl.innerHTML = `<div class="rs-icon">🛡</div><div class="rs-info"><strong>Defensa planetaria inactiva</strong><small>Sin construcción en curso</small></div>`; }
  else { const job = planet.defenseQueue[0], def = DEFENSES[job.defense]; statusEl.className = 'research-status'; statusEl.innerHTML = `<div class="rs-icon">${def.icon}</div><div class="rs-info"><strong>${job.qty} × ${def.name}</strong><small>En construcción</small><div class="progress-bar"><div style="width:${calcProgress(job)}%"></div></div></div><div class="rs-time">${fmtTime(job.finishAt - now())}</div>`; }
  const container = $('#def-cards'); container.innerHTML = '';
  const siloCap = (planet.buildings.silo || 0) * 10;
  const siloUsed = missileSpaceUsed(planet);
  Object.keys(DEFENSES).forEach(key => {
    const def = DEFENSES[key]; const owned = planet.defenses[key] || 0;
    const rc = checkRequirements(planet, def.req);
    const canAffordOne = canAfford(planet, def.cost);
    const queued = planet.defenseQueue.find(q => q.defense === key);
    const maxed = def.max && owned >= def.max;
    const siloFull = def.missile && (siloCap <= 0 || siloUsed + (def.space || 1) > siloCap);
    const stats = `<div class="card-stats"><div class="stat"><span>Ataque</span><strong>${fmt(def.attack)}</strong></div><div class="stat"><span>Escudo</span><strong>${fmt(def.shield)}</strong></div><div class="stat"><span>Blindaje</span><strong>${fmt(def.armor)}</strong></div><div class="stat"><span>En propiedad</span><strong>${owned}</strong></div></div>`;
    const extra = [];
    if (def.max) extra.push(`Máximo por planeta: ${def.max}`);
    if (def.missile) extra.push(`Ocupa ${def.space || 1} de espacio de silo · Silo: ${fmt(siloUsed)}/${fmt(siloCap)}`);
    const extraHtml = extra.length ? `<div class="card-effect">${extra.join(' · ')}</div>` : '';
    let actionHtml;
    if (queued) actionHtml = `<div class="card-progress">Construyendo ${queued.qty} · ${fmtTime(queued.finishAt - now())}</div><div class="progress-bar"><div style="width:${calcProgress(queued)}%"></div></div>`;
    else if (!rc.ok) actionHtml = `<div class="card-req">⚠ ${rc.msg}</div>`;
    else if (maxed) actionHtml = `<div class="card-req">Máximo ${def.max} por planeta</div>`;
    else if (siloFull) actionHtml = `<div class="card-req">⚠ ${def.missile && siloCap <= 0 ? 'Requiere Silo' : 'Silo lleno'}</div>`;
    else actionHtml = `<div class="qty-input"><button type="button" data-dqty="1" data-target="${key}">1</button><button type="button" data-dqty="5" data-target="${key}">5</button><button type="button" data-dqty="10" data-target="${key}">10</button><input class="mk-input" type="number" min="1" value="1" inputmode="numeric" data-dqty-input="${key}"></div><div class="card-action"><button type="button" class="mk-btn mk-btn-primary mk-btn-block btn-build-def" data-defense="${key}" ${canAffordOne ? '' : 'disabled'}>${canAffordOne ? 'CONSTRUIR' : 'Recursos insuficientes'}</button></div>`;
    const card = document.createElement('div'); card.className = 'card mk-card' + (rc.ok ? '' : ' card-locked');
    card.innerHTML = `<div class="card-head">${defIconHtml(def)}<div class="card-title"><h3>${def.name}</h3><small>${def.missile ? 'Misil' : 'Defensa'}</small></div></div>${cardDescHtml(def)}${stats}${rapidFireText(def)}${extraHtml}<div class="card-cost">${costChipsHtml(planet, def.cost)}</div>${actionHtml}`;
    container.appendChild(card);
  });
  container.querySelectorAll('[data-dqty]').forEach(btn => { btn.addEventListener('click', () => { const inp = container.querySelector(`[data-dqty-input="${btn.dataset.target}"]`); if (inp) inp.value = btn.dataset.dqty; }); });
  container.querySelectorAll('.btn-build-def').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.defense; const inp = container.querySelector(`[data-dqty-input="${key}"]`);
      const qty = Math.max(1, parseInt(inp?.value || '1', 10) || 1);
      const planet = getCurrentPlanet();
      const res = startDefenseBuild(planet, key, qty);
      if (!res.ok) showToast(res.msg, 'error'); else { showToast(`Construyendo ${qty} × ${DEFENSES[key].name}`, 'success'); saveGame(); renderAll(); }
    });
  });
}

function renderMoonView() {
  const container = $('#moon-content'); if (!container) return;
  const planet = getCurrentPlanet();
  const moon = planet ? state.moons[planet.coord] : null;
  const titleEl = $('#moon-title');
  const subEl = $('#moon-sub');
  if (!moon) {
    if (titleEl) titleEl.textContent = '🌙 Luna';
    if (subEl) subEl.textContent = 'Sin luna en este planeta';
    container.innerHTML = `
      <div class="moon-empty">
        <div class="me-icon">🌙</div>
        <h3>No hay luna</h3>
        <p>Las lunas se forman cuando hay batallas con muchos escombros (al menos 50.000 recursos entre hierro y cristal).</p>
        <p>La probabilidad depende del tamaño de los escombros acumulados en el planeta: hasta un 20% con 1.000.000 de recursos.</p>
        <small>Cuando se forme una luna en tu planeta, aparecerá aquí.</small>
      </div>
    `;
    return;
  }
  if (titleEl) titleEl.textContent = `🌙 ${moon.name}`;
  if (subEl) subEl.textContent = `Luna de ${moon.planetName} (${moon.coord}) · ${getMoonUsedFields(moon)} / ${getMoonTotalFields(moon)} campos`;

  const mEco = getMoonEconomy(moon, planet);
  const mUsed = getMoonUsedFields(moon);
  const mTotal = getMoonTotalFields(moon);
  const moonStats = Object.keys(MOON_BUILDINGS).map(k => `<div class="stat"><span>${MOON_BUILDINGS[k].name}</span><strong>Nv ${moon.buildings[k] || 0}</strong></div>`).join('');

  let html = `
    <div class="moon-head-row">
      <div class="moon-visual"></div>
      <div class="moon-info">
        <h3>${escapeHtml(moon.name)}</h3>
        <small>Campos: ${mUsed} / ${mTotal} (${mTotal - mUsed} libres)</small>
        <small>Energía: ${fmt(mEco.energyProduced)} prod / ${fmt(mEco.energyConsumed)} cons</small>
        ${mEco.energyBalance < 0 ? '<small style="color:var(--g-danger)">⚠ Déficit energético</small>' : ''}
      </div>
    </div>
    <div class="moon-stats">${moonStats}</div>
    <h3 style="font-size:14px;color:var(--mk-fg);margin-top:14px">🏗 Edificios lunares</h3>
    <div class="cards-grid" id="moon-buildings-cards"></div>
  `;
  container.innerHTML = html;

  const cardsContainer = document.getElementById('moon-buildings-cards');
  if (!cardsContainer) return;
  Object.keys(MOON_BUILDINGS).forEach(key => {
    const def = MOON_BUILDINGS[key];
    const level = moon.buildings[key] || 0;
    const cost = costForLevel(def, level);
    const queued = moon.buildQueue.find(q => q.building === key);
    const rc = checkRequirements(moon, def.req);
    const noFields = mUsed >= mTotal && !queued;
    const canAffordNow = planet ? canAfford(planet, cost) : false;
    const timeMs = buildTimeForLevel(def, level, planetBuildCtx(planet));
    let actionHtml;
    if (queued) actionHtml = `<div class="card-progress" data-q-building="${key}">Mejorando a nv ${queued.levelTo} · <span class="q-time">${fmtTime(queued.finishAt - now())}</span></div><div class="progress-bar" data-q-bar="${key}"><div style="width:${calcProgress(queued)}%"></div></div>`;
    else {
      let disabled = false, reason = '';
      if (!rc.ok) { disabled = true; reason = rc.msg; }
      else if (noFields) { disabled = true; reason = 'Sin campos lunares'; }
      else if (!canAffordNow) { disabled = true; reason = 'Recursos insuficientes'; }
      actionHtml = `${rc.ok ? '' : `<div class="card-req">⚠ ${rc.msg}</div>`}<div class="card-action"><button type="button" class="mk-btn mk-btn-primary mk-btn-block btn-moon-upgrade" data-moon-building="${key}" ${disabled ? 'disabled' : ''}>${disabled ? reason : 'DESARROLLAR · ' + fmtTime(timeMs)}</button></div>`;
    }
    const card = document.createElement('div');
    card.className = 'card mk-card' + (rc.ok ? '' : ' card-locked');
    card.innerHTML = `<div class="card-head">${defIconHtml(def)}<div class="card-title"><h3>${def.name}</h3><small>Nivel actual · se paga desde el planeta base</small></div><div class="card-level">Nv ${level}</div></div>${cardDescHtml(def)}<div class="card-cost"><small style="width:100%;color:var(--mk-muted)">Coste nivel ${level + 1}:</small>${costChipsHtml(planet, cost)}</div>${actionHtml}`;
    cardsContainer.appendChild(card);
  });
  cardsContainer.querySelectorAll('.btn-moon-upgrade').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.moonBuilding;
      const res = startMoonBuildingUpgrade(moon.coord, key);
      if (!res.ok) showToast(res.msg, 'error');
      else { showToast('Construcción lunar iniciada', 'success'); saveGame(); renderAll(); renderMoonView(); }
    });
  });
}

function renderFleetView() {
  const planet = getCurrentPlanet(); if (!planet) return;
  ui.selectedShips = {};
  renderFleetShips(); renderFleetSelected(); renderFleetForm(); renderFleetActive();
}
function renderFleetShips() {
  const planet = getCurrentPlanet(); if (!planet) return;
  const container = $('#fleet-ships'); container.innerHTML = '';
  Object.keys(SHIPS).forEach(key => {
    const def = SHIPS[key]; const count = planet.ships[key] || 0;
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'fleet-ship-chip' + (count === 0 ? ' empty' : '');
    chip.dataset.ship = key;
    const imgHtml = def.img ? `<img src="${def.img}" alt="" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='inline'"><span class="fsc-emoji" style="display:none">${def.icon}</span>` : `<span class="fsc-emoji">${def.icon}</span>`;
    chip.innerHTML = `<span class="fsc-icon">${imgHtml}</span><span class="fsc-name">${def.name}</span><span class="fsc-count">${count}</span>`;
    if (count > 0) chip.addEventListener('click', () => {
      if (ui.selectedShips[key]) delete ui.selectedShips[key];
      else ui.selectedShips[key] = 1;
      renderFleetSelected(); syncFleetChips(); updateFleetSummary();
    });
    container.appendChild(chip);
  });
}
function syncFleetChips() {
  const planet = getCurrentPlanet(); if (!planet) return;
  document.querySelectorAll('.fleet-ship-chip').forEach(chip => {
    const key = chip.dataset.ship; if (!key) return;
    const max = planet.ships[key] || 0;
    const qty = ui.selectedShips[key] || 0;
    chip.classList.toggle('selected', qty > 0);
    const cnt = chip.querySelector('.fsc-count');
    if (cnt) cnt.textContent = qty > 0 ? `${qty}/${max}` : String(max);
  });
}
function renderFleetSelected() {
  const container = $('#fleet-selected'); if (!container) return;
  const planet = getCurrentPlanet(); if (!planet) return;
  const keys = Object.keys(ui.selectedShips || {}).filter(k => (ui.selectedShips[k] || 0) > 0 && SHIPS[k] && (planet.ships[k] || 0) > 0);
  if (!keys.length) { container.classList.add('hidden'); container.innerHTML = ''; return; }
  container.classList.remove('hidden');
  container.innerHTML = `<div class="fleet-sel-title">Cantidad a enviar</div>` + keys.map(key => {
    const def = SHIPS[key];
    const max = planet.ships[key] || 0;
    const qty = Math.min(max, Math.max(1, ui.selectedShips[key] || 1));
    const imgHtml = def.img ? `<img src="${def.img}" alt="" loading="lazy">` : `<span class="fsc-emoji">${def.icon || '🚀'}</span>`;
    return `<div class="fleet-sel-row" data-ship="${key}">
      <div class="fsr-info"><span class="fsr-icon">${imgHtml}</span><div class="fsr-text"><strong>${escapeHtml(def.name)}</strong><small class="fsr-count">${qty} / ${max}</small></div></div>
      <div class="fsr-controls">
        <button type="button" class="fsr-btn" data-ship-qty="minus" data-ship="${key}" aria-label="Quitar una">−</button>
        <input class="mk-input fsr-input" type="number" inputmode="numeric" min="1" max="${max}" value="${qty}" data-ship-input="${key}" aria-label="Cantidad de ${escapeHtml(def.name)}">
        <button type="button" class="fsr-btn" data-ship-qty="plus" data-ship="${key}" aria-label="Añadir una">+</button>
        <button type="button" class="fsr-btn fsr-max" data-ship-qty="max" data-ship="${key}">MÁX</button>
        <button type="button" class="fsr-btn fsr-remove" data-ship-qty="remove" data-ship="${key}" aria-label="Quitar ${escapeHtml(def.name)}">✕</button>
      </div>
    </div>`;
  }).join('');
  container.onclick = (e) => {
    const btn = e.target.closest('[data-ship-qty]'); if (!btn) return;
    const key = btn.dataset.ship, action = btn.dataset.shipQty;
    const planetNow = getCurrentPlanet(); if (!planetNow) return;
    const max = planetNow.ships[key] || 0;
    if (action === 'remove') { delete ui.selectedShips[key]; renderFleetSelected(); syncFleetChips(); updateFleetSummary(); return; }
    if (max <= 0) { delete ui.selectedShips[key]; renderFleetSelected(); syncFleetChips(); updateFleetSummary(); return; }
    let qty = ui.selectedShips[key] || 1;
    if (action === 'minus') qty = Math.max(1, qty - 1);
    else if (action === 'plus') qty = Math.min(max, qty + 1);
    else if (action === 'max') qty = max;
    ui.selectedShips[key] = Math.max(1, Math.min(max, qty));
    const inp = container.querySelector(`[data-ship-input="${key}"]`);
    if (inp) inp.value = ui.selectedShips[key];
    const row = container.querySelector(`.fleet-sel-row[data-ship="${key}"]`);
    const countEl = row ? row.querySelector('.fsr-count') : null;
    if (countEl) countEl.textContent = `${ui.selectedShips[key]} / ${max}`;
    syncFleetChips(); updateFleetSummary();
  };
  container.oninput = (e) => {
    const inp = e.target.closest('[data-ship-input]'); if (!inp) return;
    const key = inp.dataset.shipInput;
    const planetNow = getCurrentPlanet(); if (!planetNow) return;
    if (inp.value === '') return;
    const max = planetNow.ships[key] || 0;
    let val = parseInt(inp.value, 10);
    if (!Number.isFinite(val)) return;
    val = Math.max(1, Math.min(max, val));
    ui.selectedShips[key] = val;
    const row = container.querySelector(`.fleet-sel-row[data-ship="${key}"]`);
    const countEl = row ? row.querySelector('.fsr-count') : null;
    if (countEl) countEl.textContent = `${val} / ${max}`;
    syncFleetChips(); updateFleetSummary();
  };
  container.onchange = (e) => {
    const inp = e.target.closest('[data-ship-input]'); if (!inp) return;
    const key = inp.dataset.shipInput;
    const planetNow = getCurrentPlanet(); if (!planetNow) return;
    const max = planetNow.ships[key] || 0;
    let val = parseInt(inp.value, 10);
    if (!Number.isFinite(val) || val < 1) val = 1;
    val = Math.min(max, val);
    if (max <= 0) { delete ui.selectedShips[key]; renderFleetSelected(); syncFleetChips(); updateFleetSummary(); return; }
    ui.selectedShips[key] = val;
    inp.value = val;
    const row = container.querySelector(`.fleet-sel-row[data-ship="${key}"]`);
    const countEl = row ? row.querySelector('.fsr-count') : null;
    if (countEl) countEl.textContent = `${val} / ${max}`;
    syncFleetChips(); updateFleetSummary();
  };
}

function renderFleetForm() {
  const missionSel = $('#fleet-mission'); const hint = $('#fleet-mission-hint');
  const updateHint = () => {
    hint.textContent = {
      attack:'Ataque al planeta objetivo. Se resolverá combate.',
      spy:'Envía sondas de espionaje para obtener información.',
      transport:'Transporta recursos al destino (las naves regresan vacías).',
      deploy:'Mueve naves y recursos a otro planeta TUYO. Las naves quedan en el destino.',
      colonize:'Requiere colonizador y Tecnología de Colonización.',
      recycle:'Recoge escombros del destino con recicladores o recicladores grandes.',
      explore:'Exploración: devuelve recursos aleatorios.'
    }[missionSel.value] || '';
  };
  // FIX: usar onchange en vez de addEventListener para no acumular listeners
  missionSel.onchange = () => { updateHint(); updateFleetSummary(); };
  updateHint(); updateFleetSummary();
}
function updateFleetSummary() {
  const planet = getCurrentPlanet(); if (!planet) return;
  const summary = $('#fleet-summary'); if (!summary) return;
  const mission = $('#fleet-mission').value;
  const destCoord = `${$('#fleet-g').value}:${$('#fleet-s').value}:${$('#fleet-p').value}`;
  const ships = ui.selectedShips || {};
  const count = fleetShipCount(ships);
  if (count === 0) {
    // FIX: avisos contextuales cuando no hay naves seleccionadas
    let warn = '';
    if (mission === 'spy') {
      const hasSonda = (planet.ships.sonda_espionaje || 0) > 0;
      warn = hasSonda
        ? '👉 Selecciona la <strong>sonda de espionaje</strong> en la lista de naves'
        : '⚠ No tienes sondas. Investiga <strong>Espionaje nv 1</strong> y fabrica una sonda en el <strong>Hangar</strong>.';
    } else if (mission === 'colonize') {
      const hasCol = (planet.ships.colonizador || 0) > 0;
      warn = hasCol
        ? '👉 Selecciona el <strong>colonizador</strong>'
        : '⚠ Necesitas un <strong>colonizador</strong> (requiere Tecnología de Colonización)';
    } else if (mission === 'recycle') {
      const hasRec = (planet.ships.reciclador || 0) > 0 || (planet.ships.reciclador_grande || 0) > 0;
      warn = hasRec ? '👉 Selecciona el <strong>reciclador</strong> o el <strong>reciclador grande</strong>' : '⚠ Necesitas un <strong>reciclador</strong> o un <strong>reciclador grande</strong>';
    }
    summary.innerHTML = `<div class="fs-row"><span>Selecciona naves para ver estimación</span></div>`
      + (warn ? `<div class="fs-row"><span style="color:var(--g-warn)">${warn}</span></div>` : '');
    return;
  }
  const dist = distanceBetween(planet.coord, destCoord);
  const fuel = fleetFuelConsumption(ships, dist);
  const timeMs = fleetTravelTimeMs(ships, planet.coord, destCoord, planet);
  const cargoCap = fleetCargoCapacity(ships);
  const hasFuel = (planet.resources.deuterium || 0) >= fuel;
  summary.innerHTML = `<div class="fs-row"><span>Distancia</span><strong>${dist}</strong></div><div class="fs-row"><span>Tiempo de viaje</span><strong>${fmtTime(timeMs)}</strong></div><div class="fs-row"><span>Combustible</span><strong style="color:${hasFuel ? 'var(--g-ok)' : 'var(--g-danger)'}">${fmt(fuel)} ⚗</strong></div><div class="fs-row"><span>Capacidad de carga</span><strong>${fmt(cargoCap)}</strong></div><div class="fs-row"><span>Naves</span><strong>${count}</strong></div>`;
  if (!hasFuel) summary.innerHTML += `<div class="fs-warn">⚠ Deuterio insuficiente</div>`;
  if (isProtected()) summary.innerHTML += `<div class="fs-row"><span style="color:var(--g-ok)">🛡 Protección de principiantes activa: los ataques enemigos están bloqueados</span></div>`;
  if (mission === 'spy' && !(ships.sonda_espionaje > 0)) summary.innerHTML += `<div class="fs-warn">⚠ Necesitas sonda de espionaje (no has seleccionado ninguna)</div>`;
  if (mission === 'colonize') { const owned = Object.keys(state.playerPlanets).length; const maxP = maxPlanetsForPlayer(state.playerPlanets[state.homeCoord]); summary.innerHTML += `<div class="fs-row"><span>Planetas</span><strong>${owned}/${maxP}</strong></div>`; }
  if (mission === 'deploy') {
    const targetPlanet = state.universe.find(p => p.coord === destCoord);
    if (targetPlanet && targetPlanet.ownerId === state.id) {
      summary.innerHTML += `<div class="fs-row"><span>Destino</span><strong style="color:var(--g-ok)">✓ Tu planeta (${targetPlanet.name})</strong></div>`;
    } else {
      summary.innerHTML += `<div class="fs-warn">⚠ El destino no es tu planeta. Necesitas un planeta tuyo para desplegar.</div>`;
    }
  }
}
function renderFleetActive() {
  if (!state) return;
  const container = $('#fleet-active'); container.innerHTML = '';
  const active = state.fleets.filter(f => !f.isEnemy);
  if (!active.length) { container.innerHTML = `<div class="report-empty">Sin flotas activas.</div>`; return; }
  active.forEach(f => {
    const remaining = f.arriveAt - now();
    const missionLabel = f.returning ? '↩ Regreso' : missionName(f.mission);
    const missionClass = f.returning ? 'deploy' : f.mission;
    const total = f.arriveAt - f.startAt; const elapsed = now() - f.startAt;
    const pct = clamp((elapsed / total) * 100, 0, 100);
    const shipsText = Object.entries(f.ships).filter(([,c]) => c > 0).map(([k,c]) => `${c}×${SHIPS[k]?.name || k}`).join(', ');
    const canCancel = !f.returning && f.mission !== 'return';
    const actionsHtml = canCancel
      ? `<div class="fa-actions"><button type="button" class="mk-btn mk-btn-soft mk-btn-sm btn-cancel-fleet" data-fleet="${f.id}">Cancelar</button></div>`
      : `<div class="fa-actions"><span class="muted" style="font-size:12px">En regreso a casa</span></div>`;
    const div = document.createElement('div'); div.className = 'fleet-active-item';
    div.innerHTML = `<div class="fa-head"><strong>${f.from} → ${f.to}</strong><span class="fa-mission ${missionClass}">${missionLabel}</span></div><div class="fa-ships">${shipsText || '—'}</div><div class="fa-info">Sale: ${new Date(f.startAt).toLocaleTimeString('es-ES')} · Llega: ${new Date(f.arriveAt).toLocaleTimeString('es-ES')}</div><div class="fa-time">${fmtTime(remaining)}</div><div class="progress-bar"><div style="width:${pct}%"></div></div>${actionsHtml}`;
    container.appendChild(div);
  });
  container.querySelectorAll('.btn-cancel-fleet').forEach(btn => {
    btn.addEventListener('click', () => {
      const fid = btn.dataset.fleet; const idx = state.fleets.findIndex(f => f.id === fid);
      if (idx < 0) return; const f = state.fleets[idx];
      // Las flotas que ya regresan no se pueden cancelar (evita teletransportar naves/botín)
      if (f.returning || f.mission === 'return') return;
      const home = state.playerPlanets[f.from] || state.playerPlanets[state.homeCoord];
      if (!home) return;
      for (const k in f.ships) if (f.ships[k] > 0) home.ships[k] = (home.ships[k] || 0) + f.ships[k];
      for (const k of RESOURCES) if (f.cargo[k]) home.resources[k] = Math.min(storageCapacity(home, k), (home.resources[k] || 0) + f.cargo[k]);
      state.fleets.splice(idx, 1);
      saveGame(); renderFleetActive(); showToast('Flota cancelada', 'success');
    });
  });
}
function updateFleetActiveTimes() {
  if (!state) return;
  const active = state.fleets.filter(f => !f.isEnemy);
  const items = $$('#fleet-active .fleet-active-item');
  items.forEach((el, i) => {
    const f = active[i]; if (!f) return;
    const timeEl = el.querySelector('.fa-time'); if (timeEl) timeEl.textContent = fmtTime(f.arriveAt - now());
    const bar = el.querySelector('.progress-bar > div');
    if (bar) { const total = f.arriveAt - f.startAt; const elapsed = now() - f.startAt; bar.style.width = clamp((elapsed / total) * 100, 0, 100) + '%'; }
  });
}

function fillSystemSelect() {
  const sel = $('#sel-system'); sel.innerHTML = '';
  for (let i = 1; i <= SYSTEMS; i++) { const opt = document.createElement('option'); opt.value = i; opt.textContent = 'Sistema ' + i; sel.appendChild(opt); }
  sel.value = String(ui.systemSel);
}
function debrisAt(coord) {
  const d = state && state.debris && state.debris[coord];
  if (!d) return null;
  const iron = Math.max(0, Math.floor(d.iron || 0));
  const crystal = Math.max(0, Math.floor(d.crystal || 0));
  if (iron + crystal <= 0) return null;
  return { iron, crystal, total: iron + crystal };
}
function findRecyclerOrigin(targetCoord) {
  if (!state || !state.playerPlanets) return null;
  const current = getCurrentPlanet();
  const hasRec = p => p && p.ships && ((p.ships.reciclador || 0) > 0 || (p.ships.reciclador_grande || 0) > 0);
  if (current && current.coord !== targetCoord && hasRec(current)) return current;
  const others = Object.values(state.playerPlanets).filter(p => p && p.coord !== targetCoord && hasRec(p));
  if (others.length) return others[0];
  if (current && current.coord !== targetCoord) return current;
  return Object.values(state.playerPlanets).find(p => p && p.coord !== targetCoord) || null;
}
function planDebrisRecyclers(coord) {
  const debris = debrisAt(coord);
  if (!debris) return { ok: false, msg: 'No hay escombros en esas coordenadas' };
  const origin = findRecyclerOrigin(coord);
  if (!origin) return { ok: false, debris, msg: 'No tienes ningún planeta para enviar recicladores' };
  if (origin.coord === coord) return { ok: false, debris, origin, msg: 'Estás en ese planeta; cambia de planeta activo o coloniza otro para reciclar' };
  const smallAvail = (origin.ships && origin.ships.reciclador) || 0;
  const largeAvail = (origin.ships && origin.ships.reciclador_grande) || 0;
  if (smallAvail <= 0 && largeAvail <= 0) return { ok: false, debris, origin, msg: `No tienes recicladores disponibles en ${origin.name}` };
  const smallCap = SHIPS.reciclador.cargo || 1;
  const largeCap = SHIPS.reciclador_grande.cargo || 1;
  const ships = {};
  let remaining = debris.total;
  const smallSend = Math.min(smallAvail, Math.ceil(remaining / smallCap));
  if (smallSend > 0) { ships.reciclador = smallSend; remaining -= smallSend * smallCap; }
  if (remaining > 0) {
    const largeSend = Math.min(largeAvail, Math.ceil(remaining / largeCap));
    if (largeSend > 0) { ships.reciclador_grande = largeSend; remaining -= largeSend * largeCap; }
  }
  const insufficient = remaining > 0;
  return { ok: true, debris, origin, ships, insufficient };
}
function openDebrisModal(coord) {
  if (!state) return;
  const plan = planDebrisRecyclers(coord);
  ui.pendingDebrisCoord = coord;
  const info = $('#debris-info');
  const sendBtn = $('#debris-send');
  if (info) {
    const d = plan.debris || debrisAt(coord) || { iron: 0, crystal: 0, total: 0 };
    let html = `<div class="meta-row"><span>Coordenadas</span><strong>${escapeHtml(coord)}</strong></div><div class="meta-row"><span>⛏ Niobio</span><strong>${fmt(d.iron)}</strong></div><div class="meta-row"><span>💎 Germanio</span><strong>${fmt(d.crystal)}</strong></div><div class="meta-row"><span>Total escombros</span><strong>${fmt(d.total)}</strong></div>`;
    if (plan.ok) {
      const shipDesc = Object.entries(plan.ships).map(([k, c]) => `${fmt(c)} × ${SHIPS[k].name}`).join(' + ');
      html += `<div class="meta-row"><span>Origen</span><strong>${escapeHtml(plan.origin.name)} (${plan.origin.coord})</strong></div><div class="meta-row"><span>Recicladores a enviar</span><strong>${shipDesc}</strong></div>`;
      if (plan.insufficient) html += `<div class="fs-warn">⚠ No hay recicladores suficientes para recoger todos los escombros. Se enviarán todos los disponibles.</div>`;
    } else {
      html += `<div class="fs-warn">⚠ ${escapeHtml(plan.msg)}</div>`;
    }
    info.innerHTML = html;
  }
  if (sendBtn) {
    sendBtn.disabled = !plan.ok;
    sendBtn.textContent = plan.ok ? (plan.insufficient ? '♻ Enviar todos los disponibles' : '♻ Enviar recicladores') : 'Sin recicladores disponibles';
  }
  if (window.MobilKit) MobilKit.openDialog('#debris-modal');
}
function sendRecyclersToPendingDebris() {
  const coord = ui.pendingDebrisCoord;
  if (!coord) return;
  const plan = planDebrisRecyclers(coord);
  if (!plan.ok) { showToast(plan.msg, 'error'); return; }
  const res = sendFleet(plan.origin, coord, 'recycle', plan.ships, {});
  if (!res.ok) { showToast(res.msg, 'error'); return; }
  if (window.MobilKit) MobilKit.closeDialog();
  ui.pendingDebrisCoord = null;
  showToast(plan.insufficient ? 'Recicladores enviados (todos los disponibles)' : 'Recicladores enviados', 'success');
  saveGame(); updateTopbar(); renderGalaxyView();
}
function renderGalaxyView() {
  if (!state) return;
  const g = ui.galaxySel, s = ui.systemSel;
  const list = $('#orbit-list'); list.innerHTML = '';
  const planets = state.universe.filter(p => p.galaxy === g && p.system === s).sort((a, b) => a.position - b.position);
  planets.forEach(p => {
    const t = TEMP_TABLE[p.position];
    const isOwn = p.isPlayer && p.ownerId === state.id;
    const isEmpty = !p.ownerId;
    const moon = state.moons && state.moons[p.coord];
    const debris = debrisAt(p.coord);
    const row = document.createElement('div');
    row.className = 'orbit-row';
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'orbit-item' + (isOwn ? ' own' : '') + (isEmpty ? ' empty' : '');
    item.innerHTML = `<span class="orb-pos">${p.position}</span><span class="orb-planet" style="background: radial-gradient(circle at 35% 35%, ${p.color}, ${p.color2})"></span><span class="orb-info"><strong>${escapeHtml(p.name)}${moon ? '<span class="orb-moon-icon">🌙</span>' : ''}</strong><small>${p.coord} · ${t.name} · ${p.fieldsMax} campos${moon ? ' · Luna: ' + escapeHtml(moon.name) : ''}</small></span><span style="font-size:11px;color:${isOwn ? 'rgb(var(--mk-rgb-accent))' : isEmpty ? 'var(--mk-muted)' : 'var(--g-danger)'}">${isOwn ? '★ Tu planeta' : isEmpty ? 'Vacío' : escapeHtml(p.ownerName || 'IA')}</span>`;
    item.addEventListener('click', () => {
      const [pg, ps, pp] = p.coord.split(':');
      switchView('fleet');
      $('#fleet-g').value = pg; $('#fleet-s').value = ps; $('#fleet-p').value = pp;
      renderFleetView();
      if (isOwn) showToast(`Destino fijado: tu planeta ${p.name}`, 'info');
      else if (isEmpty) { $('#fleet-mission').value = 'colonize'; showToast('Destino fijado: planeta vacío (colonizar)', 'info'); }
      else { $('#fleet-mission').value = 'attack'; showToast('Destino fijado: ' + (p.ownerName || 'IA') + ' (atacar)', 'info'); }
      updateFleetSummary();
    });
    row.appendChild(item);
    if (debris) {
      const dbBtn = document.createElement('button');
      dbBtn.type = 'button';
      dbBtn.className = 'orb-debris';
      dbBtn.title = `Escombros en ${p.coord}: ⛏ ${fmt(debris.iron)} · 💎 ${fmt(debris.crystal)} (pulsa para enviar recicladores)`;
      dbBtn.setAttribute('aria-label', `Escombros en ${p.coord}, ${fmt(debris.total)} en total. Enviar recicladores`);
      dbBtn.innerHTML = `<span class="orb-debris-ico">♻</span><small>${fmt(debris.total)}</small>`;
      dbBtn.addEventListener('click', (e) => { e.stopPropagation(); openDebrisModal(p.coord); });
      row.appendChild(dbBtn);
    }
    list.appendChild(row);
  });
}

function renderAllianceView() {
  if (!state) return;
  const container = $('#alliance-content'); container.innerHTML = '';
  if (!state.alliance) {
    container.innerHTML = `
      <div class="mk-card alliance-card">
        <h3>Crear alianza</h3>
        <p class="muted">Forma una alianza con imperios IA.</p>
        <div class="mk-field"><span class="mk-label">Nombre de la alianza</span><input class="mk-input" type="text" id="alliance-name" maxlength="24" placeholder="Ej: Orden Estelar"></div>
        <div class="mk-field"><span class="mk-label">Etiqueta (2-5 letras)</span><input class="mk-input" type="text" id="alliance-tag" maxlength="5" placeholder="Ej: ORDE"></div>
        <div class="mk-field"><span class="mk-label">Emblema</span><div class="avatar-picker" id="alliance-emblem-picker"></div></div>
        <div class="alliance-actions"><button id="btn-create-alliance" class="mk-btn mk-btn-primary" type="button">🤝 Crear alianza</button></div>
      </div>`;
    const emblems = ['⭐','🛡','⚔','👑','🔥','🌌','🦅','🐉','⚡','☄'];
    const picker = document.getElementById('alliance-emblem-picker');
    if (picker) {
      let selectedEmblem = 0;
      emblems.forEach((em, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'avatar-opt' + (i === 0 ? ' selected' : ''); b.textContent = em;
        b.addEventListener('click', () => { selectedEmblem = i; picker.querySelectorAll('.avatar-opt').forEach((x,j) => x.classList.toggle('selected', j===i)); });
        picker.appendChild(b);
      });
      document.getElementById('btn-create-alliance').addEventListener('click', () => {
        const name = $('#alliance-name').value.trim();
        const tag = $('#alliance-tag').value.trim();
        const res = createAlliance(name, tag, emblems[selectedEmblem]);
        if (!res.ok) { showToast(res.msg, 'error'); return; }
        saveGame(); renderAllianceView(); showToast('Alianza creada', 'success');
      });
    }
    return;
  }
  const aln = state.alliance;
  const membersHtml = aln.members.map(m => `<div class="alliance-member"><span class="am-avatar">${m.avatar || '👤'}</span><div class="am-info"><strong>${escapeHtml(m.name)}${m.isPlayer ? ' (Tú)' : ''}</strong><small>${ALLIANCE_RANK_NAMES[m.rank]}</small></div>${!m.isPlayer ? `<span class="am-rank ${m.rank}">${ALLIANCE_RANK_NAMES[m.rank]}</span>` : ''}</div>`).join('');
  const candidates = state.aiPlayers.filter(ai => !aln.members.some(m => m.id === ai.id));
  const candidateHtml = candidates.length ? candidates.map(ai => `<div class="alliance-ia-item"><span class="am-avatar">${ai.avatar}</span><div class="ai-info"><strong>${escapeHtml(ai.name)}</strong><small>${AI_TYPE_NAMES[ai.type] || ai.type}</small></div><button type="button" class="mk-btn mk-btn-soft mk-btn-sm btn-invite-ai" data-ai="${ai.id}">Invitar</button></div>`).join('') : '<div class="alliance-empty">Todos los imperios IA ya son miembros.</div>';
  container.innerHTML = `<div class="mk-card alliance-card"><div style="display:flex;align-items:center;gap:10px;margin-bottom:10px"><div style="font-size:32px">${aln.emblem}</div><div style="flex:1"><h3 style="margin:0">${escapeHtml(aln.name)} <span class="alliance-tag">${aln.tag}</span></h3><small class="muted">Fundada el ${new Date(aln.createdAt).toLocaleDateString('es-ES')}</small></div></div><h4>Miembros (${aln.members.length})</h4>${membersHtml}${aln.members.filter(m => !m.isPlayer).map(m => `<div style="display:flex;gap:6px;margin-top:4px"><button type="button" class="mk-btn mk-btn-soft mk-btn-sm btn-expel" data-id="${m.id}">Expulsar ${escapeHtml(m.name)}</button></div>`).join('')}<div class="alliance-actions"><button id="btn-dissolve-alliance" class="mk-btn mk-btn-danger" type="button">Disolver alianza</button></div></div><div class="mk-card alliance-card"><h4>Invitar imperios IA</h4><div class="alliance-ia-list">${candidateHtml}</div></div>`;
  container.querySelectorAll('.btn-invite-ai').forEach(btn => { btn.addEventListener('click', () => { const res = inviteAIToAlliance(btn.dataset.ai); if (!res.ok) showToast(res.msg, 'error'); else { saveGame(); renderAllianceView(); showToast('Miembro invitado', 'success'); } }); });
  container.querySelectorAll('.btn-expel').forEach(btn => { btn.addEventListener('click', () => { expelFromAlliance(btn.dataset.id); saveGame(); renderAllianceView(); showToast('Miembro expulsado', 'info'); }); });
  const dissolveBtn = container.querySelector('#btn-dissolve-alliance');
  if (dissolveBtn) dissolveBtn.addEventListener('click', () => { if (!confirm('¿Disolver la alianza?')) return; dissolveAlliance(); saveGame(); renderAllianceView(); });
}

function renderMarketView() {
  if (!state) return;
  const container = $('#market-content'); container.innerHTML = '';
  const offers = state.market.offers.filter(o => !o.isPlayer);
  const playerOffers = state.market.offers.filter(o => o.isPlayer);
  const offersHtml = offers.length ? offers.map(o => `<div class="market-offer"><div class="mo-info"><strong>Vendo ${fmt(o.sellAmount)} ${RES_META[o.sellResource].icon} por ${fmt(o.buyAmount)} ${RES_META[o.buyResource].icon}</strong><small>Vendedor: ${escapeHtml(o.sellerName)}</small></div><div class="mo-actions"><button type="button" class="mk-btn mk-btn-primary mk-btn-sm btn-accept-offer" data-offer="${o.id}">Aceptar</button></div></div>`).join('') : '<div class="market-empty">No hay ofertas ahora mismo. Los comerciantes IA publican nuevas periódicamente.</div>';
  const playerOffersHtml = playerOffers.length ? playerOffers.map(o => {
    const dest = state.playerPlanets[o.planetCoord] || getCurrentPlanet();
    const capBuy = dest ? storageCapacity(dest, o.buyResource) : 0;
    const spaceOk = dest && (dest.resources[o.buyResource] || 0) + o.buyAmount <= capBuy;
    const hint = spaceOk
      ? `Los comerciantes IA pueden aceptarla en cualquier momento · Entrega en ${dest ? dest.coord : '—'}`
      : `Necesitas espacio libre para ${RES_META[o.buyResource].icon} en ${dest ? dest.coord : 'tu planeta'} (almacén lleno)`;
    return `<div class="market-offer"><div class="mo-info"><strong>Tu oferta: ${fmt(o.sellAmount)} ${RES_META[o.sellResource].icon} por ${fmt(o.buyAmount)} ${RES_META[o.buyResource].icon}</strong><small>${hint}</small></div><div class="mo-actions"><button type="button" class="mk-btn mk-btn-soft mk-btn-sm btn-cancel-offer" data-offer="${o.id}">Cancelar</button></div></div>`;
  }).join('') : '';
  container.innerHTML = `<div class="mk-card market-card"><h3>Crear oferta de intercambio</h3><p class="muted">Ofrece recursos y pide otros a cambio.</p><div class="market-form"><label><span>Recurso que ofreces</span><select class="mk-select" id="mkt-sell-res">${RESOURCES.map(r => `<option value="${r}">${RES_META[r].icon} ${r}</option>`).join('')}</select></label><label><span>Cantidad</span><input class="mk-input" type="number" id="mkt-sell-amt" min="1" value="1000" inputmode="numeric"></label><label><span>Recurso que pides</span><select class="mk-select" id="mkt-buy-res">${RESOURCES.map(r => `<option value="${r}">${RES_META[r].icon} ${r}</option>`).join('')}</select></label><label><span>Cantidad</span><input class="mk-input" type="number" id="mkt-buy-amt" min="1" value="1000" inputmode="numeric"></label></div><div style="margin-top:10px"><button id="btn-create-offer" class="mk-btn mk-btn-primary mk-btn-block" type="button">💱 Publicar oferta</button></div></div><div class="mk-card market-card"><h3>Ofertas de comerciantes IA</h3>${offersHtml}</div>${playerOffersHtml ? `<div class="mk-card market-card"><h3>Mis ofertas</h3>${playerOffersHtml}</div>` : ''}`;
  const btnCreate = container.querySelector('#btn-create-offer');
  if (btnCreate) btnCreate.addEventListener('click', () => {
    const sellRes = $('#mkt-sell-res').value; const sellAmt = parseInt($('#mkt-sell-amt').value, 10) || 0;
    const buyRes = $('#mkt-buy-res').value; const buyAmt = parseInt($('#mkt-buy-amt').value, 10) || 0;
    const res = createMarketOffer(sellRes, sellAmt, buyRes, buyAmt);
    if (!res.ok) showToast(res.msg, 'error'); else { saveGame(); renderMarketView(); }
  });
  container.querySelectorAll('.btn-accept-offer').forEach(btn => { btn.addEventListener('click', () => { const res = acceptMarketOffer(btn.dataset.offer); if (!res.ok) showToast(res.msg, 'error'); else { saveGame(); renderMarketView(); renderAll(); } }); });
  container.querySelectorAll('.btn-cancel-offer').forEach(btn => { btn.addEventListener('click', () => { const res = cancelMarketOffer(btn.dataset.offer); if (!res.ok) showToast(res.msg, 'error'); else { saveGame(); renderMarketView(); showToast('Oferta cancelada', 'success'); } }); });
}

function renderRankingView() {
  if (!state) return;
  const container = $('#ranking-content'); container.innerHTML = '';
  const tabs = [ { key:'general', name:'General' }, { key:'economy', name:'Economía' }, { key:'research', name:'Investigación' }, { key:'military', name:'Militar' } ];
  const tabHtml = tabs.map(t => `<button type="button" class="ranking-tab ${ui.rankingTab === t.key ? 'active' : ''}" data-tab="${t.key}">${t.name}</button>`).join('');
  const players = calculatePoints();
  players.sort((a, b) => (b.points[ui.rankingTab] || 0) - (a.points[ui.rankingTab] || 0));
  const listHtml = players.map((p, i) => `<div class="ranking-item ${p.isPlayer ? 'you' : ''}"><div class="rk-pos ${i === 0 ? 'top1' : i === 1 ? 'top2' : i === 2 ? 'top3' : ''}">#${i + 1}</div><div class="rk-avatar">${p.avatar || '👤'}</div><div class="rk-name"><strong>${escapeHtml(p.name)}${p.isPlayer ? ' (Tú)' : ''}</strong>${p.allianceTag ? `<small>[${p.allianceTag}]</small>` : ''}</div><div class="rk-points">${fmt(p.points[ui.rankingTab] || 0)}</div></div>`).join('');
  container.innerHTML = `<div class="ranking-tabs">${tabHtml}</div><div class="ranking-list">${listHtml}</div>`;
  container.querySelectorAll('.ranking-tab').forEach(tab => { tab.addEventListener('click', () => { ui.rankingTab = tab.dataset.tab; renderRankingView(); }); });
}

function renderMessagesView() {
  if (!state) return;
  const container = $('#msg-content'); if (!container) return;
  $$('.msg-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === ui.msgTab));
  if (ui.msgTab === 'reports') { renderReportsTab(container); return; }
  if (ui.msgTab === 'inbox') { renderInboxTab(container); return; }
  if (ui.msgTab === 'sent') { renderSentTab(container); return; }
}
function renderInboxTab(container) {
  const messages = (state.messages || []).filter(m => m.folder === 'inbox').sort((a, b) => b.time - a.time);
  let html = `<div class="msg-compose-btn"><button id="btn-compose" type="button" class="mk-btn mk-btn-primary mk-btn-block">✉ Redactar mensaje</button></div>`;
  if (!messages.length) { html += `<div class="msg-empty">No tienes mensajes en la bandeja de entrada.</div>`; }
  else {
    html += `<div class="msg-list">` + messages.map(m => {
      const unreadCls = !m.read ? ' unread' : '';
      const avatar = m.isSystem ? '⚙' : (m.fromAvatar || '👤');
      const avatarCls = m.isSystem ? ' system' : '';
      const snippet = (m.body || '').replace(/\n/g, ' ').slice(0, 80);
      return `<div class="msg-item${unreadCls}"><div class="mi-avatar${avatarCls}" data-msg-id="${m.id}">${avatar}</div><div class="mi-info" data-msg-id="${m.id}"><strong>${escapeHtml(m.fromName || 'Sistema')}</strong><span class="mi-subject">${escapeHtml(m.subject || '(Sin asunto)')}</span><span class="mi-snippet">${escapeHtml(snippet)}${(m.body||'').length > 80 ? '...' : ''}</span></div><div class="mi-time">${formatMsgTime(m.time)}</div>${!m.read ? '<div class="mi-unread-dot"></div>' : ''}<button type="button" class="mi-del" data-msg-del="${m.id}">🗑</button></div>`;
    }).join('') + `</div>`;
  }
  container.innerHTML = html;
  const btnCompose = container.querySelector('#btn-compose');
  if (btnCompose) btnCompose.addEventListener('click', openComposeModal);
  container.querySelectorAll('[data-msg-del]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!confirm('¿Borrar este mensaje?')) return;
      deleteMessage(btn.dataset.msgDel);
      saveGame(); renderMessagesView();
    });
  });
  container.querySelectorAll('[data-msg-id]').forEach(el => {
    el.addEventListener('click', () => openMessageDetail(el.dataset.msgId));
  });
}
function renderSentTab(container) {
  const messages = (state.messages || []).filter(m => m.folder === 'sent').sort((a, b) => b.time - a.time);
  let html = `<div class="msg-compose-btn"><button id="btn-compose" type="button" class="mk-btn mk-btn-primary mk-btn-block">✉ Redactar mensaje</button></div>`;
  if (!messages.length) { html += `<div class="msg-empty">No has enviado mensajes todavía.</div>`; }
  else {
    html += `<div class="msg-list">` + messages.map(m => {
      const snippet = (m.body || '').replace(/\n/g, ' ').slice(0, 80);
      return `<div class="msg-item"><div class="mi-avatar" data-msg-id="${m.id}">📤</div><div class="mi-info" data-msg-id="${m.id}"><strong>Para: ${escapeHtml(m.toName || '?')}</strong><span class="mi-subject">${escapeHtml(m.subject || '(Sin asunto)')}</span><span class="mi-snippet">${escapeHtml(snippet)}${(m.body||'').length > 80 ? '...' : ''}</span></div><div class="mi-time">${formatMsgTime(m.time)}</div><button type="button" class="mi-del" data-msg-del="${m.id}">🗑</button></div>`;
    }).join('') + `</div>`;
  }
  container.innerHTML = html;
  const btnCompose = container.querySelector('#btn-compose');
  if (btnCompose) btnCompose.addEventListener('click', openComposeModal);
  container.querySelectorAll('[data-msg-del]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!confirm('¿Borrar este mensaje?')) return;
      deleteMessage(btn.dataset.msgDel);
      saveGame(); renderMessagesView();
    });
  });
  container.querySelectorAll('[data-msg-id]').forEach(el => {
    el.addEventListener('click', () => openMessageDetail(el.dataset.msgId));
  });
}
function renderReportsTab(container) {
  if (!state.reports || !state.reports.length) { container.innerHTML = `<div class="report-empty">Sin informes todavía.</div>`; return; }
  const list = document.createElement('div'); list.className = 'reports-list';
  state.reports.forEach(rep => {
    const div = document.createElement('div');
    let cls = 'report-item';
    if (rep.type === 'battle') cls += rep.winner === 'attacker' ? ' win' : ' lose';
    else if (rep.type === 'spy') cls += ' spy';
    if (rep.moonFormed) cls += ' moon';
    div.className = cls;
    let body = '';
    if (rep.type === 'spy') {
      const i = rep.intel;
      const moonLine = i.moon ? `<div><strong>🌙 Luna:</strong> ${escapeHtml(i.moon.name)} (${i.moon.fields} campos)</div>` : '';
      const allianceLine = i.allianceTag ? `<div><strong>Alianza:</strong> [${i.allianceTag}]</div>` : '';
      const prodLine = i.production ? `<div><strong>Producción/h:</strong> ⛏${fmt(i.production.iron)} 💎${fmt(i.production.crystal)} ⚗${fmt(i.production.deuterium)} ⬢${fmt(i.production.norio)}</div>` : '';
      const lastLoginLine = i.lastLogin ? `<div><strong>Última actividad:</strong> ${new Date(i.lastLogin).toLocaleString('es-ES')}</div>` : '';
      const spyOrigin = rep.from || '—';
      const spyEnemy = rep.enemyName || i.owner || 'Vacío';
      body = `<div class="rep-body"><div><strong>Enemigo:</strong> ${escapeHtml(spyEnemy)}</div><div><strong>Coordenadas de origen:</strong> ${escapeHtml(spyOrigin)}</div><div><strong>Destino:</strong> ${escapeHtml(i.name)} (${i.coord})</div><div><strong>Dueño:</strong> ${escapeHtml(i.owner)}</div>${allianceLine}<div><strong>Detectado:</strong> ${i.detected ? '⚠ SÍ' : '✓ No'}</div>${moonLine}${i.resources ? `<div><strong>Recursos:</strong> ⛏${fmt(i.resources.iron)} 💎${fmt(i.resources.crystal)} ⚗${fmt(i.resources.deuterium)} ⬢${fmt(i.resources.norio)}</div>` : '<div>Recursos: información insuficiente</div>'}${prodLine}${i.defenses ? `<div><strong>Defensas:</strong> ${Object.entries(i.defenses).filter(([,c])=>c>0).map(([k,c]) => `${c}×${DEFENSES[k]?.name||k}`).join(', ') || 'ninguna'}</div>` : ''}${i.ships ? `<div><strong>Naves:</strong> ${Object.entries(i.ships).filter(([,c])=>c>0).map(([k,c]) => `${c}×${SHIPS[k]?.name||k}`).join(', ') || 'ninguna'}</div>` : ''}${i.buildings ? `<div><strong>Edificios:</strong> ${Object.entries(i.buildings).filter(([,c])=>c>0).map(([k,c]) => `${c}×${BUILDINGS[k]?.name||k}`).join(', ') || 'ninguno'}</div>` : ''}${i.research ? `<div><strong>Investigación:</strong> ${Object.entries(i.research).filter(([,c])=>c>0).map(([k,c]) => `${c}×${RESEARCH[k]?.name||k}`).join(', ') || 'ninguna'}</div>` : ''}${lastLoginLine}</div>`;
    } else if (rep.type === 'battle') {
      const atkInit = Object.entries(rep.attacker.initial).filter(([,c])=>c>0).map(([k,c])=>`${c}×${SHIPS[k]?.name||k}`).join(', ');
      const atkSurv = Object.entries(rep.attacker.survivors).filter(([,c])=>c>0).map(([k,c])=>`${c}×${SHIPS[k]?.name||k}`).join(', ') || 'ninguna';
      const defInit = Object.entries(rep.defender.initial).filter(([,c])=>c>0).map(([k,c])=>`${c}×${SHIPS[k]?.name||k}`).join(', ') || 'ninguna';
      const defSurv = Object.entries(rep.defender.survivors).filter(([,c])=>c>0).map(([k,c])=>`${c}×${SHIPS[k]?.name||k}`).join(', ') || 'ninguna';
      const loot = RESOURCES.filter(k => rep.loot[k] > 0).map(k => `${RES_META[k].icon}${fmt(rep.loot[k])}`).join(' ') || '—';
      const debris = RESOURCES.filter(k => rep.debris[k] > 0).map(k => `${RES_META[k].icon}${fmt(rep.debris[k])}`).join(' ') || '—';
      const moonLine = rep.moonFormed ? `<div style="color:var(--g-warn);font-weight:700">🌙 ¡Se formó una luna en ${rep.coord} con ${rep.moonFormed.fields} campos!</div>` : '';
      const enemyName = rep.enemyName || (rep.attacker && rep.attacker.ownerName && rep.attacker.ownerName !== state.profile.name ? rep.attacker.ownerName : rep.defender && rep.defender.ownerName) || 'IA';
      const originCoord = rep.from || (rep.attacker && rep.attacker.coord) || '—';
      const attackerCoord = (rep.attacker && rep.attacker.coord) || rep.from || '—';
      const defenderCoord = (rep.defender && rep.defender.coord) || rep.coord;
      body = `<div class="rep-body"><div><strong>Enemigo:</strong> ${escapeHtml(enemyName)}</div><div><strong>Coordenadas de origen:</strong> ${escapeHtml(originCoord)}</div><div><strong>Coordenadas del combate:</strong> ${rep.coord}</div><div><strong>Atacante:</strong> ${escapeHtml(rep.attacker.ownerName || 'Tú')} (${escapeHtml(attackerCoord)})</div><div><strong>Naves atacante:</strong> ${atkInit}</div><div><strong>Supervivientes:</strong> ${atkSurv}</div><div><strong>Defensor:</strong> ${escapeHtml(rep.defender.ownerName || 'IA')} (${escapeHtml(defenderCoord)})</div><div><strong>Naves defensor:</strong> ${defInit}</div><div><strong>Supervivientes:</strong> ${defSurv}</div><div><strong>Saqueo:</strong> ${loot}</div><div><strong>Escombros:</strong> ${debris}</div>${moonLine}<div><strong>Rondas:</strong> ${rep.rounds.length}</div><button type="button" class="report-detail-toggle" data-rep-detail="${rep.id}">Ver detalle por ronda</button><div class="report-detail-content hidden" id="rep-detail-${rep.id}"></div></div>`;
    }
    div.innerHTML = `<h4>${escapeHtml(rep.title)}</h4><div class="rep-time">${new Date(rep.time).toLocaleString('es-ES')}</div>${body}`;
    list.appendChild(div);
  });
  container.innerHTML = '';
  container.appendChild(list);
  container.querySelectorAll('[data-rep-detail]').forEach(btn => {
    btn.addEventListener('click', () => {
      const repId = btn.dataset.repDetail;
      const rep = state.reports.find(r => r.id === repId);
      if (!rep || !rep.rounds) return;
      const detailEl = document.getElementById('rep-detail-' + repId);
      if (!detailEl) return;
      if (!detailEl.classList.contains('hidden')) { detailEl.classList.add('hidden'); btn.textContent = 'Ver detalle por ronda'; return; }
      let html = '<table class="report-round-table"><thead><tr><th>Ronda</th><th>Naves atacante</th><th>Naves defensor</th><th>Daño atacante</th><th>Daño defensor</th></tr></thead><tbody>';
      rep.rounds.forEach(r => {
        html += `<tr><td>${r.round}</td><td>${r.attackerCount}</td><td>${r.defenderCount}</td><td>${fmt(r.attackerDamage || 0)}</td><td>${fmt(r.defenderDamage || 0)}</td></tr>`;
      });
      html += '</tbody></table>';
      detailEl.innerHTML = html;
      detailEl.classList.remove('hidden');
      btn.textContent = 'Ocultar detalle';
    });
  });
}
function formatMsgTime(t) {
  const d = new Date(t);
  const nowD = new Date();
  const sameDay = d.toDateString() === nowD.toDateString();
  const pad = x => String(x).padStart(2, '0');
  if (sameDay) return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return `${pad(d.getDate())}/${pad(d.getMonth()+1)}`;
}
function openMessageDetail(msgId) {
  if (!state) return;
  const msg = (state.messages || []).find(m => m.id === msgId);
  if (!msg) return;
  if (!msg.read && msg.folder === 'inbox') { msg.read = true; updateNotifBadge(); }
  const title = document.getElementById('view-msg-title');
  const body = document.getElementById('view-msg-body');
  if (!title || !body) return;
  title.textContent = msg.subject || 'Mensaje';
  const avatar = msg.isSystem ? '⚙' : (msg.fromAvatar || '👤');
  body.innerHTML = `<div class="msg-detail"><div class="msg-detail-header"><div class="mdh-avatar">${avatar}</div><div class="mdh-info"><strong>${escapeHtml(msg.fromName || 'Sistema')}</strong><small>Para: ${escapeHtml(msg.toName || '?')}</small><small>${new Date(msg.time).toLocaleString('es-ES')}</small></div></div><div class="msg-detail-subject">${escapeHtml(msg.subject || '(Sin asunto)')}</div><div class="msg-detail-body">${escapeHtml(msg.body || '')}</div><div class="msg-detail-actions"><button type="button" class="mk-btn mk-btn-soft mk-btn-sm" id="view-msg-close2">Cerrar</button>${msg.folder === 'inbox' && !msg.isSystem && msg.fromId !== state.id ? `<button type="button" class="mk-btn mk-btn-primary mk-btn-sm" id="view-msg-reply">↩ Responder</button>` : ''}<button type="button" class="mk-btn mk-btn-danger mk-btn-sm" id="view-msg-del">🗑 Borrar</button></div></div>`;
  if (window.MobilKit) MobilKit.openDialog('#view-msg-modal');
  document.getElementById('view-msg-close2').addEventListener('click', closeViewMsgModal);
  const replyBtn = document.getElementById('view-msg-reply');
  if (replyBtn) replyBtn.addEventListener('click', () => { closeViewMsgModal(); openComposeModal(msg.fromId, 'Re: ' + (msg.subject || '')); });
  const delBtn = document.getElementById('view-msg-del');
  if (delBtn) delBtn.addEventListener('click', () => { deleteMessage(msg.id); saveGame(); closeViewMsgModal(); renderMessagesView(); });
  saveGame();
  if (ui.currentView === 'messages') renderMessagesView();
}
function closeViewMsgModal() { if (window.MobilKit) MobilKit.closeDialog(); }
function openComposeModal(toId = null, subject = '') {
  if (!state) return;
  const toSel = $('#compose-to');
  if (!toSel) return;
  toSel.innerHTML = '';
  const sysOpt = document.createElement('option');
  sysOpt.value = 'system'; sysOpt.textContent = '⚙ Sistema';
  toSel.appendChild(sysOpt);
  state.aiPlayers.forEach(ai => {
    const opt = document.createElement('option');
    opt.value = ai.id;
    opt.textContent = `${ai.avatar || '👽'} ${ai.name} (${AI_TYPE_NAMES[ai.type] || ai.type})`;
    toSel.appendChild(opt);
  });
  toSel.value = toId || (state.aiPlayers[0]?.id || 'system');
  $('#compose-subject').value = subject || '';
  $('#compose-body').value = '';
  if (window.MobilKit) MobilKit.openDialog('#compose-modal');
  setTimeout(() => $('#compose-subject').focus(), 100);
}
function closeComposeModal() { if (window.MobilKit) MobilKit.closeDialog(); }

function tick() {
  if (!state) return;
  const planet = getCurrentPlanet(); if (!planet) return;
  const t = now();
  const dt = Math.max(0, t - planet.lastTick) / 3600000;
  if (dt > 0) {
    const eco = getPlanetEconomy(planet);
    applyProductionFor(planet, dt, eco);
    planet.lastTick = t;
  }
  const queueChanged = processQueues(planet);
  let moonQueueChanged = false;
  if (state.moons) {
    for (const coord in state.moons) {
      if (processMoonQueues(state.moons[coord])) moonQueueChanged = true;
    }
  }
  processFleets();
  tickAI();
  updateTopbar();
  // Si una cola acaba de terminar hay que reconstruir la vista activa; si no,
  // se quedaría mostrando "Mejorando/Investigando 00:00" con la barra al 100%.
  if (queueChanged || moonQueueChanged) {
    if (ui.currentView === 'resources') renderResourceCards();
    else if (ui.currentView === 'facilities') renderFacilities();
    else if (ui.currentView === 'research') renderResearch();
    else if (ui.currentView === 'shipyard') renderShipyard();
    else if (ui.currentView === 'defenses') renderDefenses();
    else if (ui.currentView === 'moon') renderMoonView();
    else if (ui.currentView === 'fleet') renderFleetView();
  }
  if (ui.currentView === 'overview') renderOverview();
  if (ui.currentView === 'resources') updateProgressBars('#res-cards');
  if (ui.currentView === 'facilities') updateProgressBars('#fac-cards');
  if (ui.currentView === 'research') updateResearchView();
  if (ui.currentView === 'shipyard') updateShipyardView();
  if (ui.currentView === 'defenses') updateDefensesView();
  if (ui.currentView === 'moon') updateMoonBuildingProgress();
}
// Actualiza solo los textos/barras de las obras en curso (sin reconstruir las tarjetas)
function updateProgressBars(containerSel) {
  const planet = getCurrentPlanet(); if (!planet) return;
  if (planet.buildQueue.length === 0) return;
  const container = $(containerSel); if (!container) return;
  for (const job of planet.buildQueue) {
    const label = container.querySelector(`[data-q-building="${job.building}"] .q-time`);
    if (label) label.textContent = fmtTime(job.finishAt - now());
    const bar = container.querySelector(`[data-q-bar="${job.building}"] > div`);
    if (bar) bar.style.width = calcProgress(job) + '%';
  }
}
function updateResearchView() { const planet = getCurrentPlanet(); if (!planet) return; if (planet.researchQueue.length > 0) { const job = planet.researchQueue[0]; const bar = $('#research-status .progress-bar > div'); if (bar) bar.style.width = calcProgress(job) + '%'; const time = $('#research-status .rs-time'); if (time) time.textContent = fmtTime(job.finishAt - now()); } }
function updateShipyardView() { const planet = getCurrentPlanet(); if (!planet) return; if (planet.shipQueue.length > 0) { const job = planet.shipQueue[0]; const bar = $('#shipyard-status .progress-bar > div'); if (bar) bar.style.width = calcProgress(job) + '%'; const time = $('#shipyard-status .rs-time'); if (time) time.textContent = fmtTime(job.finishAt - now()); } }
function updateDefensesView() { const planet = getCurrentPlanet(); if (!planet) return; if (planet.defenseQueue.length > 0) { const job = planet.defenseQueue[0]; const bar = $('#def-status .progress-bar > div'); if (bar) bar.style.width = calcProgress(job) + '%'; const time = $('#def-status .rs-time'); if (time) time.textContent = fmtTime(job.finishAt - now()); } }
function updateMoonBuildingProgress() {
  const moon = getCurrentMoon(); if (!moon) return;
  if (moon.buildQueue.length === 0) return;
  const container = document.getElementById('moon-buildings-cards'); if (!container) return;
  for (const job of moon.buildQueue) {
    const label = container.querySelector(`[data-q-building="${job.building}"] .q-time`);
    if (label) label.textContent = fmtTime(job.finishAt - now());
    const bar = container.querySelector(`[data-q-bar="${job.building}"] > div`);
    if (bar) bar.style.width = calcProgress(job) + '%';
  }
}
function calcProgress(job) { const total = job.finishAt - job.startAt; const elapsed = now() - job.startAt; return clamp((elapsed / total) * 100, 0, 100); }

function renderAlertsBar() {
  if (!state) return;
  const bar = $('#alerts-bar'); if (!bar) return;
  bar.innerHTML = '';
  const active = (state.alerts || []).filter(a => !a.dismissed && a.arriveAt > now());
  active.forEach(a => {
    const remaining = a.arriveAt - now();
    const isSpy = a.mission === 'spy' || a.alertType === 'spy';
    const typeLabel = isSpy ? 'Espionaje' : 'Ataque';
    const shipsCount = a.shipsCount !== undefined ? a.shipsCount : fleetShipCount(a.ships || {});
    const div = document.createElement('div');
    div.className = 'alert-red' + (isSpy ? ' alert-spy' : '');
    div.innerHTML = `<div class="al-icon">${isSpy ? '🕵' : '🚨'}</div><div class="al-info"><strong>${isSpy ? 'ALERTA · ESPIONAJE' : 'ALERTA ROJA · ATAQUE'} de ${escapeHtml(a.ownerName || 'IA')}</strong><small>Tipo: ${typeLabel} · ${escapeHtml(a.from || '?')} → ${escapeHtml(a.to || '?')} · ${fmt(shipsCount)} naves</small></div><div class="al-time">${fmtTime(remaining)}</div><button type="button" class="al-close">✕</button>`;
    div.querySelector('.al-close').addEventListener('click', () => { a.dismissed = true; renderAlertsBar(); });
    bar.appendChild(div);
  });
}
function addAlertForEnemyFleet(fleet) {
  if (!state.alerts) state.alerts = [];
  if (state.alerts.some(a => a.fleetId === fleet.id)) return;
  const mission = fleet.mission === 'spy' ? 'spy' : 'attack';
  state.alerts.push({ id: 'al_' + now() + '_' + Math.random().toString(36).slice(2,6), fleetId: fleet.id, from: fleet.from, to: fleet.to, ownerName: fleet.ownerName || 'IA', mission, alertType: mission, shipsCount: fleetShipCount(fleet.ships), ships: { ...(fleet.ships || {}) }, arriveAt: fleet.arriveAt, dismissed: false, createdAt: now() });
  renderAlertsBar();
}
function processFleets() {
  if (!state || !state.fleets) return;
  const t = now(); let changed = false;
  for (let i = state.fleets.length - 1; i >= 0; i--) {
    const fleet = state.fleets[i];
    if (fleet.isEnemy) {
      if (fleet.arriveAt <= t && !fleet.resolved) {
        resolveEnemyFleetArrival(fleet); fleet.resolved = true; fleet.resolvedAt = t;
        state.fleets.splice(i, 1); changed = true;
        if (state.alerts) { const idx = state.alerts.findIndex(a => a.fleetId === fleet.id); if (idx >= 0) state.alerts.splice(idx, 1); }
      }
      continue;
    }
    if (fleet.returning && !fleet.resolved) {
      if (fleet.arriveAt <= t) { handleReturnArrival(fleet); changed = true; state.fleets.splice(i, 1); }
      continue;
    }
    if (!fleet.resolved) {
      if (fleet.arriveAt <= t) { resolveFleetArrival(fleet); changed = true; state.fleets.splice(i, 1); }
    } else { state.fleets.splice(i, 1); changed = true; }
  }
  if (changed) { if (ui.currentView === 'fleet') renderFleetView(); if (ui.currentView === 'galaxy') renderGalaxyView(); renderAlertsBar(); }
}
function resolveEnemyFleetArrival(fleet) {
  const targetPlanet = state.playerPlanets[fleet.to];
  if (!targetPlanet) { addSystemMessage(fleet.mission === 'spy' ? '🕵 Espionaje enemigo fallido' : `⚠ Ataque enemigo fallido`, fleet.mission === 'spy' ? 'espionaje' : 'combate'); return; }
  if (fleet.mission === 'spy') {
    const detected = Math.random() < 0.5;
    addSystemMessage(`🕵 ${fleet.ownerName || 'IA'} espió tu planeta ${fleet.to}${detected ? ' (detectado)' : ''}`, 'espionaje');
    return;
  }
  const attackerShips = { ...fleet.ships };
  const defenderShips = { ...targetPlanet.ships };
  const defenderDefenses = { ...targetPlanet.defenses };
  const result = simulateCombat(attackerShips, defenderShips, defenderDefenses, {}, { ...targetPlanet.research });
  targetPlanet.ships = result.defenderSurvivors;
  targetPlanet.defenses = result.defenderDefensesSurvivors;
  let loot = { iron:0, crystal:0, deuterium:0, norio:0 };
  if (result.winner === 'attacker') {
    const cap = fleetCargoCapacity(result.attackerSurvivors);
    const totalRes = RESOURCES.reduce((s,k) => s + targetPlanet.resources[k], 0);
    const maxLoot = Math.min(cap, Math.floor(totalRes * 0.5));
    for (const k of RESOURCES) { if (totalRes <= 0) break; const share = Math.floor(maxLoot * (targetPlanet.resources[k] / totalRes)); loot[k] = Math.min(targetPlanet.resources[k], share); targetPlanet.resources[k] -= loot[k]; }
    // El botín robado por la IA va a su economía
    const aiLooter = state.aiPlayers.find(a => a.id === fleet.ownerId);
    if (aiLooter) for (const k of RESOURCES) aiLooter.economy[k] = (aiLooter.economy[k] || 0) + loot[k];
  }
  if (!state.debris) state.debris = {};
  if (!state.debris[targetPlanet.coord]) state.debris[targetPlanet.coord] = { iron:0, crystal:0 };
  state.debris[targetPlanet.coord].iron += result.debris.iron || 0; state.debris[targetPlanet.coord].crystal += result.debris.crystal || 0;

  // La probabilidad de luna usa los escombros acumulados en el planeta
  const moonAttempt = tryCreateMoon(targetPlanet.coord, state.debris[targetPlanet.coord]);
  let moonFormed = null;
  if (moonAttempt) {
    moonFormed = moonAttempt;
    queueMoonFormation(moonAttempt);
  }

  const title = result.winner === 'defender' ? '🛡 Defensa exitosa en ' + targetPlanet.coord : result.winner === 'draw' ? '⚖ Combate sin vencedor en ' + targetPlanet.coord : '💀 Ataque recibido en ' + targetPlanet.coord;
  const report = { id: 'rep_' + now() + '_' + Math.random().toString(36).slice(2,6), type:'battle', time: now(), title, winner: result.winner, coord: targetPlanet.coord, from: fleet.from, to: targetPlanet.coord, enemyName: fleet.ownerName || 'IA', enemyCoord: fleet.from, attacker: { initial: attackerShips, survivors: result.attackerSurvivors, ownerName: fleet.ownerName, coord: fleet.from }, defender: { initial: defenderShips, survivors: result.defenderSurvivors, ownerName: state.profile.name, coord: targetPlanet.coord }, defenderDefenses: { initial: defenderDefenses, survivors: result.defenderDefensesSurvivors }, loot, debris: result.debris, rounds: result.rounds, moonFormed };
  state.reports.unshift(report);
  if (state.reports.length > 50) state.reports.length = 50;
  addSystemMessage(title, 'combate');
  if (moonFormed) {
    addSystemMessage(`🌙 ¡Se ha formado una luna en ${targetPlanet.coord} con ${moonFormed.fields} campos!`, 'luna');
  }
}

function initUIEvents() {
  function closeSidebar() { if (window.MobilKit) MobilKit.closePanel(); }
  $$('.menu-item').forEach(btn => { btn.addEventListener('click', () => { if (btn.disabled) return; switchView(btn.dataset.view); closeSidebar(); }); });
  $('#btn-exit').addEventListener('click', async () => { await saveGame(); closeSidebar(); if (tickTimer) clearInterval(tickTimer); if (alertsTickTimer) clearInterval(alertsTickTimer); state = null; showBootPage(); initBoot(); });
  $('#btn-notif').addEventListener('click', () => { switchView('messages'); ui.msgTab = 'inbox'; renderMessagesView(); });
  $('#btn-planet-switch').addEventListener('click', showPlanetModal);
  $('#compose-send').addEventListener('click', () => {
    const toId = $('#compose-to').value; const subject = $('#compose-subject').value; const body = $('#compose-body').value;
    const res = sendMessageTo(toId, subject, body);
    if (!res.ok) { showToast(res.msg, 'error'); return; }
    closeComposeModal();
    saveGame();
    ui.msgTab = 'sent';
    renderMessagesView();
    showToast('Mensaje enviado', 'success');
  });
  $$('.msg-tab').forEach(tab => { tab.addEventListener('click', () => { ui.msgTab = tab.dataset.tab; renderMessagesView(); }); });
  $('#btn-msg-clear-all').addEventListener('click', () => {
    if (!confirm('¿Vaciar toda la bandeja de entrada?')) return;
    const n = clearInbox();
    saveGame(); renderMessagesView();
    showToast(`${n} mensajes borrados`, 'success');
  });
  $('#moon-name-confirm').addEventListener('click', confirmMoonName);
  $('#moon-name-input').addEventListener('keypress', (e) => { if (e.key === 'Enter') confirmMoonName(); });
  const debrisSendBtn = $('#debris-send');
  if (debrisSendBtn) debrisSendBtn.addEventListener('click', sendRecyclersToPendingDebris);
  $('#sel-galaxy').addEventListener('change', e => { ui.galaxySel = parseInt(e.target.value, 10); renderGalaxyView(); });
  $('#sel-system').addEventListener('change', e => { ui.systemSel = parseInt(e.target.value, 10); renderGalaxyView(); });
  $('#btn-new-profile').addEventListener('click', showNewProfilePanel);
  $('#btn-back-profiles').addEventListener('click', () => { $('#new-profile-panel').classList.add('hidden'); $('#profiles-panel').classList.remove('hidden'); });
  $('#btn-create-game').addEventListener('click', createNewGame);
  $('#btn-export').addEventListener('click', exportGame);
  $('#btn-import').addEventListener('click', () => $('#file-import').click());
  $('#file-import').addEventListener('change', importGame);
  $('#btn-reset').addEventListener('click', resetGame);
  $('#chk-anim-bg').addEventListener('change', e => { document.documentElement.classList.toggle('reduce-motion', !e.target.checked); localStorage.setItem('gec_anim_bg', e.target.checked ? '1' : '0'); });
  $('#chk-reduce-motion').addEventListener('change', e => { document.documentElement.classList.toggle('reduce-motion', e.target.checked); localStorage.setItem('gec_reduce_motion', e.target.checked ? '1' : '0'); });
  if (localStorage.getItem('gec_reduce_motion') === '1') { $('#chk-reduce-motion').checked = true; document.documentElement.classList.add('reduce-motion'); }
  if (localStorage.getItem('gec_anim_bg') === '0') { $('#chk-anim-bg').checked = false; document.documentElement.classList.add('reduce-motion'); }
  const sendBtn = $('#btn-send-fleet');
  if (sendBtn) sendBtn.addEventListener('click', () => {
    const planet = getCurrentPlanet();
    const g = parseInt($('#fleet-g').value, 10), s = parseInt($('#fleet-s').value, 10), p = parseInt($('#fleet-p').value, 10);
    if (!g || !s || !p || g < 1 || g > 3 || s < 1 || s > 10 || p < 1 || p > 9) { showToast('Coordenadas inválidas', 'error'); return; }
    const destCoord = `${g}:${s}:${p}`;
    const mission = $('#fleet-mission').value;
    const ships = { ...ui.selectedShips };
    const cargo = { iron: parseInt($('#cargo-iron').value, 10) || 0, crystal: parseInt($('#cargo-crystal').value, 10) || 0, deuterium: parseInt($('#cargo-deuterium').value, 10) || 0, norio: parseInt($('#cargo-norio').value, 10) || 0 };
    const res = sendFleet(planet, destCoord, mission, ships, cargo);
    if (!res.ok) { showToast(res.msg, 'error'); return; }
    showToast('Flota enviada', 'success');
    ui.selectedShips = {};
    $('#cargo-iron').value = 0; $('#cargo-crystal').value = 0; $('#cargo-deuterium').value = 0; $('#cargo-norio').value = 0;
    saveGame(); renderFleetView(); updateTopbar();
  });
  ['#fleet-g','#fleet-s','#fleet-p','#cargo-iron','#cargo-crystal','#cargo-deuterium','#cargo-norio'].forEach(sel => { const el = $(sel); if (el) el.addEventListener('input', updateFleetSummary); });
}
function switchView(view) {
  ui.currentView = view;
  $$('.view').forEach(v => v.classList.remove('active'));
  const el = $('#view-' + view); if (el) el.classList.add('active');
  $$('.menu-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  if (view === 'overview') renderOverview();
  if (view === 'resources') renderResourceCards();
  if (view === 'facilities') renderFacilities();
  if (view === 'research') renderResearch();
  if (view === 'shipyard') renderShipyard();
  if (view === 'defenses') renderDefenses();
  if (view === 'fleet') renderFleetView();
  if (view === 'galaxy') renderGalaxyView();
  if (view === 'moon') renderMoonView();
  if (view === 'alliance') renderAllianceView();
  if (view === 'market') renderMarketView();
  if (view === 'ranking') renderRankingView();
  if (view === 'messages') renderMessagesView();
}

function exportGame() {
  if (!state) return;
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `galactic-empire-${state.profile.name}-${new Date().toISOString().slice(0,10)}.json`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Partida exportada', 'success');
}
function importGame(e) {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || !data.playerPlanets || !data.universe) throw new Error('Formato inválido');
      state = data;
      migrateGameIfNeeded();
      for (const coord in state.playerPlanets) { applyOfflineProduction(state.playerPlanets[coord]); processQueues(state.playerPlanets[coord]); }
      processFleets();
      saveGame(); enterGame();
      showToast('Partida importada', 'success');
    } catch (err) { showToast('Error al importar: ' + err.message, 'error'); }
  };
  reader.readAsText(file); e.target.value = '';
}
function showBootPage() {
  if (window.MobilKit) MobilKit.showPage('#screen-boot', { transition: 'slideback' });
}
async function resetGame() {
  if (!state) return;
  if (!confirm('¿Seguro? Se borrará el progreso de este perfil.')) return;
  await dbDeleteProfile(state.id);
  if (tickTimer) clearInterval(tickTimer); if (alertsTickTimer) clearInterval(alertsTickTimer);
  state = null;
  showBootPage();
  initBoot();
}
function showToast(msg, type = 'info') {
  const mkType = type === 'error' ? 'danger' : type === 'success' ? 'success' : 'info';
  if (window.MobilKit && MobilKit.toast) {
    MobilKit.toast(msg, { type: mkType, duration: 4000 });
  } else {
    console.log('[toast]', msg);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initUIEvents();
  initBoot();
  // El juego siempre arranca en la pantalla de perfiles, aunque el hash guarde otra página
  if (window.MobilKit) {
    if (location.hash === '#screen-game') {
      try { history.replaceState(null, '', '#screen-boot'); } catch (e) { /* file:// */ }
    }
    MobilKit.showPage('#screen-boot', { transition: 'none', updateHistory: false });
  }
});
setInterval(() => { if (state) saveGame(); }, 30000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && state) saveGame(); });
window.addEventListener('beforeunload', () => { if (state) saveGame(); });