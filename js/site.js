/* The page: it opens the mini city and moves each of the pieces of the game that are shown in it. */
(function () {
'use strict';
const X = window.SITE, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const t = (k, ...a) => (X.t[k] || k).replace(/\{(\d)\}/g, (m, n) => a[n] === undefined ? m : a[n]);
const num = n => Math.round(n).toLocaleString(X.lang), money = n => (n < 0 ? '−' : '') + '$' + num(Math.abs(n));
const rnd = a => a[Math.random() * a.length | 0], on = (e, w, f, o) => e && e.addEventListener(w, f, o);
const only = (list, i) => list.forEach((e, n) => e.classList.toggle('is-on', n === i));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const press = (list, i) => { only(list, i); list.forEach((b, n) => b.setAttribute('aria-pressed', n === i)); };

// ---- the head of the page and the languages
const head = () => document.body.classList.toggle('scrolled', scrollY > innerHeight * .55); on(window, 'scroll', head, { passive: true }); head();
const nav = $('#top nav'), menu = $('.menu-open');
on(menu, 'click', () => menu.setAttribute('aria-expanded', nav.classList.toggle('is-open')));
$$('#top nav a').forEach(a => on(a, 'click', () => nav.classList.remove('is-open')));
on(document, 'click', e => { $$('details.lang[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }); if (!e.target.closest('#top')) nav.classList.remove('is-open'); });
$$('.lang a').forEach(a => on(a, 'click', () => { try { localStorage.setItem('seapolis-lang', a.lang); } catch (e) { } if (location.hash) a.href = a.href.split('#')[0] + location.hash; }));

// ---- the pictures of a frame come when somebody gets near
const soon = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { $$('img[loading=lazy]', e.target).forEach(i => { i.loading = 'eager'; }); soon.unobserve(e.target); } }), { rootMargin: '500px' });
$$('.stage').forEach(s => soon.observe(s));

// ---- eras
(() => {
  const s = $('#eras'), pics = $$('.stage img', s), [where, when] = $$('.tabs', s).map(d => $$('button', d)), bar = $('input', s), what = $$('.lines span', s); let a = 0, b = 0, touched = false;
  const show = () => { only(pics, a * 4 + b); press(where, a); press(when, b); only(what, b); bar.value = b; bar.setAttribute('aria-valuetext', t('era.' + b)); };
  where.forEach((x, i) => on(x, 'click', () => { a = i; touched = true; show(); })); when.forEach((x, i) => on(x, 'click', () => { b = i; touched = true; show(); })); on(bar, 'input', () => { b = +bar.value; touched = true; show(); });
  // it moves by itself until somebody touches it
  let timer = 0; new IntersectionObserver(l => { clearInterval(timer); if (l[0].isIntersecting && !touched && !calm) timer = setInterval(() => { if (touched) return clearInterval(timer); b = (b + 1) % 4; show(); }, 2600); }, { threshold: .4 }).observe(s); show();
})();

// ---- works
(() => {
  const s = $('#grow'), pics = $$('.stage img', s), tabs = $$('.tabs button', s), bar = $('input', s); let a = 0;
  const show = () => { only(pics, a * 4 + +bar.value - 1); press(tabs, a); };
  tabs.forEach((x, i) => on(x, 'click', () => { a = i; bar.value = 1; show(); })); on(bar, 'input', show); show();
  // a hand that pulls it once, so that one sees what it does
  if (!calm) new IntersectionObserver((l, o) => { if (!l[0].isIntersecting) return; o.disconnect(); let n = 1, stop = false; on(bar, 'pointerdown', () => { stop = true; }); const go = setInterval(() => { if (stop || ++n > 4) return clearInterval(go); bar.value = n; show(); }, 800); }, { threshold: .55 }).observe(s);
})();

// ---- one click
(() => {
  const s = $('#build'), pics = $$('.stage img', s), tabs = $$('.tabs button', s), what = $$('.copy .lines span', s), steps = $$('.work .lines span', s), go = $('.swap', s), first = [0, 4, 6, 8]; let a = 0, b = 0, timer = 0;
  const show = () => { only(pics, first[a] + b); press(tabs, a); only(what, a); only(steps, a ? b * 3 : b); go.classList.toggle('is-on', b > 0); };
  tabs.forEach((x, i) => on(x, 'click', () => { clearInterval(timer); a = i; b = 0; show(); }));
  on(go, 'click', () => { clearInterval(timer); if (b) { b = 0; return show(); } b = 1; show(); if (!a) timer = setInterval(() => { b++; show(); if (b === 3) clearInterval(timer); }, 1500); }); show();
})();

// ---- people
(() => {
  const s = $('#people'), out = $('.speech output', s), all = Object.keys(X.t).filter(k => k.startsWith('say.') && k !== 'say.streets'); let last = '';
  const say = () => { let k; do k = rnd(all); while (k === last); last = k; out.textContent = line(k, 'Seapolis'); }; on($('.talk button', s), 'click', say); say();
  const d = $('.day', s), pics = $$('.stage img', d), [where, when] = $$('.tabs', d).map(x => $$('button', x)); let a = 0, b = 0; const show = () => { only(pics, a * 3 + b); press(where, a); press(when, b); };
  where.forEach((x, i) => on(x, 'click', () => { a = i; show(); })); when.forEach((x, i) => on(x, 'click', () => { b = i; show(); })); show();
})();
function line(k, city) { return t(k, rnd(t('say.streets').split('|')), '', city); }

// ---- the strip that is dragged
$$('.strip').forEach(s => {
  let x = 0, was = 0, down = false, moved = false;
  on(s, 'pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; down = true; moved = false; x = e.clientX; was = s.scrollLeft; });
  on(window, 'pointermove', e => { if (!down) return; if (!moved && Math.abs(e.clientX - x) < 6) return; moved = true; s.style.scrollSnapType = 'none'; s.style.cursor = 'grabbing'; s.scrollLeft = was - (e.clientX - x); });
  on(window, 'pointerup', () => { if (!down) return; down = false; s.style.scrollSnapType = ''; s.style.cursor = ''; });
  on(s, 'click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  on(s, 'keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); s.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * s.clientWidth * .5, behavior: calm ? 'auto' : 'smooth' }); } });
});

