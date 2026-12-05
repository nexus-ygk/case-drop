/*
 * Case Drop - popup.js  (v1.1.0)
 * UI, storage, crate + reel animation, reveal effects and sound. Simulator only.
 * No network calls: everything lives in chrome.storage.local.
 */
(() => {
  'use strict';

  const CD = window.CaseDrop;
  const ART = window.CaseDropArt;
  const $ = (sel) => document.querySelector(sel);
  const KEY = 'caseDropState';
  const CARD_W = 92;
  const STEP = CARD_W + 4; // card width + gap
  const REEL_LEN = 64;
  const WIN_INDEX = 56;
  const INV_PAGE = 48;

  const hasChromeStorage = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function blankCounts() {
    const o = {};
    CD.RARITIES.forEach((r) => { o[r.id] = 0; });
    return o;
  }

  function defaultState() {
    return {
      coins: CD.START_COINS,
      inventory: [],
      lastDaily: null,
      sound: true,
      quick: false,
      sort: 'new',
      filter: 'all',
      selectedCase: CD.CASES[0].id,
      stats: {
        opened: 0,
        spent: 0,
        sold: 0,
        valueReceived: 0,
        expectedReceived: 0,
        best: null,
        counts: blankCounts()
      }
    };
  }

  // ---------- storage ----------
  function load() {
    return new Promise((resolve) => {
      if (hasChromeStorage) {
        chrome.storage.local.get(KEY, (r) => resolve(r && r[KEY]));
      } else {
        try { resolve(JSON.parse(localStorage.getItem(KEY))); } catch (e) { resolve(null); }
      }
    });
  }

  function save() {
    return new Promise((resolve) => {
      if (hasChromeStorage) {
        chrome.storage.local.set({ [KEY]: state }, () => resolve());
      } else {
        try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
        resolve();
      }
    });
  }

  function merge(saved) {
    const d = defaultState();
    if (!saved || typeof saved !== 'object') return d;
    const out = Object.assign(d, saved);
    out.stats = Object.assign(defaultState().stats, saved.stats || {});
    out.stats.counts = Object.assign(blankCounts(), (saved.stats && saved.stats.counts) || {});
    if (!Array.isArray(out.inventory)) out.inventory = [];
    if (!CD.CASES.some((c) => c.id === out.selectedCase)) out.selectedCase = CD.CASES[0].id;
    if (out.filter !== 'all' && !CD.rarity(out.filter)) out.filter = 'all';
    return out;
  }

  let state = defaultState();
  let busy = false;
  let shownCoins = 0;
  let invLimit = INV_PAGE;

  // ---------- helpers ----------
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function coinEl(small) { return el('span', 'coin' + (small ? ' sm' : '')); }

  function wearOf(id) { return CD.WEARS.find((x) => x.id === id) || CD.WEARS[2]; }

  function toast(text, kind) {
    const box = $('#toasts');
    const t = el('div', 'toast' + (kind ? ' ' + kind : ''), text);
    box.appendChild(t);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 2600);
  }

  // ---------- art ----------
  // opts: { float, seed, simple }
  function artFor(item, opts) {
    opts = opts || {};
    return ART.toDOM(ART.render(item, {
      finish: CD.finishFor(item),
      float: opts.float,
      seed: opts.seed,
      simple: !!opts.simple
    }));
  }

  // Item card used by the reel, case contents, inventory and stats.
  // opts: { gold (mystery ★ card), value, wear, simple }
  function itemCard(item, opts) {
    opts = opts || {};
    const r = CD.rarity(item.rarity);
    const t = el('div', 'icard r-' + item.rarity);
    t.style.setProperty('--rc', r.color);
    if (opts.gold) {
      t.classList.add('gold');
      t.appendChild(el('div', 'bigstar', '★'));
      const l = el('div', 'lbl');
      l.appendChild(el('div', 'wp', 'Knife or gloves'));
      l.appendChild(el('div', 'nm', 'Rare Special'));
      t.appendChild(l);
      return t;
    }
    const art = el('div', 'art');
    art.appendChild(artFor(item, { float: opts.wear ? item.float : null, seed: opts.wear ? item.uid : null, simple: opts.simple }));
    t.appendChild(art);
    if (item.statTrak) t.appendChild(el('span', 'st', 'ST™'));
    if (opts.wear && item.wear) t.appendChild(el('span', 'wr', item.wear));
    if (opts.value != null) t.appendChild(el('span', 'val', '~' + fmt(opts.value)));
    const l = el('div', 'lbl');
    l.appendChild(el('div', 'wp', item.weapon));
    l.appendChild(el('div', 'nm', item.name));
    t.appendChild(l);
    t.title = item.weapon + ' | ' + item.name + ' (' + r.name + ')';
    return t;
  }

  function crateEl(c, mini) {
    const cr = el('div', 'crate' + (mini ? ' mini' : ''));
    cr.dataset.case = c.id;
    cr.style.setProperty('--c', c.color);
    cr.style.setProperty('--a', c.accent);
    cr.style.setProperty('--k', c.dark || '#111');
    cr.appendChild(el('div', 'crate-floor'));
    const box = el('div', 'crate-box');
    const front = el('div', 'face front');
    front.appendChild(ART.toDOM(ART.emblem(c.emblem, c.color, c.accent)));
    box.appendChild(front);
    box.appendChild(el('div', 'face side'));
    const lid = el('div', 'lid');
    lid.appendChild(el('div', 'face top'));
    lid.appendChild(el('div', 'face lidband'));
    box.appendChild(lid);
    cr.appendChild(box);
    return cr;
  }

  // ---------- sound (WebAudio, optional) ----------
  let actx = null;
  function audio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }

  function beep(freq, dur, vol, type, delay) {
    if (!state.sound) return;
    const a = audio();
    if (!a) return;
    const t = a.currentTime + (delay || 0);
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type || 'square';
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  // speed 0..1: faster reel = brighter, quieter tick; slow ticks are deeper and clearer
  const tick = (speed) => beep(900 + 900 * (speed || 0), 0.028, 0.035 + 0.03 * (1 - (speed || 0)), 'triangle');
  const thud = () => { beep(140, 0.18, 0.12, 'sine'); beep(90, 0.25, 0.1, 'sine', 0.05); };
  const whoosh = () => { [300, 500, 800, 1200].forEach((f, i) => beep(f, 0.12, 0.03, 'sawtooth', i * 0.04)); };

  function chime(rarityId) {
    const idx = CD.rarityIndex(rarityId);
    if (idx < 2) { beep(660, 0.12, 0.06, 'triangle'); return; }
    [523, 659, 784, 1047, 1319].slice(0, idx + 1).forEach((f, i) => beep(f, 0.22, 0.07, 'triangle', i * 0.09));
    if (idx >= 3) [1568, 2093].forEach((f, i) => beep(f, 0.5, 0.04, 'sine', 0.5 + i * 0.12));
  }

  // ---------- particles / confetti ----------
  const fx = { cv: null, ctx: null, parts: [], running: false };
  function fxInit() {
    fx.cv = $('#fx');
    fx.ctx = fx.cv.getContext('2d');
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      fx.cv.width = Math.round(window.innerWidth * dpr);
      fx.cv.height = Math.round(window.innerHeight * dpr);
      fx.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
  }
  function fxLoop() {
    const { ctx } = fx;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    fx.parts = fx.parts.filter((p) => p.life > 0);
    for (const p of fx.parts) {
      p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 1;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 30));
      ctx.fillStyle = p.color;
      if (p.kind === 'confetti') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillRect(-p.s / 2, -p.s / 4, p.s, (p.s / 2) * Math.abs(Math.cos(p.rot * 2)) + 1);
        ctx.restore();
      } else {
        ctx.shadowColor = p.color; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.1, p.s * (p.life / p.max)), 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
    ctx.globalAlpha = 1;
    if (fx.parts.length) requestAnimationFrame(fxLoop); else fx.running = false;
  }
  function fxStart() { if (!fx.running) { fx.running = true; requestAnimationFrame(fxLoop); } }
  function sparkBurst(x, y, color, n) {
    if (reduceMotion) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 4.5;
      const life = 30 + Math.random() * 35;
      fx.parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, g: 0.06, drag: 0.96, rot: 0, vr: 0, s: 1.2 + Math.random() * 2.2, life, max: life, color: Math.random() < 0.25 ? '#ffffff' : color });
    }
    fxStart();
  }
  function confetti(color, n) {
    if (reduceMotion) return;
    const cols = [color, color, '#ffffff', CD.rarity('special').color];
    const W = window.innerWidth;
    for (let i = 0; i < n; i++) {
      const life = 90 + Math.random() * 70;
      fx.parts.push({
        kind: 'confetti', x: Math.random() * W, y: -10 - Math.random() * 80,
        vx: (Math.random() - 0.5) * 2.5, vy: 1 + Math.random() * 3, g: 0.05, drag: 0.99,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, s: 5 + Math.random() * 5, life, max: life,
        color: cols[i % cols.length]
      });
    }
    fxStart();
  }
  function screenFlash(color) {
    if (reduceMotion) return;
    const f = $('#flash');
    f.style.setProperty('--flash', color);
    f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  }

  // ---------- coins ----------
  let coinAnim = null;
  let coinTarget = null;
  function animateCoins(to) {
    const from = shownCoins;
    const prevTarget = coinTarget == null ? from : coinTarget;
    coinTarget = to;
    const node = $('#coins');
    const wallet = $('#wallet');
    if (coinAnim) cancelAnimationFrame(coinAnim);
    if (from === to) { node.textContent = fmt(to); return; }
    const diff = to - from;
    const change = to - prevTarget; // what actually changed, even mid-animation
    wallet.classList.remove('up', 'down');
    wallet.classList.add(change >= 0 ? 'up' : 'down');
    wallet.querySelectorAll('.delta').forEach((x) => x.remove());
    if (change) {
      const d = el('span', 'delta ' + (change > 0 ? 'plus' : 'minus'), (change > 0 ? '+' : '−') + fmt(Math.abs(change)));
      wallet.appendChild(d);
      setTimeout(() => d.remove(), 1150);
    }
    const t0 = performance.now(), dur = Math.min(900, 300 + Math.abs(diff) * 2);
    const stepFn = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      shownCoins = Math.round(from + diff * e);
      node.textContent = fmt(shownCoins);
      if (p < 1) coinAnim = requestAnimationFrame(stepFn);
      else { coinAnim = null; shownCoins = to; setTimeout(() => wallet.classList.remove('up', 'down'), 400); }
    };
    coinAnim = requestAnimationFrame(stepFn);
  }

  // ---------- render ----------
  function renderWallet(animate) {
    if (animate) animateCoins(state.coins);
    else if (!coinAnim) { shownCoins = state.coins; coinTarget = state.coins; $('#coins').textContent = fmt(state.coins); }
    const canDaily = state.lastDaily !== todayKey();
    const db = $('#dailyBtn');
    db.disabled = !canDaily || busy;
    db.textContent = canDaily ? 'Daily +' + CD.DAILY_BONUS : 'Daily ✓';
    db.title = canDaily ? 'Claim your free fake coins' : 'Come back tomorrow';
    const ob = $('#openBtn');
    ob.textContent = '';
    ob.appendChild(document.createTextNode('Open case · ' + CD.CASE_COST));
    ob.appendChild(coinEl(true));
    ob.disabled = busy;
    $('#invBadge').textContent = state.inventory.length > 999 ? '999+' : String(state.inventory.length);
  }

  function selectCase(id) {
    if (busy) return;
    state.selectedCase = id;
    save();
    renderCases();
    renderStage();
    renderContents();
  }

  function renderCases() {
    const list = $('#caseList');
    list.textContent = '';
    CD.CASES.forEach((c) => {
      const card = el('button', 'case-card' + (c.id === state.selectedCase ? ' selected' : ''));
      card.style.setProperty('--c', c.color);
      card.style.setProperty('--a', c.accent);
      card.disabled = busy;
      card.setAttribute('aria-pressed', c.id === state.selectedCase ? 'true' : 'false');
      card.appendChild(crateEl(c, true));
      card.appendChild(el('div', 'cname', c.name.replace(' Case', '')));
      const pr = el('div', 'cprice', String(CD.CASE_COST));
      pr.appendChild(coinEl(true));
      card.appendChild(pr);
      card.addEventListener('click', () => selectCase(c.id));
      list.appendChild(card);
    });
  }

  function renderStage() {
    const c = CD.getCase(state.selectedCase);
    const stage = $('#stage');
    stage.classList.remove('show-reel');
    stage.style.setProperty('--stage-a', c.accent);
    const sc = $('#stageCrate');
    sc.textContent = '';
    sc.appendChild(crateEl(c, false));
    $('#caseTagline').textContent = c.tagline;
  }

  function renderContents() {
    const c = CD.getCase(state.selectedCase);
    const box = $('#contents');
    box.textContent = '';
    const bar = $('#oddsBar');
    bar.textContent = '';
    CD.RARITIES.forEach((r) => {
      const i = el('i');
      i.style.setProperty('--rc', r.color);
      // log-ish widths so the rare tiers stay visible; exact odds are in the headers
      i.style.flex = String(Math.max(0.35, Math.log10(r.odds * 10)));
      i.title = r.name + ' ' + r.odds.toFixed(2) + '%';
      bar.appendChild(i);
    });
    $('#evLine').textContent = 'EV ~' + CD.expectedValue(c).toFixed(1) + ' / ' + CD.CASE_COST;

    CD.RARITIES.slice().reverse().forEach((r) => {
      const list = c.skins[r.id];
      const g = el('div', 'rgroup');
      const head = el('div', 'rgroup-head');
      head.style.setProperty('--rc', r.color);
      head.appendChild(el('span', 'sw'));
      head.appendChild(el('span', '', r.name));
      head.appendChild(el('span', 'each', list.length + (list.length === 1 ? ' item' : ' items') + ' · ' + (r.odds / list.length).toFixed(r.odds / list.length < 0.1 ? 3 : 2) + '% each'));
      head.appendChild(el('span', 'odds', r.odds.toFixed(2) + '%'));
      g.appendChild(head);
      const grid = el('div', 'rgroup-grid');
      list.forEach((sk) => {
        const card = itemCard({ caseId: c.id, rarity: r.id, weapon: sk.weapon, name: sk.name, kind: sk.kind }, { value: sk.base, simple: true });
        if (r.id === 'special') card.classList.add('shimmer');
        grid.appendChild(card);
      });
      g.appendChild(grid);
      box.appendChild(g);
    });
  }

  function idleReel() {
    const reel = $('#reel');
    reel.style.transform = 'translateX(0px)';
    reel.classList.remove('blur', 'landed');
    reel.textContent = '';
  }

  const RARITY_ORDER = (id) => CD.rarityIndex(id);
  function sortedInventory() {
    let inv = state.inventory.slice();
    if (state.filter !== 'all') inv = inv.filter((i) => i.rarity === state.filter);
    switch (state.sort) {
      case 'old': inv.sort((a, b) => a.ts - b.ts); break;
      case 'valueDesc': inv.sort((a, b) => b.value - a.value); break;
      case 'valueAsc': inv.sort((a, b) => a.value - b.value); break;
      case 'rarity': inv.sort((a, b) => RARITY_ORDER(b.rarity) - RARITY_ORDER(a.rarity) || b.value - a.value); break;
      case 'name': inv.sort((a, b) => CD.displayName(a).replace(/^★ |StatTrak™ /g, '').localeCompare(CD.displayName(b).replace(/^★ |StatTrak™ /g, ''))); break;
      default: inv.sort((a, b) => b.ts - a.ts);
    }
    return inv;
  }

  function renderChips() {
    const box = $('#filterChips');
    box.textContent = '';
    const mk = (id, label, color, count) => {
      const b = el('button', 'chip' + (state.filter === id ? ' on' : ''));
      b.style.setProperty('--rc', color);
      if (id !== 'all') b.appendChild(el('i'));
      b.appendChild(document.createTextNode(label + ' '));
      b.appendChild(el('b', '', String(count)));
      b.setAttribute('aria-pressed', state.filter === id ? 'true' : 'false');
      b.addEventListener('click', () => { state.filter = id; invLimit = INV_PAGE; save(); renderInventory(); });
      box.appendChild(b);
    };
    mk('all', 'All', '#cfcfd8', state.inventory.length);
    CD.RARITIES.forEach((r) => {
      const n = state.inventory.filter((i) => i.rarity === r.id).length;
      mk(r.id, r.id === 'special' ? '★ Special' : r.name, r.color, n);
    });
  }

  function addTilt(card) {
    if (reduceMotion) return;
    card.addEventListener('mousemove', (e) => {
      const b = card.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
      card.style.transform = 'rotateY(' + (x * 14).toFixed(1) + 'deg) rotateX(' + (-y * 14).toFixed(1) + 'deg) translateZ(6px)';
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  }

  function renderInventory() {
    const total = state.inventory.reduce((a, i) => a + i.value, 0);
    $('#invTotal').textContent = fmt(total);
    $('#invCount').textContent = state.inventory.length + (state.inventory.length === 1 ? ' item' : ' items') + ' · total value';
    $('#sortSel').value = state.sort;
    $('#sellMilspecBtn').disabled = busy || !state.inventory.some((i) => i.rarity === 'milspec');
    renderChips();
    const list = $('#invList');
    list.textContent = '';
    const items = sortedInventory();
    if (!items.length) {
      list.appendChild(el('div', 'empty', state.inventory.length ? 'Nothing of this rarity yet.' : 'No items yet. Open a case!'));
      return;
    }
    items.slice(0, invLimit).forEach((it) => {
      const card = itemCard(it, { wear: true });
      if (it.rarity === 'special') card.classList.add('special');
      const lbl = card.querySelector('.lbl');
      const v = el('div', 'val', fmt(it.value));
      v.appendChild(coinEl(true));
      lbl.appendChild(v);
      card.tabIndex = 0;
      card.title = CD.displayName(it) + '\n' + wearOf(it.wear).name + ' · ' + it.float.toFixed(6);
      card.addEventListener('click', () => showItem(it, 'view'));
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showItem(it, 'view'); } });
      addTilt(card);
      list.appendChild(card);
    });
    if (items.length > invLimit) {
      const more = el('button', 'btn small ghost', 'Show ' + Math.min(INV_PAGE, items.length - invLimit) + ' more');
      more.style.gridColumn = '1 / -1';
      more.addEventListener('click', () => { invLimit += INV_PAGE; renderInventory(); });
      list.appendChild(more);
    }
  }

  function statCard(k, v, cls) {
    const d = el('div', 'stat' + (cls ? ' ' + cls : ''));
    d.appendChild(el('div', 'k', k));
    d.appendChild(el('div', 'vv', v));
    return d;
  }

  function renderStats() {
    const s = state.stats;
    const box = $('#statsBox');
    box.textContent = '';
    const grid = el('div', 'stat-grid');
    grid.appendChild(statCard('Cases opened', fmt(s.opened)));
    grid.appendChild(statCard('Coins spent', fmt(s.spent)));
    grid.appendChild(statCard('Value unboxed', fmt(s.valueReceived)));
    grid.appendChild(statCard('Coins from selling', fmt(s.sold)));

    if (s.best) {
      const best = el('div', 'stat wide best');
      best.appendChild(itemCard(s.best, { simple: true }));
      const info = el('div');
      info.appendChild(el('div', 'k', 'Best drop'));
      const vv = el('div', 'vv', CD.displayName(s.best));
      vv.style.color = CD.rarity(s.best.rarity).color;
      info.appendChild(vv);
      info.appendChild(el('div', 'k', wearOf(s.best.wear).name + ' · ' + s.best.float.toFixed(6) + ' · ' + fmt(s.best.value) + ' coins'));
      best.appendChild(info);
      grid.appendChild(best);
    } else {
      grid.appendChild(statCard('Best drop', '—', 'wide'));
    }

    const luckPct = s.expectedReceived > 0 ? (s.valueReceived / s.expectedReceived) * 100 : 0;
    const luck = statCard('Luck (value vs expected)', s.opened ? luckPct.toFixed(0) + '%' : '—', 'wide');
    luck.appendChild(el('div', 'k', s.opened
      ? (luckPct >= 100 ? 'Running hot. Above the average for your openings.' : 'Below the average for your openings so far.')
      : 'Open a few cases to see how lucky you are.'));
    const bar = el('div', 'luck-bar');
    const fill = el('i');
    fill.style.width = Math.min(100, luckPct / 2) + '%'; // 200% = full bar, the tick marks 100%
    bar.appendChild(fill);
    luck.appendChild(bar);
    grid.appendChild(luck);
    box.appendChild(grid);

    const t = el('table', 'rt');
    const head = el('tr');
    ['Rarity', 'Drops', 'Yours', 'Expected'].forEach((h) => head.appendChild(el('th', '', h)));
    t.appendChild(head);
    CD.RARITIES.forEach((r) => {
      const n = s.counts[r.id] || 0;
      const tr = el('tr');
      const name = el('td', '', r.name);
      name.style.color = r.color;
      tr.appendChild(name);
      tr.appendChild(el('td', '', fmt(n)));
      tr.appendChild(el('td', '', s.opened ? ((n / s.opened) * 100).toFixed(2) + '%' : '—'));
      tr.appendChild(el('td', '', r.odds.toFixed(2) + '%'));
      t.appendChild(tr);
    });
    box.appendChild(t);
  }

  function renderSettings() {
    $('#soundChk').checked = !!state.sound;
    $('#quickChk').checked = !!state.quick;
  }

  function renderAll() {
    renderWallet();
    renderCases();
    renderStage();
    renderContents();
    renderInventory();
    renderStats();
    renderSettings();
  }

  // ---------- actions ----------
  async function claimDaily() {
    if (busy || state.lastDaily === todayKey()) return;
    state.lastDaily = todayKey();
    state.coins += CD.DAILY_BONUS;
    await save();
    renderWallet(true);
    toast('+' + CD.DAILY_BONUS + ' fake coins. See you tomorrow.', 'ok');
  }

  async function sell(uids) {
    const set = new Set(uids);
    let gained = 0;
    state.inventory = state.inventory.filter((i) => {
      if (set.has(i.uid)) { gained += i.value; return false; }
      return true;
    });
    if (!gained) return 0;
    state.coins += gained;
    state.stats.sold += gained;
    await save();
    renderWallet(true);
    renderInventory();
    renderStats();
    return gained;
  }

  function setBusy(b) {
    busy = b;
    renderWallet();
    document.querySelectorAll('.case-card').forEach((c) => { c.disabled = b; });
    $('#sellMilspecBtn').disabled = b || !state.inventory.some((i) => i.rarity === 'milspec');
  }

  async function openSelected() {
    if (busy) return;
    const c = CD.getCase(state.selectedCase);
    if (state.coins < CD.CASE_COST) {
      toast('Not enough coins. Claim the daily bonus or sell some items.', 'warn');
      return;
    }
    if (state.sound) audio(); // unlock audio inside the click
    setBusy(true);

    // Roll first and save right away, so closing the popup mid-spin never loses the drop.
    state.coins -= CD.CASE_COST;
    const item = CD.openCase(c.id);
    const s = state.stats;
    s.opened += 1;
    s.spent += CD.CASE_COST;
    s.valueReceived += item.value;
    s.expectedReceived += CD.expectedValue(c);
    s.counts[item.rarity] = (s.counts[item.rarity] || 0) + 1;
    if (!s.best || item.value > s.best.value) s.best = item;
    state.inventory.push(item);
    await save();
    renderWallet(true);

    try {
      await crateIntro(c);
      await spin(c, item);
    } catch (e) { /* never block the reveal */ }
    chime(item.rarity);
    revealFx(item);
    showItem(item, 'drop');
    setBusy(false);
    renderInventory();
    renderStats();
  }

  async function crateIntro(c) {
    const stage = $('#stage');
    // always restart from the closed crate
    renderStage();
    idleReel();
    const crate = stage.querySelector('.crate');
    const q = state.quick || reduceMotion;
    crate.classList.add('shake');
    thud();
    await sleep(q ? 260 : 560);
    crate.classList.remove('shake');
    crate.classList.add('pop');
    whoosh();
    const burst = $('#burst');
    burst.classList.remove('go'); void burst.offsetWidth; burst.classList.add('go');
    await sleep(q ? 220 : 420);
    stage.classList.add('show-reel');
  }

  function spin(c, item) {
    return new Promise((resolve) => {
      const reel = $('#reel');
      const wrap = $('#reelWrap');
      const blurStd = document.getElementById('mblurStd');
      reel.textContent = '';
      reel.classList.remove('landed');
      const frag = document.createDocumentFragment();
      for (let i = 0; i < REEL_LEN; i++) {
        const it = i === WIN_INDEX ? item : CD.rollPreview(c.id);
        frag.appendChild(itemCard(it, { gold: it.rarity === 'special', simple: true }));
      }
      reel.appendChild(frag);

      const vw = wrap.clientWidth || 376;
      // land somewhere inside the winning card, never dead-center and never on the edge
      const offsetInCard = Math.round(CARD_W * (0.16 + CD.randomFloat() * 0.68));
      const start = CD.randomInt(STEP); // random start phase
      const target = -(WIN_INDEX * STEP + offsetInCard) + vw / 2;
      const dur = state.quick ? 2000 : 5600;
      const ease = (p) => 1 - Math.pow(1 - p, 4.2);

      let t0 = null, lastIdx = null, lastX = -start, lastBlur = -1;
      const setBlur = (b) => {
        if (b === lastBlur) return;
        lastBlur = b;
        if (b <= 0) { reel.classList.remove('blur'); return; }
        blurStd.setAttribute('stdDeviation', b + ' 0');
        reel.classList.add('blur');
      };
      const frame = (now) => {
        if (t0 == null) t0 = now;
        const p = Math.min(1, (now - t0) / dur);
        const x = -start + (target + start) * ease(p);
        reel.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
        const v = Math.abs(x - lastX); // px per frame
        lastX = x;
        setBlur(reduceMotion ? 0 : Math.min(6, Math.round(v * 0.12 * 2) / 2 - 0.5));
        const idx = Math.floor((vw / 2 - x) / STEP);
        if (lastIdx !== null && idx !== lastIdx) tick(Math.min(1, v / 40));
        lastIdx = idx;
        if (p < 1) requestAnimationFrame(frame);
        else land();
      };
      const land = () => {
        setBlur(0);
        const w = reel.children[WIN_INDEX];
        reel.classList.add('landed');
        if (w) {
          w.classList.add('win');
          const b = w.getBoundingClientRect();
          sparkBurst(b.left + b.width / 2, b.top + b.height / 2, CD.rarity(item.rarity).color, 26 + CD.rarityIndex(item.rarity) * 14);
        }
        setTimeout(resolve, state.quick ? 450 : 750);
      };
      requestAnimationFrame(frame);
    });
  }

  function revealFx(item) {
    const color = CD.rarity(item.rarity).color;
    if (item.rarity === 'covert' || item.rarity === 'special') {
      screenFlash(color);
      confetti(color, item.rarity === 'special' ? 220 : 140);
    }
  }

  // mode 'drop': fresh unbox (Sell / Keep / Open another). mode 'view': from inventory (Sell / Close).
  function showItem(item, mode) {
    const r = CD.rarity(item.rarity);
    const wrap = $('#reveal');
    const card = $('#revealCard');
    card.textContent = '';
    wrap.style.setProperty('--rc', r.color);
    card.style.setProperty('--rc', r.color);
    card.className = 'reveal-card' + (item.rarity === 'special' ? ' special' : '');
    // restart entrance animation
    void card.offsetWidth;

    card.appendChild(el('div', 'rhead', (mode === 'drop' ? 'You unboxed · ' : '') + r.name));
    const art = el('div', 'rart');
    art.appendChild(artFor(item, { float: item.float, seed: item.uid }));
    card.appendChild(art);

    const body = el('div', 'rbody');
    const title = el('div', 'title');
    const wpn = el('span', 'wpn');
    if (item.statTrak) wpn.appendChild(el('span', 'stt', 'StatTrak™ '));
    wpn.appendChild(document.createTextNode(item.weapon));
    title.appendChild(wpn);
    title.appendChild(document.createTextNode(item.name));
    body.appendChild(title);

    const w = wearOf(item.wear);
    const meta = el('div', 'meta');
    meta.appendChild(el('b', '', w.name));
    meta.appendChild(document.createTextNode(' · Float ' + item.float.toFixed(9)));
    body.appendChild(meta);

    const wb = el('div', 'wearbar');
    const wearCols = ['#3ddc84', '#9be15d', '#ffd23f', '#ff9a3c', '#ff4d4d'];
    CD.WEARS.forEach((wr, i) => {
      const seg = el('span');
      seg.style.flex = String(wr.max - wr.min);
      seg.style.background = wearCols[i];
      seg.style.opacity = wr.id === item.wear ? '1' : '.35';
      wb.appendChild(seg);
    });
    const mk = el('i', 'mk');
    mk.style.left = (item.float * 100).toFixed(2) + '%';
    wb.appendChild(mk);
    body.appendChild(wb);
    const wl = el('div', 'wear-labels');
    CD.WEARS.forEach((wr, i) => {
      const s = el('span', '', wr.id);
      s.style.left = (i === 0 ? 0 : ((wr.min + wr.max) / 2) * 100) + '%';
      if (wr.id === item.wear) s.style.color = '#fff';
      wl.appendChild(s);
    });
    body.appendChild(wl);

    if (item.statTrak) {
      const st = el('div', 'stbadge');
      st.appendChild(document.createTextNode('StatTrak™'));
      st.appendChild(el('span', 'lcd', '000000'));
      st.appendChild(el('small', '', 'Confirmed kills'));
      body.appendChild(st);
    }

    const val = el('div', 'value', fmt(item.value));
    val.appendChild(coinEl());
    body.appendChild(val);

    const btns = el('div', 'btns' + (mode === 'view' ? ' two' : ''));
    const close = () => { wrap.classList.add('hidden'); };
    const sellBtn = el('button', 'btn ghost', 'Sell ' + fmt(item.value));
    sellBtn.id = 'revealSell';
    sellBtn.addEventListener('click', async () => {
      close();
      const g = await sell([item.uid]);
      if (g) toast('Sold ' + CD.displayName(item) + ' for ' + fmt(g) + ' coins.', 'ok');
    });
    btns.appendChild(sellBtn);
    let focusBtn;
    if (mode === 'view') {
      const closeBtn = el('button', 'btn primary', 'Close');
      closeBtn.id = 'revealKeep';
      closeBtn.addEventListener('click', close);
      btns.appendChild(closeBtn);
      focusBtn = closeBtn;
    } else {
      const keep = el('button', 'btn', 'Keep');
      keep.id = 'revealKeep';
      keep.addEventListener('click', () => { close(); toast('Added to inventory.', 'ok'); });
      const again = el('button', 'btn primary', 'Open another');
      again.id = 'revealAgain';
      again.disabled = state.coins < CD.CASE_COST;
      again.title = again.disabled ? 'Not enough coins' : 'Keep this item and open another ' + CD.getCase(item.caseId).name;
      again.addEventListener('click', () => { close(); switchTab('cases'); openSelected(); });
      btns.appendChild(keep);
      btns.appendChild(again);
      focusBtn = again.disabled ? keep : again;
    }
    body.appendChild(btns);
    card.appendChild(body);
    wrap.classList.remove('hidden');
    focusBtn.focus({ preventScroll: true });
  }

  let resetArmed = null;
  async function onReset() {
    const b = $('#resetBtn');
    if (!resetArmed) {
      b.classList.add('armed');
      b.textContent = 'Click again';
      resetArmed = setTimeout(() => {
        resetArmed = null;
        b.classList.remove('armed');
        b.textContent = 'Reset';
      }, 3000);
      return;
    }
    clearTimeout(resetArmed);
    resetArmed = null;
    b.classList.remove('armed');
    b.textContent = 'Reset';
    const keepSound = state.sound;
    state = defaultState();
    state.sound = keepSound;
    await save();
    renderAll();
    idleReel();
    toast('Fresh start: ' + CD.START_COINS + ' fake coins.', 'ok');
  }

  // ---------- wiring ----------
  function switchTab(name) {
    document.querySelectorAll('.tab-btn').forEach((b) => {
      const on = b.dataset.tab === name;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.id === 'tab-' + name));
    if (name === 'inventory') { invLimit = INV_PAGE; renderInventory(); }
    if (name === 'stats') renderStats();
  }

  function wire() {
    document.querySelectorAll('.tab-btn').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    $('#openBtn').addEventListener('click', openSelected);
    $('#dailyBtn').addEventListener('click', claimDaily);
    $('#sortSel').addEventListener('change', (e) => { state.sort = e.target.value; save(); renderInventory(); });
    $('#sellMilspecBtn').addEventListener('click', async () => {
      const ids = state.inventory.filter((i) => i.rarity === 'milspec').map((i) => i.uid);
      const g = await sell(ids);
      if (g) toast('Sold ' + ids.length + ' Mil-Spec items for ' + fmt(g) + ' coins.', 'ok');
    });
    $('#soundChk').addEventListener('change', (e) => { state.sound = e.target.checked; save(); if (state.sound) tick(0); });
    $('#quickChk').addEventListener('change', (e) => { state.quick = e.target.checked; save(); });
    $('#resetBtn').addEventListener('click', onReset);
    $('#reveal').addEventListener('click', (e) => { if (e.target.id === 'reveal') e.currentTarget.classList.add('hidden'); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') $('#reveal').classList.add('hidden');
    });
  }

  async function init() {
    state = merge(await load());
    fxInit();
    wire();
    renderAll();
    idleReel();
  }

  init();
})();
