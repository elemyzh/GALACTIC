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
const AI_COUNT = 12;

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
const RES_META = { iron:{icon:'⛏'}, crystal:{icon:'💎'}, deuterium:{icon:'⚗'}, norio:{icon:'⬢'} };

const BUILDINGS = {
  iron: { key:'iron', category:'mine', name:'Mina de Hierro', icon:'⛏', desc:'Extrae hierro.', baseCost:{iron:60,crystal:15}, baseProd:1500, baseEnergy:10, growth:1.35, tempAffinity:'neutral' },
  crystal: { key:'crystal', category:'mine', name:'Mina de Cristal', icon:'💎', desc:'Extrae cristal.', baseCost:{iron:48,crystal:24}, baseProd:1000, baseEnergy:10, growth:1.35, tempAffinity:'neutral' },
  deuterium: { key:'deuterium', category:'mine', name:'Mina de Deuterio', icon:'⚗', desc:'Extrae deuterio.', baseCost:{iron:225,crystal:75}, baseProd:600, baseEnergy:20, growth:1.35, tempAffinity:'cold' },
  norio: { key:'norio', category:'mine', name:'Mina de Norio', icon:'⬢', desc:'Extrae norio.', baseCost:{iron:500,crystal:300,deuterium:100}, baseProd:300, baseEnergy:35, growth:1.35, tempAffinity:'neutral' },
  solar: { key:'solar', category:'energy', name:'Planta Solar', icon:'⚡', desc:'Genera energía.', baseCost:{iron:75,crystal:30}, baseProd:1250, baseEnergy:0, growth:1.35, tempAffinity:'hot' },
  store_iron: { key:'store_iron', category:'storage', name:'Depósito de Hierro', icon:'🏛', desc:'Aumenta capacidad de hierro.', baseCost:{iron:200,crystal:100}, storageResource:'iron', baseStorage:50000, growth:1.5, req:{} },
  store_crystal: { key:'store_crystal', category:'storage', name:'Depósito de Cristal', icon:'🏛', desc:'Aumenta capacidad de cristal.', baseCost:{iron:200,crystal:100}, storageResource:'crystal', baseStorage:50000, growth:1.5, req:{} },
  store_deuterium: { key:'store_deuterium', category:'storage', name:'Depósito de Deuterio', icon:'🏛', desc:'Aumenta capacidad de deuterio.', baseCost:{iron:400,crystal:200}, storageResource:'deuterium', baseStorage:30000, growth:1.5, req:{} },
  store_norio: { key:'store_norio', category:'storage', name:'Depósito de Norio', icon:'🏛', desc:'Aumenta capacidad de norio.', baseCost:{iron:800,crystal:400,deuterium:200}, storageResource:'norio', baseStorage:10000, growth:1.5, req:{} },
  lab: { key:'lab', category:'facility', name:'Laboratorio', icon:'🔬', desc:'Investiga tecnologías.', baseCost:{iron:200,crystal:400,deuterium:200}, growth:1.5, req:{} },
  factory: { key:'factory', category:'facility', name:'Fábrica de Naves', icon:'🏭', desc:'Fabrica naves.', baseCost:{iron:400,crystal:200,deuterium:100}, growth:1.5, req:{lab:1} },
  shipyard: { key:'shipyard', category:'facility', name:'Astillero Avanzado', icon:'🛠', desc:'Naves avanzadas.', baseCost:{iron:1500,crystal:800,deuterium:400,norio:100}, growth:1.6, req:{factory:3,lab:3} },
  defense_center: { key:'defense_center', category:'facility', name:'Centro de Defensa', icon:'🛡', desc:'Construye defensas.', baseCost:{iron:300,crystal:150,deuterium:50}, growth:1.5, req:{factory:1} },
  comm_center: { key:'comm_center', category:'facility', name:'Centro de Comunicaciones', icon:'📡', desc:'Mejora radar.', baseCost:{iron:600,crystal:400,deuterium:200}, growth:1.5, req:{lab:2} },
  terraform: { key:'terraform', category:'facility', name:'Terraformación', icon:'🌍', desc:'+10 campos/nivel.', baseCost:{iron:2000,crystal:1500,deuterium:800,norio:200}, growth:1.7, req:{lab:4} }
};

const MOON_BUILDINGS = {
  lunar_base: { key:'lunar_base', name:'Base Lunar', icon:'🌕', desc:'Estructura base de la luna. Cada nivel añade +5 campos lunares.', baseCost:{iron:2000,crystal:1000,deuterium:500}, growth:1.6, req:{} },
  robot_factory: { key:'robot_factory', name:'Fábrica de Robots', icon:'🤖', desc:'Acelera las construcciones lunares.', baseCost:{iron:4000,crystal:2000,deuterium:1000}, growth:1.6, req:{lunar_base:1} },
  lunar_shipyard: { key:'lunar_shipyard', name:'Astillero Lunar', icon:'🛠', desc:'Fabrica naves en la luna.', baseCost:{iron:8000,crystal:4000,deuterium:2000,norio:100}, growth:1.6, req:{lunar_base:2,robot_factory:2} },
  jump_gate: { key:'jump_gate', name:'Puerta de Salto', icon:'🌀', desc:'Permite teletransportar flotas a otras lunas tuyas.', baseCost:{iron:20000,crystal:40000,deuterium:20000,norio:2000}, growth:1.8, req:{lunar_base:4,lunar_shipyard:3} },
  phalanx: { key:'phalanx', name:'Sensor Fásico', icon:'📡', desc:'Detecta flotas enemigas que se acercan.', baseCost:{iron:20000,crystal:40000,deuterium:20000,norio:2000}, growth:1.8, req:{lunar_base:4} },
  lunar_terraform: { key:'lunar_terraform', name:'Terraformación Lunar', icon:'🌙', desc:'+10 campos lunares por nivel.', baseCost:{iron:10000,crystal:5000,deuterium:3000,norio:1000}, growth:1.9, req:{lunar_base:1} }
};

function getMoonEconomy(moon, planet) {
  const planetEco = planet ? getPlanetEconomy(planet) : { energyProduced: 0 };
  const energyFromPlanet = Math.floor(planetEco.energyProduced * 0.5);
  let energyConsumed = 0;
  energyConsumed += (moon.buildings.lunar_base || 0) * 5;
  energyConsumed += (moon.buildings.robot_factory || 0) * 10;
  energyConsumed += (moon.buildings.lunar_shipyard || 0) * 20;
  energyConsumed += (moon.buildings.jump_gate || 0) * 30;
  energyConsumed += (moon.buildings.phalanx || 0) * 15;
  energyConsumed += (moon.buildings.lunar_terraform || 0) * 10;
  return {
    energyProduced: energyFromPlanet,
    energyConsumed,
    energyBalance: energyFromPlanet - energyConsumed,
    prod: { iron: 0, crystal: 0, deuterium: 0, norio: 0 }
  };
}

