/* What moves on the page: the films that play while they are seen, those that the visitor moves by hand, the steps that go along with them, the eras and the charts. */
(function () {
  "use strict";
  var S = window.SITE, $ = function (q, el) { return (el || document).querySelector(q); }, $$ = function (q, el) { return Array.prototype.slice.call((el || document).querySelectorAll(q)); };
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches, small = innerWidth * Math.min(devicePixelRatio || 1, 2) < 1000 || (navigator.connection || {}).saveData;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  function address(name, whole) { return S.base + "film/" + (S.own.indexOf(name) >= 0 ? S.own_dir : "") + name + (small && !whole && name !== "hero" ? "-s" : "") + ".mp4"; }

  // ---- the films
  var films = [];
  function Film(el) {
    var f = { el: el, name: el.dataset.film, hand: el.classList.contains("hand"), seen: false, stopped: still, video: null, at: 0 };
    f.load = function () {
      if (f.video) return f.video;
      var v = f.video = document.createElement("video");
      v.muted = true; v.loop = !f.hand; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
      v.preload = f.hand ? "auto" : "metadata"; v.disableRemotePlayback = true;
      v.style.opacity = 0;
      v.addEventListener("loadeddata", function () { v.style.opacity = 1; });
      v.src = address(f.name);
      el.insertBefore(v, el.querySelector("img").nextSibling);
      return v;
    };
    f.go = function () { if (f.stopped || !f.seen || !f.shown()) return; if (f.hand) { f.load(); f.auto = true; el.classList.add("is-playing"); tell(); return; } var p = f.load().play(); if (p) p.catch(function () { }); el.classList.add("is-playing"); tell(); };
    f.halt = function () { f.auto = false; if (f.video && !f.hand) f.video.pause(); el.classList.remove("is-playing"); tell(); };
    f.shown = function () { return el.offsetParent !== null && getComputedStyle(el).visibility !== "hidden"; };
    var toggle = $(".film-toggle", el), large = $(".film-large", el);
    function tell() { if (toggle) toggle.setAttribute("aria-label", S.t[el.classList.contains("is-playing") ? "video.pause" : "video.play"]); }
    if (toggle) toggle.addEventListener("click", function (e) { e.stopPropagation(); f.stopped = el.classList.contains("is-playing"); if (f.stopped) f.halt(); else f.go(); });
    if (large) large.addEventListener("click", function (e) { e.stopPropagation(); theatre(f); });
    el.film = f; films.push(f);
    return f;
  }
  $$(".film[data-film]").forEach(Film);
  if ("IntersectionObserver" in window) {
    var near = new IntersectionObserver(function (all) { all.forEach(function (e) { if (e.isIntersecting && e.target.film.hand) e.target.film.load(); }); }, { rootMargin: "60% 0px" });
    var seen = new IntersectionObserver(function (all) { all.forEach(function (e) { var f = e.target.film; f.seen = e.isIntersecting && e.intersectionRatio > .2; if (f.seen) f.go(); else f.halt(); }); }, { threshold: [0, .21, .5] });
    films.forEach(function (f) { seen.observe(f.el); if (f.hand) near.observe(f.el); });
  }
  document.addEventListener("visibilitychange", function () { films.forEach(function (f) { if (document.hidden) f.halt(); else f.go(); }); });

  var dialog = $(".theatre"), back;
  function theatre(f) {
    if (!dialog || !dialog.showModal) return;
    var v = document.createElement("video"), says = $("#caption", dialog), from = $("figcaption h2", f.el) || $("figcaption", f.el);
    v.muted = v.loop = v.controls = v.playsInline = true;
    v.src = address(f.name, true);
    if (f.video) v.currentTime = f.video.currentTime;
    $(".screen", dialog).replaceChildren(v);
    says.textContent = f.el.closest("#hero") ? S.t["hero.phrase"] : from.textContent.trim() || (f.el.closest("section").querySelector("h2") || from).textContent.trim();
    back = f.el;
    films.forEach(function (o) { o.halt(); });
    dialog.showModal();
    var p = v.play(); if (p) p.catch(function () { });
  }
  if (dialog) {
    dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener("close", function () { $(".screen", dialog).replaceChildren(); films.forEach(function (o) { o.go(); }); });
  }

  // ---- moved by hand: goes by itself until somebody touches it
  films.filter(function (f) { return f.hand; }).forEach(function (f) {
    var bar = $(".scrub", f.el), t = bar.value / 1000, want = t, held = false, last = 0, way = 1, x0, t0, upright = f.name === "tower";
    function show() { bar.value = Math.round(t * 1000); f.el.style.setProperty("--at", t); }
    function mine() { f.stopped = true; f.halt(); }
    (function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(.05, ((now || 0) - last) / 1000); last = now || 0;
      if (!f.seen || !f.video || !f.video.duration) return;
      if (f.auto) { want += way * dt / (f.video.duration * 1.1); if (want >= 1 || want <= 0) { way = -way; want = clamp(want, 0, 1); } }
      if (Math.abs(want - t) > .0004) { t += (want - t) * (f.auto ? 1 : Math.min(1, dt * 14)); show(); }
      var to = t * (f.video.duration - .05);
      if (!f.video.seeking && Math.abs(f.video.currentTime - to) > .02) f.video.currentTime = to;
    })();
    bar.addEventListener("input", function () { mine(); want = bar.value / 1000; });
    f.el.addEventListener("pointerdown", function (e) { if (e.target.closest("button,input,a")) return; held = true; mine(); x0 = upright ? -e.clientY : e.clientX; t0 = want = t; f.load(); });
    addEventListener("pointermove", function (e) { if (held) want = clamp(t0 + ((upright ? -e.clientY : e.clientX) - x0) / ((upright ? f.el.clientHeight : f.el.clientWidth) * .8), 0, 1); });
    ["pointerup", "pointercancel"].forEach(function (n) { addEventListener(n, function () { held = false; }); });
  });

  // ---- one of a group
  function group(buttons, pick) {
    buttons.forEach(function (b, i) { b.addEventListener("click", function () { choose(i); pick(i, b); }); });
    function choose(i) { buttons.forEach(function (b, k) { b.classList.toggle("is-on", k === i); b.setAttribute(b.getAttribute("role") === "tab" ? "aria-selected" : "aria-pressed", k === i); }); }
    return choose;
  }
  function wake(el) { $$(".film", el).forEach(function (x) { if (x.film) setTimeout(function () { x.film.go(); }, 30); }); }
  function rest(el) { $$(".film", el).forEach(function (x) { if (x.film) x.film.halt(); }); }

  // ---- how one plays: each step has its part of the film
  var play = $("#play");
  if (play) {
    var panels = $$(".panel", play), tabs = $$("button[data-tab]", play);
    group(tabs, function (i, b) { panels.forEach(function (p) { var on = p.dataset.tab === b.dataset.tab; p.classList.toggle("is-on", on); if (on) wake(p); else rest(p); }); });
    panels.forEach(function (p) { follow($(".film", p), $$(".steps > li", p), S.steps[p.dataset.tab], "--progress", "%"); });
  }
  var life = $("#life");
  if (life) follow($(".film", life), $$(".marks > li", life), S.steps.person);
  function follow(el, steps, times, mark, unit) {
    if (!el || !el.film || !times) return;
    var f = el.film, now = -1;
    steps.forEach(function (s, i) { s.addEventListener("click", function () { var v = f.load(); f.stopped = false; v.currentTime = times[i] + .02; f.go(); }); s.style.cursor = "pointer"; });
    (function frame() {
      requestAnimationFrame(frame);
      if (!f.video || !f.seen || !f.video.duration) return;
      var t = f.video.currentTime, i = 0;
      while (i + 1 < times.length && t >= times[i + 1]) i++;
      if (i !== now) { now = i; steps.forEach(function (s, k) { s.classList.toggle("is-on", k === i); s.classList.toggle("is-done", k < i);  if (mark) s.style.setProperty(mark, k < i ? "100%" : "0%"); }); }
      var end = i + 1 < times.length ? times[i + 1] : f.video.duration;
      if (mark && steps[i]) steps[i].style.setProperty(mark, (100 * clamp((t - times[i]) / (end - times[i]), 0, 1)).toFixed(1) + unit);
    })();
  }

  // ---- what they say
  var other = $("#life .another"), said = $("#life blockquote"), says = S.says, turn = 0;
  if (other && said) other.addEventListener("click", function () { turn = (turn + 1) % says.length; said.textContent = says[turn]; });

  // ---- the four eras, all at the same moment
  var eras = $("#eras");
  if (eras) {
    var box = $(".comparison", eras), stage = $$(".film", box).map(function (e) { return e.film; }), lines = $$(".era-caption p", eras), stops = $$(".tabs button", eras), slide = $(".divider input", eras), at = 0, beside = 1;
    var pickEra = function (n) {
      at = n; beside = (n + 1) % 4;
      stage.forEach(function (f, i) { f.el.classList.toggle("is-on", i === at); f.el.classList.toggle("neighbour", i === beside); f.el.inert = i !== at; if (i !== at && i !== beside) f.halt(); });
      lines.forEach(function (l, i) { l.classList.toggle("is-on", i === n); });
      setTimeout(function () { [stage[at], stage[beside]].forEach(function (f) { f.seen = stage.some(function (o) { return o.seen; }) || f.seen; f.stopped = stage[at].stopped; f.go(); }); }, 40);
    };
    group(stops, pickEra);
    var cut = function () { box.style.setProperty("--split", slide.value + "%"); };
    slide.addEventListener("input", cut);
    $$(".film-toggle", box).forEach(function (b) { b.addEventListener("click", function () { var o = stage[beside]; o.stopped = stage[at].stopped; if (o.stopped) o.halt(); else { o.seen = true; o.go(); } }); });
    setInterval(function () { var a = stage[at].video, b = stage[beside].video; if (a && b && !a.paused && a.duration && Math.abs(a.currentTime - b.currentTime) > .1 && a.currentTime < a.duration - .5) b.currentTime = a.currentTime + .03; }, 1200);
    pickEra(0);
  }

  // ---- the world comes
  var go = $("#go");
  if (go) { var ways = $$(".film", go), choices = $$(".tabs button", go); group(choices, function (i, b) { ways.forEach(function (w) { var on = w.dataset.tab === b.dataset.tab; w.classList.toggle("is-on", on); if (on) wake(w.parentNode); else w.film.halt(); }); }); }

  // ---- the numbers of a city that was really played
  var rule = $("#rule .chart");
  if (rule) (function () {
    var svg = $("svg", rule), L = 90, R = 1170, T = 32, B = 372, D = S.chart, n = D.residents.length, kinds = { residents: ["residents"], money: ["income", "spending"], approval: ["approval"], traffic: ["traffic"], visitors: ["visitors"] };
    var box = $("#rule"), now = $(".now", box), year = $(".year", box), whys = $$(".why p", box), legend = $(".legend", box), hand = $("input", rule), kind = "residents", at = n - 1, high = 1, grown = still ? 1 : 0, format = new Intl.NumberFormat(S.lang), short = new Intl.NumberFormat(S.lang, { notation: "compact" });
    var pct = function (k) { return k === "approval" || k === "traffic"; };
    var say = function (k, v, f) { return pct(k) ? v + "%" : (k === "income" || k === "spending" ? "$" : "") + (f || format).format(v); };
    var X = function (i) { return L + (R - L) * i / (n - 1); }, Y = function (v) { return B - (B - T) * v / high; };
    svg.innerHTML = '<defs><linearGradient id="water" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".32"/><stop offset="1" stop-color="currentColor" stop-opacity=".03"/></linearGradient><clipPath id="grown"><rect x="0" y="0" width="1200" height="420"/></clipPath></defs><path class="grid"/><g class="axis"></g><g clip-path="url(#grown)"><path class="area" fill="url(#water)"/><path class="series"/><path class="series spending"/></g><g class="cursor"><path d="M0 20V372"/><circle r="9"/><circle r="9" class="spending"/></g>';
    var side = $(".axis-y", rule) || rule.appendChild(document.createElement("div")), foot = $(".axis-x", rule) || rule.appendChild(document.createElement("div"));
    side.className = "axis-y"; foot.className = "axis-x"; side.setAttribute("aria-hidden", "true"); foot.setAttribute("aria-hidden", "true");
    hand.max = n - 1;
    var curtain = $("#grown rect", svg), started = 0;
    function draw() {
      var keys = kinds[kind], most = pct(keys[0]) ? 100 : Math.max.apply(0, keys.map(function (k) { return Math.max.apply(0, D[k]); })), unit = Math.pow(10, Math.floor(Math.log10(most / 4))), step = pct(keys[0]) ? 25 : [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10].map(function (m) { return m * unit; }).filter(function (v) { return v * 4 >= most; })[0], i, d = "", a = "", y = [], x = [];
      high = step * 4;
      for (i = 0; i <= 4; i++) { d += "M" + L + " " + Y(i * step) + "H" + R; a += '<text x="74" y="' + (Y(i * step) + 7) + '" text-anchor="end">' + say(keys[0], i * step, short) + "</text>"; y.unshift("<span>" + say(keys[0], i * step, short) + "</span>"); }
      for (i = 0; i <= 6; i++) { var px = L + (R - L) * i / 6; d += "M" + px + " " + T + "V" + B; a += '<text x="' + px + '" y="408" text-anchor="middle">' + i * 3 + "</text>"; x.push("<span>" + i * 3 + "</span>"); }
      $(".grid", svg).setAttribute("d", d); $(".axis", svg).innerHTML = a; side.innerHTML = y.join(""); foot.innerHTML = x.join("");
      var lines = keys.map(function (k) { return "M" + D[k].map(function (v, i) { return X(i).toFixed(1) + " " + Y(v).toFixed(1); }).join("L"); });
      $(".area", svg).setAttribute("d", lines[0] + "V" + B + "H" + L + "Z");
      var s = $$(".series", svg); s[0].setAttribute("d", lines[0]); s[1].setAttribute("d", lines[1] || "");
      rule.dataset.metric = kind; hand.setAttribute("aria-label", S.t["rule." + kind]);
      if (!still) { started = performance.now(); requestAnimationFrame(open); } else point(at);
    }
    function open(t) { var k = clamp((t - started) / 1100, 0, 1); k = 1 - Math.pow(1 - k, 3); curtain.setAttribute("width", L + (R - L + 30) * k); if (!touched) point((n - 1) * k); if (k < 1) requestAnimationFrame(open); }
    var touched = false;
    function point(i) {
      at = clamp(Math.round(i), 0, n - 1);
      var keys = kinds[kind], dots = $$(".cursor circle", svg);
      $(".cursor", svg).setAttribute("transform", "translate(" + X(at) + " 0)");
      keys.forEach(function (k, j) { dots[j].setAttribute("cy", Y(D[k][at])); });
      now.textContent = keys.map(function (k) { return say(k, D[k][at]); }).join(" / ");
      year.textContent = S.t["rule.year"].replace("{0}", Math.floor(at / 12) + 1);
      hand.value = at; hand.setAttribute("aria-valuetext", year.textContent + ", " + now.textContent);
    }
    hand.addEventListener("input", function () { touched = true; point(+hand.value); });
    rule.addEventListener("pointermove", function (e) { if (e.pointerType !== "mouse") return; touched = true; var r = svg.getBoundingClientRect(); point(((e.clientX - r.left) / r.width * 1200 - L) / (R - L) * (n - 1)); });
    group($$(".tabs button", box), function (i, b) { kind = b.dataset.metric; touched = false; whys.forEach(function (w) { w.classList.toggle("is-on", w.dataset.metric === kind); }); legend.hidden = kind !== "money"; draw(); });
    var once = new IntersectionObserver(function (all) { if (all[0].isIntersecting) { once.disconnect(); draw(); } }, { threshold: .3 });
    once.observe(svg);
  })();

  // ---- the buildings
  var services = $("#services");
  if (services) (function () {
    var detail = $(".building", services), cards = $$(".wall button", services), numbers = $$("dd", detail), format = new Intl.NumberFormat(S.lang);
    function look(c) {
      cards.forEach(function (k) { k.classList.toggle("is-on", k === c); k.setAttribute("aria-pressed", k === c); });
      var v = S.cards[c.dataset.card], img = $("img", c);
      $("img", detail).src = img.src; $("h3", detail).textContent = img.alt;
      ["$" + format.format(v[0]), "$" + format.format(v[1]), format.format(v[2])].forEach(function (x, i) { numbers[i].textContent = x; });
    }
    group($$(".tabs button", services), function (i, b) {
      cards.forEach(function (c) { c.hidden = b.dataset.filter !== "all" && c.dataset.group !== b.dataset.filter; });
      look(cards.filter(function (c) { return !c.hidden; })[0]);
      $(".wall", services).scrollTop = 0;
    });
    cards.forEach(function (c) { c.addEventListener("click", function () { look(c); }); });
    look(cards[0]);
  })();

  // ---- the top of the page
  var top = document.getElementById("top"), open = $(".menu-open"), nav = $("#top nav");
  addEventListener("scroll", function () { document.body.classList.toggle("scrolled", scrollY > 40); }, { passive: true });
  document.body.classList.toggle("scrolled", scrollY > 40);
  if (open) open.addEventListener("click", function () { var on = top.classList.toggle("is-open"); open.setAttribute("aria-expanded", on); });
  if (nav) nav.addEventListener("click", function (e) { if (e.target.closest("a")) { top.classList.remove("is-open"); if (open) open.setAttribute("aria-expanded", false); } });
  $$(".lang a").forEach(function (a) { a.addEventListener("click", function () { try { localStorage.setItem("seapolis-lang", a.lang.slice(0, 2)); } catch (e) { } }); });
  document.addEventListener("click", function (e) { $$("details.lang[open]").forEach(function (d) { if (!d.contains(e.target)) d.open = false; }); });
})();
