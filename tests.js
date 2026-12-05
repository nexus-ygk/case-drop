#!/usr/bin/env node
/* Case Drop - tests.js   Run: node tests.js */
'use strict';

const fs = require('fs');
const path = require('path');
const CD = require('./data.js');

let pass = 0;
let fail = 0;
function test(name, fn) {
  try {
    const note = fn();
    pass++;
    console.log('  ✔ ' + name + (note ? '  (' + note + ')' : ''));
  } catch (e) {
    fail++;
    console.log('  ✘ ' + name + '\n      ' + e.message);
  }
}
function assert(cond, m) { if (!cond) throw new Error(m || 'assertion failed'); }

console.log('Case Drop tests\n');

// ---------- odds ----------
test('rarity odds sum to 100%', () => {
  const sum = CD.RARITIES.reduce((a, r) => a + r.odds, 0);
  assert(Math.abs(sum - 100) < 1e-9, 'sum = ' + sum);
  return 'sum=' + sum.toFixed(2);
});

test('basis points sum to 10000 and match percent odds', () => {
  const bp = CD.RARITIES.reduce((a, r) => a + r.bp, 0);
  assert(bp === 10000, 'bp = ' + bp);
  CD.RARITIES.forEach((r) => assert(Math.abs(r.bp / 100 - r.odds) < 1e-9, r.id + ' mismatch'));
});

test('odds match spec (79.92 / 15.98 / 3.2 / 0.64 / 0.26)', () => {
  const want = { milspec: 79.92, restricted: 15.98, classified: 3.2, covert: 0.64, special: 0.26 };
  CD.RARITIES.forEach((r) => assert(want[r.id] === r.odds, r.id));
});

test('wear tier weights sum to 100', () => {
  assert(CD.WEARS.reduce((a, w) => a + w.weight, 0) === 100);
});

// ---------- data integrity ----------
test('every case has skins for every rarity, unique names, positive values', () => {
  assert(CD.CASES.length >= 3, 'need 3+ cases');
  CD.CASES.forEach((c) => {
    const seen = new Set();
    CD.RARITIES.forEach((r) => {
      const list = c.skins[r.id];
      assert(Array.isArray(list) && list.length > 0, c.id + ' missing ' + r.id);
      list.forEach((sk) => {
        const key = sk.weapon + '|' + sk.name;
        assert(!seen.has(key), 'duplicate ' + key);
        seen.add(key);
        assert(sk.base > 0, 'bad base ' + key);
        if (r.id === 'special') assert(sk.weapon.startsWith('★'), 'special must be ★ ' + key);
      });
    });
  });
});

test('required case names present', () => {
  ['Higanbana Case', 'Neon Breach Case', 'Nexus Case'].forEach((n) =>
    assert(CD.CASES.some((c) => c.name === n), 'missing ' + n));
  assert(CD.CASES.some((c) => c.skins.covert.some((s) => s.weapon === 'AK-47' && s.name === 'Red Lily')), 'missing AK-47 | Red Lily');
});

// ---------- float -> wear ----------
test('float → wear mapping at boundaries', () => {
  const cases = [
    [0, 'FN'], [0.0699999, 'FN'], [0.07, 'MW'], [0.1499999, 'MW'], [0.15, 'FT'],
    [0.3799999, 'FT'], [0.38, 'WW'], [0.4499999, 'WW'], [0.45, 'BS'], [0.999, 'BS'], [1, 'BS']
  ];
  cases.forEach(([f, id]) => {
    const w = CD.wearFromFloat(f);
    assert(w.id === id, f + ' → ' + w.id + ', expected ' + id);
  });
  return cases.length + ' checks';
});

test('wearFromFloat rejects out-of-range values', () => {
  [-0.01, 1.01, NaN, '0.5', undefined].forEach((v) => {
    let threw = false;
    try { CD.wearFromFloat(v); } catch (e) { threw = true; }
    assert(threw, 'did not throw for ' + v);
  });
});

test('wear names are Factory New .. Battle-Scarred', () => {
  assert(CD.WEARS.map((w) => w.name).join(',') === 'Factory New,Minimal Wear,Field-Tested,Well-Worn,Battle-Scarred');
});

// ---------- randomness ----------
test('randomInt stays in range and randomFloat in [0,1)', () => {
  for (let i = 0; i < 20000; i++) {
    const n = CD.randomInt(7);
    assert(Number.isInteger(n) && n >= 0 && n < 7, 'randomInt ' + n);
    const f = CD.randomFloat();
    assert(f >= 0 && f < 1, 'randomFloat ' + f);
  }
});

// ---------- distribution: 100k rolls ----------
const N = 100000;
const counts = {};
CD.RARITIES.forEach((r) => { counts[r.id] = 0; });
for (let i = 0; i < N; i++) counts[CD.rollRarity().id]++;

