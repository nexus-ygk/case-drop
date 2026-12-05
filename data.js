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

  // s(weapon, name, baseValueInCoins, kind?)  kind: 'glove' disables StatTrak.
  function s(weapon, name, base, kind) { return { weapon, name, base, kind: kind || 'item' }; }

  const CASES = [
    {
      id: 'higanbana',
      name: 'Higanbana Case',
      color: '#C8102E',
      accent: '#ff5a6e',
      emblem: 'H',
      tagline: 'Red spider lilies, shrine lanterns, quiet ghosts.',
      skins: {
        milspec: [
          s('P250', 'Paper Lantern', 4), s('MP9', 'Ash Garden', 5), s('Nova', 'Koi Pond', 6),
          s('Glock-18', 'Ink Wash', 5), s('SG 553', 'Torii Gate', 7)
        ],
        restricted: [
          s('M4A1-S', 'Moon Viewing', 32), s('Desert Eagle', 'Shrine Fox', 28),
          s('UMP-45', 'Ember Petal', 22), s('Five-SeveN', 'Bamboo Rain', 24)
        ],
        classified: [
          s('AWP', 'Spirit Bridge', 140), s('USP-S', 'Night Parade', 110), s('FAMAS', 'Red Thread', 95)
        ],
        covert: [
          s('AK-47', 'Red Lily', 520), s('M4A4', 'Higanbana', 430)
        ],
        special: [
          s('★ Karambit', 'Bloodmoon', 2600), s('★ Butterfly Knife', 'Lily Pond', 2200),
          s('★ Bayonet', 'Ash Bloom', 1500), s('★ Driver Gloves', 'Crimson Silk', 1800, 'glove')
        ]
      }
    },
    {
      id: 'neon-breach',
      name: 'Neon Breach Case',
      color: '#00c2d6',
      accent: '#ff3df2',
      emblem: 'N',
      tagline: 'Glitch art, firewalls and laser grids.',
      skins: {
        milspec: [
          s('MAC-10', 'Pixel Rain', 4), s('Tec-9', 'Glitchline', 5), s('P90', 'Overclock', 6),
          s('XM1014', 'Static', 5), s('Dual Berettas', 'Synthwave', 6)
        ],
        restricted: [
          s('AUG', 'Firewall', 30), s('CZ75-Auto', 'Packet Loss', 22),
          s('Galil AR', 'Neon Grid', 26), s('MP7', 'Zero Day', 25)
        ],
        classified: [
          s('Desert Eagle', 'Root Access', 125), s('AWP', 'Laser Hall', 150), s('SSG 08', 'Wireframe', 90)
        ],
        covert: [
          s('M4A1-S', 'Neon Breach', 480), s('AK-47', 'Kernel Panic', 540)
        ],
        special: [
          s('★ Flip Knife', 'Circuit', 1600), s('★ M9 Bayonet', 'Chromawave', 2400),
          s('★ Talon Knife', 'Blacklight', 2800), s('★ Specialist Gloves', 'Neon Pulse', 2000, 'glove')
        ]
      }
    },
    {
      id: 'nexus',
      name: 'Nexus Case',
      color: '#7c4dff',
      accent: '#c8b6ff',
      emblem: 'X',
      tagline: 'Nodes, uplinks and the void between them.',
      skins: {
        milspec: [
          s('P2000', 'Node', 4), s('MAG-7', 'Lattice', 5), s('Sawed-Off', 'Relay', 5),
          s('Negev', 'Signal', 4), s('MP5-SD', 'Handshake', 6)
        ],
        restricted: [
          s('SCAR-20', 'Mesh', 20), s('R8 Revolver', 'Ping', 24),
          s('Glock-18', 'Nexus Core', 30), s('M249', 'Backbone', 21)
        ],
        classified: [
          s('AK-47', 'Uplink', 135), s('USP-S', 'Darknet', 115), s('AUG', 'Hashrate', 100)
        ],
        covert: [
          s('AWP', 'Nexus Prime', 560), s('Desert Eagle', 'Singularity', 440)
        ],
        special: [
          s('★ Karambit', 'Event Horizon', 3000), s('★ Huntsman Knife', 'Quantum', 1700),
          s('★ Skeleton Knife', 'Null', 2300), s('★ Moto Gloves', 'Voidrunner', 1900, 'glove')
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
    RARITIES, WEARS, CASES,
    randomInt, randomFloat, getCase, rarity, rarityIndex, wearFromFloat,
    rollRarity, rollWear, rollFloat, rollPreview, openCase, expectedValue,
    itemValue, canStatTrak, displayName, hueOf
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CaseDrop = api;
})(typeof window !== 'undefined' ? window : globalThis);