const RESEARCH = {
  energy: { key:'energy', name:'Tecnología Energética', icon:'⚡', desc:'+5%/nv producción solar.', baseCost:{iron:200,crystal:400,deuterium:200}, growth:1.7, req:{} },
  mining: { key:'mining', name:'Tecnología Minera', icon:'⛏', desc:'+5%/nv producción minera.', baseCost:{iron:400,crystal:200,deuterium:200}, growth:1.7, req:{} },
  espionage: { key:'espionage', name:'Espionaje', icon:'🕵', desc:'Sondas más eficaces.', baseCost:{iron:200,crystal:1000,deuterium:200}, growth:1.7, req:{lab:3} },
  computer: { key:'computer', name:'Computación', icon:'💻', desc:'+1 ranura de flota/nv.', baseCost:{iron:400,crystal:800,deuterium:400}, growth:1.7, req:{lab:1} },
  combustion: { key:'combustion', name:'Combustión', icon:'🔥', desc:'Velocidad naves básicas.', baseCost:{iron:400,crystal:600,deuterium:200}, growth:1.7, req:{lab:1,energy:1} },
  impulse: { key:'impulse', name:'Impulso', icon:'💫', desc:'Velocidad cruceros.', baseCost:{iron:2000,crystal:4000,deuterium:600}, growth:1.8, req:{lab:2,combustion:2} },
  hyperspace: { key:'hyperspace', name:'Hiperespacial', icon:'🌌', desc:'Velocidad naves grandes.', baseCost:{iron:10000,crystal:20000,deuterium:6000}, growth:1.8, req:{lab:4,impulse:3} },
  laser: { key:'laser', name:'Láser', icon:'🔴', desc:'Cañones láser.', baseCost:{iron:200,crystal:100}, growth:1.7, req:{lab:1} },
  plasma: { key:'plasma', name:'Plasma', icon:'🟣', desc:'Cañones de plasma.', baseCost:{iron:2000,crystal:4000,deuterium:1000,norio:200}, growth:1.9, req:{lab:4,laser:5} },
  shield: { key:'shield', name:'Escudos', icon:'🛡', desc:'+10%/nv escudos.', baseCost:{iron:1000,crystal:2000,deuterium:500}, growth:1.8, req:{lab:2,energy:2} },
  armor: { key:'armor', name:'Blindaje', icon:'🪨', desc:'+10%/nv blindaje.', baseCost:{iron:1000,crystal:2000,deuterium:500}, growth:1.8, req:{lab:2} },
  colonization: { key:'colonization', name:'Colonización', icon:'🚀', desc:'+1 planeta/nv.', baseCost:{iron:4000,crystal:8000,deuterium:4000}, growth:2.0, req:{lab:3,impulse:1} }
};

const SHIPS = {
  carguero_pequeño: {
    key:'carguero_pequeño', name:'Carguero Pequeño', icon:'📦', category:'transport',
    attack:5, shield:10, armor:4000, speed:5000, cargo:5000, fuel:20,
    cost:{iron:2000,crystal:2000}, time:20, req:{factory:1,combustion:1}
  },
  carguero_grande: {
    key:'carguero_grande', name:'Carguero Grande', icon:'📦', category:'transport',
    attack:5, shield:25, armor:12000, speed:7500, cargo:25000, fuel:50,
    cost:{iron:6000,crystal:6000}, time:45, req:{factory:2,combustion:3}
  },
  cazador_ligero: {
    key:'cazador_ligero', name:'Cazador Ligero', icon:'🛩', category:'military',
    attack:50, shield:10, armor:4000, speed:12500, cargo:50, fuel:20,
    cost:{iron:3000,crystal:1000}, time:15, req:{factory:1,combustion:1}
  },
  cazador_pesado: {
    key:'cazador_pesado', name:'Cazador Pesado', icon:'✈', category:'military',
    attack:150, shield:25, armor:10000, speed:10000, cargo:100, fuel:75,
    cost:{iron:6000,crystal:4000}, time:25, req:{factory:2,armor:2,combustion:2}
  },
  crucero: {
    key:'crucero', name:'Crucero', icon:'🚀', category:'military',
    attack:400, shield:50, armor:27000, speed:15000, cargo:800, fuel:300,
    cost:{iron:20000,crystal:7000,deuterium:2000}, time:60, req:{factory:3,impulse:2}
  },
  nave_batalla: {
    key:'nave_batalla', name:'Nave de Batalla', icon:'⚔', category:'military',
    attack:1000, shield:200, armor:60000, speed:10000, cargo:1500, fuel:500,
    cost:{iron:45000,crystal:15000}, time:120, req:{shipyard:1,hyperspace:1}
  },
  acorazado: {
    key:'acorazado', name:'Acorazado', icon:'🛸', category:'military',
    attack:700, shield:400, armor:70000, speed:10000, cargo:750, fuel:400,
    cost:{iron:30000,crystal:40000,norio:100}, time:180, req:{shipyard:2,armor:4}
  },
  bombardero: {
    key:'bombardero', name:'Bombardero', icon:'💣', category:'military',
    attack:1000, shield:500, armor:75000, speed:4000, cargo:500, fuel:700,
    cost:{iron:50000,crystal:25000,deuterium:15000}, time:200, req:{shipyard:2,plasma:2}
  },
  destructor: {
    key:'destructor', name:'Destructor', icon:'💥', category:'military',
    attack:2000, shield:500, armor:110000, speed:5000, cargo:2000, fuel:1000,
    cost:{iron:60000,crystal:50000,deuterium:15000}, time:240, req:{shipyard:2,hyperspace:3,plasma:1}
  },
  estrella_muerte: {
    key:'estrella_muerte', name:'Estrella de la Muerte', icon:'☠', category:'military',
    attack:200000, shield:50000, armor:9000000, speed:100, cargo:1000000, fuel:1,
    cost:{iron:5000000,crystal:4000000,deuterium:1000000,norio:100000}, time:3600,
    req:{shipyard:7,hyperspace:7,plasma:7,armor:7}
  },
  sonda_espionaje: {
    key:'sonda_espionaje', name:'Sonda de Espionaje', icon:'🛰', category:'special',
    attack:0, shield:0, armor:1000, speed:100000000, cargo:0, fuel:5,
    cost:{iron:1000,crystal:5000,deuterium:1000}, time:20, req:{factory:1,espionage:1}
  },
  colonizador: {
    key:'colonizador', name:'Colonizador', icon:'🌍', category:'special',
    attack:50, shield:100, armor:30000, speed:2500, cargo:7500, fuel:1000,
    cost:{iron:10000,crystal:20000,deuterium:10000}, time:180, req:{factory:4,colonization:1}
  },
  reciclador: {
    key:'reciclador', name:'Reciclador', icon:'♻', category:'special',
    attack:1, shield:10, armor:16000, speed:2000, cargo:20000, fuel:50,
    cost:{iron:10000,crystal:6000,deuterium:2000}, time:60, req:{factory:2,armor:2}
  },
  explorador: {
    key:'explorador', name:'Explorador', icon:'🔭', category:'special',
    attack:200, shield:100, armor:23000, speed:12000, cargo:10000, fuel:100,
    cost:{iron:5000,crystal:4000,deuterium:3000}, time:40, req:{factory:3,computer:2}
  },
  // Recolector: nave utilitaria barata para reciclar escombros (alternativa al reciclador)
  recolector: {
    key:'recolector', name:'Recolector', icon:'⛏', category:'special',
    attack:5, shield:10, armor:4000, speed:3000, cargo:5000, fuel:20,
    cost:{iron:4000,crystal:3000,deuterium:1000}, time:30, req:{factory:2,mining:2}
  }
};

