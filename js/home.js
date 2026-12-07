/* Home page motion (2026-12-06, v2: dark "cinematic" home in the style Micah pointed at,
   animejs.com / motion.dev / motionsites.ai). anime.js v4 does the tweens (intro timeline, staggers,
   springs, counters); the scroll engine below scrubs the pinned truck teardown and the rest.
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

  /* ---- hero intro ---- */
  var hero = $('.h-hero'), truck = $('.h-truck'), copy = $('.h-copy'), chars = $('.h-copy h1') ? split($('.h-copy h1')) : [];
  var tl = timeline({ defaults: { ease: 'outExpo' } });
  tl.add('#curtain svg', { rotate: [0, 260], scale: [1, 0.15], duration: 640, ease: 'inOutQuad' }, 0)
    .add('#curtain', { translateY: [0, '-102%'], duration: 780, ease: 'inOutExpo' }, 400)
    .add('.h-word', { opacity: [0, 1], scale: [1.25, 1], duration: 1800 }, 620)
    .add('.h-glow', { opacity: [0, 1], scale: [0.5, 1], duration: 1600 }, 700)
    .add(truck, { opacity: [0, 1], translateX: ['46%', '0%'], rotate: [5, 0], scale: [0.86, 1], duration: 1500, ease: 'outQuart' }, 760)
    .add('.h-copy .kicker', { opacity: [0, 1], translateX: [-28, 0], duration: 700 }, 980)
    .add(chars, { translateY: ['115%', '0%'], rotate: [9, 0], duration: 860, delay: stagger(22) }, 1040)
    .add('.h-copy > p, .h-copy .acts .btn', { opacity: [0, 1], translateY: [22, 0], duration: 760, delay: stagger(90) }, 1480)
    .add('.h-stats li', { opacity: [0, 1], translateY: [26, 0], duration: 700, delay: stagger(80) }, 1640)
    .add('.h-scroll', { opacity: [0, 1], duration: 600 }, 2100);
  setTimeout(function () { if (curtain.parentNode) curtain.remove(); }, 1400);
  /* the numbers count up */
  setTimeout(function () {
    $$('.h-stats b').forEach(function (b) {
      var n = +b.getAttribute('data-n'), pre = b.getAttribute('data-pre') || '', post = b.getAttribute('data-post') || '', o = { v: 0 };
      animate(o, { v: n, duration: 1300, ease: 'outExpo', onUpdate: function () { b.textContent = pre + Math.round(o.v) + post; } });
    });
  }, 1700);

  /* ---- pointer: the hero drifts with the mouse ---- */
  var px = 0, py = 0, tx = 0, ty = 0;
  var drift = [[truck, 26], [$('.h-word'), -18], [$('.h-glow'), 40]].filter(function (p) { return p[0]; });
  if (hero && hov) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5;
    });
    hero.addEventListener('pointerleave', function () { tx = ty = 0; });
  }

  /* ---- magnetic buttons, tilting cards ---- */
  if (hov) {
    $$('.h-copy .btn, .stamp, .h-more').forEach(function (b) {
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

  /* ---- the pinned teardown: scroll scrubs through five views of the truck ---- */
  var tear = $('#tear'), frames = $$('.h-frame'), steps = $$('.h-step'), tearN = $('#tearN'), tearBar = $('#tearBar'), NS = steps.length;
  function tearAt(p) {                       /* p: 0..1 through the section */
    var f = clamp(p, 0, 0.9999) * NS, i = Math.floor(f), u = f - i;
    if (tearBar) tearBar.style.scale = clamp(p, 0, 1).toFixed(4) + ' 1';
    if (tearN) tearN.textContent = ('0' + (i + 1)).slice(-2);
    for (var k = 0; k < NS; k++) {
      var o = 0, fr = frames[k], st = steps[k], sc = 1, x = 0, r = 0, y = 0;
      if (k === i) {                         /* in over the first 22 %, out over the last 18 % (the last one stays) */
        var a = k === 0 && p <= 0 ? 1 : ease(clamp(u / 0.22, 0, 1)), b = k === NS - 1 ? 0 : clamp((u - 0.82) / 0.18, 0, 1);
        o = a * (1 - b); sc = 0.9 + 0.1 * a + 0.16 * b + 0.05 * u; x = (1 - a) * 9 - b * 7; r = (1 - a) * 3 - b * 2; y = (1 - a) * 46 - b * 46;
      }
      fr.style.opacity = o.toFixed(3);
      fr.style.transform = 'translateX(' + x.toFixed(2) + '%) scale(' + sc.toFixed(4) + ') rotate(' + r.toFixed(2) + 'deg)';
      st.style.opacity = o.toFixed(3);
      st.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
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
  $$('.h-tile img').forEach(function (im) { scrub(im.parentNode, function (p) { im.style.translate = '0 ' + ((0.5 - p) * 60).toFixed(1) + 'px'; }); });
  var gears = $$('.rung .gear svg');

  var raf = 0, last = scrollY, vel = 0, tkx = 0;
  function frame() {
    var vh = innerHeight, y = scrollY, max = Math.max(1, root.scrollHeight - vh);
    vel += ((y - last) - vel) * 0.2; last = y;
    bar.style.scale = (y / max).toFixed(4) + ' 1';
    if (hero && truck) {                     /* the hero truck pulls away as you leave */
      var hp = clamp(y / Math.max(1, hero.offsetHeight), 0, 1);
      px += (tx - px) * 0.08; py += (ty - py) * 0.08;
      drift.forEach(function (h) { h[0].style.translate = (px * h[1]).toFixed(2) + 'px ' + (py * h[1] + (h[0] === truck ? hp * -70 : hp * 90)).toFixed(2) + 'px'; });
      truck.style.scale = (1 + hp * 0.16).toFixed(4);
      if (copy) { copy.style.translate = '0 ' + (hp * -90).toFixed(1) + 'px'; copy.style.opacity = (1 - hp * 1.5).toFixed(3); }
    }
    if (tear) tearAt(-rest(tear) / Math.max(1, tear.offsetHeight - vh));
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
