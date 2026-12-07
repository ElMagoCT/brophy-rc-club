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
    .add('.f-drone', { opacity: [0, 1], translateX: ['-70vw', 0], translateY: ['-30vh', 0], rotate: [-25, 0], duration: 1700, ease: 'outQuart' }, 900)
    .add('.f-heli', { opacity: [0, 1], translateX: ['70vw', 0], translateY: ['-20vh', 0], rotate: [18, 0], duration: 1800, ease: 'outQuart' }, 1000)
    .add('.f-plane', { opacity: [0, 1], translateX: ['30vw', 0], translateY: ['80vh', 0], rotate: [30, 0], duration: 1900, ease: 'outQuart' }, 1100)
    .add('.f-jet', { opacity: [0, 1], translateX: ['-90vw', 0], translateY: ['20vh', 0], duration: 1300, ease: 'outExpo' }, 1250)
    .add('.h-copy .kicker', { opacity: [0, 1], translateX: [-28, 0], duration: 700 }, 980)
    .add(chars, { translateY: ['115%', '0%'], rotate: [9, 0], duration: 860, delay: stagger(22) }, 1040)
    .add('.h-copy > p, .h-copy .acts .btn', { opacity: [0, 1], translateY: [22, 0], duration: 760, delay: stagger(90) }, 1480)
    .add('.h-scroll', { opacity: [0, 1], duration: 600 }, 2100);
  setTimeout(function () { if (curtain.parentNode) curtain.remove(); }, 1400);
  /* then they keep hovering: each on its own slow loop */
  [['.f-drone', 10, 3, 2300], ['.f-heli', 12, -4, 2700], ['.f-plane', 16, 5, 3300], ['.f-jet', 8, -2, 2900]].forEach(function (f, i) {
    var el = $(f[0]); if (!el) return;
    setTimeout(function () { animate(el, { translateY: [0, -f[1]], rotate: [0, f[2]], duration: f[3], alternate: true, loop: true, ease: 'inOutSine' }); }, 3100 + i * 130);
  });

  /* ---- pointer: the hero drifts with the mouse ---- */
  var px = 0, py = 0, tx = 0, ty = 0;
  var drift = [[logo, 14], [$('.f-drone'), -40], [$('.f-heli'), -52], [$('.f-plane'), 44], [$('.f-jet'), 60], [$('.h-hero .dots.d1'), -22], [$('.h-hero .dots.d2'), 26]].filter(function (p) { return p[0]; });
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
     per piece: [x vw, y vh, rotate deg, scale] coming in, holding, and leaving; bob = hover wobble (px) */
  var kinds = $('#kinds'), arts = $$('.h-art'), steps = $$('.h-step'), kindN = $('#kindN'), kindBar = $('#kindBar'), NS = steps.length;
  var PATH = [
    { a: [-70, 60, -34, 0.7], b: [24, -10, 8, 1], c: [70, -80, 26, 0.8], bob: 6 },      /* plane: climbs across */
    { a: [14, -95, 0, 0.8], b: [22, -12, 0, 1], c: [-85, -34, -14, 0.9], bob: 12 },     /* drone: drops in, hovers */
    { a: [85, -24, 10, 0.9], b: [20, -12, -4, 1], c: [-85, -52, -16, 0.9], bob: 10 },   /* heli: sweeps through */
    { a: [-125, 12, 2, 1], b: [14, -10, -3, 1], c: [130, -34, -7, 1.06], bob: 4 },      /* jet: streaks past */
    { a: [30, 95, -12, 0.9], b: [14, -6, 0, 1], c: [14, -6, 0, 1], bob: 0 }             /* jeep: crawls up and stays */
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
      var held = tin * (1 - tout), bob = Math.sin(now / 620 + k) * P.bob * held;
      art.style.opacity = clamp(Math.min(u / 0.08, last ? 1 : (1 - u) / 0.06), 0, 1).toFixed(3);
      art.style.transform = 'translate(-50%,-50%) translate(' + x.toFixed(2) + 'vw,' + y.toFixed(2) + 'vh) translateY(' + bob.toFixed(1) + 'px) rotate(' + (r + bob * 0.12).toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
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
        var out = n === 0 ? 0 : hp * (h[1] > 0 ? 1 : -1) * 40;
        h[0].style.translate = 'calc(' + (px * h[1]).toFixed(2) + 'px + ' + out.toFixed(2) + 'vw) ' + (py * h[1] - (n === 0 ? 0 : hp * 160)).toFixed(2) + 'px';
      });
      if (logo) { logo.style.scale = (1 - hp * 0.12).toFixed(4); logo.style.rotate = (-hp * 10).toFixed(2) + 'deg'; }
    }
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
