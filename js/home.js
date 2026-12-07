/* Home page motion, 2026-12-07 v4: a watercolour journey (Micah: the poster's pieces, animated; things move the
   way they face and take turns; one continuous scroll through the sky, a gate, a trail and a lake, ending in a
   splash; everything enters from the page edges whatever the screen shape; almost nothing follows the cursor).
   anime.js v4 does the intro tweens; a small path engine does the rest:
     path keyframes [[u, x, y], ...]  u 0..1, x / y = fractions of the box, or 'L' 'R' 'T' 'B' = just off that
     edge for THIS element (so entries and exits work at any aspect ratio). head = which way the art points
     (deg, 0 = right): those pieces turn to follow their path. Without anime.js, or with motion off, the page is
     a plain stacked page. */
(function () {
  var A = window.anime;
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
  var SPRING = spring ? spring({ stiffness: 120, damping: 12 }) : 'outBack';
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var sm = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var ease = function (t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); };
  var D = 180 / Math.PI;

  /* ---- path engine ---- */
  function edge(v, axis, el, W, H) {
    if (typeof v === 'number') return v * (axis ? H : W);
    var ew = el.offsetWidth || 200, eh = el.offsetHeight || 200;
    return v === 'L' ? -ew * 0.62 : v === 'R' ? W + ew * 0.62 : v === 'T' ? -eh * 0.62 : H + eh * 0.62;
  }
  function at(kf, u, el, W, H) {             /* Catmull-Rom through the keyframes */
    u = clamp(u, 0, 1);
    var n = kf.length, i = 0;
    while (i < n - 2 && u > kf[i + 1][0]) i++;
    var P = function (k) { k = clamp(k, 0, n - 1); return [edge(kf[k][1], 0, el, W, H), edge(kf[k][2], 1, el, W, H)]; };
    var p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    var t = (u - kf[i][0]) / Math.max(1e-6, kf[i + 1][0] - kf[i][0]), t2 = t * t, t3 = t2 * t;
    var c = function (a, b, cc, d) { return 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3); };
    return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
  }
  /* put el at u along kf; returns {x, y, vx, vy} (px, and px per unit u) */
  function fly(el, kf, u, W, H, rotFn) {
    var a = at(kf, u, el, W, H), b = at(kf, Math.min(1, u + 0.003), el, W, H), a0 = at(kf, Math.max(0, u - 0.003), el, W, H);
    var vx = (b[0] - a0[0]) / 0.006, vy = (b[1] - a0[1]) / 0.006;
    var head = el.getAttribute('data-head'), r = 0;
    if (head !== null && (Math.abs(vx) + Math.abs(vy)) > 1) r = Math.atan2(vy, vx) * D - (+head);
    else if (head !== null) r = el._r || 0;
    if (head !== null) { while (r - (el._r || 0) > 180) r -= 360; while (r - (el._r || 0) < -180) r += 360; }
    if (rotFn) r = rotFn(r, vx, vy, u, a);
    el._r = r;
    el.style.transform = 'translate(' + a[0].toFixed(1) + 'px,' + a[1].toFixed(1) + 'px) translate(-50%,-50%) rotate(' + r.toFixed(2) + 'deg)';
    return { x: a[0], y: a[1], vx: vx, vy: vy };
  }
  function show(el, o) { var v = o.toFixed(3); if (el._o !== v) { el.style.opacity = v; el._o = v; } }

  /* ---- split a heading into words > letters ---- */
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

  /* ---- curtain + scroll bar ---- */
  function mkCurtain(cls) {
    var c = document.createElement('div'); c.id = 'curtain'; if (cls) c.className = cls;
    c.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#gear" fill="#fff"/></svg>';
    document.body.appendChild(c); return c;
  }
  var curtain = mkCurtain();
  var bar = document.createElement('div'); bar.id = 'scrollbar'; document.body.appendChild(bar);

  /* ---- hero intro: curtain up, logo springs in, clouds slide in from the edges, title rises ---- */
  var hero = $('#hero'), logo = $('.h-logo'), chars = $('.h-copy h1') ? split($('.h-copy h1')) : [];
  timeline({ defaults: { ease: 'outExpo' } })
    .add('#curtain svg', { rotate: [0, 260], scale: [1, 0.15], duration: 640, ease: 'inOutQuad' }, 0)
    .add('#curtain', { translateY: [0, '-102%'], duration: 780, ease: 'inOutExpo' }, 400)
    .add('.h-sky .c1', { translateX: ['-60vw', 0], opacity: [0, 0.9], duration: 2200, ease: 'outQuart' }, 500)
    .add('.h-sky .c2', { translateX: ['60vw', 0], opacity: [0, 0.9], duration: 2400, ease: 'outQuart' }, 600)
    .add('.h-sky .c3', { translateY: ['40vh', 0], opacity: [0, 0.9], duration: 2000, ease: 'outQuart' }, 800)
    .add(logo, { opacity: [0, 1], scale: [0.5, 1], rotate: [-18, 0], duration: 1400, ease: SPRING }, 700)
    .add('.h-copy .kicker', { opacity: [0, 1], translateX: [-28, 0], duration: 700 }, 980)
    .add(chars, { translateY: ['115%', '0%'], rotate: [9, 0], duration: 860, delay: stagger(22) }, 1040)
    .add('.h-copy > p, .h-copy .acts .btn', { opacity: [0, 1], translateY: [22, 0], duration: 760, delay: stagger(90) }, 1480);
  setTimeout(function () { if (curtain.parentNode) curtain.remove(); }, 1400);

  /* ---- hero flights: one at a time, each the way it points (cycle CYC s) ---- */
  var F = { jet: $('.f-jet'), plane: $('.f-plane'), drone: $('.f-drone'), car: $('.f-car'), heli: $('.f-heli') };
  var CYC = 32, T0 = performance.now() + 2400;
  function logoC() {                         /* the logo's centre and an orbit radius, in hero px */
    var hr = hero.getBoundingClientRect(), r = logo.getBoundingClientRect();
    return [r.left - hr.left + r.width / 2, r.top - hr.top + r.height / 2, r.width * 0.56, r.height * 0.6];
  }
  var HERO = [
    { el: 'jet', at: 0, dur: 6, kf: function () { return [[0, 'L', 0.9], [0.42, 0.42, 0.9], [0.62, 0.66, 0.74], [1, 'R', 0.06]]; },
      rot: function (r) { return clamp(r, -32, 0); } },
    { el: 'plane', at: 5.6, dur: 8, kf: function (W, H) {
      var cx = 0.6, cy = 0.22, rx = 0.15 * H / W, ry = 0.15, k = [[0, 'R', cy + ry]];
      for (var j = 0; j <= 16; j++) { var ph = (90 + 360 * j / 16) / D; k.push([0.22 + 0.5 * j / 16, cx + rx * Math.cos(ph), cy + ry * Math.sin(ph)]); }
      k.push([0.86, cx - 0.2, cy + ry - 0.08]); k.push([1, 'L', 0.06]); return k; } },
    { el: 'drone', at: 13.2, dur: 8, kf: function (W, H) {
      var L = logoC(), k = [[0, L[0] / W, 'T']];
      for (var j = 0; j <= 14; j++) { var ph = (-90 - 360 * j / 14) / D; k.push([0.18 + 0.64 * j / 14, (L[0] + L[2] * Math.cos(ph)) / W, (L[1] + L[3] * Math.sin(ph)) / H]); }
      k.push([1, 'L', 0.15]); return k; },
      rot: function (r, vx) { return clamp(vx / 300, -1, 1) * 10; } },
    { el: 'car', at: 20.6, dur: 5.4, kf: function () { return [[0, 'L', 0.9], [1, 'R', 0.9]]; }, rot: function () { return 0; } },
    { el: 'heli', at: 25.4, dur: 6.6, kf: function () { return [[0, 'L', 0.36], [0.38, 0.46, 0.2], [0.62, 0.5, 0.18], [1, 'R', 0.08]]; },
      rot: function (r, vx) { return 4 + clamp(vx / 260, 0, 1) * 12; } }
  ];
  var tx = 0, ty = 0, lx = 0, ly = 0;
  function heroFrame(now) {
    if (!hero) return;
    var W = hero.offsetWidth, H = hero.offsetHeight, t = (now - T0) / 1000;
    $$('.h-sky .cl').forEach(function (c, i) { c.style.translate = (Math.sin(now / (26000 + i * 7000) + i * 2) * 36).toFixed(1) + 'px 0'; });
    lx += (tx - lx) * 0.06; ly += (ty - ly) * 0.06;       /* only the logo answers the cursor */
    if (logo) logo.style.translate = (lx * 14).toFixed(2) + 'px ' + (ly * 14).toFixed(2) + 'px';
    if (t < 0) return;
    t %= CYC;
    HERO.forEach(function (h) {
      var el = F[h.el]; if (!el) return;
      var u = (t - h.at) / h.dur;
      if (u < 0 || u > 1) { show(el, 0); return; }
      show(el, 1);
      fly(el, h.kf(W, H), u, W, H, h.rot);
    });
  }
  if (hero && matchMedia('(hover:hover)').matches) {
    hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5; });
    hero.addEventListener('pointerleave', function () { tx = ty = 0; });
  }

  /* ---- the journey: one pinned scene, p 0..1 ---- */
  var jr = $('#journey'), pin = jr && $('.h-pin', jr), wave = jr && $('.h-wave', jr);
  var steps = jr ? $$('.h-step', jr) : [], NS = steps.length, kindN = $('#kindN'), kindBar = $('#kindBar');
  var far = jr ? $$('.lay.far .w-obj', jr) : [], near = jr ? $$('.lay.near .w-obj', jr) : [], gate = jr && $('.w-gate', jr);
  var ACT = {};
  if (jr) $$('.act', jr).forEach(function (a) { var c = a.className.split(' ').filter(function (x) { return /^a-/.test(x); })[0]; if (c) ACT[c.slice(2)] = a; });
  var fill = null;
  if (wave) {
    fill = document.createElement('div'); fill.className = 'h-wavefill';
    fill.style.cssText = 'position:absolute;left:0;top:0;right:0;height:130vh;background:linear-gradient(#577991 0,#6d8ea2 8vh,var(--paper) 46vh);z-index:5;will-change:transform;transform:translateY(200vh)';
    wave.parentNode.appendChild(fill);
  }
  var PAN = 3.4;                               /* the camera travels PAN screen-widths, left to right */
  function size(W, H) {                       /* world pieces are sized against the screen, any aspect ratio */
    var base = Math.min(W, H * 1.7);
    far.concat(near).forEach(function (o) { o.style.width = (+o.getAttribute('data-w') * base).toFixed(0) + 'px'; });
  }
  function world(p, W, H) {
    var cam = p * PAN * W, dg = (1 - sm(p / 0.2)) * H * 0.8, dc = -sm(p / 0.3) * H * 0.18;
    far.forEach(function (o) {
      var x = +o.getAttribute('data-x') * W - cam * 0.35, y = +o.getAttribute('data-y') * H + dc;
      o.style.transform = 'translate(' + (x - o.offsetWidth / 2).toFixed(1) + 'px,' + (y - o.offsetHeight / 2).toFixed(1) + 'px)';
    });
    near.forEach(function (o) {
      var x = +o.getAttribute('data-x') * W - cam, yb = +o.getAttribute('data-y') * H + dg;
      o.style.transform = 'translate(' + (x - o.offsetWidth / 2).toFixed(1) + 'px,' + (yb - o.offsetHeight).toFixed(1) + 'px)';
    });
  }
  function win(p, a, b) { return (p - a) / (b - a); }
  /* each actor: its window in p, its path, and an optional rotation rule */
  var J = [
    { a: 'plane', w: [0.0, 0.2], kf: [[0, 0.86, 'B'], [0.5, 0.58, 0.42], [1, 0.22, 'T']] },
    { a: 'prop', w: [0.02, 0.22], kf: [[0, 'L', 0.66], [0.3, 0.2, 0.64], [0.72, 0.22, 0.64], [1, 'L', 0.6]], rot: function (r, vx, vy, u) { return u * 4200; } },
    { a: 'jet', w: [0.06, 0.26], kf: [[0, 'L', 0.86], [0.45, 0.48, 0.6], [1, 'R', 0.12]], rot: function (r) { return clamp(r, -30, 4); } },
    { a: 'drone', w: [0.2, 0.42], kf: null, rot: function (r, vx) { return clamp(vx / 400, -1, 1) * 12; } },
    { a: 'car', w: [0.38, 0.6], kf: [[0, 'L', 0.84], [1, 'R', 0.84]], rot: function () { return 0; } },
    { a: 'wheel', w: [0.4, 0.6], kf: [[0, 'R', 0.88], [1, 'L', 0.88]], rot: function (r, vx, vy, u, pos) { return pos[0] / ((ACT.wheel.offsetWidth || 120) / 2) * D; } },
    { a: 'jeep', w: [0.46, 0.68], kf: [[0, 'L', 0.88], [0.55, 0.48, 0.7], [1, 'R', 0.58]], rot: function (r) { return clamp(r, -14, 6); } },
    { a: 'gear', w: [0.42, 0.6], kf: [[0, 0.78, 'T'], [0.3, 0.78, 0.3], [0.7, 0.78, 0.3], [1, 0.78, 'T']], rot: function (r, vx, vy, u) { return u * 720; } },
    { a: 'shock', w: [0.44, 0.62], kf: [[0, 0.9, 'B'], [0.3, 0.9, 0.5], [0.7, 0.9, 0.5], [1, 0.9, 'B']], rot: function () { return 0; } },
    { a: 'boat', w: [0.62, 0.84], kf: [[0, 'L', 0.86], [1, 'R', 0.84]], rot: function () { return 0; } },
    { a: 'heli', w: [0.8, 0.98], kf: [[0, 'L', 0.42], [0.4, 0.5, 0.3], [0.62, 0.54, 0.28], [1, 'R', 0.1]], rot: function (r, vx) { return 4 + clamp(vx / 260, 0, 1) * 12; } }
  ];
  function journey(p, W, H) {
    world(p, W, H);
    J.forEach(function (j) {
      var el = ACT[j.a]; if (!el) return;
      var u = win(p, j.w[0], j.w[1]);
      if (u <= 0 || u >= 1) { show(el, 0); return; }
      show(el, 1);
      var kf = j.kf;
      if (j.a === 'drone') {                /* the drone flies through the gate, wherever the gate is right now */
        var g = gate.getBoundingClientRect(), pr = pin.getBoundingClientRect();
        var gx = (g.left - pr.left + g.width / 2) / W, gy = (g.top - pr.top + g.height * 0.42) / H;
        kf = [[0, 'R', 0.2], [0.4, gx + 0.16, gy - 0.04], [0.55, gx, gy], [0.7, gx - 0.16, gy - 0.02], [1, 'L', 0.22]];
      }
      var pos = fly(el, kf, u, W, H, j.rot);
      if (j.a === 'boat' && ACT.bsplash) {  /* spray at the stern */
        show(ACT.bsplash, 0.9);
        ACT.bsplash.style.transform = 'translate(' + (pos.x - el.offsetWidth * 0.46).toFixed(1) + 'px,' + (pos.y + el.offsetHeight * 0.08).toFixed(1) + 'px) translate(-50%,-50%) scaleX(-1)';
      }
    });
    if (ACT.bsplash && !(p > 0.62 && p < 0.84)) show(ACT.bsplash, 0);
    /* text: each step fades in over the end of the one before (they overlap) */
    var span = 1 / NS;
    steps.forEach(function (st, k) {
      var a = k * span - 0.03, b = (k + 1) * span + 0.03, last = k === NS - 1;
      var o = sm(win(p, a, a + 0.06)) * (last ? 1 - sm(win(p, 0.9, 0.95)) : 1 - sm(win(p, b - 0.06, b)));
      if (k === 0 && p <= 0.01) o = 1;
      show(st, o);
      st.style.transform = 'translateY(' + ((1 - o) * 30).toFixed(1) + 'px)';
    });
    if (kindN) kindN.textContent = ('0' + Math.min(NS, Math.floor(clamp(p, 0, 0.999) * NS) + 1)).slice(-2);
    if (kindBar) kindBar.style.scale = clamp(p, 0, 1).toFixed(4) + ' 1';
    /* the splash: a wave rises and covers the scene, then the page carries on below it */
    if (wave) {
      var w = sm(win(p, 0.86, 1)), wh = wave.offsetHeight, top = H - w * (H + wh * 0.35);
      wave.style.transform = 'translateY(' + (top - (H - wh)).toFixed(1) + 'px)';
      fill.style.transform = 'translateY(' + (top + wh * 0.9).toFixed(1) + 'px)';
    }
  }

  /* ---- scroll-driven bits below ---- */
  function rest(el) { var y = 0, n = el; while (n) { y += n.offsetTop || 0; n = n.offsetParent; } return y - scrollY; }
  var scrubs = [];
  function scrub(el, fn) { if (el) scrubs.push([el, fn]); }
  var words = $$('.jointoday .w');
  scrub(words[0], function (p, el) { var k = 1 - ease(p / 0.42); el.style.translate = (-46 * k) + 'vw 0'; el.style.opacity = 1 - k; });
  scrub(words[1], function (p, el) { var k = 1 - ease(p / 0.42); el.style.translate = (46 * k) + 'vw 0'; el.style.opacity = 1 - k; });
  scrub($('.stamp'), function (p, el) { var k = 1 - ease(p / 0.42); el.style.rotate = (-200 * k) + 'deg'; el.style.scale = 1 - 0.6 * k; });
  scrub($('.footart'), function (p, el) { var k = 1 - ease(p / 0.4); el.style.translate = (-70 * k) + 'vw 0'; });
  var gears = $$('.rung .gear svg');

  var lastW = 0, lastH = 0, raf = 0;
  function frame(now) {
    var vh = innerHeight, y = scrollY, max = Math.max(1, root.scrollHeight - vh);
    bar.style.scale = (y / max).toFixed(4) + ' 1';
    if (hero && hero.getBoundingClientRect().bottom > 0) heroFrame(now);
    if (jr) {
      var W = pin.offsetWidth, H = pin.offsetHeight;
      if (W !== lastW || H !== lastH) { size(W, H); lastW = W; lastH = H; }
      var top = rest(jr);
      if (top < vh && top + jr.offsetHeight > 0) journey(clamp(-top / Math.max(1, jr.offsetHeight - vh), 0, 1), W, H);
    }
    scrubs.forEach(function (s) {
      var t = rest(s[0]), own = s[0].offsetHeight;
      if (t > vh + 300 || t + own < -300) return;
      s[1](clamp((vh - t) / (vh + own), 0, 1), s[0]);
    });
    gears.forEach(function (g, i) { g.style.rotate = ((i % 2 ? -1 : 1) * y * 0.22) + 'deg'; });
    raf = requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf) raf = requestAnimationFrame(frame); });
  raf = requestAnimationFrame(frame);
  /* testing hooks: jump to a moment of the hero cycle, or a point in the journey */
  window.__rcHero = function (sec) { T0 = performance.now() - sec * 1000; heroFrame(performance.now()); };
  window.__rcJourney = function (p) { size(pin.offsetWidth, pin.offsetHeight); journey(p, pin.offsetWidth, pin.offsetHeight); };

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
      function () { animate(li, { opacity: [0, 1], translateX: [-60, 0], duration: 800, ease: 'outExpo' }); });
  });
  $$('#you, .h-form').forEach(function (c) {
    reveal(c, function () { c.style.opacity = 0; },
      function () { animate(c, { opacity: [0, 1], translateY: [70, 0], duration: 1000, ease: 'outExpo', onComplete: function () { c.style.transform = ''; } }); });
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      plays.forEach(function (p) { if (p[0] === e.target) p[1](); });
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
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