// ---- the buildings
(() => {
  const s = $('#services'), wall = $('.wall', s), tabs = $$('.tabs button', s), box = $('.detail', s), cards = $$('button', wall);
  const show = c => { cards.forEach(x => x.classList.toggle('is-on', x === c)); if (!c) return box.classList.remove('is-open'); const k = c.dataset.building, [cost, month, jobs] = X.cards[k], out = $$('output', box); $('img', box).src = $('img', c).src; $('h3', box).textContent = t('card.' + k); out[0].textContent = money(cost); out[1].textContent = money(month); out[2].textContent = num(jobs); box.classList.add('is-open');
    // it opens under the row of the one that was touched
    const seen = cards.filter(x => !x.hidden), per = getComputedStyle(wall).gridTemplateColumns.split(' ').length, i = seen.indexOf(c), end = seen[Math.min(seen.length - 1, (Math.floor(i / per) + 1) * per - 1)]; end.after(box); };
  cards.forEach(c => on(c, 'click', () => show(c.classList.contains('is-on') ? null : c)));
  tabs.forEach((b, i) => on(b, 'click', () => { press(tabs, i); show(null); cards.forEach(c => { c.hidden = i && c.dataset.area !== b.dataset.key.split('.')[1]; }); })); press(tabs, 0);
})();

// ---- fire
(() => {
  const s = $('#fire'), pics = $$('.stage img', s), text = $$('.lines span', s), go = $('.swap', s); let b = 0, timer = 0; const show = () => { only(pics, b); only(text, b); };
  on(go, 'click', () => { clearInterval(timer); if (go.classList.toggle('is-on')) { b = 1; show(); timer = setInterval(() => { b++; show(); if (b === 5) clearInterval(timer); }, 2300); } else { b = 0; show(); } }); show();
})();