const DEFENSES = {
  rocket: { key:'rocket', name:'Lanzamisiles', icon:'🚀', attack:80, shield:20, armor:200, cost:{iron:2000}, time:10, req:{defense_center:1} },
  ll: { key:'ll', name:'Láser Ligero', icon:'🔫', attack:100, shield:25, armor:200, cost:{iron:1500,crystal:500}, time:12, req:{defense_center:2,laser:1} },
  hl: { key:'hl', name:'Láser Pesado', icon:'🔴', attack:250, shield:100, armor:800, cost:{iron:6000,crystal:2000}, time:25, req:{defense_center:3,laser:3} },
  plasma: { key:'plasma', name:'Cañón Plasma', icon:'🟣', attack:3000, shield:300, armor:3000, cost:{iron:50000,crystal:50000,deuterium:30000,norio:500}, time:120, req:{defense_center:4,plasma:1} },
  sdome: { key:'sdome', name:'Cúpula Escudo Pequeña', icon:'🛡', attack:0, shield:2000, armor:2000, cost:{iron:10000,crystal:10000}, time:60, req:{defense_center:3,shield:2} },
  ldome: { key:'ldome', name:'Cúpula Escudo Grande', icon:'🛡', attack:0, shield:10000, armor:10000, cost:{iron:50000,crystal:50000,deuterium:10000,norio:1000}, time:180, req:{defense_center:5,shield:4} },
  anti: { key:'anti', name:'Antiespionaje', icon:'🔒', attack:0, shield:0, armor:1000, cost:{iron:5000,crystal:3000}, time:30, req:{defense_center:2,espionage:2} },
  radar: { key:'radar', name:'Radar Interplanetario', icon:'📡', attack:0, shield:0, armor:2000, cost:{iron:10000,crystal:5000,deuterium:2000}, time:60, req:{comm_center:2} }
};

const AVATARS = ['🚀','🛸','👨‍🚀','👩‍🚀','🤖','🦾','🐉','🦅','⚔','🛰','🌌','⭐'];
const ALLIANCE_RANKS = ['founder','leader','general','officer','member'];
const ALLIANCE_RANK_NAMES = { founder:'Fundador', leader:'Líder', general:'General', officer:'Oficial', member:'Miembro' };

let state = null;
let db = null;
let ui = { currentView: 'overview', galaxySel: 1, systemSel: 1, selectedShips: {}, rankingTab: 'general', msgTab: 'inbox', activeMoonCoord: null };
let tickTimer = null;
let selectedAvatar = 0;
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
// Añade imperios IA que falten (migración de partidas antiguas con menos IAs)
function addMissingAIPlayersToState() {
  if (!state || !state.universe) return;
  if (!state.aiPlayers) state.aiPlayers = [];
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
  return moon.fieldsMax + (moon.buildings.lunar_terraform || 0) * 10 + (moon.buildings.lunar_base || 0) * 5;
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
    buildings: { lunar_base: 0, robot_factory: 0, lunar_shipyard: 0, jump_gate: 0, phalanx: 0, lunar_terraform: 0 },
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
    resources: { iron: 1000, crystal: 800, deuterium: 500, norio: 100 },
    buildings: {
      iron: 1, crystal: 1, deuterium: 0, norio: 0, solar: 1,
      store_iron: 0, store_crystal: 0, store_deuterium: 0, store_norio: 0,
      lab: 0, factory: 0, shipyard: 0, defense_center: 0, comm_center: 0, terraform: 0
    },
    research: { energy:0, mining:0, espionage:0, computer:0, combustion:0, impulse:0, hyperspace:0, laser:0, plasma:0, shield:0, armor:0, colonization:0 },
    ships: { cazador_ligero: 3, carguero_pequeño: 1 },
    defenses: {},
    buildQueue: [], researchQueue: [], shipQueue: [], defenseQueue: [],
    lastTick: now()
  };

  return {
    id: profile.id, createdAt: now(), lastSaved: now(),
    profile: { ...profile },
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
  for (const k in def.baseCost) c[k] = Math.floor(def.baseCost[k] * Math.pow(1.5, level));
  return c;
}
function getResearch(planet, key) { return planet.research[key] || 0; }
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
function buildTimeForLevel(def, level, labLevel = 1) {
  return Math.max(4000, Math.round((10 * Math.pow(1.45, level)) / (1 + labLevel * 0.05) * 1000));
}
function researchTimeForLevel(def, level, labLevel = 1) {
  return Math.max(8000, Math.round((20 * Math.pow(1.6, level)) / (1 + labLevel * 0.1) * 1000));
}
function shipTimeForLevel(def, factoryLevel = 1, shipyardLevel = 1) {
  return Math.max(2000, Math.round((def.time * 1000) / (1 + factoryLevel * 0.05 + shipyardLevel * 0.1)));
}
function usedFields(planet) { let u = 0; for (const k in planet.buildings) u += planet.buildings[k] || 0; return u; }
function totalFields(planet) { return planet.fieldsMax + (planet.buildings.terraform || 0) * 10; }
function getTempBonusForBuilding(planet, def) {
  const t = TEMP_TABLE[planet.temp]; if (!t) return 0;
  if (def.tempAffinity === 'hot') return t.solarBonus;
  if (def.tempAffinity === 'cold') return t.deutBonus;
  if (planet.temp === 4 || planet.temp === 5) return 0.05;
  return 0;
}
const STORAGE_LEVEL0 = { iron: 5000, crystal: 5000, deuterium: 3000, norio: 1000 };
function storageCapacity(planet, res) {
  const key = 'store_' + res;
  const level = planet.buildings[key] || 0;
  const def = BUILDINGS[key]; if (!def) return 5000;
  const base = level === 0 ? (STORAGE_LEVEL0[res] || 5000) : def.baseStorage * Math.pow(1.5, level);
  return Math.floor(base);
}
function getPlanetEconomy(planet) {
  const prod = { iron: 0, crystal: 0, deuterium: 0, norio: 0 };
  let energyProduced = 0, energyConsumed = 0;
  const miningTech = getResearch(planet, 'mining');
  const energyTech = getResearch(planet, 'energy');
  for (const key of RESOURCES) {
    const def = BUILDINGS[key];
    const level = planet.buildings[key] || 0;
    const bonus = getTempBonusForBuilding(planet, def);
    prod[key] = productionForLevel(def, level, bonus, miningTech, 0);
    energyConsumed += energyForLevel(def, level);
  }
  const solarLevel = planet.buildings.solar || 0;
  const solarBonus = getTempBonusForBuilding(planet, BUILDINGS.solar);
  energyProduced = productionForLevel(BUILDINGS.solar, solarLevel, solarBonus, 0, energyTech);
  energyConsumed += (planet.buildings.lab || 0) * 5;
  energyConsumed += (planet.buildings.factory || 0) * 8;
  energyConsumed += (planet.buildings.shipyard || 0) * 15;
  energyConsumed += (planet.buildings.defense_center || 0) * 5;
  energyConsumed += (planet.buildings.comm_center || 0) * 5;
  let efficiency = 1;
  if (energyConsumed > 0 && energyConsumed > energyProduced) efficiency = energyProduced / energyConsumed;
  for (const key of RESOURCES) prod[key] *= efficiency;
  return { prod, energyProduced, energyConsumed, efficiency, energyBalance: energyProduced - energyConsumed };
}
function applyOfflineProduction(planet) {
  const t = now();
  const dt = Math.max(0, t - planet.lastTick) / 3600000;
  if (dt <= 0) { planet.lastTick = t; return; }
  const eco = getPlanetEconomy(planet);
  for (const key of RESOURCES) {
    const cap = storageCapacity(planet, key);
    planet.resources[key] = Math.min(cap, Math.floor((planet.resources[key] || 0) + eco.prod[key] * dt));
  }
  planet.lastTick = t;
}

