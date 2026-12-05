/*
 * Case Drop - data.js
 * Cases, skins, odds, wear tables and the roll logic.
 * Everything here is made up. Simulator only: no real money, no real items.
 * Works in the extension popup (window.CaseDrop) and in Node (module.exports).
 */
(function (root) {
  'use strict';

  const CASE_COST = 25;
  const START_COINS = 1000;
  const DAILY_BONUS = 250;
  const STATTRAK_CHANCE = 0.10; // 10%
  const STATTRAK_MULT = 1.8;

  // Odds in percent and in basis points (1/100 of a percent). Basis points sum to 10000.
  const RARITIES = [
    { id: 'milspec',    name: 'Mil-Spec',     color: '#4b69ff', odds: 79.92, bp: 7992 },
    { id: 'restricted', name: 'Restricted',   color: '#8847ff', odds: 15.98, bp: 1598 },
    { id: 'classified', name: 'Classified',   color: '#d32ce6', odds: 3.2,   bp: 320 },
    { id: 'covert',     name: 'Covert',       color: '#eb4b4b', odds: 0.64,  bp: 64 },
    { id: 'special',    name: 'Rare Special', color: '#ffc93c', odds: 0.26,  bp: 26 }
  ];

  // Wear tiers. A tier is picked by weight, then a float is drawn uniformly inside it.
  const WEARS = [
    { id: 'FN', name: 'Factory New',    min: 0.00, max: 0.07, weight: 3,  mult: 1.6 },
    { id: 'MW', name: 'Minimal Wear',   min: 0.07, max: 0.15, weight: 24, mult: 1.25 },
    { id: 'FT', name: 'Field-Tested',   min: 0.15, max: 0.38, weight: 33, mult: 1.0 },
    { id: 'WW', name: 'Well-Worn',      min: 0.38, max: 0.45, weight: 24, mult: 0.85 },
    { id: 'BS', name: 'Battle-Scarred', min: 0.45, max: 1.00, weight: 16, mult: 0.7 }
  ];

  // Procedural finish patterns understood by art.js.
  const FINISH_PATTERNS = [
    'camo', 'hex', 'marble', 'tiger', 'damascus', 'web', 'circuit', 'carbon',
    'fade', 'lily', 'grid', 'glitch', 'ink', 'waves', 'stripes', 'vortex'
  ];

  // f(pattern, [c1, c2, c3], extra?) -> finish params used by art.js.
  //   c1 = base colour, c2 = main pattern colour, c3 = highlight / detail colour.
  //   extra: scale (pattern size), angle (degrees), accent (4th colour), lilies, pixel.
  function f(pattern, colors, extra) {
    return Object.assign({ pattern, colors, scale: 1, angle: 0 }, extra || {});
  }

  // s(weapon, name, baseValueInCoins, finish, kind?)  kind: 'glove' disables StatTrak.
  function s(weapon, name, base, finish, kind) { return { weapon, name, base, finish, kind: kind || 'item' }; }

  const CASES = [
    {
      id: 'higanbana',
      name: 'Higanbana Case',
      color: '#C8102E',
      accent: '#ff5a6e',
      dark: '#140306',
      emblem: 'lily',
      tagline: 'Red spider lilies, shrine lanterns, quiet ghosts.',
      skins: {
        milspec: [
          s('P250', 'Paper Lantern', 4, f('fade', ['#f6dca2', '#e0782f', '#6e1a10'], { angle: 90 })),
          s('MP9', 'Ash Garden', 5, f('camo', ['#3b3b3e', '#77777c', '#1b1b1d'], { scale: 1.1 })),
          s('Nova', 'Koi Pond', 6, f('waves', ['#0f3d4a', '#1f6f7a', '#d9eef0'], { accent: '#ff7a2b' })),
          s('Glock-18', 'Ink Wash', 5, f('ink', ['#e9e4d8', '#18181a', '#6a6a6a'])),
          s('Galil AR', 'Torii Gate', 7, f('stripes', ['#c8102e', '#1a0a0c', '#f0e6d6'], { angle: 0, scale: 1.4 }))
        ],
        restricted: [
          s('M4A1-S', 'Moon Viewing', 32, f('marble', ['#0b1230', '#3d4fa0', '#e8e3c8'])),
          s('Desert Eagle', 'Shrine Fox', 28, f('tiger', ['#ece5d6', '#c8102e', '#121212'])),
          s('UMP-45', 'Ember Petal', 22, f('lily', ['#1a0507', '#5a0b14', '#ff4a3b'], { scale: 0.9 })),
          s('SSG 08', 'Bamboo Rain', 24, f('ink', ['#24361f', '#9bbd78', '#0f1a0c'], { angle: 80 }))
        ],
        classified: [
          s('AWP', 'Spirit Bridge', 140, f('damascus', ['#2a0d12', '#c8102e', '#f3c4c4'])),
          s('USP-S', 'Night Parade', 110, f('hex', ['#0d0d14', '#3a1030', '#ff4d6d'])),
          s('FAMAS', 'Red Thread', 95, f('web', ['#1a0406', '#8b0a1a', '#ff2a3d']))
        ],
        covert: [
          s('AK-47', 'Red Lily', 520, f('web', ['#120708', '#a00a1f', '#ff2440'], { lilies: true, accent: '#ffd6dc' })),
          s('M4A4', 'Higanbana', 430, f('lily', ['#0b0708', '#4a0a16', '#ff1a3a'], { scale: 1.1, accent: '#ffd0d8' }))
        ],
        special: [
          s('★ Karambit', 'Bloodmoon', 2600, f('marble', ['#ff2a2a', '#5a0010', '#120004'])),
          s('★ Butterfly Knife', 'Lily Pond', 2200, f('lily', ['#0c2a2e', '#1d5c5a', '#ff3b5c'], { accent: '#ffe08a' })),
          s('★ Bayonet', 'Ash Bloom', 1500, f('damascus', ['#4d4d52', '#cfcfd4', '#262629'], { accent: '#ff3b3b' })),
          s('★ Driver Gloves', 'Crimson Silk', 1800, f('fade', ['#ff4060', '#8a0a1e', '#2a0508'], { angle: 35 }), 'glove')
        ]
      }
    },
    {
      id: 'neon-breach',
      name: 'Neon Breach Case',
      color: '#00c2d6',
      accent: '#ff3df2',
      dark: '#05101a',
      emblem: 'bolt',
      tagline: 'Glitch art, firewalls and laser grids.',
      skins: {
        milspec: [
          s('MAC-10', 'Pixel Rain', 4, f('glitch', ['#0b0f1e', '#00e5ff', '#ff3df2'])),
          s('Glock-18', 'Glitchline', 5, f('glitch', ['#16051c', '#ff3df2', '#00c2d6'], { scale: 1.4 })),
          s('P90', 'Overclock', 6, f('circuit', ['#06121a', '#0a2a33', '#00e5ff'])),
          s('Nova', 'Static', 5, f('carbon', ['#1a1a24', '#34344a', '#00e5ff'])),
          s('P250', 'Synthwave', 6, f('grid', ['#1a0533', '#ff3df2', '#ffb000']))
        ],
        restricted: [
          s('M4A4', 'Firewall', 30, f('hex', ['#140308', '#ff3d3d', '#ffb000'], { scale: 1.2 })),
          s('UMP-45', 'Packet Loss', 22, f('glitch', ['#0b1d2a', '#00c2d6', '#e0f7ff'], { scale: 0.8 })),
          s('Galil AR', 'Neon Grid', 26, f('grid', ['#04040c', '#39ff7a', '#00e5ff'])),
          s('MP9', 'Zero Day', 25, f('camo', ['#141420', '#00c2d6', '#ff3df2'], { pixel: true }))
        ],
        classified: [
          s('Desert Eagle', 'Root Access', 125, f('circuit', ['#050a05', '#0b2210', '#39ff7a'])),
          s('AWP', 'Laser Hall', 150, f('stripes', ['#05010d', '#ff3df2', '#00e5ff'], { angle: 28, scale: 0.6 })),
          s('SSG 08', 'Wireframe', 90, f('hex', ['#03131a', '#00e5ff', '#b0faff'], { scale: 0.8 }))
        ],
        covert: [
          s('M4A1-S', 'Neon Breach', 480, f('circuit', ['#0a0414', '#2a0a3a', '#ff3df2'], { accent: '#00e5ff' })),
          s('AK-47', 'Kernel Panic', 540, f('tiger', ['#00e5ff', '#ff3df2', '#0a0a14']))
        ],
        special: [
          s('★ Bayonet', 'Circuit', 1600, f('circuit', ['#020a0c', '#00343d', '#00ffd5'], { scale: 0.8 })),
          s('★ M9 Bayonet', 'Chromawave', 2400, f('marble', ['#00e5ff', '#ff3df2', '#6a00ff'])),
          s('★ Butterfly Knife', 'Blacklight', 2800, f('damascus', ['#12002a', '#7a2cff', '#ff3df2'])),
          s('★ Specialist Gloves', 'Neon Pulse', 2000, f('grid', ['#06060f', '#00e5ff', '#ff3df2'], { scale: 0.8 }), 'glove')
        ]
      }
    },
    {
      id: 'nexus',
      name: 'Nexus Case',
      color: '#8a96a8',
      accent: '#e0303a',
      dark: '#0d0f13',
      emblem: 'node',
      tagline: 'Nodes, uplinks and the void between them.',
      skins: {
        milspec: [
          s('P250', 'Node', 4, f('hex', ['#5b6573', '#8a96a8', '#2b3038'])),
          s('Nova', 'Lattice', 5, f('carbon', ['#2a2e35', '#4a515c', '#e0303a'])),
          s('MAC-10', 'Relay', 5, f('stripes', ['#8a96a8', '#3a414b', '#e0303a'], { angle: -20 })),
          s('UMP-45', 'Signal', 4, f('camo', ['#4a525e', '#757f8c', '#2a2f36'], { scale: 0.8 })),
          s('MP9', 'Handshake', 6, f('fade', ['#c7ced8', '#6b7685', '#e0303a'], { angle: 0 }))
        ],
        restricted: [
          s('SSG 08', 'Mesh', 20, f('hex', ['#1d2127', '#3c434d', '#e0303a'], { scale: 0.6 })),
          s('Galil AR', 'Ping', 24, f('circuit', ['#22262c', '#3a4049', '#ff4a4a'])),
          s('Glock-18', 'Nexus Core', 30, f('damascus', ['#3a4049', '#a9b3c1', '#e0303a'])),
          s('P90', 'Backbone', 21, f('carbon', ['#121417', '#2d3238', '#8a96a8'], { scale: 1.3 }))
        ],
        classified: [
          s('AK-47', 'Uplink', 135, f('tiger', ['#a9b3c1', '#3a414b', '#e0303a'])),
          s('USP-S', 'Darknet', 115, f('carbon', ['#050506', '#1c1d21', '#e0303a'], { scale: 0.8 })),
          s('FAMAS', 'Hashrate', 100, f('glitch', ['#2a2f36', '#e0303a', '#c7ced8']))
        ],
        covert: [
          s('AWP', 'Nexus Prime', 560, f('hex', ['#101216', '#e0303a', '#ff9090'], { scale: 1.6 })),
          s('Desert Eagle', 'Singularity', 440, f('vortex', ['#000000', '#e0303a', '#8a96a8']))
        ],
        special: [
          s('★ Karambit', 'Event Horizon', 3000, f('vortex', ['#050505', '#ff3a3a', '#ffd0a0'])),
          s('★ M9 Bayonet', 'Quantum', 1700, f('marble', ['#c7ced8', '#5b6573', '#e0303a'])),
          s('★ Butterfly Knife', 'Null', 2300, f('carbon', ['#000000', '#0d0d0f', '#ffffff'], { scale: 0.7 })),
          s('★ Moto Gloves', 'Voidrunner', 1900, f('tiger', ['#1d2127', '#e0303a', '#8a96a8']), 'glove')
        ]
      }
    }
  ];

  // ---------- randomness (crypto.getRandomValues only) ----------
  let cryptoObj = null;
  function getCrypto() {
    if (cryptoObj) return cryptoObj;
    if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.getRandomValues) {
      cryptoObj = globalThis.crypto;
    } else if (typeof require === 'function') {
      cryptoObj = require('crypto').webcrypto; // older Node
    } else {
      throw new Error('crypto.getRandomValues is not available');
    }
    return cryptoObj;
  }

  function randomUint32() {
    const a = new Uint32Array(1);
    getCrypto().getRandomValues(a);
    return a[0];
  }

  // Unbiased integer in [0, n) via rejection sampling.
  function randomInt(n) {
    if (!Number.isInteger(n) || n <= 0 || n > 0x100000000) throw new RangeError('bad n');
    const limit = Math.floor(0x100000000 / n) * n;
    let x;
    do { x = randomUint32(); } while (x >= limit);
    return x % n;
  }

  // Float in [0, 1) with 53 bits of randomness.
  function randomFloat() {
    const a = new Uint32Array(2);
    getCrypto().getRandomValues(a);
    return (a[0] * 2097152 + (a[1] >>> 11)) / 9007199254740992; // (hi*2^21 + lo21) / 2^53
  }

  // ---------- lookups ----------
  function getCase(id) {
    const c = CASES.find((x) => x.id === id);
    if (!c) throw new Error('Unknown case: ' + id);
    return c;
  }
  function rarity(id) { return RARITIES.find((r) => r.id === id); }
  function rarityIndex(id) { return RARITIES.findIndex((r) => r.id === id); }

  function wearFromFloat(f) {
    if (typeof f !== 'number' || !(f >= 0 && f <= 1)) throw new RangeError('float must be in [0,1]');
    for (const w of WEARS) if (f < w.max) return w;
    return WEARS[WEARS.length - 1]; // exactly 1.0
  }

  // ---------- rolls ----------
  function rollRarity() {
    let r = randomInt(10000);
    for (const rar of RARITIES) {
      if (r < rar.bp) return rar;
      r -= rar.bp;
    }
    return RARITIES[RARITIES.length - 1];
  }

  function rollWear() {
    const total = WEARS.reduce((a, w) => a + w.weight, 0);
    let r = randomInt(total);
    for (const w of WEARS) {
      if (r < w.weight) return w;
      r -= w.weight;
    }
    return WEARS[WEARS.length - 1];
  }

  function rollFloat() {
    const w = rollWear();
    let f = w.min + randomFloat() * (w.max - w.min);
    if (f >= w.max && w.max < 1) f = w.max - 1e-9; // guard rounding
    return f;
  }

  // Look up the skin definition for an item (also works for items saved by v1.0,
  // whose weapon may since have changed: falls back to the skin name inside the case).
  function findSkin(caseId, weapon, name) {
    const c = CASES.find((x) => x.id === caseId);
    if (!c) return null;
    let byName = null;
    for (const r of RARITIES) {
      for (const sk of c.skins[r.id]) {
        if (sk.weapon === weapon && sk.name === name) return sk;
        if (!byName && sk.name === name) byName = sk;
      }
    }
    return byName;
  }

  // Finish for an item: its skin's finish, or a neutral one derived from its name.
  function finishFor(item) {
    const sk = findSkin(item.caseId, item.weapon, item.name);
    if (sk && sk.finish) return sk.finish;
    const h = hueOf(item.weapon + item.name);
    const hsl = (hh, s2, l) => {
      // tiny hsl -> hex so art.js always receives hex colours
      s2 /= 100; l /= 100;
      const k = (n) => (n + hh / 30) % 12;
      const a = s2 * Math.min(l, 1 - l);
      const fn = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0');
      return '#' + fn(0) + fn(8) + fn(4);
    };
    return { pattern: 'fade', colors: [hsl(h, 60, 55), hsl((h + 40) % 360, 60, 38), hsl((h + 80) % 360, 50, 20)], scale: 1, angle: 0 };
  }

  function canStatTrak(skin) { return skin.kind !== 'glove'; }

  function itemValue(base, wearMult, statTrak) {
    return Math.max(1, Math.round(base * wearMult * (statTrak ? STATTRAK_MULT : 1)));
  }

  function newUid() {
    return Date.now().toString(36) + '-' + randomUint32().toString(36) + randomUint32().toString(36);
  }

  // Preview item (for reel filler): rarity + skin only.
  function rollPreview(caseId) {
    const c = getCase(caseId);
    const rar = rollRarity();
    const list = c.skins[rar.id];
    const skin = list[randomInt(list.length)];
    return { caseId: c.id, rarity: rar.id, weapon: skin.weapon, name: skin.name, kind: skin.kind };
  }

  // A full drop.
  function openCase(caseId) {
    const p = rollPreview(caseId);
    const skin = getCase(caseId).skins[p.rarity].find((x) => x.weapon === p.weapon && x.name === p.name);
    const float = rollFloat();
    const wear = wearFromFloat(float);
    const statTrak = canStatTrak(skin) && randomFloat() < STATTRAK_CHANCE;
    return {
      uid: newUid(),
      caseId: p.caseId,
      rarity: p.rarity,
      weapon: skin.weapon,
      name: skin.name,
      kind: skin.kind,
      float: Math.round(float * 1e9) / 1e9,
      wear: wear.id,
      statTrak,
      value: itemValue(skin.base, wear.mult, statTrak),
      ts: Date.now()
    };
  }

  // Expected coin value of one opening (analytic, ignores rounding).
  function expectedValue(caseOrId) {
    const c = typeof caseOrId === 'string' ? getCase(caseOrId) : caseOrId;
    const wTotal = WEARS.reduce((a, w) => a + w.weight, 0);
    const avgWear = WEARS.reduce((a, w) => a + (w.weight / wTotal) * w.mult, 0);
    let ev = 0;
    for (const rar of RARITIES) {
      const list = c.skins[rar.id];
      const mean = list.reduce((a, sk) => {
        const st = canStatTrak(sk) ? (1 - STATTRAK_CHANCE) + STATTRAK_CHANCE * STATTRAK_MULT : 1;
        return a + sk.base * avgWear * st;
      }, 0) / list.length;
      ev += (rar.odds / 100) * mean;
    }
    return ev;
  }

  function displayName(item) {
    const st = item.statTrak ? 'StatTrak™ ' : '';
    if (item.weapon.startsWith('★')) return '★ ' + st + item.weapon.slice(2) + ' | ' + item.name;
    return st + item.weapon + ' | ' + item.name;
  }

  function hueOf(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h % 360;
  }

  const api = {
    CASE_COST, START_COINS, DAILY_BONUS, STATTRAK_CHANCE, STATTRAK_MULT,
    RARITIES, WEARS, CASES, FINISH_PATTERNS,
    randomInt, randomFloat, getCase, rarity, rarityIndex, wearFromFloat,
    rollRarity, rollWear, rollFloat, rollPreview, openCase, expectedValue,
    itemValue, canStatTrak, displayName, hueOf, findSkin, finishFor
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CaseDrop = api;
})(typeof window !== 'undefined' ? window : globalThis);