// ---- mayor for a minute: the decisions of the game, with what each of them does to the cash and to the mood
(() => {
  const s = $('#mayor'), h = $('h3', s), box = $('.answers', s), res = $('[data-result]', s), [cash, mood] = $$('.stats output', s), go = $('.swap', s), end = $$('.ending span', s), note = $('.letter p', s);
  const E = { festival: { pay: [-60, 9], allow: [0, 3], refuse: [0, -5] }, storm: { repair: [-120, 9], half: [-55, 1], nothing: [0, -13] }, heritage: { protect: [-20, 6], build: [70, -7] }, film: { close: [90, -6], share: [35, 2], refuse: [0, 0] }, newcomers: { welcome: [-45, 7], usual: [10, 1] }, mall: { allow: [85, -5], protect: [0, 5] }, oil: { clean: [-95, 8], volunteers: [-10, -3] }, heat: { ask: [0, -2], enjoy: [-40, 4] }, cruise: { pier: [-90, 4], boats: [20, 2], refuse: [0, -1] }, champions: { parade: [-25, 7], thanks: [0, -2] } };
  let list = [], n = 0, c = 0, m = 0, open = true;
  const stats = () => { cash.textContent = money(c * 1000); mood.textContent = m + '%'; cash.classList.toggle('negative', c < 0); mood.classList.toggle('negative', m < 50); };
  const ask = () => {
    const e = list[n]; open = true; res.textContent = t('mayor.day', n + 1, list.length); h.textContent = t('event.' + e); let p = $('.body', s); if (!p) { p = document.createElement('div'); p.className = 'body'; h.after(p); } p.textContent = t('event.' + e + '.body', 'Seapolis'); box.textContent = '';
    for (const k in E[e]) { const b = document.createElement('button'); b.textContent = t('event.' + e + '.' + k); on(b, 'click', () => { if (!open) return; open = false; const [x, y] = E[e][k]; c += x; m = Math.max(3, Math.min(97, m + y)); stats(); $$('button', box).forEach(q => { q.classList.toggle('is-on', q === b); q.classList.toggle('is-off', q !== b); q.disabled = q !== b; }); res.textContent = t('mayor.cash') + ' ' + (x > 0 ? '+' : '') + money(x * 1000) + '   ' + t('mayor.mood') + ' ' + (y > 0 ? '+' : y < 0 ? '−' : '') + Math.abs(y) + '%'; go.disabled = false; }); box.append(b); }
    go.disabled = true;
  };
  const begin = () => { list = Object.keys(E).sort(() => Math.random() - .5).slice(0, 6); n = 0; c = 150; m = 55; s.classList.remove('is-done'); stats(); ask(); };
  on(go, 'click', () => { if (s.classList.contains('is-done')) return begin(); if (c < 0 || ++n >= list.length) { s.classList.add('is-done'); only(end, c < 0 ? 2 : m >= 50 ? 0 : 1); return; } ask(); }); begin();
})();

