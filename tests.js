#!/usr/bin/env node
/* Case Drop - tests.js   Run: node tests.js */
'use strict';

const fs = require('fs');
const path = require('path');
const CD = require('./data.js');
const ART = require('./art.js');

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


// ---------- art & finishes (v1.1) ----------
const allSkins = [];
CD.CASES.forEach((c) => CD.RARITIES.forEach((r) => c.skins[r.id].forEach((sk) => allSkins.push({ c, r, sk }))));
const HEX = /^#[0-9a-f]{6}$/i;

test('every skin defines finish params (known pattern, 3 hex colours, sane scale/angle)', () => {
  allSkins.forEach(({ sk }) => {
    const f = sk.finish, key = sk.weapon + ' | ' + sk.name;
    assert(f && typeof f === 'object', 'no finish for ' + key);
    assert(CD.FINISH_PATTERNS.includes(f.pattern), 'unknown pattern ' + f.pattern + ' on ' + key);
    assert(typeof ART.PATTERNS[f.pattern] === 'function', 'art.js has no generator for ' + f.pattern);
    assert(Array.isArray(f.colors) && f.colors.length === 3 && f.colors.every((x) => HEX.test(x)), 'bad colours on ' + key);
    if (f.accent != null) assert(HEX.test(f.accent), 'bad accent on ' + key);
    assert(f.scale > 0 && f.scale <= 3, 'bad scale on ' + key);
    assert(Number.isFinite(f.angle), 'bad angle on ' + key);
  });
  return allSkins.length + ' skins';
});

test('every skin finish is unique (pattern + colours + params)', () => {
  const seen = new Map();
  allSkins.forEach(({ sk }) => {
    const sig = JSON.stringify(sk.finish);
    assert(!seen.has(sig), sk.name + ' has the same finish as ' + seen.get(sig));
    seen.set(sig, sk.name);
  });
});

test('every finish pattern is used by at least one skin', () => {
  const used = new Set(allSkins.map(({ sk }) => sk.finish.pattern));
  CD.FINISH_PATTERNS.forEach((p) => assert(used.has(p), 'unused pattern ' + p));
  return used.size + ' patterns';
});

test('silhouettes exist for all 21 weapon types', () => {
  const want = ['AK-47', 'M4A4', 'M4A1-S', 'AWP', 'Desert Eagle', 'USP-S', 'Glock-18', 'P250', 'MP9', 'MAC-10', 'P90', 'UMP-45',
    'Galil AR', 'FAMAS', 'SSG 08', 'Nova', 'Karambit', 'Butterfly Knife', 'Bayonet', 'M9 Bayonet', 'Gloves'];
  want.forEach((w) => {
    const W = ART.WEAPONS[w];
    assert(W, 'missing silhouette ' + w);
    assert(W.p.length + W.a.length > 0, w + ' has no painted parts');
    [].concat(W.p, W.a, W.m, W.d).forEach((d) => assert(/^M[\d\s.,MLQACZHVlqaczhv-]+$/.test(d) && !/NaN/.test(d), w + ' bad path ' + d));
  });
  return want.length + ' silhouettes';
});

test('every weapon used in a case has its own silhouette (no fallback)', () => {
  allSkins.forEach(({ sk }) => {
    const bare = sk.weapon.replace(/^★\s*/, '');
    const key = ART.weaponKey(sk.weapon);
    assert(ART.WEAPONS[key], 'no art for ' + sk.weapon);
    assert(key === bare || (sk.kind === 'glove' && key === 'Gloves'), sk.weapon + ' falls back to ' + key);
  });
});

test('every skin renders to valid SVG at FN, FT and BS (no NaN/undefined, ids resolve)', () => {
  let n = 0;
  allSkins.forEach(({ c, r, sk }) => {
    [0.01, 0.25, 0.9, null].forEach((fl) => {
      const svg = ART.toString(ART.render({ caseId: c.id, rarity: r.id, weapon: sk.weapon, name: sk.name }, { finish: sk.finish, float: fl, seed: 'abc' }));
      assert(svg.startsWith('<svg') && svg.endsWith('</svg>'), 'not an svg');
      assert(!/NaN|undefined|Infinity/.test(svg), sk.name + ' has NaN/undefined at float ' + fl);
      const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
      assert(new Set(ids).size === ids.length, 'duplicate ids in ' + sk.name);
      [...svg.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g)].forEach((m) => {
        const ref = m[1] || m[2];
        assert(ids.includes(ref), sk.name + ' references missing #' + ref);
      });
      n++;
    });
  });
  return n + ' renders';
});