test('rarity distribution over 100k rolls within 5σ of expected', () => {
  const notes = [];
  CD.RARITIES.forEach((r) => {
    const p = r.odds / 100;
    const exp = N * p;
    const sd = Math.sqrt(N * p * (1 - p));
    const diff = counts[r.id] - exp;
    assert(Math.abs(diff) < 5 * sd, r.name + ': got ' + counts[r.id] + ', expected ' + exp.toFixed(0) + ' ± ' + (5 * sd).toFixed(0));
    notes.push(r.id + ' ' + ((counts[r.id] / N) * 100).toFixed(2) + '%');
  });
  return notes.join(', ');
});

test('chi-square goodness of fit (df=4, p>0.001)', () => {
  let chi = 0;
  CD.RARITIES.forEach((r) => {
    const exp = N * r.odds / 100;
    chi += Math.pow(counts[r.id] - exp, 2) / exp;
  });
  assert(chi < 18.47, 'chi2 = ' + chi.toFixed(2)); // critical value df=4 at p=0.001
  return 'χ²=' + chi.toFixed(2);
});

// ---------- full drops ----------
const drops = [];
for (let i = 0; i < N; i++) drops.push(CD.openCase(CD.CASES[i % CD.CASES.length].id));

test('every drop has a float whose wear matches the stored wear', () => {
  drops.forEach((d) => {
    assert(d.float >= 0 && d.float <= 1, 'float ' + d.float);
    assert(CD.wearFromFloat(d.float).id === d.wear, 'wear mismatch ' + d.float + ' ' + d.wear);
  });
});

test('wear tier distribution within 5σ of weights', () => {
  const wc = {};
  drops.forEach((d) => { wc[d.wear] = (wc[d.wear] || 0) + 1; });
  return CD.WEARS.map((w) => {
    const p = w.weight / 100;
    const sd = Math.sqrt(N * p * (1 - p));
    assert(Math.abs((wc[w.id] || 0) - N * p) < 5 * sd, w.id + ' off: ' + wc[w.id]);
    return w.id + ' ' + (((wc[w.id] || 0) / N) * 100).toFixed(1) + '%';
  }).join(', ');
});

test('StatTrak ≈ 10% (on eligible items) and never on gloves', () => {
  const eligible = drops.filter((d) => d.kind !== 'glove');
  const st = eligible.filter((d) => d.statTrak).length;
  const p = CD.STATTRAK_CHANCE;
  const sd = Math.sqrt(eligible.length * p * (1 - p));
  assert(Math.abs(st - eligible.length * p) < 5 * sd, 'StatTrak count ' + st);
  assert(!drops.some((d) => d.kind === 'glove' && d.statTrak), 'glove with StatTrak');
  return ((st / eligible.length) * 100).toFixed(2) + '%';
});

test('drop values are positive integers and uids are unique', () => {
  const uids = new Set();
  drops.forEach((d) => {
    assert(Number.isInteger(d.value) && d.value >= 1, 'value ' + d.value);
    assert(!uids.has(d.uid), 'duplicate uid');
    uids.add(d.uid);
  });
});

test('expected value per case is below the 25-coin cost (it is a simulator, house wins)', () => {
  return CD.CASES.map((c) => {
    const ev = CD.expectedValue(c);
    assert(ev > 0 && ev < CD.CASE_COST, c.id + ' EV ' + ev);
    return c.id + ' ' + ev.toFixed(2);
  }).join(', ');
});

test('simulated average value within 15% of analytic EV (Higanbana, 100k)', () => {
  const id = CD.CASES[0].id;
  let sum = 0;
  for (let i = 0; i < N; i++) sum += CD.openCase(id).value;
  const avg = sum / N;
  const ev = CD.expectedValue(id);
  assert(Math.abs(avg - ev) / ev < 0.15, 'avg ' + avg.toFixed(2) + ' vs EV ' + ev.toFixed(2));
  return 'avg ' + avg.toFixed(2) + ' vs EV ' + ev.toFixed(2);
});

// ---------- safety: no network, no remote code ----------
test('no network APIs or remote URLs in extension JS/HTML', () => {
  const files = ['popup.js', 'data.js', 'popup.html'];
  const bad = [/\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /sendBeacon/, /EventSource/, /\beval\s*\(/, /new Function\s*\(/, /src=["']https?:/i, /href=["']https?:/i];
  files.forEach((f) => {
    const src = fs.readFileSync(path.join(__dirname, f), 'utf8');
    bad.forEach((re) => assert(!re.test(src), f + ' matches ' + re));
  });
});

test('manifest is valid MV3 and referenced files exist', () => {
  const m = JSON.parse(fs.readFileSync(path.join(__dirname, 'manifest.json'), 'utf8'));
  assert(m.manifest_version === 3, 'mv3');
  assert(m.name === 'Case Drop', 'name');
  assert(/^\d+\.\d+\.\d+$/.test(m.version), 'version');
  assert(m.description.length <= 132, 'description too long');
  assert(JSON.stringify(m.permissions) === '["storage"]', 'permissions should be storage only');
  assert(!m.host_permissions, 'no host permissions');
  const refs = [m.action.default_popup, ...Object.values(m.icons), ...Object.values(m.action.default_icon)];
  refs.forEach((f) => assert(fs.existsSync(path.join(__dirname, f)), 'missing ' + f));
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