function checkRequirements(planet, req) {
  if (!req) return { ok: true };
  for (const k in req) {
    if (k in BUILDINGS) { if ((planet.buildings[k] || 0) < req[k]) return { ok: false, msg: `Requiere ${BUILDINGS[k].name} nv ${req[k]}` }; }
    else if (k in MOON_BUILDINGS) { if ((planet.buildings[k] || 0) < req[k]) return { ok: false, msg: `Requiere ${MOON_BUILDINGS[k].name} nv ${req[k]}` }; }
    else if (k in RESEARCH) { if ((planet.research[k] || 0) < req[k]) return { ok: false, msg: `Requiere ${RESEARCH[k].name} nv ${req[k]}` }; }
  }
  return { ok: true };
}
function canAfford(planet, cost) {
  for (const k in cost) if (cost[k] > 0 && (planet.resources[k] || 0) < cost[k]) return false;
  return true;
}
function payCost(planet, cost) {
  for (const k in cost) if (cost[k] > 0) planet.resources[k] = Math.floor((planet.resources[k] || 0) - cost[k]);
}

function startBuildingUpgrade(planet, key) {
  const def = BUILDINGS[key]; if (!def) return { ok: false, msg: 'Edificio desconocido' };
  const rc = checkRequirements(planet, def.req); if (!rc.ok) return rc;
  if (planet.buildQueue.some(q => q.building === key)) return { ok: false, msg: 'Ya en cola' };
  const level = planet.buildings[key] || 0;
  if (usedFields(planet) + 1 > totalFields(planet)) return { ok: false, msg: 'Sin campos' };
  const cost = costForLevel(def, level);
  if (!canAfford(planet, cost)) return { ok: false, msg: 'Recursos insuficientes' };
  payCost(planet, cost);
  const timeMs = buildTimeForLevel(def, level, planet.buildings.lab || 0);
  planet.buildQueue.push({ type: 'building', building: key, levelFrom: level, levelTo: level + 1, startAt: now(), finishAt: now() + timeMs });
  return { ok: true };
}
function startResearch(planet, key) {
  const def = RESEARCH[key]; if (!def) return { ok: false, msg: 'Investigación desconocida' };
  if (planet.researchQueue.length > 0) return { ok: false, msg: 'Laboratorio ocupado' };
  const rc = checkRequirements(planet, def.req); if (!rc.ok) return rc;
  const level = planet.research[key] || 0;
  const cost = costForLevel(def, level);
  if (!canAfford(planet, cost)) return { ok: false, msg: 'Recursos insuficientes' };
  payCost(planet, cost);
  const timeMs = researchTimeForLevel(def, level, planet.buildings.lab || 0);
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
  const perUnit = shipTimeForLevel(def, planet.buildings.factory || 0, planet.buildings.shipyard || 0);
  planet.shipQueue.push({ type: 'ships', ship: key, qty, startAt: now(), finishAt: now() + perUnit * qty, perUnitMs: perUnit });
  return { ok: true };
}
function startDefenseBuild(planet, key, qty) {
  const def = DEFENSES[key]; if (!def) return { ok: false, msg: 'Defensa desconocida' };
  qty = Math.max(1, Math.floor(qty || 1));
  const rc = checkRequirements(planet, def.req); if (!rc.ok) return rc;
  const total = {}; for (const k in def.cost) total[k] = def.cost[k] * qty;
  if (!canAfford(planet, total)) return { ok: false, msg: 'Recursos insuficientes' };
  payCost(planet, total);
  const dcLevel = planet.buildings.defense_center || 0;
  const perUnit = Math.max(1500, Math.round((def.time * 1000) / (1 + dcLevel * 0.05)));
  planet.defenseQueue.push({ type: 'defense', defense: key, qty, startAt: now(), finishAt: now() + perUnit * qty, perUnitMs: perUnit });
  return { ok: true };
}
function processQueues(planet) {
  const t = now();
  let changed = false;
  while (planet.buildQueue.length && planet.buildQueue[0].finishAt <= t) {
    const job = planet.buildQueue.shift();
    planet.buildings[job.building] = job.levelTo; changed = true;
    addSystemMessage(`✅ ${BUILDINGS[job.building].name} mejorada a nivel ${job.levelTo}`, 'construccion');
  }
  while (planet.researchQueue.length && planet.researchQueue[0].finishAt <= t) {
    const job = planet.researchQueue.shift();
    planet.research[job.research] = job.levelTo; changed = true;
    addSystemMessage(`🔬 ${RESEARCH[job.research].name} investigada a nivel ${job.levelTo}`, 'investigacion');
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
    planet.defenses[job.defense] = (planet.defenses[job.defense] || 0) + job.qty; changed = true;
    addSystemMessage(`🛡 ${job.qty} × ${DEFENSES[job.defense].name} construidas en ${planet.coord}`, 'defensa');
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
  const robotLevel = moon.buildings.robot_factory || 0;
  const timeMs = buildTimeForLevel(def, level, robotLevel + 1);
  moon.buildQueue.push({ type: 'moon_building', building: key, levelFrom: level, levelTo: level + 1, startAt: now(), finishAt: now() + timeMs });
  return { ok: true };
}
function processMoonQueues(moon) {
  const t = now();
  let changed = false;
  while (moon.buildQueue.length && moon.buildQueue[0].finishAt <= t) {
    const job = moon.buildQueue.shift();
    moon.buildings[job.building] = job.levelTo; changed = true;
    addSystemMessage(`🌙 ${MOON_BUILDINGS[job.building].name} lunar a nivel ${job.levelTo}`, 'luna');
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
  let minSpeed = Infinity;
  for (const k in ships) if (ships[k] > 0 && SHIPS[k] && SHIPS[k].speed > 0) minSpeed = Math.min(minSpeed, SHIPS[k].speed);
  if (minSpeed === Infinity) return 10000;
  let speed = minSpeed;
  const combustion = planet.research.combustion || 0;
  const impulse = planet.research.impulse || 0;
  const hyperspace = planet.research.hyperspace || 0;
  const basicKeys = ['carguero_pequeño','carguero_grande','cazador_ligero','cazador_pesado','sonda_espionaje'];
  const midKeys = ['crucero','reciclador','explorador','colonizador','bombardero','acorazado','nave_batalla'];
  const largeKeys = ['destructor','estrella_muerte'];
  let allBasic = true, allMid = true, allLarge = true;
  for (const k in ships) if (ships[k] > 0) {
    if (!basicKeys.includes(k)) allBasic = false;
    if (!midKeys.includes(k)) allMid = false;
    if (!largeKeys.includes(k)) allLarge = false;
  }
  if (allBasic) speed *= 1 + combustion * 0.1;
  else if (allMid) speed *= 1 + impulse * 0.1;
  else if (allLarge) speed *= 1 + hyperspace * 0.1;
  else speed *= 1 + (combustion + impulse + hyperspace) * 0.05;
  return Math.round(speed);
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
  if (mission === 'recycle') { if (!ships.reciclador && !ships.recolector) return { ok: false, msg: 'Necesitas un reciclador o un recolector' }; }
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
    const targetOwner = findPlanetOwner(targetPlanet.ownerId);
    if (targetOwner && targetOwner.defenses && targetOwner.defenses.anti) detectionChance += 0.3;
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
  state.reports.unshift({ id: 'rep_' + now() + '_' + Math.random().toString(36).slice(2,6), type:'spy', time: now(), title: detected ? '🕵 Espionaje detectado' : '🕵 Informe de espionaje', fleetId: fleet.id, intel });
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
    winner: result.winner, coord: targetPlanet.coord,
    attacker: { initial: fleet.ships, survivors: attackerSurv, ownerName: state.profile.name },
    defender: { initial: defenderShips, survivors: defenderSurv, ownerName: targetPlanet.ownerName || 'IA' },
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
    resources: { iron:500, crystal:500, deuterium:200, norio:0 },
    buildings: { iron:0, crystal:0, deuterium:0, norio:0, solar:0, store_iron:0, store_crystal:0, store_deuterium:0, store_norio:0, lab:0, factory:0, shipyard:0, defense_center:0, comm_center:0, terraform:0 },
    research: { ...state.playerPlanets[state.homeCoord].research },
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
  const found = { iron: rand(0,3000), crystal: rand(0,2000), deuterium: rand(0,500) };
  addSystemMessage(`🔭 Exploración: ${fmt(found.iron)} hierro, ${fmt(found.crystal)} cristal`, 'flota');
  scheduleReturn(fleet, state.playerPlanets[fleet.from] || state.playerPlanets[state.homeCoord], fleet.ships, found);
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
    let dmg = Math.max(1, a.attack);
    totalDamage += dmg;
    if (target.shield > 0) { const absorbed = Math.min(target.shield, dmg); target.shield -= absorbed; dmg -= absorbed; }
    if (dmg > 0) { target.armor -= dmg; if (target.armor <= 0) target.dead = true; }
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
      const attackMult = (1 + ((tech.laser || 0) * 0.05 + (tech.plasma || 0) * 0.05 + (tech.weapons || 0) * 0.05)) * COMBAT_ATTACK_MULT;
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
      const armorMult = 1 + ((tech.armor || 0) * 0.1);
      const shieldMult = 1 + ((tech.shield || 0) * 0.1);
      const attackMult = (1 + ((tech.laser || 0) * 0.05 + (tech.plasma || 0) * 0.05 + (tech.weapons || 0) * 0.05)) * COMBAT_ATTACK_MULT;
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
    id: state.id, name: state.profile.name, avatar: state.profile.avatar,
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
    item.innerHTML = `<div class="avatar">${p.avatar || '🚀'}</div><div class="pi-info"><strong>${escapeHtml(p.name)}</strong><small>${p.summary?.coord ? 'Planeta ' + p.summary.coord : 'Sin datos'}</small></div><span class="pi-del" data-del="${p.id}">✕</span>`;
    item.addEventListener('click', e => { if (!e.target.dataset.del) loadGameFromProfile(p); });
    item.querySelector('[data-del]').addEventListener('click', async e => { e.stopPropagation(); await dbDeleteProfile(p.id); initBoot(); });
    list.appendChild(item);
  });
}
function showNewProfilePanel() {
  $('#profiles-panel').classList.add('hidden');
  $('#new-profile-panel').classList.remove('hidden');
  selectedAvatar = 0; renderAvatarPicker();
  $('#inp-name').value = ''; $('#inp-name').focus();
}
function renderAvatarPicker() {
  const picker = $('#avatar-picker'); picker.innerHTML = '';
  AVATARS.forEach((em, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'avatar-opt' + (i === selectedAvatar ? ' selected' : '');
    b.textContent = em;
    b.addEventListener('click', () => { selectedAvatar = i; renderAvatarPicker(); });
    picker.appendChild(b);
  });
}
async function createNewGame() {
  const name = $('#inp-name').value.trim();
  if (!name) { showToast('Introduce un nombre', 'error'); return; }
  if (name.length < 2) { showToast('Nombre demasiado corto', 'error'); return; }
  const profile = { id: 'p_' + now() + '_' + Math.random().toString(36).slice(2, 7), name, avatar: AVATARS[selectedAvatar], createdAt: now(), lastPlayed: now() };
  const game = createNewGameState(profile);
  state = game;
  await saveGame();
  enterGame();
}

