/* The mini city: a board of squares on the shore of the game, drawn with pieces photographed inside it.
   East goes up and to the right, south goes down and to the right. One metre of the game is five units of the board. */
(function () {
'use strict';
const BW = 1536, BH = 944, M = 5, S = 20, Q = .70710678, T = .581, UX = S * M * Q, UY = UX * T;
const OX = 768, OY = 640, AGE = [1, 2, 0, 3], LIM = [400, 1500, 4000], YEAR0 = [1920, 1960, 2026, 2060];
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];                       // north, east, south, west: the bits of a street
const CAR = [2, 1, 0, 3], WALK = [1, 0, 3, 2];                         // which picture looks that way
const FLEET = [
  ['hatch6', 'saloon9', 'pickup5', 'pickup6', 'truck9', 'bus6'],
  ['hatch7', 'saloon10', 'pickup7', 'truck10', 'bus7'],
  ['hatch0', 'hatch1', 'saloon0', 'saloon2', 'tall0', 'tall5', 'pickup0', 'pickup3', 'van4', 'truck0', 'bus0', 'bus3', 'collector0', 'patrol0', 'moto0'],
  ['hatch0', 'hatch1', 'saloon0', 'tall0', 'bus0', 'bus3', 'van4', 'moto0', 'hatch1']];
const FOLK = [[10, 11, 12, 13], [2, 4, 1, 7, 5], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [0, 1, 2, 3, 5, 6, 7, 8, 9]];
// what the city builds: squares wide (east) and deep (south), size of the drawing, how far south it stands, cost, what it costs a month, jobs, from which era
const KINDS = {
  street: { cost: 2000 }, homes: { cost: 6000 }, shops: { cost: 12000 }, work: { cost: 20000 },
  waterworks: { w: 2, d: 2, s: 1, z: -1, cost: 180000, month: 7000, jobs: 18, need: 'water', tall: 22 },
  windturbine: { w: 1, d: 1, s: 1, z: 0, cost: 70000, month: 1500, jobs: 2, need: 'power', from: 1, tall: 85 },
  clinic: { w: 1, d: 1, s: .84, z: -2, cost: 90000, month: 6000, jobs: 24, need: 'health', tall: 5 },
  hospital: { w: 2, d: 2, s: .9, z: -2, cost: 620000, month: 38000, jobs: 260, need: 'health', from: 1, tall: 22 },
  school: { w: 2, d: 2, s: .92, z: -2, cost: 160000, month: 10000, jobs: 45, need: 'school', tall: 8 },
  firestation: { w: 1, d: 1, s: .8, z: -2, cost: 140000, month: 8000, jobs: 30, need: 'fire', tall: 16 },
  policestation: { w: 1, d: 1, s: .84, z: -2, cost: 120000, month: 8000, jobs: 35, need: 'fun', tall: 13 },
  park: { w: 2, d: 2, s: 1, z: 1, cost: 45000, month: 1200, jobs: 4, need: 'fun', tall: 7 },
  skatepark: { w: 2, d: 1, s: .84, z: -1, cost: 65000, month: 1400, jobs: 3, need: 'fun', from: 2, tall: 4 },
  surfschool: { w: 1, d: 1, s: .9, z: -1, cost: 48000, month: 2000, jobs: 8, need: 'fun', from: 1, tall: 9 },
  lighthouse: { w: 1, d: 1, s: .9, z: -1, cost: 170000, month: 1800, jobs: 5, need: 'fun', tall: 30 },
  market: { w: 2, d: 2, s: .94, z: -2, cost: 280000, month: 5200, jobs: 40, need: 'shops', tall: 11 },
  bandshell: { w: 2, d: 2, s: 1, z: 0, cost: 230000, month: 6000, jobs: 20, need: 'fun', tall: 9 },
  ferriswheel: { w: 2, d: 1, s: .84, z: -1, cost: 420000, month: 7000, jobs: 24, need: 'fun', from: 1, tall: 41 },
  cityhall: { w: 2, d: 2, s: 1, z: -3, cost: 240000, month: 9000, jobs: 60, need: 'fun', tall: 18 }
};
const SERVICES = Object.keys(KINDS).slice(4);
// by floors: how many live or work there, and which drawing
const LIVE = [[46, 64, 90], [110, 160, 210], [120, 230, 340], [130, 250, 380]];
const FLOORS = { homes: [3, 3, 3, 3], work: [1, 1, 2, 2], shops: [0, 0, 0, 0] };
const key = (i, k) => i + ',' + k;
const at = (x, z) => [OX + (x + z) * Q * M, OY + (z - x) * Q * T * M];
const world = (bx, by) => { const a = (bx - OX) / M / Q, b = (by - OY) / M / Q / T; return [(a - b) / 2, (a + b) / 2]; };
const rnd = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// where one may build: the grass above the beach, away from the trees that are in the film
const LINE = [[0, 660], [250, 590], [420, 525], [600, 455], [800, 405], [1000, 352], [1250, 318], [1400, 420], [1536, 500]];
function grass(x) { for (let i = 1; i < LINE.length; i++) if (x <= LINE[i][0]) { const [a, b] = LINE[i - 1], [c, d] = LINE[i]; return b + (d - b) * (x - a) / (c - a); } return 999; }
const LAND = new Set();
for (let i = -14; i <= 14; i++) for (let k = -14; k <= 14; k++) {
  const [x, y] = at(i * S, k * S);
  if (x < 72 || x > BW - 72 || y > BH - 40 || y < grass(x) + 26) continue;
  if (x > 1060 && x < 1260 && y > 845 || x < 300 && y < 700 || x < 210 && y > 780 && y < 880) continue;
  LAND.add(key(i, k));
}

function City(canvas, say, base) {
  const g = canvas.getContext('2d'), A = {}, film = document.createElement('video');
  let data = null, view = { x: BW / 2, y: BH / 2, z: 1 }, W = 0, H = 0, D = 1, least = 1, night = 0, dark = false, wide = false;
  let streets = new Map(), builds = [], where = new Map(), order = [], wild = [], movers = [], dust = [], tool = 'look', ghost = null, plan = null, chosen = null;
  let st = fresh(), clock = 0, last = 0, paused = false, seen = true, playing = false, visitor = false, roads = null, roadsN = null, stale = true, raf = 0, born = 0;
  function fresh() { return { name: 'Seapolis', cash: 600000, people: 0, mood: 70, era: 0, month: 0, school: false, done: false }; }

  // ---- pictures
  const load = n => A[n] || (A[n] = new Promise(ok => { const i = new Image(); i.onload = () => { A[n] = i; ok(i); }; i.onerror = () => ok(null); i.src = base + n + '.webp'; }));
  const pic = n => A[n] instanceof Image ? A[n] : null;
  async function ready() {
    data = await (await fetch(base + 'city.json')).json();
    for (const h of 'dn') { const all = {}; for (const s of 'abcm') for (const n in data[s + h]) all[n] = [s + h, ...data[s + h][n]]; data[h] = all; }
    await Promise.all(['shore', 'r', 'ad', 'bd', 'cd', 'md', 'pd'].map(load));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      film.muted = film.loop = film.playsInline = true; film.setAttribute('playsinline', '');
      for (const [f, t] of [['webm', 'video/webm; codecs="vp9"'], ['mp4', 'video/mp4']]) { const s = document.createElement('source'); s.src = base + 'shore.' + f; s.type = t; film.append(s); }
      film.play().catch(() => { });
    }
    grow_wild(); resize(); stale = true;
  }
  function grow_wild() {
    // trees on the free land; whoever builds there takes them away
    wild = []; let n = 7;
    const dice = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (const c of LAND) { if (dice() > .42) continue; const [i, k] = c.split(',').map(Number); for (let t = dice() < .5 ? 2 : 1; t--;) wild.push({ tile: c, x: i * S + dice() * 14 - 7, z: k * S + dice() * 14 - 7, pic: 'tree' + (1 + (dice() * 6 | 0)), s: .8 + dice() * .3 }); }
  }

  // ---- the board
  const free = (i, k) => LAND.has(key(i, k)) && !streets.has(key(i, k)) && !where.has(key(i, k));
  const mask = (i, k) => DIRS.reduce((m, [a, b], n) => m | (streets.has(key(i + a, k + b)) ? 1 << n : 0), 0);
  const size = kind => { const r = KINDS[kind]; return [r.w || 1, r.d || 1]; };
  const cells = (kind, i, k) => { const [w, d] = size(kind), out = []; for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) out.push([i - a, k + b]); return out; };
  const beside = list => list.some(([i, k]) => DIRS.some(([a, b]) => streets.has(key(i + a, k + b))));
  function can(kind, i, k) {
    const r = KINDS[kind];
    if ((r.from || 0) > st.era) return 'era';
    const list = cells(kind, i, k);
    if (!list.every(c => free(...c))) return 'room';
    if (kind !== 'street' && !beside(list)) return 'street';
    if (st.cash < r.cost) return 'money';
    return '';
  }
  function sort() {
    // what stands to the south or to the west covers what is behind it
    const rest = builds.slice(), out = [];
    const behind = (a, b) => a.z1 <= b.z0 || a.x0 >= b.x1;             // a is behind b
    rest.sort((a, b) => (a.z0 + a.z1 - a.x0 - a.x1) - (b.z0 + b.z1 - b.x0 - b.x1));
    while (rest.length) {
      let n = rest.findIndex(a => rest.every(b => a === b || behind(a, b) || !behind(b, a)));
      out.push(...rest.splice(Math.max(0, n), 1));
    }
    order = out;
  }
  function put(kind, i, k, more) {
    const [w, d] = size(kind), b = Object.assign({ kind, i, k, w, d, level: 0, look: Math.random() * 60 | 0, age: st.era, kept: false, t: 0, id: ++born, folk: 0 }, more);
    b.x0 = (i - w + 1) * S - S / 2; b.x1 = i * S + S / 2; b.z0 = k * S - S / 2; b.z1 = (k + d - 1) * S + S / 2;
    b.x = (b.x0 + b.x1) / 2; b.z = (b.z0 + b.z1) / 2;
    builds.push(b); for (const c of cells(kind, i, k)) where.set(key(...c), b);
    yard(b); sort(); return b;
  }
  function yard(b) {
    // what is green around a house, never on the pavement
    b.trees = [];
    if (b.kind === 'homes' && b.level === 0) { if (b.look % 3) b.trees.push({ x: b.x - 7.4, z: b.z - 7.2, pic: 'tree' + (1 + b.look % 6), s: .72 }); if (b.look % 2) b.trees.push({ x: b.x + 7.4, z: b.z - 6.4, pic: 'tree' + (1 + (b.look >> 2) % 6), s: .66 }); }
    b.trees.forEach(t => { t.tile = null; });
  }
  function piece(b) {
    const a = AGE[b.age];
    if (b.kind === 'homes') return b.level ? 'flat' + a + '-' + (b.level - 1) : 'home' + a + '-' + b.look % 6;
    if (b.kind === 'shops') return 'shop' + a + '-' + b.look % 4;
    if (b.kind === 'work') return 'work' + a + '-' + Math.min(b.level, b.age < 2 ? 1 : 2);
    return 'civic-' + b.kind;
  }
  const living = b => b.kind !== 'homes' ? 0 : b.level ? LIVE[b.age][b.level - 1] : 16;
  const jobs = b => b.kind === 'shops' ? 14 + 8 * b.age : b.kind === 'work' ? [[60, 110], [90, 180], [160, 280, 360], [190, 320, 420]][b.age][Math.min(b.level, b.age < 2 ? 1 : 2)] : KINDS[b.kind].jobs || 0;
  const tops = b => b.kind === 'homes' ? 3 : b.kind === 'work' ? (b.age < 2 ? 1 : 2) : 0;
  const upCost = b => (b.kind === 'homes' ? 26000 : 60000) * (b.level + 1) * (1 + b.age * .3) | 0;

  function lay(i, k) {
    if (streets.has(key(i, k))) return true;
    const no = can('street', i, k); if (no) { say('no', no); return false; }
    st.cash -= KINDS.street.cost; streets.set(key(i, k), { i, k, t: 0 }); stale = true; busy(); return true;
  }
  function build(kind, i, k, quiet) {
    if (kind === 'street') return lay(i, k);
    const [w, d] = size(kind); let spot = null, no = 'room';
    // a large one may cover the square in more than one way
    for (let a = 0; a < w && !spot; a++) for (let b = 0; b < d && !spot; b++) { const e = can(kind, i + a, k - b); if (!e) spot = [i + a, k - b]; else if (no === 'room') no = e; }
    if (!spot) { if (!quiet) say('no', no); return null; }
    st.cash -= KINDS[kind].cost; const b = put(kind, ...spot); puff(b); say('built', b); return b;
  }
  function remove(i, k) {
    const c = key(i, k), b = where.get(c);
    if (b) { builds.splice(builds.indexOf(b), 1); for (const x of cells(b.kind, b.i, b.k)) where.delete(key(...x)); st.people = Math.max(0, st.people - b.folk); puff(b); sort(); if (chosen === b) choose(null); return true; }
    if (streets.delete(c)) { stale = true; movers = movers.filter(m => key(m.i, m.k) !== c && key(m.ni, m.nk) !== c); return true; }
    return false;
  }
  function raise(b, free_) {
    if (b.level >= tops(b)) return false;
    const c = upCost(b); if (!free_) { if (st.cash < c) { say('no', 'money'); return false; } st.cash -= c; }
    b.level++; if (!b.kept) b.age = st.era; b.t = .25; yard(b); puff(b); say('grew', b); return true;
  }
  function puff(b) { for (let n = 0; n < 14; n++) dust.push({ x: b.x + (Math.random() - .5) * 16 * b.w, z: b.z + (Math.random() - .5) * 16 * b.d, h: 0, v: 2 + Math.random() * 4, t: 0, r: 4 + Math.random() * 7 }); }
  function choose(b) { chosen = b; say('chosen', b); }

  // ---- fill it for me
  function fill() {
    const list = [], took = new Set(), lacks = needs().out; let cost = 0, cash = st.cash;
    const count = kind => builds.filter(b => b.kind === kind).length + list.filter(b => b.kind === kind).length;
    const ok = (kind, i, k) => (KINDS[kind].from || 0) <= st.era && cells(kind, i, k).every(c => free(...c) && !took.has(key(...c))) && beside(cells(kind, i, k)) && KINDS[kind].cost <= cash;
    const add = (kind, i, k) => { list.push({ kind, i, k }); cells(kind, i, k).forEach(c => took.add(key(...c))); cost += KINDS[kind].cost; cash -= KINDS[kind].cost; };
    const spots = [...LAND].map(c => c.split(',').map(Number)).filter(c => free(...c) && beside([c]));
    for (const kind of ['waterworks', 'windturbine', 'park', 'clinic', 'school', 'firestation']) {
      if (builds.some(b => KINDS[b.kind].need === KINDS[kind].need)) continue;
      // what they already miss comes first; what the cash does not pay yet keeps its place, so that a school still fits later
      const asked = lacks.includes(KINDS[kind].need), pays = KINDS[kind].cost <= cash * (asked ? .9 : .55) && (KINDS[kind].from || 0) <= st.era; if (!asked && spots.length < 8 + 5 * list.length) continue;
      const spare = !pays && spots.slice().sort((a, b) => Math.hypot(...b) - Math.hypot(...a)).find(([i, k]) => cells(kind, i, k).every(c => free(...c) && !took.has(key(...c))) && beside(cells(kind, i, k)));
      if (spare) cells(kind, ...spare).forEach(c => took.add(key(...c))); if (!pays) continue;
      // away from the middle of the map, so as to leave the good corners to the homes
      const s = spots.slice().sort((a, b) => Math.hypot(...b) - Math.hypot(...a)).find(c => ok(kind, ...c)); if (s) add(kind, ...s);
    }
    spots.sort((a, b) => a[1] - a[0] - b[1] + b[0]);
    for (const [i, k] of spots) { const h = count('homes'), s = count('shops'), w = count('work'), kind = s < h / 4 ? 'shops' : w < h / 5 ? 'work' : 'homes'; if (ok(kind, i, k)) add(kind, i, k); }
    plan = list.length ? { list, cost } : null; say('plan', plan); return plan;
  }
  function accept() { if (!plan) return; for (const p of plan.list) { if (!can(p.kind, p.i, p.k)) { st.cash -= KINDS[p.kind].cost; put(p.kind, p.i, p.k, { t: -Math.random() * .9 }); } } plan = null; busy(); say('plan', null); }

  // ---- what goes along the streets
  function busy() {
    const n = streets.size, cars = Math.min(46, n * .62, st.people / 14 + n * .12) | 0, folk = Math.min(150, st.people / 3.2, n * 3.4) | 0;
    const have = [0, 0]; movers = movers.filter(m => { have[m.kind]++; return have[m.kind] <= (m.kind ? folk : cars) * 1.25 + 1; });
    const all = [...streets.values()]; if (n < 2) { movers = []; return; }
    for (let kind = 0; kind < 2; kind++) for (let q = have[kind]; q < (kind ? folk : cars) && q < have[kind] + 12; q++) {
      const s = rnd(all), out = ways(s.i, s.k); if (!out.length) continue; const h = rnd(out);
      movers.push(aim({ kind, i: s.i, k: s.k, from: (h + 2) % 4, u: Math.random(), pic: kind ? rnd(FOLK[st.era]) : rnd(FLEET[st.era]), v: kind ? 1.25 + Math.random() * .5 : 6.5 + Math.random() * 2.5, side: kind ? (Math.random() < .5 ? -1 : 1) * (3.95 + Math.random() * .75) : 1.62, step: Math.random() * 8 }));
    }
  }
  const ways = (i, k) => DIRS.map((_, n) => n).filter(n => streets.has(key(i + DIRS[n][0], k + DIRS[n][1])));
  function aim(m) {
    // it came in by one side of the square and chooses where to leave
    const out = ways(m.i, m.k), on = out.filter(n => n !== m.from); m.to = on.length ? rnd(on.includes((m.from + 2) % 4) && Math.random() < .55 ? [(m.from + 2) % 4] : on) : m.from;
    const [a, b] = DIRS[m.to]; m.ni = m.i + a; m.nk = m.k + b;
    m.long = m.to === (m.from + 2) % 4 ? S : m.to === m.from ? S + Math.PI * Math.abs(m.side) - 0 : 13 + (((m.to - m.from + 4) % 4 === 1) === (m.side > 0) ? -1 : 1) * Math.abs(m.side) * 1.2; return m;
  }
  function spot(m) {
    const hd = (m.from + 2) % 4, [ax, az] = DIRS[hd], [bx, bz] = DIRS[m.to], o = m.side, cx = m.i * S, cz = m.k * S, u = m.u;
    const p0 = [cx - ax * 10 - az * o, cz - az * 10 + ax * o], p1 = [cx + bx * 10 - bz * o, cz + bz * 10 + bx * o];
    if (m.to === hd) return [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u, hd];
    if (m.to === m.from) {
      // around the end of the street
      const run = 10 / m.long;
      if (u < run) return [p0[0] + ax * 10 * u / run, p0[1] + az * 10 * u / run, hd];
      if (u > 1 - run) { const w = (u - 1 + run) / run; return [p1[0] - bx * 10 * (1 - w), p1[1] - bz * 10 * (1 - w), m.to]; }
      const w = (u - run) / (1 - 2 * run) * Math.PI, c = Math.cos(w) * o, s = Math.sin(w) * Math.abs(o); return [cx - az * c + ax * s, cz + ax * c + az * s, w < .8 ? hd : w > 2.3 ? m.to : o > 0 ? (hd + 3) % 4 : (hd + 1) % 4];
    }
    const mx = cx - az * o - bz * o, mz = cz + ax * o + bx * o, v = 1 - u;
    return [v * v * p0[0] + 2 * u * v * mx + u * u * p1[0], v * v * p0[1] + 2 * u * v * mz + u * u * p1[1], u < .5 ? hd : m.to];
  }
  function roll(dt) {
    const ahead = new Map();
    for (const m of movers) if (!m.kind) { const c = key(m.i, m.k) + m.from; (ahead.get(c) || ahead.set(c, []).get(c)).push(m); }
    for (const m of movers) {
      let v = m.v;
      if (!m.kind) {
        // nobody drives into the one in front, here or in the next square
        const mine = m.u * m.long; let gap = 99;
        for (const o of ahead.get(key(m.i, m.k) + m.from) || []) if (o !== m && (o.u > m.u || o.u === m.u && o.step > m.step)) gap = Math.min(gap, o.u * o.long - mine);
        for (const o of ahead.get(key(m.ni, m.nk) + (m.to + 2) % 4) || []) gap = Math.min(gap, m.long - mine + o.u * o.long);
        v *= clamp((gap - 8.5) / 6, 0, 1);
      }
      m.u += v * dt / m.long; m.step = (m.step + dt * v * 5.4) % 8;
      if (m.u >= 1) { m.from = (m.to + 2) % 4; m.i = m.ni; m.k = m.nk; m.u -= 1; if (!streets.has(key(m.i, m.k))) { m.gone = true; continue; } aim(m); }
    }
    if (movers.some(m => m.gone)) movers = movers.filter(m => !m.gone);
  }

  // ---- the life of the city, a month at a time
  function needs() {
    const p = st.people, has = n => builds.filter(b => b.t >= 1 && KINDS[b.kind].need === n).length, all = k => builds.filter(b => b.kind === k && b.t >= 1);
    const work = builds.reduce((s, b) => s + (b.t >= 1 ? jobs(b) : 0), 0), shops = all('shops').length + has('shops') * 6, out = [];
    if (p > 40 && shops < p / 160) out.push('shops');
    if (p > 60 && work < p * .4) out.push('work');
    if (p > 120 && has('water') < Math.ceil(p / 5000)) out.push('water');
    if (st.era > 0 && p > 200 && has('power') < Math.ceil(p / 5000)) out.push('power');
    if (p > 260 && !has('health')) out.push('health');
    if (p > 380 && !has('school')) out.push('school');
    if (p > 700 && !has('fire')) out.push('fire');
    if (p > 320 && has('fun') < Math.ceil(p / 2600)) out.push('fun');
    return { out, work, shops, room: builds.reduce((s, b) => s + (b.t >= 1 ? living(b) : 0), 0), fun: has('fun'), school: has('school') };
  }
  function month() {
    st.month++; const n = needs(), aim_ = clamp(86 + Math.min(8, n.fun * 2) - n.out.reduce((s, x) => s + ({ shops: 12, work: 14, water: 16, power: 12, health: 11, school: 9, fire: 7, fun: 8 })[x], 0) - (st.cash < 0 ? 15 : 0), 5, 99);
    st.mood += (aim_ - st.mood) * .22; st.school = n.school > 0;
    // who arrives has a house to go to
    const pull = clamp((st.mood - 30) / 45, 0, 1); let came = 0;
    for (const b of builds) if (b.kind === 'homes' && b.t >= 1) { const want = living(b) * (.35 + .65 * pull); const d = Math.sign(want - b.folk) * Math.min(Math.abs(want - b.folk), living(b) * .34); const was = b.folk; b.folk = Math.max(0, b.folk + d); if (was < 1 && b.folk >= 1) came = b; }
    st.people = Math.round(builds.reduce((s, b) => s + b.folk, 0));
    const keep = builds.reduce((s, b) => s + (KINDS[b.kind].month || 0) * .45, 0) + streets.size * 40;
    st.cash += Math.round(Math.min(st.people, 600) * 46 + Math.max(0, st.people - 600) * 22 + Math.min(n.work, st.people * .5, 300) * 34 - keep);
    if (came) say('moved', came);
    // where people are content the houses go up by themselves, with who lives in them
    if (st.mood > 58 && st.people > 60 && Math.random() < .5) { const b = rnd(builds.filter(b => b.kind === 'homes' && !b.kept && b.t >= 1 && b.level < Math.min(1 + st.era, b.look % 4, tops(b)) && b.folk > living(b) * .8 && (b.level < 1 || st.mood > 70))); if (b && b.level < Math.min(1 + st.era, b.look % 4)) raise(b, true); }
    if (st.era < 3 && st.people >= LIM[st.era] && (st.era < 2 || st.school)) { st.era++; streets.size && (stale = true); movers = movers.filter(m => m.kind); builds.forEach(b => { if (!KINDS[b.kind].need && !b.kept && Math.random() < .3) b.kept = true; }); say('era', st.era); busy(); }
    else if (st.era === 3 && !st.done && st.people >= 6000) { st.done = true; say('done'); }
    // what is old is built again in the manner of the time, but not what is protected
    const old = builds.filter(b => !b.kept && !KINDS[b.kind].need && b.age < st.era && b.t >= 1); for (let q = Math.ceil(old.length / 9); q-- > 0;) { const b = rnd(old); if (b.age < st.era) { b.age = st.era; b.t = .02; yard(b); puff(b); } }
    movers.forEach(m => { if (m.kind && Math.random() < .2) m.pic = rnd(FOLK[st.era]); }); busy();
    say('month', { needs: n.out, demand: { homes: clamp(1 - (n.room - n.work * 2 - 60) / (n.room + 80), .04, 1), shops: clamp((st.people / 160 - n.shops + .6) / 3, .04, 1), work: clamp((st.people * .5 - n.work) / (st.people * .5 + 60), .04, 1) } });
    if (playing && !visitor && st.month % 3 === 0) keepIt();
  }

  // ---- drawing
  function resize() {
    const r = canvas.getBoundingClientRect(); if (!r.width) return; D = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; canvas.width = W * D; canvas.height = H * D;
    const was = least; least = Math.max(W / BW, H / BH); view.z = view.z <= was * 1.001 ? least : Math.max(view.z, least); hold();
  }
  function hold() { view.z = clamp(view.z, least, Math.max(3, least)); const hw = W / 2 / view.z, hh = H / 2 / view.z; view.x = clamp(view.x, hw, BW - hw); view.y = clamp(view.y, hh, BH - hh); }
  function paint_roads() {
    stale = false; const img = pic('r'); if (!img) { stale = true; return; }
    const one = () => { const c = document.createElement('canvas'); c.width = BW * 2; c.height = BH * 2; return c; };
    roads = roads || one(); const c = roads.getContext('2d'); c.clearRect(0, 0, BW * 2, BH * 2);
    for (const s of [...streets.values()].sort((a, b) => a.k - a.i - b.k + b.i)) { const m = mask(s.i, s.k), [x, y] = at(s.i * S, s.k * S); c.drawImage(img, m % 8 * 290, ((m >> 3) + (st.era ? 0 : 2)) * 170, 290, 170, x * 2 - 145, y * 2 - 85, 290, 170); }
    roadsN = roadsN || one(); const n = roadsN.getContext('2d'); n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, BW * 2, BH * 2); n.drawImage(roads, 0, 0); n.globalCompositeOperation = 'source-atop'; n.fillStyle = 'rgba(17,27,50,.7)'; n.fillRect(0, 0, BW * 2, BH * 2);
  }
  function stamp(name, x, y, s, up, solid) {
    // one piece, by day, by night or between the two; up is how much of it is standing already
    const d = data.d[name], n = data.n[name]; if (!d) return;
    const draw = (r, a) => { const img = pic(r[0]); if (!img || a <= 0) return; const h = r[4], cut = up >= 1 ? 0 : h * (1 - up); g.globalAlpha = a * (solid || 1); if (h - cut < 1) return; g.drawImage(img, r[1], r[2] + cut, r[3], h - cut, x - r[5] * s / 2, y - r[6] * s / 2 + cut * s / 2, r[3] * s / 2, (h - cut) * s / 2); };
    if (night < 1) draw(d, 1); if (night > 0 && n) draw(n, night); g.globalAlpha = 1;
  }
  function lamp(x, z) {
    const [bx, by] = at(x, z);
    if (night < .05) return; const r = 30, q = g.createRadialGradient(bx, by - 3, 1, bx, by - 3, r); q.addColorStop(0, 'rgba(255,197,103,' + .42 * night + ')'); q.addColorStop(1, 'rgba(255,170,70,0)');
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(0, by * (1 - T)); g.scale(1, T); g.fillStyle = q; g.fillRect(bx - r, by - 3 - r, 2 * r, 2 * r); g.restore();
  }
  let shone = null;
  function shine() { if (shone) return shone; shone = document.createElement('canvas'); shone.width = shone.height = 64; const c = shone.getContext('2d'), q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,240,205,.75)'); q.addColorStop(1, 'rgba(255,225,160,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); return shone; }
  function diamond(i, k, w, d, fill, line) {
    const e = S / 2, a = at((i - w + 1) * S - e, k * S - e), b = at(i * S + e, k * S - e), c = at(i * S + e, (k + d - 1) * S + e), f = at((i - w + 1) * S - e, (k + d - 1) * S + e);
    g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.lineTo(...f); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = 1.6 / Math.max(1, view.z); g.stroke(); }
  }
  const TINT = { street: '#FFF4DC', homes: '#66F3D8', shops: '#FFC567', work: '#7DB8FF' };
  function draw(shot) {
    if (stale) paint_roads();
    const c = shot || { x: view.x, y: view.y, z: view.z * D, w: canvas.width, h: canvas.height };
    g.setTransform(c.z, 0, 0, c.z, c.w / 2 - c.x * c.z, c.h / 2 - c.y * c.z); g.imageSmoothingQuality = 'high';
    const sea = film.readyState >= 2 && !film.paused ? film : pic('shore'); if (sea) g.drawImage(sea, 0, 0, BW, BH);
    if (night > 0 && pic('shore-n')) { g.globalAlpha = night * .94; g.drawImage(pic('shore-n'), 0, 0, BW, BH); g.globalAlpha = 1; }
    if (roads) { if (night < 1) g.drawImage(roads, 0, 0, BW, BH); if (night > 0) { g.globalAlpha = night; g.drawImage(roadsN, 0, 0, BW, BH); g.globalAlpha = 1; } }
    if (night > 0) for (const s of streets.values()) if ((s.i * 7 + s.k * 3) % 2 === 0) lamp(s.i * S + ((mask(s.i, s.k) & 5) ? 4.6 : 0), s.k * S + ((mask(s.i, s.k) & 5) ? 0 : 4.6));
    if (!shot) {
      if (playing && tool !== 'look' && tool !== 'remove') for (const t of LAND) { const [i, k] = t.split(',').map(Number); if (free(i, k)) { const by = tool === 'street' || beside([[i, k]]); diamond(i, k, 1, 1, by ? 'rgba(255,244,220,.10)' : null, 'rgba(255,244,220,' + (by ? .38 : .13) + ')'); } }
      if (plan) for (const p of plan.list) diamond(p.i, p.k, KINDS[p.kind].w || 1, KINDS[p.kind].d || 1, (TINT[p.kind] || '#FFA396') + '99', '#FFF4DC');
      if (chosen) diamond(chosen.i, chosen.k, chosen.w, chosen.d, 'rgba(255,197,103,.35)', '#FFC567');
    }
    // the city, from the back to the front
    const slots = order.map(() => []), first = [];
    const place = o => { let j = order.length - 1; for (; j >= 0; j--) { const b = order[j]; if (o.z >= b.z1 - .5 || o.x <= b.x0 + .5) { if (!(o.x >= b.x1 - .5 || o.z <= b.z0 + .5)) break; } } o.y = o.z - o.x; (j < 0 ? first : slots[j]).push(o); };
    for (const t of wild) if (free(...t.tile.split(',').map(Number))) place(t);
    for (const m of movers) { const [x, z, h] = spot(m); m.x = x; m.z = z; m.h = h; place(m); }
    for (const t of dust) place(t);
    const go = list => { list.sort((a, b) => a.y - b.y); for (const o of list) one(o); };
    go(first); order.forEach((b, j) => { house(b); go(slots[j]); });
    if (ghost && !shot) { const no = ghost.no, [w, d] = size(ghost.kind); diamond(ghost.i, ghost.k, w, d, no ? 'rgba(255,110,90,.45)' : 'rgba(102,243,216,.42)', no ? '#FFA396' : '#66F3D8'); if (!no && ghost.kind !== 'street' && ghost.kind !== 'remove') { const f = { kind: ghost.kind, level: 0, look: 0, age: st.era, x: (ghost.i - (w - 1) / 2) * S, z: (ghost.k + (d - 1) / 2) * S, t: 1, trees: [] }; house(f, .62); } }
  }
  function one(o) {
    const [x, y] = at(o.x, o.z);
    if (o.r) { g.globalAlpha = (1 - o.t) * .5; g.fillStyle = night > .5 ? '#6d6a66' : '#e6d9bd'; g.beginPath(); g.arc(x, y - o.h * M, o.r * (.4 + o.t), 0, 7); g.fill(); g.globalAlpha = 1; return; }
    if (o.tile !== undefined) { stamp(o.pic, x, y, o.s, 1); return; }
    if (o.kind) { const n = night > .5 ? pic('pn') || pic('pd') : pic('pd'); if (!n) return; const w = 9.6, h = w * 44 / 34; g.drawImage(n, (WALK[o.h] * 8 + (o.step | 0)) * 34, o.pic * 44, 34, 44, x - w / 2, y - h * 38 / 44, w, h); return; }
    stamp(o.pic + '-' + CAR[o.h], x, y, 5 / 6, 1);
    if (night > .3) { const [a, b] = DIRS[o.h], f = at(o.x + a * 5, o.z + b * 5); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5 * night; g.drawImage(shine(), f[0] - 22, f[1] - 13, 44, 26); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  }
  function house(b, solid) {
    const r = KINDS[b.kind], z = b.z + (r.w ? r.z : 1.6), [x, y] = at(b.x, z), s = r.s || 1, n = piece(b), up = clamp(b.t, 0, 1);
    if (up <= 0) { return; }
    for (const t of b.trees || []) { const p = at(t.x, t.z); stamp(t.pic, p[0], p[1], t.s, 1); }
    if (up < 1) { stamp(n, x, y, s, 1, .22); const d = data.d[n]; if (d) { const top = y - d[6] * s / 2 + d[4] * s / 2 * (1 - up); g.strokeStyle = 'rgba(255,197,103,.9)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - d[3] * s / 4, top); g.lineTo(x + d[3] * s / 4, top); g.stroke(); } }
    stamp(n, x, y, s, up, solid);
    if (b.kept && playing && !solid) { g.fillStyle = '#FFC567'; const p = at(b.x0 + 2, b.z1 - 2); g.beginPath(); g.arc(p[0], p[1], 2.6, 0, 7); g.fill(); }
  }
  function loop(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (!paused) { roll(dt); clock += dt; if (clock > 1.7) { clock = 0; month(); } for (const b of builds) if (b.t < 1) { b.t += dt / 1.9; if (b.t >= 1) b.t = 1; } }
    for (const d of dust) { d.t += dt * 1.1; d.h += d.v * dt; } if (dust.length) dust = dust.filter(d => d.t < 1);
    const to = dark ? 1 : 0; if (night !== to) night = dark ? Math.min(1, night + dt * .9) : Math.max(0, night - dt * .9);
    draw(); say('frame'); wake();
  }
  function wake() { if (!raf && seen && !document.hidden && data) raf = requestAnimationFrame(loop); }

  // ---- hands
  const hands = new Map(); let drag = null, pinch = null;
  const spotOf = e => { const r = canvas.getBoundingClientRect(), bx = view.x + (e.clientX - r.left - W / 2) / view.z, by = view.y + (e.clientY - r.top - H / 2) / view.z, [x, z] = world(bx, by); return { bx, by, i: Math.round(x / S), k: Math.round(z / S) }; };
  function hit(bx, by) {
    // the building under the finger, by its walls and not only by its ground
    for (let j = order.length - 1; j >= 0; j--) { const b = order[j], r = KINDS[b.kind], d = data.d[piece(b)]; if (!d) continue; const [x, y] = at(b.x, b.z + (r.w ? r.z : 1.6)), s = (r.s || 1) / 2, l = x - d[5] * s, t = y - d[6] * s, tall = b.kind === 'windturbine' ? .12 : .4; if (bx > x - 55 * b.w * tall * 1.6 && bx < x + 55 * b.w * tall * 1.6 && by > t && by < y + 14) return b; }
    return null;
  }
  function line(a, b) { const out = []; let { i, k } = a; while (i !== b.i || k !== b.k) { if (Math.abs(b.i - i) >= Math.abs(b.k - k) ? b.i !== i : false) i += Math.sign(b.i - i); else k += Math.sign(b.k - k); out.push({ i, k }); } return out; }
  function down(e) {
    if (!playing) return; canvas.setPointerCapture(e.pointerId); hands.set(e.pointerId, e); const p = spotOf(e);
    if (hands.size === 2) { const [a, b] = [...hands.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: view.z }; drag = null; return; }
    drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, at: p, moved: false };
    if (tool === 'look') return; if (plan) { plan = null; say('plan', null); }
    act(p);
  }
  function act(p) { if (visitor) return; if (tool === 'remove') { if (remove(p.i, p.k)) say('removed'); } else if (tool === 'street') lay(p.i, p.k); else if (tool !== 'look') build(tool, p.i, p.k, false); }
  function move(e) {
    if (hands.has(e.pointerId)) hands.set(e.pointerId, e); const p = spotOf(e);
    if (pinch && hands.size === 2) { const [a, b] = [...hands.values()]; view.z = pinch.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch.d; hold(); return; }
    if (e.pointerType === 'mouse' && playing) { if (tool === 'look') ghost = null; else if (tool === 'remove') ghost = where.has(key(p.i, p.k)) || streets.has(key(p.i, p.k)) ? { kind: 'street', i: p.i, k: p.k, no: 'x' } : null; else if (LAND.has(key(p.i, p.k))) { const [w, d] = size(tool); let g0 = { kind: tool, i: p.i, k: p.k, no: can(tool, p.i, p.k) }; for (let a = 0; a < w && g0.no; a++) for (let b = 0; b < d && g0.no; b++) if (!can(tool, p.i + a, p.k - b)) g0 = { kind: tool, i: p.i + a, k: p.k - b, no: '' }; ghost = g0; } else ghost = null; }
    if (!drag) return; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true;
    if (tool === 'look') { if (drag.moved) { view.x = drag.vx - (e.clientX - drag.x) / view.z; const want = view.y = drag.vy - (e.clientY - drag.y) / view.z; hold();
      // at the edge of the map the finger goes on down the page
      if (e.pointerType === 'touch' && !document.fullscreenElement) { const over = (want - view.y) * view.z; scrollBy({ top: over - (drag.over || 0), behavior: 'instant' }); drag.over = over; } } return; }
    if (p.i !== drag.at.i || p.k !== drag.at.k) { for (const q of line(drag.at, p)) if (tool === 'street' ? LAND.has(key(q.i, q.k)) : !SERVICES.includes(tool)) { if (tool === 'street') lay(q.i, q.k); else if (tool === 'remove') act(q); else build(tool, q.i, q.k, true); } drag.at = p; }
  }
  function up(e) {
    hands.delete(e.pointerId); if (hands.size < 2) pinch = null; if (!drag) return;
    if (tool === 'look' && !drag.moved) choose(hit(drag.at.bx, drag.at.by) || where.get(key(drag.at.i, drag.at.k)) || null);
    if (tool === 'street') say('laid', streets.size); drag = null; if (playing && !visitor) keepIt();
  }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { ghost = null; });
  canvas.addEventListener('wheel', e => { if (!playing || !(e.ctrlKey || document.fullscreenElement)) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), spotOf(e)); }, { passive: false });
  function zoom(f, p) { const was = view.z; view.z = clamp(view.z * f, least, Math.max(3, least)); if (p) { view.x = p.bx + (view.x - p.bx) * was / view.z; view.y = p.by + (view.y - p.by) * was / view.z; } hold(); }

  // ---- keep and share
  const CODE = ['homes', 'shops', 'work', ...SERVICES];
  function pack() {
    const n = v => (v + 14).toString(36), b = builds.map(b => n(b.i) + n(b.k) + CODE.indexOf(b.kind).toString(36) + b.level + b.age + (b.kept ? 1 : 0) + (b.look % 12).toString(36)).join('');
    return ['1', encodeURIComponent(st.name), st.era, Math.round(st.cash).toString(36), Math.round(st.mood), st.month, [...streets.values()].map(s => n(s.i) + n(s.k)).join(''), b].join('.');
  }
  function unpack(text) {
    const [v, name, era, cash, mood, month_, roads_, b] = text.split('.'); if (v !== '1') return false; const n = c => parseInt(c, 36) - 14;
    clear(); st.name = decodeURIComponent(name).slice(0, 24) || 'Seapolis'; st.era = clamp(+era | 0, 0, 3); st.cash = parseInt(cash, 36) || 0; st.mood = clamp(+mood || 60, 5, 99); st.month = +month_ | 0;
    for (let q = 0; q + 1 < roads_.length; q += 2) { const i = n(roads_[q]), k = n(roads_[q + 1]); if (free(i, k)) streets.set(key(i, k), { i, k }); }
    for (let q = 0; q + 6 < b.length; q += 7) { const i = n(b[q]), k = n(b[q + 1]), kind = CODE[parseInt(b[q + 2], 36)]; if (!kind || !cells(kind, i, k).every(c => free(...c))) continue; const o = put(kind, i, k, { level: clamp(+b[q + 3], 0, 3), age: clamp(+b[q + 4], 0, 3), kept: b[q + 5] === '1', look: parseInt(b[q + 6], 36), t: 1 }); o.level = Math.min(o.level, tops(o)); o.folk = living(o) * .9; yard(o); }
    st.people = Math.round(builds.reduce((s, b) => s + b.folk, 0)); stale = true; movers = []; for (let q = 0; q < 14; q++) busy(); return true;
  }
  function keepIt() { try { localStorage.setItem('seapolis-city', pack()); } catch (e) { } }
  function clear() { streets = new Map(); builds = []; where = new Map(); order = []; movers = []; dust = []; plan = null; chosen = null; st = fresh(); stale = true; }
  function sample(era) {
    // a town that is ready: a few streets by the beach and what they bring
    clear(); st.era = era; st.cash = 5e6; const lines = [];
    for (const c of LAND) { const [i, k] = c.split(',').map(Number); if ((k + 30) % 3 === 0 || (i + 32) % 5 === 0) streets.set(c, { i, k }); }
    // only the ones that lead somewhere
    for (let q = 0; q < 3; q++) for (const [c, s] of streets) if (ways(s.i, s.k).length < 1) streets.delete(c);
    for (const [kind, near] of [['ferriswheel', [2, -3]], ['park', [0, 1]], ['school', [3, 1]], ['clinic', [-2, 1]], ['lighthouse', [4, -4]], ['surfschool', [-1, -1]], ['waterworks', [-5, 4]], ['cityhall', [-2, 2]], ['firestation', [2, 3]], ['windturbine', [6, -1]]]) { const s = [...LAND].map(c => c.split(',').map(Number)).sort((a, b) => Math.hypot(a[0] - near[0], a[1] - near[1]) - Math.hypot(b[0] - near[0], b[1] - near[1])).find(c => !can(kind, ...c)); if (s) put(kind, ...s, { t: 1 }); }
    let n = 0; for (const c of LAND) { const [i, k] = c.split(',').map(Number); if (!free(i, k) || !beside([[i, k]])) continue; n++; const kind = n % 6 === 2 ? 'shops' : n % 7 === 4 ? 'work' : 'homes', old = n % 5 === 0 ? 0 : n % 7 === 0 ? 1 : era, b = put(kind, i, k, { t: 1, age: Math.min(old, era), kept: old < era }); b.level = Math.min(tops(b), kind === 'homes' ? (n % 3 === 0 ? 1 + n % 2 + (b.age > 1 && n % 9 === 0 ? 1 : 0) : 0) : kind === 'work' ? n % 2 : 0); b.folk = living(b) * .92; yard(b); }
    st.cash = 420000; st.people = Math.round(builds.reduce((s, b) => s + b.folk, 0)); st.mood = 84; st.month = 300; stale = true; for (let q = 0; q < 14; q++) busy();
  }
  function picture() {
    const c = document.createElement('canvas'), keepW = [canvas.width, canvas.height]; canvas.width = BW * 1.25; canvas.height = BH * 1.25; draw({ x: BW / 2, y: BH / 2, z: 1.25, w: canvas.width, h: canvas.height });
    c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); canvas.width = keepW[0]; canvas.height = keepW[1]; return c;
  }
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(l => { seen = l[0].isIntersecting; if (seen) { last = performance.now(); film.src || film.play().catch(() => { }); wake(); } else film.pause(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); });
  return {
    ready: () => ready().then(wake), get state() { return st; }, get streets() { return streets.size; }, get builds() { return builds; }, get plan() { return plan; }, get tool() { return tool; }, get paused() { return paused; }, get dark() { return dark; }, get playing() { return playing; }, get chosen() { return chosen; },
    KINDS, SERVICES, LIM, needs, living, jobs, tops, upCost, fill, accept, raise, choose, sample, pack, unpack, picture, zoom, can, piece,
    set tool(t) { tool = t; ghost = null; if (plan) { plan = null; say('plan', null); } if (t !== 'look') choose(null); }, drop() { plan = null; say('plan', null); },
    start(v) { playing = true; visitor = !!v; }, stop() { playing = false; }, get visitor() { return visitor; }, fresh() { clear(); visitor = false; busy(); }, build, lay, demolish(b) { remove(b.i, b.k); keepIt(); }, keep: keepIt,
    night(v) { dark = v; if (v) ['shore-n', 'an', 'bn', 'cn', 'mn', 'pn'].forEach(load); }, pause(v) { paused = v; }, resize,
    year: () => { const e = st.era, m = st.month; return YEAR0[e] + Math.floor(m / 6) % (e < 3 ? 39 : 90); },
    where(b) { const [x, y] = at(b.x, b.z), d = data.d[piece(b)], h = Math.min(d ? d[6] : 60, 330) * (KINDS[b.kind].s || 1) / 2; return [(x - view.x) * view.z + W / 2, (y - h - view.y) * view.z + H / 2]; },
    fast(n) { for (let q = 0; q < n; q++) { builds.forEach(b => { b.t = 1; }); month(); } }
  };
}
window.SeapolisCity = City;
})();
