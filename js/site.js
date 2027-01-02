/* One day: the scroll moves the hours. Films go by themselves while they are seen; some are moved by the scroll or by the hand. */
(function () {
  "use strict";
  var S = window.SITE, root = document.documentElement, body = document.body;
  var $ = function (q, el) { return (el || document).querySelector(q); }, $$ = function (q, el) { return Array.prototype.slice.call((el || document).querySelectorAll(q)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, mix = function (a, b, t) { return a + (b - a) * t; };
  var small = innerWidth * Math.min(devicePixelRatio || 1, 2) < 1100 || (navigator.connection || {}).saveData;
  var moving = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  var tall = function () { return innerHeight >= innerWidth; };
  root.classList.toggle("still", !moving);

  // ---- the films
  function Film(el) {
    var f = el.film = { el: el, name: el.dataset.film, hand: el.classList.contains("scrub"), want: 0, t: 0, video: null, playing: false };
    f.load = function () {
      if (f.video) return f.video;
      var v = f.video = document.createElement("video");
      v.muted = v.defaultMuted = true; v.loop = !f.hand; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true"); v.tabIndex = -1;
      v.preload = "auto"; v.disableRemotePlayback = true;
      v.addEventListener("loadeddata", function () { v.classList.add("ready"); });
      v.src = S.base + "film/" + (S.own.indexOf(f.name) >= 0 ? S.own_dir : "") + f.name + (small ? "-s" : "") + ".mp4";
      el.appendChild(v);
      return v;
    };
    f.go = function () { if (f.playing || f.hand || !moving) return; f.playing = true; var p = f.load().play(); if (p) p.catch(function () { f.playing = false; }); };
    f.halt = function () { if (!f.playing) return; f.playing = false; f.video.pause(); };
    // a browser holds only a few large films at once: the ones left behind are let go, and the picture under them stays
    f.drop = function () { var v = f.video; if (!v) return; v.pause(); f.playing = false; f.video = null; v.remove(); v.removeAttribute("src"); v.load(); };
    // the scroll asks for a moment; the film goes there as fast as it can, and smoothly
    f.seek = function (dt) {
      var v = f.video;
      if (!v || !v.duration) return;
      f.t += (f.want - f.t) * Math.min(1, dt * 11);
      var to = f.t * (v.duration - .06);
      if (!v.seeking && Math.abs(v.currentTime - to) > .016) v.currentTime = to;
    };
    return f;
  }
  $$(".film").forEach(Film);
  var film = function (q, el) { var x = $(q, el); return x && x.film; };

  // ---- the scenes
  var scenes = $$(".scene").map(function (el) { return { el: el, id: el.id, stage: $(".stage", el), hour: +el.dataset.hour, films: $$(".film", el).map(function (x) { return x.film; }), enter: 0, inner: 0, seen: false, pull: 0 }; });
  var by = {}, deep = $("#deep"); scenes.forEach(function (s) { by[s.id] = s; });
  var clock = $(".clock time"), orb = $(".orb"), hour = 0, current = null;
  function measure() {
    var H = innerHeight, y = scrollY;
    scenes.forEach(function (s, i) {
      var top = s.top - y, room = s.high - H - (i < scenes.length - 1 ? H : 0);
      s.enter = i ? clamp(1 - top / H, 0, 1) : 1;
      s.inner = clamp(-top / Math.max(1, room), 0, 1);
      var next = scenes[i + 1];
      s.covered = next ? clamp(1 - (next.top - y) / H, 0, 1) : clamp((y - (s.top + s.high - H)) / H, 0, 1);
      s.seen = s.enter > .001 && s.covered < .97;
      s.near = top < H * 2.2 && s.covered < 1;
      s.far = top > H * 3 || top + s.high < -H * .5;
    });
  }
  function size() { scenes.forEach(function (s) { var r = s.el.getBoundingClientRect(); s.top = r.top + scrollY; s.high = r.height; }); draw(); }
  function tell(h) {
    if (Math.abs(h - hour) < .004) return; hour = h;
    var m = Math.floor(h * 60 + .01) % 1440, k = clamp((h - 5.5) / 16.2, 0, 1), x = 6 + 268 * k;
    clock.textContent = String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
    orb.setAttribute("transform", "translate(" + x + " " + ((1 - k) * (1 - k) * 34 + 2 * k * (1 - k) * -8 + k * k * 34) + ")");
    body.classList.toggle("dark", h > 18.9);
  }
  function draw() {
    measure();
    var now = scenes[0], h = scenes[0].hour;
    scenes.forEach(function (s, i) {
      var el = s.el;
      if (s.enter > .55) now = s;
      if (i && s.enter > 0) h = mix(scenes[i - 1].hour, s.hour, s.enter);
      var wash = s.enter > 0 && s.enter < 1;
      if (wash !== s.wash) { el.classList.toggle("washing", wash); s.wash = wash; }
      if (wash) { var e = Math.min(1, (1 - s.enter) * 3.2); s.stage.style.setProperty("--edge", (e * 34).toFixed(1) + "%"); el.style.setProperty("--foam", (Math.min(1, s.enter * 5) * Math.min(1, (1 - s.enter) * 3)).toFixed(3)); }
      var inside = s.enter > .62 && s.covered < .55;
      if (inside !== s.inside) { s.inside = inside; s.stage.classList.toggle("is-in", inside); }
      if (s.far && s.warm) { s.warm = false; s.films.forEach(function (f) { f.drop(); }); }
      if (s.near && !s.warm) { s.warm = true; s.films.forEach(function (f) { if (!f.el.closest(".opening") || f.el.offsetParent) if (f.el.classList.contains("is-on") || f.el.classList.contains("era") || !f.hand && !f.el.classList.contains("one")) f.load(); }); }
    });
    tell(h);
    body.classList.toggle("deep", deep.getBoundingClientRect().top < innerHeight * .3);
    body.classList.toggle("under", by.dawn.covered > .3 || by.dawn.inner > .75);
    if (now !== current) { current = now; hearing(); }
  }
  var asked = false;
  addEventListener("scroll", function () { if (!asked) { asked = true; requestAnimationFrame(function () { asked = false; draw(); }); } }, { passive: true });
  addEventListener("resize", size);

  // ---- what each scene does while it is seen
  var last = 0, acts = {};
  function frame(t) {
    requestAnimationFrame(frame);
    var dt = Math.min(.05, (t - last) / 1000); last = t;
    if (document.hidden) return;
    scenes.forEach(function (s) {
      s.films.forEach(function (f) {
        var on = s.seen && !f.hand && (f.wanted ? f.wanted() : true);
        if (on) f.go(); else f.halt();
      });
      if (s.seen && acts[s.id]) acts[s.id](s, dt);
    });
  }

  // a drag to the sides, that leaves the scroll alone
  function drag(el, move, done, begin) {
    var x0, y0, id = null, on = false;
    el.addEventListener("pointerdown", function (e) { if (e.button || e.target.closest(".picks,.bubble,.opened button")) return; x0 = e.clientX; y0 = e.clientY; id = e.pointerId; on = false; });
    addEventListener("pointermove", function (e) {
      if (e.pointerId !== id) return;
      if (e.pointerType === "mouse" && !e.buttons) { id = null; if (on && done) done(0); return; }
      var dx = e.clientX - x0;
      if (!on) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - y0) * 1.2) return; on = true; el.classList.add("held"); if (begin) begin(); }
      move(dx / el.clientWidth, e);
    });
    var stop = function (e) { if (e.pointerId !== id) return; id = null; if (on) { el.classList.remove("held"); if (done) done((e.clientX - x0) / el.clientWidth); addEventListener("click", eat, true); setTimeout(function () { removeEventListener("click", eat, true); }, 60); } };
    function eat(e) { e.stopPropagation(); e.preventDefault(); }
    addEventListener("pointerup", stop); addEventListener("pointercancel", stop);
  }
  function choose(box, pick) { var all = $$("button", box); all.forEach(function (b, i) { b.addEventListener("click", function () { set(i); pick(i, b); }); }); function set(i) { all.forEach(function (b, k) { b.setAttribute("aria-pressed", k === i); }); } return set; }

  // the cover: the full beach, that opens on the morning when the day begins
  var cover = $(".cover"), hail = $("#dawn .words");
  film(".cover .film").wanted = function () { return by.dawn.inner < .86; };
  film("#dawn .stage > .film").wanted = function () { return by.dawn.inner > .2; };
  acts.dawn = function (s) {
    var q = s.inner, out = clamp((q - .25) / .6, 0, 1);
    cover.style.opacity = 1 - out; cover.style.visibility = out >= 1 ? "hidden" : "";
    cover.style.transform = moving ? "scale(" + (1 + q * .22) + ")" : "";
    hail.style.opacity = 1 - clamp((q - .1) / .4, 0, 1); hail.style.transform = "translateY(" + -q * 90 + "px)";
  };

  // the street: a mark over each person, and their card
  (function () {
    var box = $("#life"), stage = $(".stage", box), f = film(".film", box), marks = $(".marks", box), bubble = $(".bubble", box), folk = S.people || [], who = null, zoom = 1, cx = 0, cy = 0, side = .5;
    folk.forEach(function (p, i) {
      var b = p.el = document.createElement("button"); b.setAttribute("aria-label", p.name);
      b.addEventListener("click", function (e) { e.stopPropagation(); meet(p); }); marks.appendChild(b);
    });
    function meet(p) {
      if (who) who.el.classList.remove("chosen");
      if (p) p.last = null;
      who = p; stage.classList.toggle("asking", !!p); stage.classList.toggle("busy", !!p); bubble.hidden = !p;
      if (f.video) { f.video.playbackRate = p ? .4 : 1; if (!p && f.playing && f.video.paused) f.video.play().catch(function () { }); }
      if (!p) return;
      p.el.classList.add("chosen");
      $("strong", bubble).textContent = p.name + ", " + p.age; $("span", bubble).textContent = p.told || ""; $("span", bubble).hidden = !p.told; $("q", bubble).textContent = p.says;
    }
    $(".shut", bubble).addEventListener("click", function (e) { e.stopPropagation(); meet(null); });
    stage.addEventListener("click", function (e) { if (who) { if (!e.target.closest(".bubble")) meet(null); return; }
      // touched somebody without a mark
      var r = stage.getBoundingClientRect(), v = f.video, best = null, near = 90; if (!v || !v.videoWidth) return;
      folk.forEach(function (p) { var q = at(p, v.currentTime * 30); if (!q || !p.spot) return; var d = Math.hypot(e.clientX - r.left - p.spot[0], (e.clientY - r.top - p.spot[1] - 50) * .6); if (d < near) { near = d; best = p; } });
      if (best) meet(best); });
    addEventListener("keydown", function (e) { if (e.key === "Escape" && who) { var b = who.el; meet(null); b.focus(); } });
    // where they are in this picture of the film
    function at(p, n) {
      var a = p.at, i = 0, j = a.length - 1;
      if (n < a[0][0] - 1 || n > a[j][0] + 1) return null;
      while (j - i > 1) { var m = (i + j) >> 1; if (a[m][0] <= n) i = m; else j = m; }
      if (a[j][0] - a[i][0] > 48) return null;
      var k = clamp((n - a[i][0]) / Math.max(1, a[j][0] - a[i][0]), 0, 1);
      return [mix(a[i][1], a[j][1], k), mix(a[i][2], a[j][2], k), a[i][3]];
    }
    acts.life = function (s, dt) {
      if (who && (s.covered > .2 || s.enter < .8)) meet(null);
      var v = f.video; if (!v || !v.videoWidth) return;
      var n = v.currentTime * 30, W = stage.clientWidth, H = stage.clientHeight, k = Math.max(W / v.videoWidth, H / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k, home = tall() ? .6 : .5, ox, oy = (H - h) / 2;
      // the film waits before the chosen one goes out of sight
      var target = who && (at(who, n) || who.last);
      if (who) { who.last = target; if (!v.paused && !at(who, n + 2)) v.pause(); if (!target) meet(null); }
      side += ((target && w > W + 2 ? clamp((target[0] * w - W / 2) / (w - W), 0, 1) : home) - side) * Math.min(1, dt * 5);
      ox = (W - w) * side; f.el.style.setProperty("--fx", (side * 100).toFixed(2) + "%");
      zoom += ((target ? 1.55 : 1) - zoom) * Math.min(1, dt * 5);
      if (target) { cx += (ox + target[0] * w - cx) * Math.min(1, dt * 6); cy += (oy + target[1] * h + 40 - cy) * Math.min(1, dt * 6); }
      else { cx = cx || W / 2; cy = cy || H / 2; }
      f.el.style.transformOrigin = cx + "px " + cy + "px"; f.el.style.transform = zoom > 1.002 ? "scale(" + zoom + ")" : "";
      var shown = 0, taken = [];
      folk.forEach(function (p) {
        var q = at(p, n), on = false;
        if (q) {
          var x = cx + (ox + q[0] * w - cx) * zoom, y = cy + (oy + q[1] * h - cy) * zoom;
          p.spot = [x, y];
          on = p === who || (shown < (tall() ? 4 : 7) && x > 30 && x < W - 30 && y > H * .2 && y < H - 60 && taken.every(function (o) { return Math.abs(o - x) > 46; }));
          if (on) { shown++; taken.push(x); p.el.style.transform = "translate(" + x.toFixed(1) + "px," + (y - 22).toFixed(1) + "px)"; }
          if (p === who) {
            var bw = bubble.offsetWidth, bh = bubble.offsetHeight, up = tall(), bx, byy;
            if (up) { bx = clamp(x - bw * .45, 16, W - bw - 16); byy = Math.max(90, y - bh - 60); bubble.style.setProperty("--tail", clamp(x - bx - 10, 20, bw - 60) + "px"); }
            else { var right = x + 112 + bw < W - 20; bx = right ? x + 112 : x - bw - 112; byy = clamp(y - 51, 90, H - bh - 30); bubble.classList.toggle("left", !right); }
            bubble.classList.toggle("above", up);
            bubble.style.translate = bx.toFixed(1) + "px " + byy.toFixed(1) + "px";
          }
        }
        if (on !== p.on) { p.on = on; p.el.classList.toggle("here", on); p.el.tabIndex = on ? 0 : -1; }
      });
    };
  })();

  // how one plays: the scroll, or a hand to the sides, moves the film
  function moved(id, get) {
    var s = by[id];
    drag(s.stage, function (d) { s.pull = clamp(s.held + d * 1.1, -1, 1); }, null, function () { s.held = s.pull; });
    return function (s, dt) {
      var q = clamp((s.enter - .8) * .3 + s.inner * 1.02, 0, 1), f = get();
      if (s.was !== undefined && Math.abs(s.was - s.inner) > .002) s.pull *= 1 - Math.min(1, dt * 1.5);
      s.was = s.inner;
      f.want = clamp(q + s.pull, 0, 1); f.seek(dt); return f;
    };
  }
  ["play", "link"].forEach(function (id) {
    var box = $("#" + id), one = film(".is-on", box), step = $(".step", box), title = $("h2", box), told, move = moved(id, function () { return one; });
    choose($(".picks", box), function (i, b) {
      var next = film('[data-film="' + b.dataset[id] + '"]', box); if (next === one) return;
      one.el.classList.remove("is-on"); one = next; one.load(); one.t = 0; one.el.classList.add("is-on"); by[id].auto = 1; by[id].pull = -by[id].inner;
      title.textContent = S.t[id + "." + one.name + ".title"]; told = null;
    });
    drag(by[id].stage, function () { by[id].auto = 0; });
    acts[id] = function (s, dt) {
      // just chosen: it shows itself once
      if (s.auto && moving && one.video && one.video.duration) { s.pull = Math.min(1, s.pull + dt / one.video.duration * 1.15); if (s.pull + s.inner >= 1) s.auto = 0; }
      move(s, dt);
      var at = S.steps[one.name], n = 0, now = one.t * ((one.video && one.video.duration) || 1);
      while (at && n + 1 < at.length && now >= at[n + 1]) n++;
      var says = at ? S.t[id + "." + one.name + "." + (n + 1)] : S.t["alone.text"];
      if (says !== told) { told = says; step.textContent = says; }
    };
    addEventListener("scroll", function () { by[id].auto = 0; }, { passive: true });
  });
  (function () {
    var f = film("#tower .film"), move = moved("tower", function () { return f; }), count = $(".count"), n = -1, T = S.tower;
    acts.tower = function (s, dt) {
      move(s, dt);
      var k = clamp(f.t / T.ready, 0, 1), now = Math.floor(mix(T.from, T.floors, k) + .02);
      count.style.setProperty("--t", k);
      if (now !== n) { n = now; count.firstChild ? count.firstChild.nodeValue = S.t["tower.floors"].replace("{0}", n) : count.append(S.t["tower.floors"].replace("{0}", n)); }
    };
    $("#tower .stage").addEventListener("click", function (e) { by.tower.pull = clamp(by.tower.pull + (e.clientX > innerWidth / 2 ? 1 : -1) * T.ready / (T.floors - T.from), -1, 1); });
  })();

  // stop and look
  (function () {
    var box = $("#wall"), stage = $(".stage", box), all = $$(".opening", box), over = $(".opened", box), n = -1;
    all.forEach(function (o, i) {
      o.querySelector(".film").film.wanted = function () { return i === n || (n < 0 && i < 3); };
      o.addEventListener("click", function () { if (n < 0) open(i); });
    });
    function open(i) {
      n = i; stage.classList.toggle("looking", i >= 0); over.hidden = i < 0;
      all.forEach(function (o, k) { o.classList.toggle("full", k === i); });
      if (i >= 0) { $("p", over).textContent = all[i].getAttribute("aria-label"); all[i].querySelector(".film").film.load(); var after = all[(i + 1) % all.length]; after.querySelector(".film").film.load(); }
    }
    var turn = function (d) { open((n + d + all.length) % all.length); };
    $(".on", over).addEventListener("click", function () { turn(1); }); $(".back", over).addEventListener("click", function () { turn(-1); }); $(".shut", over).addEventListener("click", function () { open(-1); });
    drag(stage, function () { }, function (d) { if (n >= 0 && Math.abs(d) > .06) turn(d < 0 ? 1 : -1); });
    addEventListener("keydown", function (e) { if (n < 0) return; if (e.key === "ArrowRight") turn(1); if (e.key === "ArrowLeft") turn(-1); if (e.key === "Escape") open(-1); });
    acts.wall = function (s) { if (n >= 0 && (s.covered > .35 || s.enter < .7)) open(-1); };
  })();

  // four ages: the hand, or the scroll, sweeps from one to the next
  (function () {
    var box = $("#eras"), s0 = by.eras, all = $$(".era", box), stage = $(".stage", box), step = $(".step", box), at = 0, want = null, n = -1, set = choose($(".picks", box), function (i) { want = i; });
    all.forEach(function (e, i) { e.film.wanted = function () { return Math.abs(i - at) < 1.05; }; });
    drag(stage, function (d) { want = clamp(s0.held - d * 1.2, 0, 3); }, function () { want = Math.round(want); }, function () { s0.held = at; });
    var last = scrollY;
    acts.eras = function (s, dt) {
      if (Math.abs(scrollY - last) > innerHeight * .06) { want = null; last = scrollY; }
      var q = clamp(s.inner * 3.5 - .25, 0, 3), hold = Math.floor(q) + (function (f) { return f * f * f * (f * (6 * f - 15) + 10); })(q % 1);
      at += ((want === null ? hold : want) - at) * Math.min(1, dt * 6);
      var k = Math.min(2, Math.floor(at + .0005)), part = at - k;
      all.forEach(function (e, i) { var from = i <= k ? 0 : i === k + 1 ? 100 - part * 100 : 100; e.style.setProperty("--from", from.toFixed(2) + "%"); e.style.visibility = i < k || from >= 100 ? "hidden" : ""; });
      stage.style.setProperty("--at", (100 - part * 100).toFixed(2) + "%"); stage.style.setProperty("--seen", part > .004 && part < .996 ? 1 : 0);
      // the four go together
      var a = all[k].film.video, b = all[k + 1].film.video;
      if (a && b && a.duration && b.readyState > 1 && !b.seeking && Math.abs(a.currentTime - b.currentTime) > .12) b.currentTime = a.currentTime;
      var now = Math.round(at); if (now !== n) { n = now; set(n); step.textContent = S.t["era." + n + ".what"]; }
    };
  })();

  // the mayor's desk: a line that answers to the finger
  (function () {
    var box = $("#rule .chart"), svg = $("svg", box), hand = $("input", box), out = $("output", box), D = S.chart, kind = "residents", key = { money: "income" }, W, H, shown = [], goal = [], at, whole = new Intl.NumberFormat(S.lang), mine = false, open = 0;
    var row = function () { return D[key[kind] || kind]; }, n = D.residents.length; at = n - 1; hand.max = n - 1; hand.value = at;
    function shape() { var r = row(), most = Math.max.apply(0, r), pct = kind === "traffic" || kind === "approval"; goal = r.map(function (_, i) { var a = 0, c = 0; for (var k = -2; k <= 2; k++) if (r[i + k] !== undefined) { a += r[i + k]; c++; } return a / c / (pct ? 105 : most * 1.06); }); }
    var X = function (i) { return W * (.02 + .9 * i / (n - 1)); }, Y = function (v) { return H * (1 - v * .86); };
    choose($("#rule .picks"), function (i, b) { kind = b.dataset.metric; hand.setAttribute("aria-label", b.textContent); shape(); });
    function put(x) { mine = true; var r = box.getBoundingClientRect(); at = clamp((x - r.left - W * .02) / (W * .9) * (n - 1), 0, n - 1); hand.value = Math.round(at); }
    box.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" || e.buttons) put(e.clientX); }); box.addEventListener("pointerdown", function (e) { put(e.clientX); });
    hand.addEventListener("input", function () { mine = true; at = +hand.value; });
    shape(); shown = goal.map(function () { return 0; });
    acts.rule = function (s, dt) {
      W = box.clientWidth; H = box.clientHeight;
      if (!mine) at = (n - 1) * clamp(.15 + s.inner * 1.05, 0, 1);
      open = Math.min(1, open + (s.enter > .6 ? dt / 1.4 : 0));
      shown = shown.map(function (v, i) { return v + (goal[i] - v) * Math.min(1, dt * 7); });
      var d = shown.map(function (v, i) { return X(i).toFixed(1) + " " + Y(v * Math.min(1, open * 1.2)).toFixed(1); }).join("L"), i = Math.round(at), x = X(i), y = Y(shown[i] * Math.min(1, open * 1.2)), v = row()[i];
      $(".curve", svg).setAttribute("d", "M" + d); $(".area", svg).setAttribute("d", "M0 " + (H + 90) + "L0 " + d.split("L")[0].split(" ")[1] + "L" + d + "H" + W + "V" + (H + 90) + "Z");
      $$("circle", svg).forEach(function (c) { c.setAttribute("cx", x); c.setAttribute("cy", y); }); var l = $("line", svg); l.setAttribute("x1", x); l.setAttribute("x2", x); l.setAttribute("y1", y); l.setAttribute("y2", H + 40);
      var says = kind === "money" ? "$" + whole.format(v) : kind === "traffic" || kind === "approval" ? v + "%" : whole.format(v);
      out.innerHTML = says + "<small>" + S.t["rule.year"].replace("{0}", Math.floor(i / 12) + 1) + "</small>";
      out.style.transform = "translate(" + clamp(x - out.offsetWidth / 2, 12, W - out.offsetWidth - 12).toFixed(1) + "px," + (y - out.offsetHeight - 22).toFixed(1) + "px)";
      hand.setAttribute("aria-valuetext", out.textContent);
    };
  })();

  // where a city is born, and who comes from far: one film at a time, with the scroll, the names or the hand
  ["lands", "raw", "go", "fame"].forEach(function (id) {
    var box = $("#" + id), all = $$(".one", box).map(function (e) { return e.film; }), n = 0, held = 0, rest, set = choose($(".picks", box), function (i) { pick(i); held = 1e9; });
    function pick(i) { n = i; all.forEach(function (f, k) { f.el.classList.toggle("is-on", k === i); }); set(i); all[(i + 1) % all.length].load(); clearTimeout(rest);
      rest = setTimeout(function () { all.forEach(function (f, k) { if (k !== n && k !== (n + 1) % all.length) f.drop(); }); }, 1200); }
    all.forEach(function (f, i) { f.wanted = function () { return i === n; }; });
    acts[id] = function (s, dt) { held -= dt; if (held > 0 || !moving) return; var i = Math.min(all.length - 1, Math.floor(s.inner * all.length)); if (i !== n) pick(i); };
    drag(by[id].stage, function () { }, function (d) { if (Math.abs(d) > .06) { pick((n + (d < 0 ? 1 : all.length - 1)) % all.length); held = 1e9; } });
  });

  // the shelf of buildings goes with the hand
  (function () {
    var el = $(".shelf"); if (!el) return; var x0, s0, on = false, speed = 0, was;
    el.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") return; on = true; x0 = was = e.clientX; s0 = el.scrollLeft; speed = 0; el.style.cursor = "grabbing"; });
    addEventListener("pointermove", function (e) { if (!on) return; el.scrollLeft = s0 - (e.clientX - x0); speed = was - e.clientX; was = e.clientX; });
    addEventListener("pointerup", function () { if (!on) return; on = false; el.style.cursor = ""; (function roll() { if (on || Math.abs(speed) < .4) return; el.scrollLeft += speed; speed *= .94; requestAnimationFrame(roll); })(); });
  })();
  document.addEventListener("dragstart", function (e) { e.preventDefault(); });

  // ---- sound: each hour has its own
  var ears = $(".ears"), note = $("#note"), loud = false, songs = {};
  var heard = { dawn: "sea", lands: "birds", life: "street", play: "birds", raw: "works", tower: "works", wall: "sea", link: "street", eras: "street", rule: "fire", go: "evening", fame: "evening", night: "party" };
  function hearing() {
    var want = loud && current ? heard[current.id] : null;
    if (want && !songs[want]) { var a = songs[want] = new Audio(S.base + "sound/" + want + ".m4a"); a.loop = true; a.volume = 0; }
    Object.keys(songs).forEach(function (k) {
      var a = songs[k]; clearInterval(a.fade);
      if (k === want && a.paused) { var p = a.play(); if (p) p.catch(function () { }); }
      a.fade = setInterval(function () { var to = k === want ? .7 : 0, v = a.volume + (to - a.volume) * .12; if (Math.abs(to - v) < .02) { v = to; clearInterval(a.fade); if (!to) a.pause(); } a.volume = v; }, 40);
    });
  }
  function fold(on) { note.hidden = !on; ears.setAttribute("aria-expanded", on); }
  ears.addEventListener("click", function (e) { e.stopPropagation(); fold(note.hidden); });
  document.addEventListener("click", function (e) { if (!note.hidden && !note.contains(e.target)) fold(false); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && !note.hidden) { fold(false); ears.focus(); } });
  $$("[data-set]", note).forEach(function (b) {
    var say = function (on) { b.setAttribute("aria-pressed", on); var x = $("b", b); x.textContent = on ? x.dataset.on : x.dataset.off; };
    if (b.dataset.set === "motion") say(moving);
    b.addEventListener("click", function () {
      if (b.dataset.set === "sound") { loud = !loud; say(loud); body.classList.toggle("sounding", loud); hearing(); }
      else { moving = !moving; say(moving); root.classList.toggle("still", !moving); if (!moving) scenes.forEach(function (s) { s.films.forEach(function (f) { f.halt(); }); }); }
    });
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden) { scenes.forEach(function (s) { s.films.forEach(function (f) { f.halt(); }); }); Object.keys(songs).forEach(function (k) { songs[k].pause(); }); } else hearing(); });
  $$("#note nav a").forEach(function (a) { a.addEventListener("click", function () { try { localStorage.setItem("seapolis-lang", a.lang.slice(0, 2)); } catch (e) { } }); });

  by.dawn.stage.classList.add("is-in");
  size(); requestAnimationFrame(frame); addEventListener("load", size);
  if (document.fonts) document.fonts.ready.then(size);
})();
