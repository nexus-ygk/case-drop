/*
 * Case Drop - popup.js
 * UI, storage, reel animation and sound. Simulator only.
 * No network calls: everything lives in chrome.storage.local.
 */
(() => {
  'use strict';

  const CD = window.CaseDrop;
  const $ = (sel) => document.querySelector(sel);
  const KEY = 'caseDropState';
  const TILE = 96;
  const STEP = TILE + 4; // tile width + gap
  const REEL_LEN = 60;
  const WIN_INDEX = 52;

  const hasChromeStorage = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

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
    return out;
  }

  let state = defaultState();
  let busy = false;

  // ---------- helpers ----------
  const fmt = (n) => Math.round(n).toLocaleString('en-US');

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

  function wearName(id) {
    const w = CD.WEARS.find((x) => x.id === id);
    return w ? w.name : id;
  }

  function msg(text, kind) {
    const m = $('#msg');
    m.textContent = text || '';
    m.className = 'msg' + (kind ? ' ' + kind : '');
  }

  // ---------- art (inline SVG silhouettes, no external assets) ----------
  const SVGNS = 'http://www.w3.org/2000/svg';
  const SHAPES = {
    gun: 'M4 18h50v-5h6v5h28v6H62v3h-6l-3 3H40l-4 14H24l3-14h-6l-6 10H3l5-11H4z M70 24h4v4h-4z',
    knife: 'M4 27h30v9H8c-3 0-4-2-4-4z M34 24h6v14h-6z M40 26c18-8 36-10 54-6-10 10-30 15-54 14z',
    glove: 'M30 46V26c0-4 2-6 5-6V7c0-3 5-3 5 0v11V4c0-3 5-3 5 0v14V5c0-3 5-3 5 0v13V8c0-3 5-3 5 0v20c0 2 2-1 5-6 2-3 6-1 4 2l-8 14c-2 3-4 5-7 6v2z'
  };

  function kindOf(item) {
    if (item.kind === 'glove') return 'glove';
    if (item.weapon.startsWith('★')) return 'knife';
    return 'gun';
  }

  function artSvg(item) {
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 50');
    const hue = CD.hueOf(item.weapon + item.name);
    const grad = document.createElementNS(SVGNS, 'linearGradient');
    const gid = 'g' + Math.random().toString(36).slice(2, 9);
    grad.setAttribute('id', gid);
    grad.setAttribute('x1', '0'); grad.setAttribute('x2', '1');
    grad.setAttribute('y1', '0'); grad.setAttribute('y2', '1');
    [[0, `hsl(${hue},70%,62%)`], [0.55, `hsl(${(hue + 40) % 360},65%,45%)`], [1, `hsl(${(hue + 80) % 360},55%,30%)`]].forEach(([o, c]) => {
      const st = document.createElementNS(SVGNS, 'stop');
      st.setAttribute('offset', String(o));
      st.setAttribute('stop-color', c);
      grad.appendChild(st);
    });
    const defs = document.createElementNS(SVGNS, 'defs');
    defs.appendChild(grad);
    svg.appendChild(defs);
    const path = document.createElementNS(SVGNS, 'path');
    path.setAttribute('d', SHAPES[kindOf(item)]);
    path.setAttribute('fill', `url(#${gid})`);
    path.setAttribute('stroke', 'rgba(0,0,0,.6)');
    path.setAttribute('stroke-width', '0.8');
    svg.appendChild(path);
    return svg;
  }

  function tileEl(item, opts) {
    opts = opts || {};
    const r = CD.rarity(item.rarity);
    const t = el('div', 'tile r-' + item.rarity);
    t.style.setProperty('--rc', r.color);
    t.style.setProperty('--hue', CD.hueOf(item.weapon + item.name));
    if (opts.mystery) {
      t.classList.add('mystery');
      t.appendChild(el('span', 'star', '★'));
      t.appendChild(el('div', 'wp', 'Knife / Gloves'));
      t.appendChild(el('div', 'nm', 'Rare Special'));
      return t;
    }
    t.appendChild(artSvg(item));
    if (item.statTrak) t.appendChild(el('span', 'st', 'ST™'));
    if (opts.value != null) t.appendChild(el('span', 'val', '~' + fmt(opts.value)));
    t.appendChild(el('div', 'wp', item.weapon.replace('★ ', '')));
    t.appendChild(el('div', 'nm', item.name));
    t.title = item.weapon + ' | ' + item.name + ' (' + r.name + ')';
    return t;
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

  const tick = () => beep(1500, 0.03, 0.05, 'square');

  function chime(rarityId) {
    const idx = CD.rarityIndex(rarityId);
    if (idx < 2) { beep(660, 0.12, 0.06, 'triangle'); return; }
    [523, 659, 784, 1047, 1319].slice(0, idx + 1).forEach((f, i) => beep(f, 0.22, 0.07, 'triangle', i * 0.09));
  }

  // ---------- render ----------
  function renderWallet(bump) {
    $('#coins').textContent = fmt(state.coins);
    if (bump) {
      const w = $('.wallet');
      w.classList.remove('bump');
      void w.offsetWidth;
      w.classList.add('bump');
    }
    const canDaily = state.lastDaily !== todayKey();
    const db = $('#dailyBtn');
    db.disabled = !canDaily || busy;
    db.textContent = canDaily ? 'Daily +' + CD.DAILY_BONUS : 'Daily ✓';
    db.title = canDaily ? 'Claim your free fake coins' : 'Come back tomorrow';
    const ob = $('#openBtn');
    ob.textContent = 'Open · ' + CD.CASE_COST;
    ob.disabled = busy;
  }

  function renderCases() {
    const list = $('#caseList');
    list.textContent = '';
    CD.CASES.forEach((c) => {
      const card = el('button', 'case-card' + (c.id === state.selectedCase ? ' selected' : ''));
      card.style.setProperty('--c', c.color);
      card.style.setProperty('--a', c.accent);
      card.disabled = busy;
      const crate = el('div', 'crate');
      crate.appendChild(el('span', 'emb', c.emblem));
      card.appendChild(crate);
      card.appendChild(el('div', 'cname', c.name));
      card.addEventListener('click', () => {
        if (busy) return;
        state.selectedCase = c.id;
        save();
        renderCases();
        renderContents();
        resetReel();
      });
      list.appendChild(card);
    });
  }

  function renderContents() {
    const c = CD.getCase(state.selectedCase);
    $('#caseTagline').textContent = c.tagline;
    const box = $('#contents');
    box.textContent = '';
    CD.RARITIES.forEach((r) => {
      if (r.id === 'special') {
        const t = tileEl({ rarity: 'special', weapon: '★', name: 'special' }, { mystery: true });
        t.title = 'Rare Special Items:\n' + c.skins.special.map((sk) => sk.weapon + ' | ' + sk.name).join('\n');
        box.appendChild(t);
        return;
      }
      c.skins[r.id].forEach((sk) => {
        box.appendChild(tileEl({ rarity: r.id, weapon: sk.weapon, name: sk.name, kind: sk.kind }, { value: sk.base }));
      });
    });

    const odds = $('#odds');
    odds.textContent = '';
    CD.RARITIES.forEach((r) => {
      const row = el('div', 'o');
      row.style.setProperty('--rc', r.color);
      row.appendChild(el('span', 'sw'));
      row.appendChild(el('span', '', r.name));
      row.appendChild(el('span', '', r.odds.toFixed(2) + '%'));
      odds.appendChild(row);
    });
    const ev = el('div', 'o');
    ev.appendChild(el('span', 'muted', 'Expected value per open: ~' + CD.expectedValue(c).toFixed(1) + ' coins (cost ' + CD.CASE_COST + ')'));
    odds.appendChild(ev);
  }

  function resetReel() {
    const reel = $('#reel');
    reel.style.transition = 'none';
    reel.style.transform = 'translateX(0px)';
    reel.textContent = '';
    reel.appendChild(el('div', 'reel-empty', 'Press Open to spin ' + CD.getCase(state.selectedCase).name));
  }

  const RARITY_ORDER = (id) => CD.rarityIndex(id);
  function sortedInventory() {
    const inv = state.inventory.slice();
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

  function renderInventory() {
    const total = state.inventory.reduce((a, i) => a + i.value, 0);
    $('#invTotal').textContent = fmt(total);
    $('#invCount').textContent = state.inventory.length + (state.inventory.length === 1 ? ' item' : ' items');
    $('#sortSel').value = state.sort;
    $('#sellMilspecBtn').disabled = busy || !state.inventory.some((i) => i.rarity === 'milspec');
    const list = $('#invList');
    list.textContent = '';
    if (!state.inventory.length) {
      list.appendChild(el('div', 'empty', 'No items yet. Open a case!'));
      return;
    }
    sortedInventory().forEach((it) => {
      const r = CD.rarity(it.rarity);
      const row = el('div', 'inv-item');
      row.style.setProperty('--rc', r.color);
      const info = el('div', 'info');
      info.appendChild(el('div', 'n' + (it.statTrak ? ' st' : ''), CD.displayName(it)));
      info.appendChild(el('div', 'd', r.name + ' · ' + wearName(it.wear) + ' · ' + it.float.toFixed(6)));
      row.appendChild(info);
      const v = el('span', 'v', fmt(it.value) + ' ');
      v.appendChild(el('span', 'coin sm'));
      row.appendChild(v);
      const b = el('button', 'btn small ghost', 'Sell');
      b.disabled = busy;
      b.addEventListener('click', () => sell([it.uid]));
      row.appendChild(b);
      list.appendChild(row);
    });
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

    const best = statCard('Best drop', s.best ? CD.displayName(s.best) : '—', 'wide');
    if (s.best) {
      best.querySelector('.vv').style.color = CD.rarity(s.best.rarity).color;
      best.querySelector('.vv').style.fontSize = '14px';
      best.appendChild(el('div', 'k', wearName(s.best.wear) + ' · ' + s.best.float.toFixed(6) + ' · ' + fmt(s.best.value) + ' coins'));
    }
    grid.appendChild(best);

    const luckPct = s.expectedReceived > 0 ? (s.valueReceived / s.expectedReceived) * 100 : 0;
    const luck = statCard('Luck (value vs expected)', s.opened ? luckPct.toFixed(0) + '%' : '—', 'wide');
    luck.appendChild(el('div', 'k', s.opened
      ? (luckPct >= 100 ? 'Running hot. Above the average for your openings.' : 'Below the average for your openings so far.')
      : 'Open a few cases to see how lucky you are.'));
    const bar = el('div', 'luck-bar');
    const fill = el('i');
    fill.style.width = Math.min(100, luckPct / 2) + '%'; // 200% = full bar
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
    msg('+' + CD.DAILY_BONUS + ' fake coins. See you tomorrow.', 'ok');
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
    $('#sellMilspecBtn').disabled = b;
  }

  async function openSelected() {
    if (busy) return;
    const c = CD.getCase(state.selectedCase);
    if (state.coins < CD.CASE_COST) {
      msg('Not enough coins. Claim the daily bonus or sell some items.', 'warn');
      return;
    }
    if (state.sound) audio(); // unlock audio inside the click
    msg('');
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
    renderWallet();

    await spin(c, item);
    chime(item.rarity);
    showReveal(item);
    setBusy(false);
    renderInventory();
    renderStats();
  }

  function spin(c, item) {
    return new Promise((resolve) => {
      const reel = $('#reel');
      const wrap = $('#reelWrap');
      reel.textContent = '';
      const frag = document.createDocumentFragment();
      for (let i = 0; i < REEL_LEN; i++) {
        const it = i === WIN_INDEX ? item : CD.rollPreview(c.id);
        frag.appendChild(tileEl(it, { mystery: it.rarity === 'special' }));
      }
      reel.appendChild(frag);

      const vw = wrap.clientWidth;
      const offsetInTile = 10 + CD.randomInt(TILE - 20); // land somewhere inside the winning tile
      const target = -(WIN_INDEX * STEP + offsetInTile) + vw / 2;
      const dur = state.quick ? 2000 : 5200;

      reel.style.transition = 'none';
      reel.style.transform = 'translateX(0px)';
      void reel.offsetWidth; // force reflow
      reel.style.transition = `transform ${dur}ms cubic-bezier(0.08, 0.6, 0.1, 1)`;
      reel.style.transform = `translateX(${target}px)`;

      let done = false;
      let last = -1;
      const loop = () => {
        if (done) return;
        const m = new DOMMatrixReadOnly(getComputedStyle(reel).transform);
        const idx = Math.floor((vw / 2 - m.m41) / STEP);
        if (idx !== last) {
          if (last !== -1) tick();
          last = idx;
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);

      const finish = () => {
        if (done) return;
        done = true;
        const w = reel.children[WIN_INDEX];
        if (w) w.classList.add('win');
        setTimeout(resolve, 450);
      };
      reel.addEventListener('transitionend', finish, { once: true });
      setTimeout(finish, dur + 250);
    });
  }

  function showReveal(item) {
    const r = CD.rarity(item.rarity);
    const wrap = $('#reveal');
    const card = $('#revealCard');
    card.textContent = '';
    card.style.setProperty('--rc', r.color);
    card.style.setProperty('--hue', CD.hueOf(item.weapon + item.name));

    card.appendChild(el('div', 'rname', r.name + (item.statTrak ? ' · StatTrak™' : '')));
    const art = el('div', 'art');
    art.appendChild(artSvg(item));
    card.appendChild(art);
    card.appendChild(el('div', 'title' + (item.statTrak ? ' st' : ''), CD.displayName(item)));
    card.appendChild(el('div', 'meta', wearName(item.wear) + ' · Float ' + item.float.toFixed(6)));
    const fb = el('div', 'floatbar');
    const mark = el('i');
    mark.style.left = 'calc(' + (item.float * 100).toFixed(2) + '% - 1px)';
    fb.appendChild(mark);
    card.appendChild(fb);
    const val = el('div', 'value', fmt(item.value) + ' ');
    val.appendChild(el('span', 'coin'));
    card.appendChild(val);

    const btns = el('div', 'btns');
    const keep = el('button', 'btn primary', 'Keep');
    const sellBtn = el('button', 'btn ghost', 'Sell for ' + fmt(item.value));
    keep.addEventListener('click', () => { wrap.classList.add('hidden'); });
    sellBtn.addEventListener('click', async () => {
      wrap.classList.add('hidden');
      const g = await sell([item.uid]);
      if (g) msg('Sold for ' + fmt(g) + ' fake coins.', 'ok');
    });
    btns.appendChild(keep);
    btns.appendChild(sellBtn);
    card.appendChild(btns);
    wrap.classList.remove('hidden');
    keep.focus();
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
    resetReel();
    msg('Fresh start: ' + CD.START_COINS + ' fake coins.', 'ok');
  }

  // ---------- wiring ----------
  function switchTab(name) {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.id === 'tab-' + name));
    if (name === 'inventory') renderInventory();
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
      if (g) msg('Sold ' + ids.length + ' Mil-Spec items for ' + fmt(g) + ' fake coins.', 'ok');
    });
    $('#soundChk').addEventListener('change', (e) => { state.sound = e.target.checked; save(); if (state.sound) tick(); });
    $('#quickChk').addEventListener('change', (e) => { state.quick = e.target.checked; save(); });
    $('#resetBtn').addEventListener('click', onReset);
    $('#reveal').addEventListener('click', (e) => { if (e.target.id === 'reveal') e.currentTarget.classList.add('hidden'); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') $('#reveal').classList.add('hidden');
    });
  }

  async function init() {
    state = merge(await load());
    wire();
    renderAll();
    resetReel();
  }

  init();
})();