// ---- the mini city
(() => {
  const s = $('#play'), board = $('.board', s), canvas = $('#city'), start = $('.start', s), [bName, bYear, bPeople, bCash, bMood] = [$('.hud input', s), ...$$('.hud > span', s)], bars = $$('meter', s), goal = $('.goal', s), hint = $('.hint', s), toast = $('.toast', s), ask = $('.confirm', s), tray = $('.tray', s), card = $('.building', s), talk = $('.speech', s);
  const tools = Object.fromEntries($$('.tools button', s).map(b => [b.dataset.tool, b])), side = Object.fromEntries($$('.side button', s).map(b => [b.dataset.tool, b]));
  const names = ['Souza', 'Oliveira', 'Santos', 'Lima', 'Ferreira', 'Costa', 'Rossi', 'Tanaka', 'Nunes', 'Moreira', 'Castro', 'Almeida', 'Garcia', 'Schmidt', 'Haddad', 'Barros', 'Mendes', 'Ribeiro'], family = b => names[b.id % names.length];
  let C = null, told = 0, demand = null, lacks = [], teller = null, tellAt = 0, sound = null, live = false, laid = false;
  const tell = x => { toast.textContent = x; toast.classList.add('is-open'); clearTimeout(told); told = setTimeout(() => toast.classList.remove('is-open'), 2600); };
  const set = (e, x) => { const o = $('output', e); if (o.textContent !== x) o.textContent = x; };
  function bar() {
    const q = C.state; if (document.activeElement !== bName && bName.value !== q.name) bName.value = q.name; bYear.textContent = C.year(); set(bPeople, num(q.people)); set(bCash, money(q.cash)); set(bMood, Math.round(q.mood) + '%'); $('output', bCash).classList.toggle('negative', q.cash < 0);
    if (demand) ['homes', 'shops', 'work'].forEach((k, i) => { bars[i].value = demand[k] * 100; });
    const e = q.era; goal.firstChild.textContent = e > 2 ? (q.done ? t('play.goal.end') : t('era.3')) : t(e === 2 ? 'play.goal.school' : 'play.goal', num(C.LIM[e])); $('progress', goal).value = e > 2 ? (q.done ? 100 : Math.min(100, q.people / 60)) : Math.min(100, q.people / C.LIM[e] * 100);
    const has = k => C.builds.some(b => b.kind === k), text = C.visitor ? t('play.visitor', q.name) : C.streets < 3 ? t('play.hint.street') : !has('homes') ? t('play.hint.homes') : !has('shops') ? t('play.hint.shops') : !has('work') ? t('play.hint.work') : lacks.length ? t('play.hint.services', lacks.map(k => t('need.' + k)).join(', ')) : t('play.hint.grow'); if (hint.textContent !== text) hint.textContent = text;
    $$('button', tray).forEach(b => { const r = C.KINDS[b.dataset.building]; b.classList.toggle('is-off', (r.from || 0) > e || r.cost > q.cash); });
  }
  function pick(k) {
    if (C.visitor && k !== 'hand') return start.classList.add('is-open');
    const real = k === 'hand' ? 'look' : k; tray.classList.toggle('is-open', k === 'services' && !tray.classList.contains('is-open')); if (k === 'services') { for (const n in tools) tools[n].classList.toggle('is-on', n === k); if (!C.SERVICES.includes(C.tool)) C.tool = 'look'; return; }
    if (k === 'fill') { C.tool = 'look'; const p = C.fill(); for (const n in tools) tools[n].classList.toggle('is-on', n === 'hand'); if (!p) tell(t(C.streets ? 'play.no.room' : 'play.fill.none')); return; }
    C.tool = real; for (const n in tools) { tools[n].classList.toggle('is-on', n === k); tools[n].setAttribute('aria-pressed', n === k); } $$('button', tray).forEach(b => b.classList.remove('is-on'));
  }
  function open(b) {
    card.classList.toggle('is-open', !!b); if (!b) return; const homes = b.kind === 'homes', [up, keep, off] = $$('button', card);
    $('h3', card).textContent = homes || b.kind === 'shops' || b.kind === 'work' ? t('play.' + b.kind) + ' · ' + t('era.' + b.age) : t('card.' + b.kind); $('p', card).textContent = homes ? t('play.lives', num(b.folk)) : b.kind === 'shops' || b.kind === 'work' ? t('play.jobs', num(C.jobs(b))) : t('play.serves');
    up.hidden = b.level >= C.tops(b); up.textContent = t('play.floor') + ' ' + money(C.upCost(b)); keep.hidden = !homes && b.kind !== 'shops' && b.kind !== 'work'; keep.textContent = t(b.kept ? 'play.kept' : 'play.keep'); keep.classList.toggle('is-on', b.kept); off.hidden = false; [up, keep, off].forEach(x => { if (C.visitor) x.hidden = true; });
  }
  function speak() {
    // somebody says something, from the house where it happens
    const list = C.builds.filter(b => b.t >= 1 && (b.kind !== 'homes' || b.folk > 1)); if (!list.length || card.classList.contains('is-open') || C.plan) return; const e = C.state.era, have = k => C.builds.some(b => b.kind === k);
    let k = []; const add = (...x) => k.push(...x.filter(q => X.t['say.' + q])); if (lacks.includes('school')) add('school.2'); if (lacks.includes('water')) add('dry.0'); if (lacks.includes('power')) add('dark.1'); if (lacks.includes('health')) add('doctor.2'); if (lacks.includes('work')) add('jobless.0'); if (lacks.includes('fun')) add('parks.0');
    if (!k.length || Math.random() < .4) { add('hello.1', 'hello.4', 'hello.7', 'love.0', 'love.2', ['age.old.0', 'age.modern.3', 'age.today.0', 'age.future.0'][e]); if (e > 0) add('jam.1', 'tourists.0', 'bus.0'); add(...(C.dark ? ['night.0', 'night.3'] : ['morning.1', 'kiosk.1', 'sunset.0', 'works.2'])); for (const [x, y] of [['ferriswheel', 'ferriswheel.0'], ['lighthouse', 'lighthouse.0'], ['surfschool', 'surfschool.1'], ['market', 'market.0'], ['park', 'green.1']]) if (have(x)) add(y); if (C.builds.some(b => b.kept)) add('heritage.0'); }
    teller = rnd(list); $('output', talk).textContent = line('say.' + rnd(k), C.state.name); talk.classList.add('is-open'); follow(); setTimeout(() => { talk.classList.remove('is-open'); teller = null; }, 6500);
  }
  function follow() { if (!teller) return; const [x, y] = C.where(teller), w = board.clientWidth, h = board.clientHeight, W = talk.offsetWidth, H = talk.offsetHeight; if (x < 0 || x > w || y > h - 60) { talk.classList.remove('is-open'); teller = null; return; } talk.style.left = Math.max(6, Math.min(w - W - 52, x - W * .12)) + 'px'; talk.style.top = Math.max(100, Math.min(h - H - 150, y - H - 12)) + 'px'; talk.style.transform = 'none'; }
  function hear(what, x) {
    if (what === 'frame') { follow(); return; }
    if (what === 'month') { demand = x.demand; lacks = x.needs; if (live) { bar(); if (card.classList.contains('is-open') && C.chosen) open(C.chosen); } if (live && ++tellAt % 6 === 3) speak(); }
    if (!live) return;
    if (what === 'no') { tell(t('play.no.' + x)); note(180, .08); }
    if (what === 'built' || what === 'laid') { note(what === 'laid' ? 330 : 520, .05); bar(); if (what === 'laid' && x > 2 && !laid) { laid = true; pick('homes'); } }
    if (what === 'removed') { note(140, .1); bar(); }
    if (what === 'grew') { note(660, .06); if (x.folk > 1) tell(t('play.grew', family(x))); }
    if (what === 'moved') tell(t('play.moved', family(x)));
    if (what === 'era') { tell(t('era.' + x) + ' · ' + t('era.' + x + '.what')); [523, 659, 784].forEach((f, i) => setTimeout(() => note(f, .14), i * 130)); }
    if (what === 'done') tell(t('play.goal.end')); if (what === 'chosen') open(x);
    if (what === 'plan') { ask.classList.toggle('is-open', !!x); if (x) { ask.firstChild.textContent = t('play.fill.ask', num(x.list.length), money(x.cost)); talk.classList.remove('is-open'); } }
  }
  // the sea is made here; the song is one of the game
  function note(f, long) { if (!sound || !sound.on) return; const a = sound.a, o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.12, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + long + .12); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + long + .15); }
  function noise() {
    if (!sound) {
      const a = new (window.AudioContext || window.webkitAudioContext)(), b = a.createBuffer(1, a.sampleRate * 4, a.sampleRate), d = b.getChannelData(0); let w = 0; for (let i = 0; i < d.length; i++) { w = w * .985 + (Math.random() * 2 - 1) * .06; d[i] = w; }
      const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), l = a.createOscillator(), lg = a.createGain(); n.buffer = b; n.loop = true; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = .5; l.frequency.value = .11; lg.gain.value = .32; l.connect(lg).connect(g.gain); n.connect(f).connect(g).connect(a.destination); n.start(); l.start();
      const m = new Audio(X.base + 'city/boardwalk.m4a'); m.loop = true; m.volume = .45; sound = { a, m, on: false };
    }
    sound.on = !sound.on; if (sound.on) { sound.a.resume(); sound.m.play().catch(() => { }); } else { sound.a.suspend(); sound.m.pause(); } side.sound.classList.toggle('is-on', sound.on); side.sound.setAttribute('aria-pressed', sound.on);
  }
  function play(text) {
    live = true; laid = false; C.start(false); const kept = text === undefined ? null : text; if (kept) { C.unpack(kept); laid = true; } else C.fresh(); start.classList.remove('is-open'); board.classList.add('is-live'); C.keep(); pick(C.streets ? 'hand' : 'street'); bar();
  }
  async function share() {
    const link = location.origin + location.pathname + '#c=' + C.pack(); try { if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: C.state.name + ' · Seapolis', url: link }); return; } await navigator.clipboard.writeText(link); tell(t('play.copied')); } catch (e) { if (e.name !== 'AbortError') { history.replaceState(null, '', link); tell(link); } }
  }
  function photo() {
    const c = C.picture(), g = c.getContext('2d'), logo = new Image(); logo.onload = () => { const w = c.width * .2, h = w * logo.height / logo.width; g.drawImage(logo, 30, 26, w, h); g.font = '600 38px Barlow, sans-serif'; g.fillStyle = '#051D26'; const x = C.state.name + ' · ' + num(C.state.people) + ' ' + t('play.people').toLowerCase(), m = g.measureText(x).width; g.fillRect(0, c.height - 72, m + 60, 72); g.fillStyle = '#FFF4DC'; g.fillText(x, 30, c.height - 24); c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (C.state.name || 'Seapolis') + '.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }, 'image/jpeg', .9); }; logo.src = X.base + 'brand/seapolis-line.webp';
  }
  async function begin() {
    C = window.SeapolisCity(canvas, hear, X.base + 'city/'); window.CITY = C; await C.ready(); board.classList.add('is-ready');
    const link = /^#c=(.+)/.exec(location.hash), [go, example] = $$('button', start); let kept = null; try { kept = localStorage.getItem('seapolis-city'); } catch (e) { }
    if (link && C.unpack(link[1])) { live = true; C.start(true); start.classList.remove('is-open'); s.scrollIntoView(); bar(); } else if (link || !C.streets) C.sample(2);
    // whoever has a city goes back to it
    if (kept && !link) { const w = kept.split('.')[1]; go.lastChild.textContent = t('end.play') + (w ? ' (' + decodeURIComponent(w) + ')' : ''); const anew = document.createElement('button'); anew.textContent = t('play.again'); go.after(anew); on(anew, 'click', () => play()); }
    on(go, 'click', () => { if (C.visitor) { history.replaceState(null, '', location.pathname); const p = C.pack(); play(p); } else play(kept && !link ? kept : undefined); });
    on(example, 'click', () => { C.sample(2); play(C.pack()); pick('hand'); });
    for (const k in tools) on(tools[k], 'click', () => pick(k));
    $$('button', tray).forEach(b => on(b, 'click', () => { const k = b.dataset.building, r = C.KINDS[k]; if ((r.from || 0) > C.state.era) return tell(t('play.no.era')); if (r.cost > C.state.cash) return tell(t('play.no.money')); C.tool = k; $$('button', tray).forEach(x => x.classList.toggle('is-on', x === b)); if (innerHeight < 700 || innerWidth < 700) tray.classList.remove('is-open'); }));
    const [yes, no] = $$('button', ask); on(yes, 'click', () => { C.accept(); C.keep(); bar(); note(600, .08); }); on(no, 'click', () => C.drop());
    const [up, keep, off] = $$('button', card); on(up, 'click', () => { if (C.chosen && C.raise(C.chosen)) { open(C.chosen); bar(); C.keep(); } }); on(keep, 'click', () => { if (C.chosen) { C.chosen.kept = !C.chosen.kept; open(C.chosen); C.keep(); } }); on(off, 'click', () => { if (C.chosen) C.demolish(C.chosen); });
    on(side.bigger, 'click', () => C.zoom(1.35)); on(side.smaller, 'click', () => C.zoom(1 / 1.35)); on(side.night, 'click', () => { C.night(!C.dark); side.night.classList.toggle('is-on', C.dark); }); on(side.sound, 'click', noise); on(side.pause, 'click', () => { C.pause(!C.paused); side.pause.classList.toggle('is-on', C.paused); side.pause.title = t(C.paused ? 'play.go' : 'play.pause'); });
    if (!board.requestFullscreen) side.full.hidden = true; on(side.full, 'click', () => { document.fullscreenElement ? document.exitFullscreen() : board.requestFullscreen(); }); on(side.share, 'click', share); on(side.photo, 'click', photo); on(side.again, 'click', () => { kept = null; start.classList.add('is-open'); live = false; card.classList.remove('is-open'); talk.classList.remove('is-open'); try { kept = localStorage.getItem('seapolis-city'); } catch (e) { } go.lastChild.textContent = t('end.play'); });
    on(bName, 'input', () => { C.state.name = bName.value.trim() || 'Seapolis'; if (!C.visitor) C.keep(); }); on(bName, 'keydown', e => { if (e.key === 'Enter') bName.blur(); });
    on(document, 'keydown', e => { if (e.key === 'Escape' && live) { pick('hand'); C.choose(null); C.drop(); } });
    on(document, 'visibilitychange', () => { if (sound && sound.on) document.hidden ? (sound.a.suspend(), sound.m.pause()) : (sound.a.resume(), sound.m.play().catch(() => { })); });
  }
  // it is only fetched when the visitor gets near
  if (/^#c=/.test(location.hash)) begin(); else new IntersectionObserver((l, o) => { if (l[0].isIntersecting) { o.disconnect(); begin(); } }, { rootMargin: '700px' }).observe(s);
})();
})();