test('wear overlay gets grungier as float rises', () => {
  const { sk } = allSkins.find((x) => x.sk.name === 'Red Lily');
  const meta = (fl) => ART.render({ weapon: sk.weapon, name: sk.name }, { finish: sk.finish, float: fl, seed: 1 }).meta.wear;
  const fn = meta(0.01), ft = meta(0.25), ww = meta(0.42), bs = meta(0.95);
  assert(fn.chips === 0 && fn.scratches === 0, 'FN should be clean');
  assert(ft.scratches < ww.scratches && ww.scratches < bs.scratches, 'scratches not increasing');
  assert(bs.chips === 1, 'BS should have paint chips');
  // threshold for chips drops (more coverage) as float rises
  const thr = (fl) => +/feFuncA[^>]*intercept="(-?[\d.]+)"/.exec(ART.toString(ART.render({ weapon: sk.weapon, name: sk.name }, { finish: sk.finish, float: fl, seed: 1 })))[1];
  assert(thr(0.95) > thr(0.25), 'chip coverage does not grow');
  return 'scratches FT ' + ft.scratches + ' → BS ' + bs.scratches;
});

test('renders are deterministic per seed and vary between seeds', () => {
  const { sk } = allSkins.find((x) => x.sk.name === 'Ash Garden');
  const norm = (s) => s.replace(/cda[0-9a-z]+_/g, 'ID_');
  const a = norm(ART.toString(ART.render({ weapon: sk.weapon, name: sk.name }, { finish: sk.finish, seed: 'x' })));
  const b = norm(ART.toString(ART.render({ weapon: sk.weapon, name: sk.name }, { finish: sk.finish, seed: 'x' })));
  const c = norm(ART.toString(ART.render({ weapon: sk.weapon, name: sk.name }, { finish: sk.finish, seed: 'y' })));
  assert(a === b, 'same seed differs');
  assert(a !== c, 'different seeds identical');
});

test('v1.0 saved items still get art and a finish', () => {
  const legacy = [
    { caseId: 'higanbana', weapon: 'Five-SeveN', name: 'Bamboo Rain' },
    { caseId: 'neon-breach', weapon: '★ Talon Knife', name: 'Blacklight' },
    { caseId: 'nexus', weapon: 'R8 Revolver', name: 'Ping' },
    { caseId: 'gone', weapon: 'Mystery Gun', name: 'Whatever' }
  ];
  legacy.forEach((it) => {
    const f = CD.finishFor(it);
    assert(f && CD.FINISH_PATTERNS.includes(f.pattern) && f.colors.every((x) => HEX.test(x)), 'no finish for ' + it.weapon);
    assert(ART.WEAPONS[ART.weaponKey(it.weapon)], 'no silhouette for ' + it.weapon);
    assert(!/NaN|undefined/.test(ART.toString(ART.render(it, { finish: f, float: 0.5 }))), 'bad render ' + it.weapon);
  });
  assert(CD.finishFor(legacy[0]).pattern === 'ink', 'Bamboo Rain should map by name');
});

test('every case has an emblem and colours for its crate', () => {
  CD.CASES.forEach((c) => {
    assert(HEX.test(c.color) && HEX.test(c.accent) && HEX.test(c.dark), c.id + ' colours');
    const e = ART.toString(ART.emblem(c.emblem, c.color, c.accent));
    assert(e.startsWith('<svg') && !/NaN|undefined/.test(e), c.id + ' emblem');
  });
});

test('popup loads data.js, art.js, popup.js in order and shows v' + require('./manifest.json').version, () => {
  const html = fs.readFileSync(path.join(__dirname, 'popup.html'), 'utf8');
  const i1 = html.indexOf('src="data.js"'), i2 = html.indexOf('src="art.js"'), i3 = html.indexOf('src="popup.js"');
  assert(i1 > 0 && i2 > i1 && i3 > i2, 'script order');
  assert(!/<script>|\son[a-z]+\s*=/i.test(html), 'inline script or handler (blocked by MV3 CSP)');
  const v = require('./manifest.json').version;
  assert(v === '1.1.0', 'manifest version ' + v);
  assert((html.match(/v1\.1\.0/g) || []).length >= 2, 'version missing from footer/about');
});

// ---------- safety: no network, no remote code ----------
test('no network APIs or remote URLs in extension JS/HTML', () => {
  const files = ['popup.js', 'data.js', 'art.js', 'popup.html', 'popup.css'];
  const bad = [/\bfetch\s*\(/, /XMLHttpRequest/, /WebSocket/, /sendBeacon/, /EventSource/, /\beval\s*\(/, /new Function\s*\(/, /src=["']https?:/i, /href=["']https?:/i, /url\(\s*["']?https?:/i, /@import/i];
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