function migrateGameIfNeeded() {
  if (!state) return;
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
    for (const k in BUILDINGS) if (pl.buildings[k] === undefined) pl.buildings[k] = 0;
    for (const k in RESEARCH) if (pl.research[k] === undefined) pl.research[k] = 0;
  }
  for (const coord in state.moons) {
    const moon = state.moons[coord];
    if (!moon.buildings) moon.buildings = {};
    for (const k in MOON_BUILDINGS) if (moon.buildings[k] === undefined) moon.buildings[k] = 0;
    if (!moon.buildQueue) moon.buildQueue = [];
    if (!moon.ships) moon.ships = {};
    if (!moon.defenses) moon.defenses = {};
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
  $('#sb-avatar').textContent = state.profile.avatar || '🚀';
  $('#sb-name').textContent = state.profile.name;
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
    $('#r-' + k).textContent = fmt(cur);
    $('#rr-' + k).textContent = '+' + fmt(eco.prod[k]) + '/h';
    const item = document.querySelector(`.res-item[data-res="${k}"]`);
    if (item) item.classList.toggle('full', cur >= cap * 0.95);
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
  $('#ov-energy-warn').classList.toggle('hidden', eco.energyBalance >= 0);
  const totalProd = eco.prod.iron + eco.prod.crystal + eco.prod.deuterium + eco.prod.norio;
  $('#ov-prod-total').textContent = fmt(totalProd) + '/h';
  let econLevel = 0; for (const k in planet.buildings) econLevel += planet.buildings[k] || 0;
  $('#ov-econ-level').textContent = econLevel;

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

function renderResourceCards() {
  const planet = getCurrentPlanet(); if (!planet) return;
  const container = $('#res-cards'); container.innerHTML = '';
  ['iron','crystal','deuterium','norio','solar'].forEach(key => {
    const def = BUILDINGS[key]; const level = planet.buildings[key] || 0;
    const cost = costForLevel(def, level);
    const bonus = getTempBonusForBuilding(planet, def);
    const prod = productionForLevel(def, level, bonus, getResearch(planet,'mining'), getResearch(planet,'energy'));
    const energy = energyForLevel(def, level);
    const queued = planet.buildQueue.find(q => q.building === key);
    const noFields = usedFields(planet) >= totalFields(planet) && !queued;
    const canAffordNow = canAfford(planet, cost);
    const costChips = [];
    for (const k in cost) if (cost[k] > 0) { const ok = (planet.resources[k] || 0) >= cost[k]; costChips.push(`<span class="cost-chip ${ok ? 'ok' : 'insufficient'}">${RES_META[k].icon} ${fmt(cost[k])}</span>`); }
    const timeMs = buildTimeForLevel(def, level, planet.buildings.lab || 0);
    let actionHtml;
    if (queued) actionHtml = `<div class="card-progress" data-q-building="${key}">Mejorando a nv ${queued.levelTo} · <span class="q-time">${fmtTime(queued.finishAt - now())}</span></div><div class="progress-bar" data-q-bar="${key}"><div style="width:${calcProgress(queued)}%"></div></div>`;
    else { const disabled = !canAffordNow || noFields; let reason = ''; if (noFields) reason = 'Sin campos'; else if (!canAffordNow) reason = 'Recursos insuficientes'; actionHtml = `<div class="card-action"><button type="button" class="mk-btn mk-btn-primary mk-btn-block btn-upgrade" data-building="${key}" ${disabled ? 'disabled' : ''}>${disabled ? reason : 'DESARROLLAR · ' + fmtTime(timeMs)}</button></div>`; }
    let statsHtml;
    if (key === 'solar') statsHtml = `<div class="stat"><span>Energía/h</span><strong>${fmt(prod)}</strong></div><div class="stat"><span>Consumo</span><strong>0</strong></div>`;
    else statsHtml = `<div class="stat"><span>Producción/h</span><strong>${fmt(prod)}/h</strong></div><div class="stat"><span>Consumo energía</span><strong>${fmt(energy)}/h</strong></div>`;
    const card = document.createElement('div'); card.className = 'card mk-card';
    card.innerHTML = `<div class="card-head"><div class="card-icon">${def.icon}</div><div class="card-title"><h3>${def.name}</h3><small>Nivel actual</small></div><div class="card-level">Nv ${level}</div></div><div class="card-desc">${def.desc}</div>${statsHtml}<div class="card-cost"><small style="width:100%;color:var(--mk-muted)">Coste nivel ${level + 1}:</small>${costChips.join('')}</div>${actionHtml}`;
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
  ['store_iron','store_crystal','store_deuterium','store_norio','lab','factory','shipyard','defense_center','comm_center','terraform'].forEach(key => {
    const def = BUILDINGS[key]; const level = planet.buildings[key] || 0;
    const cost = costForLevel(def, level);
    const queued = planet.buildQueue.find(q => q.building === key);
    const rc = checkRequirements(planet, def.req);
    const noFields = usedFields(planet) >= totalFields(planet) && !queued;
    const canAffordNow = canAfford(planet, cost);
    const costChips = [];
    for (const k in cost) if (cost[k] > 0) { const ok = (planet.resources[k] || 0) >= cost[k]; costChips.push(`<span class="cost-chip ${ok ? 'ok' : 'insufficient'}">${RES_META[k].icon} ${fmt(cost[k])}</span>`); }
    let statsHtml = '';
    if (def.category === 'storage') { const curCap = storageCapacity(planet, def.storageResource); const nextCap = level === 0 ? def.baseStorage : Math.floor(def.baseStorage * Math.pow(1.5, level + 1)); statsHtml = `<div class="stat"><span>Capacidad actual</span><strong>${fmt(curCap)}</strong></div><div class="stat"><span>Siguiente</span><strong>${fmt(nextCap)}</strong></div>`; }
    else if (key === 'terraform') statsHtml = `<div class="stat"><span>Campos extra</span><strong>+${level * 10}</strong></div><div class="stat"><span>Siguiente</span><strong>+${(level + 1) * 10}</strong></div>`;
    else statsHtml = `<div class="stat"><span>Nivel</span><strong>${level}</strong></div><div class="stat"><span>Siguiente</span><strong>${level + 1}</strong></div>`;
    let actionHtml;
    if (queued) actionHtml = `<div class="card-progress" data-q-building="${key}">Mejorando a nv ${queued.levelTo} · <span class="q-time">${fmtTime(queued.finishAt - now())}</span></div><div class="progress-bar" data-q-bar="${key}"><div style="width:${calcProgress(queued)}%"></div></div>`;
    else {
      let disabled = false, reason = '';
      if (!rc.ok) { disabled = true; reason = rc.msg; }
      else if (noFields) { disabled = true; reason = 'Sin campos'; }
      else if (!canAffordNow) { disabled = true; reason = 'Recursos insuficientes'; }
      const timeMs = buildTimeForLevel(def, level, planet.buildings.lab || 0);
      actionHtml = `${rc.ok ? '' : `<div class="card-req">⚠ ${rc.msg}</div>`}<div class="card-action"><button type="button" class="mk-btn mk-btn-primary mk-btn-block btn-upgrade-fac" data-building="${key}" ${disabled ? 'disabled' : ''}>${disabled ? reason : 'DESARROLLAR · ' + fmtTime(timeMs)}</button></div>`;
    }
    const card = document.createElement('div'); card.className = 'card mk-card' + (rc.ok ? '' : ' card-locked');
    card.innerHTML = `<div class="card-head"><div class="card-icon">${def.icon}</div><div class="card-title"><h3>${def.name}</h3><small>Nivel actual</small></div><div class="card-level">Nv ${level}</div></div><div class="card-desc">${def.desc}</div>${statsHtml}<div class="card-cost"><small style="width:100%;color:var(--mk-muted)">Coste nivel ${level + 1}:</small>${costChips.join('')}</div>${actionHtml}`;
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
  else { const job = planet.researchQueue[0], def = RESEARCH[job.research]; statusEl.className = 'research-status'; statusEl.innerHTML = `<div class="rs-icon">${def.icon}</div><div class="rs-info"><strong>${def.name} → Nivel ${job.levelTo}</strong><small>${def.desc}</small><div class="progress-bar"><div style="width:${calcProgress(job)}%"></div></div></div><div class="rs-time">${fmtTime(job.finishAt - now())}</div>`; }
  const container = $('#research-cards'); container.innerHTML = '';
  Object.keys(RESEARCH).forEach(key => {
    const def = RESEARCH[key]; const level = planet.research[key] || 0;
    const cost = costForLevel(def, level); const rc = checkRequirements(planet, def.req);
    const queued = planet.researchQueue.some(q => q.research === key);
    const labBusy = planet.researchQueue.length > 0 && !queued;
    const canAffordNow = canAfford(planet, cost);
    const costChips = [];
    for (const k in cost) if (cost[k] > 0) { const ok = (planet.resources[k] || 0) >= cost[k]; costChips.push(`<span class="cost-chip ${ok ? 'ok' : 'insufficient'}">${RES_META[k].icon} ${fmt(cost[k])}</span>`); }
    let actionHtml;
    if (queued) { const job = planet.researchQueue.find(q => q.research === key); actionHtml = `<div class="card-progress">Investigando nv ${job.levelTo} · ${fmtTime(job.finishAt - now())}</div><div class="progress-bar"><div style="width:${calcProgress(job)}%"></div></div>`; }
    else {
      let disabled = false, reason = '';
      if (!rc.ok) { disabled = true; reason = rc.msg; }
      else if (labBusy) { disabled = true; reason = 'Laboratorio ocupado'; }
      else if (!canAffordNow) { disabled = true; reason = 'Recursos insuficientes'; }
      const timeMs = researchTimeForLevel(def, level, planet.buildings.lab || 0);
      actionHtml = `${rc.ok ? '' : `<div class="card-req">⚠ ${rc.msg}</div>`}<div class="card-action"><button type="button" class="mk-btn mk-btn-primary mk-btn-block btn-research" data-research="${key}" ${disabled ? 'disabled' : ''}>${disabled ? reason : 'INVESTIGAR · ' + fmtTime(timeMs)}</button></div>`;
    }
    const card = document.createElement('div'); card.className = 'card mk-card' + (rc.ok ? '' : ' card-locked');
    card.innerHTML = `<div class="card-head"><div class="card-icon">${def.icon}</div><div class="card-title"><h3>${def.name}</h3><small>Nivel actual</small></div><div class="card-level">Nv ${level}</div></div><div class="card-desc">${def.desc}</div><div class="card-cost"><small style="width:100%;color:var(--mk-muted)">Coste nivel ${level + 1}:</small>${costChips.join('')}</div>${actionHtml}`;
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
  if (planet.shipQueue.length === 0) { statusEl.className = 'research-status empty'; statusEl.innerHTML = `<div class="rs-icon">🚀</div><div class="rs-info"><strong>Astillero inactivo</strong><small>Sin fabricación en curso</small></div>`; }
  else { const job = planet.shipQueue[0], def = SHIPS[job.ship]; if (def) { statusEl.className = 'research-status'; statusEl.innerHTML = `<div class="rs-icon">${def.icon}</div><div class="rs-info"><strong>${job.qty} × ${def.name}</strong><small>En fabricación</small><div class="progress-bar"><div style="width:${calcProgress(job)}%"></div></div></div><div class="rs-time">${fmtTime(job.finishAt - now())}</div>`; } else { statusEl.className = 'research-status empty'; statusEl.innerHTML = `<div class="rs-icon">🚀</div><div class="rs-info"><strong>Astillero inactivo</strong></div>`; } }
  const container = $('#shipyard-cards'); container.innerHTML = '';
  Object.keys(SHIPS).forEach(key => {
    const def = SHIPS[key]; const owned = planet.ships[key] || 0;
    const rc = checkRequirements(planet, def.req);
    const canAffordOne = canAfford(planet, def.cost);
    const queued = planet.shipQueue.find(q => q.ship === key);
    const costChips = [];
    for (const k in def.cost) if (def.cost[k] > 0) { const ok = (planet.resources[k] || 0) >= def.cost[k]; costChips.push(`<span class="cost-chip ${ok ? 'ok' : 'insufficient'}">${RES_META[k].icon} ${fmt(def.cost[k])}</span>`); }
    const stats = `<div class="stat"><span>Ataque</span><strong>${fmt(def.attack)}</strong></div><div class="stat"><span>Escudo</span><strong>${fmt(def.shield)}</strong></div><div class="stat"><span>Blindaje</span><strong>${fmt(def.armor)}</strong></div><div class="stat"><span>Carga</span><strong>${fmt(def.cargo)}</strong></div><div class="stat"><span>Velocidad</span><strong>${fmt(def.speed)}</strong></div><div class="stat"><span>En propiedad</span><strong>${owned}</strong></div>`;
    let actionHtml;
    if (queued) actionHtml = `<div class="card-progress">Fabricando ${queued.qty} · ${fmtTime(queued.finishAt - now())}</div><div class="progress-bar"><div style="width:${calcProgress(queued)}%"></div></div>`;
    else if (!rc.ok) actionHtml = `<div class="card-req">⚠ ${rc.msg}</div>`;
    else actionHtml = `<div class="qty-input"><button type="button" data-qty="1" data-target="${key}">1</button><button type="button" data-qty="5" data-target="${key}">5</button><button type="button" data-qty="10" data-target="${key}">10</button><input class="mk-input" type="number" min="1" value="1" inputmode="numeric" data-qty-input="${key}"></div><div class="card-action"><button type="button" class="mk-btn mk-btn-primary mk-btn-block btn-build-ship" data-ship="${key}" ${canAffordOne ? '' : 'disabled'}>${canAffordOne ? 'FABRICAR' : 'Recursos insuficientes'}</button></div>`;
    const card = document.createElement('div'); card.className = 'card mk-card' + (rc.ok ? '' : ' card-locked');
    card.innerHTML = `<div class="card-head"><div class="card-icon">${def.icon}</div><div class="card-title"><h3>${def.name}</h3><small>${def.category}</small></div></div><div class="card-stats">${stats}</div><div class="card-cost">${costChips.join('')}</div>${actionHtml}`;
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
  if (planet.defenseQueue.length === 0) { statusEl.className = 'research-status empty'; statusEl.innerHTML = `<div class="rs-icon">🛡</div><div class="rs-info"><strong>Centro de defensa inactivo</strong><small>Sin construcción en curso</small></div>`; }
  else { const job = planet.defenseQueue[0], def = DEFENSES[job.defense]; statusEl.className = 'research-status'; statusEl.innerHTML = `<div class="rs-icon">${def.icon}</div><div class="rs-info"><strong>${job.qty} × ${def.name}</strong><small>En construcción</small><div class="progress-bar"><div style="width:${calcProgress(job)}%"></div></div></div><div class="rs-time">${fmtTime(job.finishAt - now())}</div>`; }
  const container = $('#def-cards'); container.innerHTML = '';
  Object.keys(DEFENSES).forEach(key => {
    const def = DEFENSES[key]; const owned = planet.defenses[key] || 0;
    const rc = checkRequirements(planet, def.req);
    const canAffordOne = canAfford(planet, def.cost);
    const queued = planet.defenseQueue.find(q => q.defense === key);
    const costChips = [];
    for (const k in def.cost) if (def.cost[k] > 0) { const ok = (planet.resources[k] || 0) >= def.cost[k]; costChips.push(`<span class="cost-chip ${ok ? 'ok' : 'insufficient'}">${RES_META[k].icon} ${fmt(def.cost[k])}</span>`); }
    const stats = `<div class="stat"><span>Ataque</span><strong>${fmt(def.attack)}</strong></div><div class="stat"><span>Escudo</span><strong>${fmt(def.shield)}</strong></div><div class="stat"><span>Blindaje</span><strong>${fmt(def.armor)}</strong></div><div class="stat"><span>En propiedad</span><strong>${owned}</strong></div>`;
    let actionHtml;
    if (queued) actionHtml = `<div class="card-progress">Construyendo ${queued.qty} · ${fmtTime(queued.finishAt - now())}</div><div class="progress-bar"><div style="width:${calcProgress(queued)}%"></div></div>`;
    else if (!rc.ok) actionHtml = `<div class="card-req">⚠ ${rc.msg}</div>`;
    else actionHtml = `<div class="qty-input"><button type="button" data-dqty="1" data-target="${key}">1</button><button type="button" data-dqty="5" data-target="${key}">5</button><button type="button" data-dqty="10" data-target="${key}">10</button><input class="mk-input" type="number" min="1" value="1" inputmode="numeric" data-dqty-input="${key}"></div><div class="card-action"><button type="button" class="mk-btn mk-btn-primary mk-btn-block btn-build-def" data-defense="${key}" ${canAffordOne ? '' : 'disabled'}>${canAffordOne ? 'CONSTRUIR' : 'Recursos insuficientes'}</button></div>`;
    const card = document.createElement('div'); card.className = 'card mk-card' + (rc.ok ? '' : ' card-locked');
    card.innerHTML = `<div class="card-head"><div class="card-icon">${def.icon}</div><div class="card-title"><h3>${def.name}</h3></div></div><div class="card-stats">${stats}</div><div class="card-cost">${costChips.join('')}</div>${actionHtml}`;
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
    <div class="moon-stats">
      <div class="stat"><span>Base Lunar</span><strong>Nv ${moon.buildings.lunar_base || 0}</strong></div>
      <div class="stat"><span>Fábrica de Robots</span><strong>Nv ${moon.buildings.robot_factory || 0}</strong></div>
      <div class="stat"><span>Astillero Lunar</span><strong>Nv ${moon.buildings.lunar_shipyard || 0}</strong></div>
      <div class="stat"><span>Puerta de Salto</span><strong>Nv ${moon.buildings.jump_gate || 0}</strong></div>
      <div class="stat"><span>Sensor Fásico</span><strong>Nv ${moon.buildings.phalanx || 0}</strong></div>
      <div class="stat"><span>Terraformación</span><strong>Nv ${moon.buildings.lunar_terraform || 0}</strong></div>
    </div>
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
    const costChips = [];
    for (const k in cost) if (cost[k] > 0) {
      const ok = planet && (planet.resources[k] || 0) >= cost[k];
      costChips.push(`<span class="cost-chip ${ok ? 'ok' : 'insufficient'}">${RES_META[k].icon} ${fmt(cost[k])}</span>`);
    }
    const timeMs = buildTimeForLevel(def, level, (moon.buildings.robot_factory || 0) + 1);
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
    card.innerHTML = `<div class="card-head"><div class="card-icon">${def.icon}</div><div class="card-title"><h3>${def.name}</h3><small>Nivel actual</small></div><div class="card-level">Nv ${level}</div></div><div class="card-desc">${def.desc}</div><div class="card-cost"><small style="width:100%;color:var(--mk-muted)">Coste nivel ${level + 1}:</small>${costChips.join('')}</div>${actionHtml}`;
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
  renderFleetShips(); renderFleetForm(); renderFleetActive();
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
    chip.innerHTML = `<span class="fsc-icon">${def.icon}</span><span class="fsc-name">${def.name}</span><span class="fsc-count">${count}</span>`;
    if (count > 0) chip.addEventListener('click', () => {
      if (ui.selectedShips[key]) { delete ui.selectedShips[key]; chip.classList.remove('selected'); }
      else { ui.selectedShips[key] = count; chip.classList.add('selected'); }
      updateFleetSummary();
    });
    container.appendChild(chip);
  });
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
      recycle:'Recoge escombros del destino con recicladores o recolectores.',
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
        : '⚠ No tienes sondas. Investiga <strong>Espionaje nv 1</strong> y fabrica una sonda en el <strong>Astillero</strong>.';
    } else if (mission === 'colonize') {
      const hasCol = (planet.ships.colonizador || 0) > 0;
      warn = hasCol
        ? '👉 Selecciona el <strong>colonizador</strong>'
        : '⚠ Necesitas un <strong>colonizador</strong> (requiere Tecnología de Colonización)';
    } else if (mission === 'recycle') {
      const hasRec = (planet.ships.reciclador || 0) > 0 || (planet.ships.recolector || 0) > 0;
      warn = hasRec ? '👉 Selecciona el <strong>reciclador</strong> o el <strong>recolector</strong>' : '⚠ Necesitas un <strong>reciclador</strong> o un <strong>recolector</strong>';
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
    list.appendChild(item);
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
      body = `<div class="rep-body"><div><strong>Destino:</strong> ${escapeHtml(i.name)} (${i.coord})</div><div><strong>Dueño:</strong> ${escapeHtml(i.owner)}</div>${allianceLine}<div><strong>Detectado:</strong> ${i.detected ? '⚠ SÍ' : '✓ No'}</div>${moonLine}${i.resources ? `<div><strong>Recursos:</strong> ⛏${fmt(i.resources.iron)} 💎${fmt(i.resources.crystal)} ⚗${fmt(i.resources.deuterium)} ⬢${fmt(i.resources.norio)}</div>` : '<div>Recursos: información insuficiente</div>'}${prodLine}${i.defenses ? `<div><strong>Defensas:</strong> ${Object.entries(i.defenses).filter(([,c])=>c>0).map(([k,c]) => `${c}×${DEFENSES[k]?.name||k}`).join(', ') || 'ninguna'}</div>` : ''}${i.ships ? `<div><strong>Naves:</strong> ${Object.entries(i.ships).filter(([,c])=>c>0).map(([k,c]) => `${c}×${SHIPS[k]?.name||k}`).join(', ') || 'ninguna'}</div>` : ''}${i.buildings ? `<div><strong>Edificios:</strong> ${Object.entries(i.buildings).filter(([,c])=>c>0).map(([k,c]) => `${c}×${BUILDINGS[k]?.name||k}`).join(', ') || 'ninguno'}</div>` : ''}${i.research ? `<div><strong>Investigación:</strong> ${Object.entries(i.research).filter(([,c])=>c>0).map(([k,c]) => `${c}×${RESEARCH[k]?.name||k}`).join(', ') || 'ninguna'}</div>` : ''}${lastLoginLine}</div>`;
    } else if (rep.type === 'battle') {
      const atkInit = Object.entries(rep.attacker.initial).filter(([,c])=>c>0).map(([k,c])=>`${c}×${SHIPS[k]?.name||k}`).join(', ');
      const atkSurv = Object.entries(rep.attacker.survivors).filter(([,c])=>c>0).map(([k,c])=>`${c}×${SHIPS[k]?.name||k}`).join(', ') || 'ninguna';
      const defInit = Object.entries(rep.defender.initial).filter(([,c])=>c>0).map(([k,c])=>`${c}×${SHIPS[k]?.name||k}`).join(', ') || 'ninguna';
      const defSurv = Object.entries(rep.defender.survivors).filter(([,c])=>c>0).map(([k,c])=>`${c}×${SHIPS[k]?.name||k}`).join(', ') || 'ninguna';
      const loot = RESOURCES.filter(k => rep.loot[k] > 0).map(k => `${RES_META[k].icon}${fmt(rep.loot[k])}`).join(' ') || '—';
      const debris = RESOURCES.filter(k => rep.debris[k] > 0).map(k => `${RES_META[k].icon}${fmt(rep.debris[k])}`).join(' ') || '—';
      const moonLine = rep.moonFormed ? `<div style="color:var(--g-warn);font-weight:700">🌙 ¡Se formó una luna en ${rep.coord} con ${rep.moonFormed.fields} campos!</div>` : '';
      body = `<div class="rep-body"><div><strong>Coordenadas:</strong> ${rep.coord}</div><div><strong>Atacante:</strong> ${escapeHtml(rep.attacker.ownerName || 'Tú')}</div><div><strong>Naves atacante:</strong> ${atkInit}</div><div><strong>Supervivientes:</strong> ${atkSurv}</div><div><strong>Defensor:</strong> ${escapeHtml(rep.defender.ownerName || 'IA')}</div><div><strong>Naves defensor:</strong> ${defInit}</div><div><strong>Supervivientes:</strong> ${defSurv}</div><div><strong>Saqueo:</strong> ${loot}</div><div><strong>Escombros:</strong> ${debris}</div>${moonLine}<div><strong>Rondas:</strong> ${rep.rounds.length}</div><button type="button" class="report-detail-toggle" data-rep-detail="${rep.id}">Ver detalle por ronda</button><div class="report-detail-content hidden" id="rep-detail-${rep.id}"></div></div>`;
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
    for (const k of RESOURCES) {
      const cap = storageCapacity(planet, k);
      planet.resources[k] = Math.min(cap, Math.floor((planet.resources[k] || 0) + eco.prod[k] * dt));
    }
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
    const div = document.createElement('div');
    div.className = 'alert-red';
    div.innerHTML = `<div class="al-icon">🚨</div><div class="al-info"><strong>ALERTA ROJA · ${escapeHtml(a.ownerName)}</strong><small>${a.from} → ${a.to} · ${a.shipsCount} naves</small></div><div class="al-time">${fmtTime(remaining)}</div><button type="button" class="al-close">✕</button>`;
    div.querySelector('.al-close').addEventListener('click', () => { a.dismissed = true; renderAlertsBar(); });
    bar.appendChild(div);
  });
}
function addAlertForEnemyFleet(fleet) {
  if (!state.alerts) state.alerts = [];
  if (state.alerts.some(a => a.fleetId === fleet.id)) return;
  state.alerts.push({ id: 'al_' + now() + '_' + Math.random().toString(36).slice(2,6), fleetId: fleet.id, from: fleet.from, to: fleet.to, ownerName: fleet.ownerName || 'IA', shipsCount: fleetShipCount(fleet.ships), arriveAt: fleet.arriveAt, dismissed: false, createdAt: now() });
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
  if (changed) { if (ui.currentView === 'fleet') renderFleetView(); renderAlertsBar(); }
}
function resolveEnemyFleetArrival(fleet) {
  const targetPlanet = state.playerPlanets[fleet.to];
  if (!targetPlanet) { addSystemMessage(`⚠ Ataque enemigo fallido`, 'combate'); return; }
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
  const report = { id: 'rep_' + now() + '_' + Math.random().toString(36).slice(2,6), type:'battle', time: now(), title, winner: result.winner, coord: targetPlanet.coord, attacker: { initial: attackerShips, survivors: result.attackerSurvivors, ownerName: fleet.ownerName }, defender: { initial: defenderShips, survivors: result.defenderSurvivors, ownerName: state.profile.name }, defenderDefenses: { initial: defenderDefenses, survivors: result.defenderDefensesSurvivors }, loot, debris: result.debris, rounds: result.rounds, moonFormed };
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