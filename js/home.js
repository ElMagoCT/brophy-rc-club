/* Home page motion (2026-12-06). anime.js v4 does the tweens (intro timeline, staggers, springs);
   a small scroll engine below scrubs things with the page. Everything here is extra: with no
   anime.js, or with "reduce motion" on, the page is the plain static one.
   Scroll + pointer effects use the CSS `translate` / `rotate` / `scale` properties so they never
   fight anime's `transform`, or the tilt the art already has in rc.css. */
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
  var curtain = document.createElement('div');
  curtain.id = 'curtain';
  curtain.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#gear" fill="#fff"/></svg>';
  document.body.appendChild(curtain);
  var bar = document.createElement('div'); bar.id = 'scrollbar'; document.body.appendChild(bar);
  var tk = $('.ticker .tk');
  if (tk) tk.innerHTML = new Array(5).join(tk.innerHTML);

  /* ---- hero intro ---- */
  var hero = $('.hero'), h1 = $('.hero h1'), chars = h1 ? split(h1) : [];
  var tl = timeline({ defaults: { ease: 'outExpo' } });
  tl.add('#curtain svg', { rotate: [0, 220], scale: [1, 0.2], duration: 620, ease: 'inOutQuad' }, 0)
    .add('#curtain', { translateY: [0, '-102%'], duration: 760, ease: 'inOutExpo' }, 380)
    .add('.hero .logo', { opacity: [0, 1], scale: [0.55, 1], rotate: [-16, 0], duration: 1300, ease: SPRING }, 700)
    .add('.hero .dots', { opacity: [0, function (el) { return el.classList.contains('d1') ? 0.85 : 0.7; }], scale: [0.4, 1], duration: 900, delay: stagger(140) }, 760)
    .add('.hero .kicker', { opacity: [0, 1], translateX: [-28, 0], duration: 700 }, 900)
    .add(chars, { translateY: ['115%', '0%'], rotate: [9, 0], duration: 820, delay: stagger(24) }, 980)
    .add('.hero .copy > p, .hero .acts .btn', { opacity: [0, 1], translateY: [22, 0], duration: 760, delay: stagger(90) }, 1380)
    .add('.hero .fly.heli', { opacity: [0, 1], translateX: ['60vw', 0], translateY: [-60, 0], duration: 1700, ease: 'outQuart' }, 1100);
  tl.then && tl.then(function () { curtain.remove(); });
  setTimeout(function () { if (curtain.parentNode) curtain.remove(); }, 2600);
  var heli = $('.hero .fly.heli');
  if (heli) animate(heli, { rotate: [-4, -8], duration: 1900, alternate: true, loop: true, ease: 'inOutSine' });

  /* ---- pointer: the hero pieces drift with the mouse ---- */
  var px = 0, py = 0, tx = 0, ty = 0, hover = [
    [$('.hero .logo'), 16], [heli, -34], [$('.hero .dots.d1'), -22], [$('.hero .dots.d2'), 26]
  ].filter(function (p) { return p[0]; });
  if (hero && matchMedia('(hover:hover)').matches) hero.addEventListener('pointermove', function (e) {
    var r = hero.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5;
  });
  hero && hero.addEventListener('pointerleave', function () { tx = ty = 0; });

  /* ---- magnetic buttons ---- */
  if (matchMedia('(hover:hover)').matches) $$('.hero .btn, .stamp, .rung .how[href]').forEach(function (b) {
    b.classList.add('magnet');
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      b.style.translate = ((e.clientX - r.left - r.width / 2) * 0.28).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * 0.34).toFixed(1) + 'px';
    });
    b.addEventListener('pointerleave', function () { b.style.translate = ''; });
  });

  /* ---- scroll engine: p = how far an element is through the window (0 entering, 1 gone) ---- */
  var scrubs = [];
  function scrub(el, fn) { if (el) scrubs.push([el, fn]); }
  var words = $$('.jointoday .w'), stamp = $('.stamp');
  scrub(words[0], function (p, el) { var k = 1 - ease(clamp(p / 0.42, 0, 1)); el.style.translate = (-46 * k) + 'vw 0'; el.style.opacity = 1 - k; });
  scrub(words[1], function (p, el) { var k = 1 - ease(clamp(p / 0.42, 0, 1)); el.style.translate = (46 * k) + 'vw 0'; el.style.opacity = 1 - k; });
  scrub(stamp, function (p, el) { var k = 1 - ease(clamp(p / 0.42, 0, 1)); el.style.rotate = (-200 * k) + 'deg'; el.style.scale = 1 - 0.6 * k; });
  scrub($('.corner-art.drone'), function (p, el) { var k = 1 - ease(clamp(p / 0.5, 0, 1)); el.style.translate = (240 * k) + 'px ' + (-90 * k + Math.sin(p * 9) * 6) + 'px'; el.style.rotate = (14 * k) + 'deg'; });
  scrub($('.corner-art.plane'), function (p, el) { var k = 1 - ease(clamp(p / 0.55, 0, 1)); el.style.translate = (-70 * k) + 'vw ' + (160 * k) + 'px'; el.style.rotate = (-26 * k) + 'deg'; });
  scrub($('.footart'), function (p, el) { var k = 1 - ease(clamp(p / 0.34, 0, 1)); el.style.translate = (-78 * k) + 'vw 0'; el.style.rotate = (-7 * Math.sin(k * Math.PI)) + 'deg'; });
  scrub($('.hero .logo'), function (p, el) { var k = clamp((p - 0.5) / 0.5, 0, 1); el.style.scale = 1 - 0.14 * k; el.style.rotate = (-9 * k) + 'deg'; });
  var gears = $$('.rung .gear svg');

  var raf = 0, last = scrollY, vel = 0, drift = 0;
  function frame() {
    raf = 0;
    var vh = innerHeight, y = scrollY, max = Math.max(1, root.scrollHeight - vh);
    vel += ((y - last) - vel) * 0.2; last = y;
    bar.style.scale = (y / max).toFixed(4) + ' 1';
    scrubs.forEach(function (s) {
      /* measured from the element's resting box, so our own translate does not feed back */
      var t = rest(s[0]), own = s[0].offsetHeight;
      if (t > vh + 300 || t + own < -300) return;
      s[1](clamp((vh - t) / (vh + own), 0, 1), s[0]);
    });
    gears.forEach(function (g, i) { g.style.rotate = ((i % 2 ? -1 : 1) * y * 0.22) + 'deg'; });
    px += (tx - px) * 0.08; py += (ty - py) * 0.08;
    hover.forEach(function (h) { h[0].style.translate = (px * h[1]).toFixed(2) + 'px ' + (py * h[1]).toFixed(2) + 'px'; });
    drift -= 0.5 + Math.abs(vel) * 0.35;
    if (tk) { var w = tk.scrollWidth / 4; if (-drift > w) drift += w; tk.style.translate = drift.toFixed(1) + 'px 0'; tk.style.transform = 'skewX(' + clamp(-vel * 0.5, -14, 14).toFixed(2) + 'deg)'; }
    if (Math.abs(tx - px) > 0.001 || Math.abs(ty - py) > 0.001 || Math.abs(vel) > 0.05 || tk) raf = requestAnimationFrame(frame);
  }
  /* an element's top in the window as if we had not moved it */
  function rest(el) { var y = 0, n = el; while (n) { y += n.offsetTop || 0; n = n.offsetParent; } return y - scrollY; }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick);
  hero && hero.addEventListener('pointermove', kick);
  kick();

  /* ---- reveals: each block plays once as it comes into view ---- */
  function hide(els, y) { els.forEach(function (e) { e.style.opacity = 0; e.style.transform = 'translateY(' + (y || 30) + 'px)'; }); }
  var plays = [];
  function reveal(el, prep, play) { if (!el) return; prep(el); plays.push([el, play]); }
  $$('.wrap > .card, .wrap > #you').forEach(function (card) {
    var rungs = $$('.rung', card), items = $$('.checklist li', card), h2 = $('h2', card);
    var hch = h2 && !$('.n', h2) ? split(h2) : [];
    reveal(card, function () {
      hide([card], 46); hide(rungs, 60); items.forEach(function (li) { li.style.opacity = 0; li.style.transform = 'translateX(-34px)'; });
      hch.forEach(function (c) { c.style.transform = 'translateY(115%)'; });
      $$('.gear', card).forEach(function (g) { g.style.transform = 'scale(0)'; });
    }, function () {
      animate(card, { opacity: [0, 1], translateY: [46, 0], duration: 900, ease: 'outExpo' });
      if (hch.length) animate(hch, { translateY: ['115%', '0%'], duration: 700, delay: stagger(18, { start: 120 }), ease: 'outExpo' });
      if (rungs.length) {
        animate(rungs, { opacity: [0, 1], translateY: [60, 0], duration: 1000, delay: stagger(140, { start: 180 }), ease: 'outExpo' });
        animate($$('.gear', card), { scale: [0, 1], duration: 1200, delay: stagger(140, { start: 380 }), ease: SPRING });
      }
      if (items.length) animate(items, { opacity: [0, 1], translateX: [-34, 0], duration: 700, delay: stagger(70, { start: 200 }), ease: 'outExpo' });
    });
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      plays.forEach(function (p) { if (p[0] === e.target) p[1](); });
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
  plays.forEach(function (p) { io.observe(p[0]); });

  /* ---- leaving the page: the curtain comes back down, then we go ---- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || (u.pathname === location.pathname && u.hash)) return;
    e.preventDefault();
    var c = document.createElement('div'); c.id = 'curtain'; c.className = 'out';
    c.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#gear" fill="#fff"/></svg>';
    document.body.appendChild(c);
    animate(c, { translateY: ['102%', '0%'], duration: 460, ease: 'inOutExpo' });
    animate(c.firstChild, { rotate: [-180, 0], scale: [0.2, 1], duration: 460, ease: 'outQuad' });
    setTimeout(function () { location.href = a.href; }, 440);
  });
  addEventListener('pageshow', function (e) { if (e.persisted) $$('#curtain').forEach(function (c) { c.remove(); }); });
})();
