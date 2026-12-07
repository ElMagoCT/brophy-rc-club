/* Home page motion (2026-12-07, v3: the club poster, animated; Micah: "the assets from the poster
   animated, not your model of the car ... rc club is for everything, people just have to bring their own
   stuff"). anime.js v4 does the tweens (intro timeline, staggers, springs); the scroll engine below flies
   each poster piece through the pinned "bring your own" section and scrubs the rest.
   Everything here is extra: with no anime.js, or motion off, the page is a plain stacked page.
   Scroll + pointer effects use the CSS `translate` / `rotate` / `scale` properties so they never
   fight anime's `transform`. */
(function () {
  var A = window.anime;
  /* Motion follows the device's "reduce motion" setting unless the visitor picks, with the footer
     switch (kept in localStorage rc.motion) or ?motion=1 / ?motion=0. */
  var q = /[?&]motion=([01])/.exec(location.search), pick = null;
  try { if (q) localStorage.setItem('rc.motion', q[1]); pick = localStorage.getItem('rc.motion'); } catch (e) {}
  var on = pick ? pick === '1' : !matchMedia('(prefers-reduced-motion: reduce)').matches;
  var foot = document.querySelector('footer');
  if (foot && A) {
    var sw = document.createElement('button');
    sw.type = 'button'; sw.className = 'mlink'; sw.textContent = 'Motion: ' + (on ? 'on' : 'off');
    sw.onclick = function () { try { localStorage.setItem('rc.motion', on ? '0' : '1'); } catch (e) {} location.replace(location.pathname); };
    foot.appendChild(sw);
  }
  if (!A || !A.animate || !on) return;
  var animate = A.animate, stagger = A.stagger, timeline = A.createTimeline, spring = A.createSpring;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  root.classList.add('motion');
  var SPRING = spring ? spring({ stiffness: 120, damping: 11 }) : 'outBack';
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
  var hov = matchMedia('(hover:hover)').matches;

  /* ---- split a heading into words > letters (keeps its inner spans) ---- */
  function split(el) {
    var out = [];
    (function walk(node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 1) return walk(n);
        if (n.nodeType !== 3 || !n.nodeValue.trim()) return;
        var frag = document.createDocumentFragment();
        n.nodeValue.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(' ')); return; }
          var wd = document.createElement('span'); wd.className = 'wd';
          w.split('').forEach(function (c) { var ch = document.createElement('span'); ch.className = 'ch'; ch.textContent = c; wd.appendChild(ch); out.push(ch); });
          frag.appendChild(wd);
        });
        node.replaceChild(frag, n);
      });
    })(el);
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    return out;
  }

  /* ---- furniture: curtain, scroll bar, ticker ---- */
  function mkCurtain(cls) {
    var c = document.createElement('div'); c.id = 'curtain'; if (cls) c.className = cls;
    c.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#gear" fill="#fff"/></svg>';
    document.body.appendChild(c); return c;
  }
  var curtain = mkCurtain();
  var bar = document.createElement('div'); bar.id = 'scrollbar'; document.body.appendChild(bar);
  var tk = $('.ticker .tk');
  if (tk) tk.innerHTML = new Array(5).join(tk.innerHTML);

  /* ---- hero intro: the logo springs in and the poster's aircraft fly in around it ---- */
  var hero = $('.h-hero'), logo = $('.h-logo'), copy = $('.h-copy'), chars = $('.h-copy h1') ? split($('.h-copy h1')) : [];
  var tl = timeline({ defaults: { ease: 'outExpo' } });
  tl.add('#curtain svg', { rotate: [0, 260], scale: [1, 0.15], duration: 640, ease: 'inOutQuad' }, 0)
    .add('#curtain', { translateY: [0, '-102%'], duration: 780, ease: 'inOutExpo' }, 400)
    .add(logo, { opacity: [0, 1], scale: [0.5, 1], rotate: [-18, 0], duration: 1400, ease: SPRING }, 700)
    .add('.h-hero .dots', { opacity: [0, function (el) { return el.classList.contains('d1') ? 0.85 : 0.7; }], scale: [0.4, 1], duration: 900, delay: stagger(140) }, 760)
    .add('.h-copy .kicker', { opacity: [0, 1], translateX: [-28, 0], duration: 700 }, 980)
    .add(chars, { translateY: ['115%', '0%'], rotate: [9, 0], duration: 860, delay: stagger(22) }, 1040)
    .add('.h-copy > p, .h-copy .acts .btn', { opacity: [0, 1], translateY: [22, 0], duration: 760, delay: stagger(90) }, 1480)
    .add('.h-scroll', { opacity: [0, 1], duration: 600 }, 2100);
  setTimeout(function () { if (curtain.parentNode) curtain.remove(); }, 1400);
  /* ---- hero flights: the poster's aircraft take turns, each travelling the way it points ----
     Positions are fractions of the hero's width / height. One cycle is CYCLE seconds, then it repeats.
       jet    side view, nose right: rolls along the bottom, rotates and climbs out to the right
       plane  top view, nose up-left (HEAD_PLANE): flies in, pulls one loop, leaves up-left
       heli   side view, nose right: flies in nose-down, levels out and hovers, then leaves to the right
       drone  no "front": drops in, slides sideways leaning into it, climbs away */
  var sky = $('.h-sky'), F = { jet: $('.f-jet'), plane: $('.f-plane'), heli: $('.f-heli'), drone: $('.f-drone') };
  var HEAD_PLANE = -122, CYCLE = 25, T0 = performance.now() + 2600;
  var sm = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var FL = {
    jet: { at: 0, dur: 5.4, pos: function (u) {
      var x = -0.34 + 1.75 * u * u, lift = Math.max(0, u - 0.52) / 0.48;
      return [x, 0.84 - 0.95 * Math.pow(lift, 1.7)];
    }, rot: function (ang, u) { return clamp(ang, -26, 0) * sm((u - 0.44) / 0.2); } },
    plane: { at: 4.6, dur: 7.2, pos: function (u, W, H) {
      var cx = 0.60, cy = 0.44, R = 0.22 * H / W;           /* loop radius, in width fractions */
      if (u < 0.28) { var a = u / 0.28; return [1.18 - (1.18 - cx) * a, cy + 0.22]; }
      if (u < 0.74) { var th = (90 + 360 * sm((u - 0.28) / 0.46) ) * Math.PI / 180; return [cx + R * Math.cos(th), cy + 0.22 * Math.sin(th)]; }
      var b = (u - 0.74) / 0.26; return [cx - (cx + 0.2) * b, cy + 0.22 - 0.75 * b * b];
    }, rot: function (ang) { return ang - HEAD_PLANE; } },
    heli: { at: 10.6, dur: 7.4, pos: function (u) {
      if (u < 0.36) { var a = 1 - Math.pow(1 - u / 0.36, 2.4); return [-0.22 + 0.56 * a, 0.34 - 0.2 * a]; }
      if (u < 0.6) return [0.34 + 0.012 * (u - 0.36) / 0.24, 0.14];
      var b = Math.pow((u - 0.6) / 0.4, 2.2); return [0.352 + 0.95 * b, 0.14 - 0.12 * b];
    }, rot: function (ang, u, sp) { return -9 + clamp(sp * 26, 0, 17); } },
    drone: { at: 16.8, dur: 7.4, pos: function (u) {
      if (u < 0.3) { var a = 1 - Math.pow(1 - u / 0.3, 2.2); return [0.10, -0.3 + 0.5 * a]; }
      if (u < 0.68) { var m = sm((u - 0.3) / 0.38); return [0.10 + 0.16 * m, 0.20 + 0.07 * m]; }
      var b = Math.pow((u - 0.68) / 0.32, 2); return [0.26 - 0.2 * b, 0.27 - 0.7 * b];
    }, rot: function (ang, u, sp, vx) { return clamp(vx * 70, -12, 12); } }
  };
  window.__rcFlightAt = function (sec) { T0 = performance.now() - sec * 1000; flights(performance.now()); };   /* for testing a moment of the cycle */
  function flights(now) {
    if (!sky) return;
    var W = sky.offsetWidth, H = sky.offsetHeight, t = (now - T0) / 1000;
    if (t < 0) return;
    t = t % CYCLE;
    for (var k in FL) {
      var f = FL[k], el = F[k]; if (!el) continue;
      var u = (t - f.at) / f.dur;
      if (u < 0 || u > 1) { if (el.style.opacity !== '0') el.style.opacity = 0; continue; }
      var a = f.pos(u, W, H), b = f.pos(Math.min(1, u + 0.004), W, H);
      var dx = (b[0] - a[0]) * W, dy = (b[1] - a[1]) * H, sp = Math.sqrt(dx * dx + dy * dy) / (0.004 * f.dur) / W;
      var ang = Math.atan2(dy, dx) * 180 / Math.PI;
      if (dx === 0 && dy === 0) ang = el._ang || 0; else el._ang = ang;
      var r = f.rot(ang, u, sp, dx / (0.004 * f.dur) / W);
      el.style.opacity = 1;
      el.style.transform = 'translate(' + (a[0] * W).toFixed(1) + 'px,' + (a[1] * H).toFixed(1) + 'px) translate(-50%,-50%) rotate(' + r.toFixed(2) + 'deg)';
    }
  }

  /* ---- pointer: the hero drifts with the mouse ---- */
  var px = 0, py = 0, tx = 0, ty = 0;
  var drift = [[logo, 14], [$('.h-hero .dots.d1'), -22], [$('.h-hero .dots.d2'), 26]].filter(function (p) { return p[0]; });
  if (hero && hov) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5;
    });
    hero.addEventListener('pointerleave', function () { tx = ty = 0; });
  }

  /* ---- magnetic buttons, tilting cards ---- */
  if (hov) {
    $$('.h-copy .btn, .stamp').forEach(function (b) {
      b.classList.add('magnet');
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.translate = ((e.clientX - r.left - r.width / 2) * 0.28).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * 0.34).toFixed(1) + 'px';
      });
      b.addEventListener('pointerleave', function () { b.style.translate = ''; });
    });
    $$('.rung').forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = 'perspective(900px) rotateY(' + (x * 7).toFixed(2) + 'deg) rotateX(' + (-y * 7).toFixed(2) + 'deg) translateY(-4px)';
      });
      c.addEventListener('pointerleave', function () { c.style.transform = ''; });
    });
  }

  /* ---- "bring your own": scroll flies each poster piece in, lets it hover, and flies it out ----
     per piece: [x vw, y vh, rotate deg, scale] coming in, holding, and leaving */
  var kinds = $('#kinds'), arts = $$('.h-art'), steps = $$('.h-step'), kindN = $('#kindN'), kindBar = $('#kindBar'), NS = steps.length;
  var PATH = [                             /* head = which way the art points (deg, 0 = right); set = it turns to follow its path */
    { a: [82, 78, 0, 0.7], b: [22, -8, 0, 1], c: [-72, -88, 0, 0.8], head: -122 },      /* plane: flies up-left, the way it points */
    { a: [14, -95, 0, 0.8], b: [22, -12, 0, 1], c: [-85, -34, -10, 0.9] },              /* drone: drops in, slides away */
    { a: [-95, -4, 8, 0.9], b: [20, -12, -8, 1], c: [100, -40, 9, 0.9] },               /* heli: nose right, flies through left to right */
    { a: [-125, 16, 0, 1], b: [14, -8, -4, 1], c: [130, -56, -20, 1.06] },              /* jet: nose right, climbs out */
    { a: [-70, 60, 10, 0.9], b: [14, -6, 0, 1], c: [14, -6, 0, 1] }                     /* jeep: crawls up from the left and stays */
  ];
  var mix = function (p, q, t) { return p + (q - p) * t; }, io2 = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  function kindsAt(p, now) {                 /* p: 0..1 through the section */
    var f = clamp(p, 0, 0.9999) * NS, i = Math.floor(f), u = f - i;
    if (kindBar) kindBar.style.scale = clamp(p, 0, 1).toFixed(4) + ' 1';
    if (kindN) kindN.textContent = ('0' + (i + 1)).slice(-2);
    for (var k = 0; k < NS; k++) {
      var art = arts[k], st = steps[k];
      if (k !== i) { art.style.opacity = 0; st.style.opacity = 0; st.style.pointerEvents = 'none'; continue; }
      var P = PATH[k], last = k === NS - 1;
      var tin = io2(clamp(u / 0.34, 0, 1)), tout = last ? 0 : io2(clamp((u - 0.7) / 0.3, 0, 1));
      var from = tout > 0 ? P.b : P.a, to = tout > 0 ? P.c : P.b, t = tout > 0 ? tout : tin;
      var x = mix(from[0], to[0], t), y = mix(from[1], to[1], t), r = mix(from[2], to[2], t), sc = mix(from[3], to[3], t);
      if (P.head !== undefined) r = Math.atan2((to[1] - from[1]) * innerHeight, (to[0] - from[0]) * innerWidth) * 180 / Math.PI - P.head;
      art.style.opacity = clamp(Math.min(u / 0.08, last ? 1 : (1 - u) / 0.06), 0, 1).toFixed(3);
      art.style.transform = 'translate(-50%,-50%) translate(' + x.toFixed(2) + 'vw,' + y.toFixed(2) + 'vh) rotate(' + r.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
      var a = k === 0 && p <= 0 ? 1 : ease(clamp((u - 0.06) / 0.2, 0, 1)), b = last ? 0 : clamp((u - 0.84) / 0.16, 0, 1), o = a * (1 - b);
      st.style.opacity = o.toFixed(3);
      st.style.transform = 'translateY(' + ((1 - a) * 60 - b * 60).toFixed(1) + 'px)';
      st.style.pointerEvents = o > 0.5 ? 'auto' : 'none';
    }
  }

  /* ---- scroll engine ---- */
  function rest(el) { var y = 0, n = el; while (n) { y += n.offsetTop || 0; n = n.offsetParent; } return y - scrollY; }
  var scrubs = [];
  function scrub(el, fn) { if (el) scrubs.push([el, fn]); }
  var words = $$('.jointoday .w');
  scrub(words[0], function (p, el) { var k = 1 - ease(clamp(p / 0.42, 0, 1)); el.style.translate = (-46 * k) + 'vw 0'; el.style.opacity = 1 - k; });
  scrub(words[1], function (p, el) { var k = 1 - ease(clamp(p / 0.42, 0, 1)); el.style.translate = (46 * k) + 'vw 0'; el.style.opacity = 1 - k; });
  scrub($('.stamp'), function (p, el) { var k = 1 - ease(clamp(p / 0.42, 0, 1)); el.style.rotate = (-200 * k) + 'deg'; el.style.scale = 1 - 0.6 * k; });
  $$('.h-title').forEach(function (t) { scrub(t, function (p, el) { el.style.translate = ((0.5 - p) * 16).toFixed(2) + 'vw 0'; }); });
  scrub($('.footart'), function (p, el) { var k = 1 - ease(clamp(p / 0.4, 0, 1)); el.style.translate = (-70 * k) + 'vw 0'; el.style.rotate = (-6 * Math.sin(k * Math.PI)) + 'deg'; });
  var gears = $$('.rung .gear svg');

  var raf = 0, last = scrollY, vel = 0, tkx = 0;
  function frame() {
    var vh = innerHeight, y = scrollY, max = Math.max(1, root.scrollHeight - vh);
    vel += ((y - last) - vel) * 0.2; last = y;
    bar.style.scale = (y / max).toFixed(4) + ' 1';
    px += (tx - px) * 0.08; py += (ty - py) * 0.08;
    if (hero) {                              /* the hero pieces drift with the mouse and scatter as you leave */
      var hp = clamp(y / Math.max(1, hero.offsetHeight), 0, 1);
      drift.forEach(function (h, n) {
        h[0].style.translate = (px * h[1]).toFixed(2) + 'px ' + (py * h[1]).toFixed(2) + 'px';
      });
      if (logo) { logo.style.scale = (1 - hp * 0.12).toFixed(4); logo.style.rotate = (-hp * 10).toFixed(2) + 'deg'; }
    }
    flights(performance.now());
    if (kinds) kindsAt(-rest(kinds) / Math.max(1, kinds.offsetHeight - vh), performance.now());
    scrubs.forEach(function (s) {
      var t = rest(s[0]), own = s[0].offsetHeight;
      if (t > vh + 300 || t + own < -300) return;
      s[1](clamp((vh - t) / (vh + own), 0, 1), s[0]);
    });
    gears.forEach(function (g, i) { g.style.rotate = ((i % 2 ? -1 : 1) * y * 0.22) + 'deg'; });
    tkx -= 0.5 + Math.abs(vel) * 0.35;
    if (tk) { var w = tk.scrollWidth / 4; if (-tkx > w) tkx += w; tk.style.translate = tkx.toFixed(1) + 'px 0'; tk.style.transform = 'skewX(' + clamp(-vel * 0.5, -14, 14).toFixed(2) + 'deg)'; }
    raf = requestAnimationFrame(frame);     /* the ticker keeps drifting, so this runs while the tab is visible */
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else kick(); });
  kick();

  /* ---- reveals: each block plays once as it comes into view ---- */
  var plays = [];
  function reveal(el, prep, play) { if (!el) return; prep(el); plays.push([el, play]); }
  $$('.h-title').forEach(function (t) {
    var ch = split(t);
    reveal(t, function () { ch.forEach(function (c) { c.style.transform = 'translateY(115%)'; }); },
      function () { animate(ch, { translateY: ['115%', '0%'], rotate: [8, 0], duration: 900, delay: stagger(26), ease: 'outExpo' }); });
  });
  reveal($('#ladder'), function (l) {
    $$('.rung', l).forEach(function (r) { r.style.opacity = 0; }); $$('.gear', l).forEach(function (g) { g.style.transform = 'scale(0)'; });
  }, function () {
    var l = $('#ladder');
    animate($$('.rung', l), { opacity: [0, 1], translateY: [90, 0], duration: 1100, delay: stagger(150), ease: 'outExpo',
      onComplete: function () { $$('.rung', l).forEach(function (r) { r.style.transform = ''; }); } });
    animate($$('.gear', l), { scale: [0, 1], rotate: [-180, 0], duration: 1300, delay: stagger(150, { start: 260 }), ease: SPRING });
  });
  $$('.h-list li').forEach(function (li) {
    reveal(li, function () { li.style.opacity = 0; },
      function () { animate(li, { opacity: [0, 1], translateX: [-60, 0], duration: 800, ease: 'outExpo' }); animate($('i', li), { scale: [0.3, 1], duration: 900, ease: SPRING }); });
  });
  $$('.h-tile, #you').forEach(function (c, i) {
    reveal(c, function () { c.style.opacity = 0; },
      function () { animate(c, { opacity: [0, 1], translateY: [70, 0], duration: 1000, delay: (i % 2) * 120, ease: 'outExpo', onComplete: function () { c.style.transform = ''; } }); });
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      plays.forEach(function (p) { if (p[0] === e.target) p[1](); });
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
  plays.forEach(function (p) { io.observe(p[0]); });

  /* ---- leaving the page: the curtain comes back up, then we go ---- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || (u.pathname === location.pathname && u.hash)) return;
    e.preventDefault();
    var c = mkCurtain('out');
    animate(c, { translateY: ['102%', '0%'], duration: 460, ease: 'inOutExpo' });
    animate(c.firstChild, { rotate: [-180, 0], scale: [0.2, 1], duration: 460, ease: 'outQuad' });
    setTimeout(function () { location.href = a.href; }, 440);
  });
  addEventListener('pageshow', function (e) { if (e.persisted) $$('#curtain').forEach(function (c) { c.remove(); }); });
})();
