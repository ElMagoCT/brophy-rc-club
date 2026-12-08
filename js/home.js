/* Home page motion, 2026-12-07 v5: one watercolour scene the camera sinks through (Micah: "scroll down more than
   left and right ... planes and a camera drone high up, then the fpv drone around a tree, then a car and boat;
   no text"). It opens on the RC logo resting in painted clouds; scrolling eases the camera down past the aircraft,
   round a cottonwood, to the ground panorama (car on the trail, boat on the lake), and a wave splashes into the
   page. The scroll position is smoothed, so the scene glides instead of stepping.
   Path keyframes [[u, x, y], ...]: u 0..1, x / y = fractions of the screen, or 'L' 'R' 'T' 'B' = just off that
   edge for THIS element (so it works at any aspect ratio). data-head = which way the art points (deg, 0 = right):
   those pieces turn to follow their path. Without anime.js, or with motion off, the opening frame is a still hero. */
(function () {
  var A = window.anime;
  var q = /[?&]motion=([01])/.exec(location.search), pick = null;
  try { if (q) localStorage.setItem('rc.motion', q[1]); pick = localStorage.getItem('rc.motion'); } catch (e) {}
  /* Micah 2026-12-07: the scene is the point of the page, so it plays even when the device asks for reduced
     motion (his own PC has Windows animations off); the footer "Motion" switch turns it off. */
  var on = pick ? pick === '1' : true;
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
  var lerp = function (a, b, t) { return a + (b - a) * t; };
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
  function put(el, x, y, r, sx, sc) {
    el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%) rotate(' + (r || 0).toFixed(2) + 'deg)' +
      (sx ? ' scaleX(' + sx + ')' : '') + (sc ? ' scale(' + sc.toFixed(3) + ')' : '');
  }
  function fly(el, kf, u, W, H, rotFn) {
    var a = at(kf, u, el, W, H), b = at(kf, Math.min(1, u + 0.003), el, W, H), a0 = at(kf, Math.max(0, u - 0.003), el, W, H);
    var vx = (b[0] - a0[0]) / 0.006, vy = (b[1] - a0[1]) / 0.006;
    var head = el.getAttribute('data-head'), r = 0;
    if (head !== null && (Math.abs(vx) + Math.abs(vy)) > 1) r = Math.atan2(vy, vx) * D - (+head);
    else if (head !== null) r = el._r || 0;
    if (head !== null) { while (r - (el._r || 0) > 180) r -= 360; while (r - (el._r || 0) < -180) r += 360; }
    if (rotFn) r = rotFn(r, vx, vy, u);
    if (el._r !== undefined && Math.abs(r - el._r) < 90) r = el._r + (r - el._r) * 0.25;
    el._r = r;
    put(el, a[0], a[1], r);
    return { x: a[0], y: a[1], vx: vx, vy: vy };
  }
  function show(el, o) { if (!el) return; var v = clamp(o, 0, 1).toFixed(3); if (el._o !== v) { el.style.opacity = v; el._o = v; } }
  function win(p, a, b) { return (p - a) / (b - a); }
  function yAt(line, x) {
    if (x <= line[0][0]) return line[0][1];
    for (var i = 1; i < line.length; i++) if (x <= line[i][0]) { var a = line[i - 1], b = line[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
    return line[line.length - 1][1];
  }
  function fadeIO(u, k) { k = k || 0.12; return Math.min(sm(u / k), sm((1 - u) / k)); }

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

  /* ---- the opening: curtain up, the logo rises out of the cloud bank, the title settles ---- */
  var chars = $('.h-copy h1') ? split($('.h-copy h1')) : [];
  timeline({ defaults: { ease: 'outExpo' } })
    .add('#curtain svg', { rotate: [0, 260], scale: [1, 0.15], duration: 640, ease: 'inOutQuad' }, 0)
    .add('#curtain', { translateY: [0, '-102%'], duration: 780, ease: 'inOutExpo' }, 400)
    .add('.sky-back', { opacity: [0, 1], scale: [1.06, 1], duration: 1800, ease: 'outQuart' }, 500)
    .add('.h-logo', { opacity: [0, 1], translateY: ['22%', '0%'], duration: 1700, ease: 'outQuart' }, 700)
    .add('.sky-front', { opacity: [0, 1], translateY: ['8%', '0%'], duration: 1600, ease: 'outQuart' }, 650)
    .add('.h-copy .kicker', { opacity: [0, 1], translateY: [16, 0], duration: 800 }, 1100)
    .add(chars, { translateY: ['115%', '0%'], duration: 900, delay: stagger(20) }, 1150)
    .add('.h-copy > p, .h-copy .acts .btn', { opacity: [0, 1], translateY: [18, 0], duration: 800, delay: stagger(90) }, 1600)
    .add('.h-scroll', { opacity: [0, 1], duration: 700 }, 2200);
  setTimeout(function () { if (curtain.parentNode) curtain.remove(); }, 1400);

  /* ---- the scene ---- */
  var jr = $('#journey'), pin = jr && $('.h-pin', jr);
  var skyB = $('.sky-back'), skyF = $('.sky-front'), frameEl = $('.h-skyframe'), far = $$('.far-cl'), ground = $('.h-ground'), tree = $('.h-tree');
  var copy = $('.h-copy'), hint = $('.h-scroll'), wave = $('.h-wave');
  var ACT = {};
  $$('.act').forEach(function (a) { var c = a.className.split(' ').filter(function (x) { return /^a-/.test(x); })[0]; if (c) ACT[c.slice(2)] = a; });
  var dust = [];
  if (ground) for (var di = 0; di < 28; di++) {
    var sp = document.createElement('span'), sz = 12 + (di * 7) % 20, col = ['#b98a5c', '#d2a679', '#8c6a4a', '#c79b6b'][di % 4];
    sp.style.cssText = 'position:absolute;left:0;top:0;width:' + sz + 'px;height:' + sz + 'px;border-radius:50%;opacity:0;z-index:5;' +
      'background:radial-gradient(circle,' + col + ' 0 45%,' + col + '00 72%);will-change:transform,opacity';
    ground.appendChild(sp); dust.push(sp);
  }
  var fill = null;
  if (wave) {
    fill = document.createElement('div');
    fill.style.cssText = 'position:absolute;left:0;top:0;right:0;height:130vh;background:linear-gradient(#577991 0,#6d8ea2 8vh,var(--paper) 46vh);z-index:7;will-change:transform;transform:translateY(300vh)';
    wave.parentNode.appendChild(fill);
  }
  var LAND = {"trail": [[0, 920], [168, 917], [336, 904], [504, 884], [672, 859], [840, 839], [1008, 827], [1176, 831], [1345, 852], [1513, 867], [1621, 875], [1789, 865]], "track": [[1490, 467], [1800, 467], [2109, 447], [2419, 460], [2729, 466], [2978, 473], [3288, 461], [3598, 454], [3907, 455], [4217, 465]], "near": [[1590, 755], [1890, 821], [2189, 824], [2489, 831], [2788, 756], [3028, 784], [3327, 792], [3627, 839], [3926, 810], [4226, 799]], "launch": [2000, 820], "tree": [1250, 600], "water": 650};
  var STRIP = 0;   /* set from the image */
  var DROP = 3.1;                                /* the camera sinks DROP screen-heights */
  var G = {};                                    /* layout, recomputed on resize */
  function layout(W, H) {
    var pano = $('.h-pano'); STRIP = (pano.naturalWidth || +pano.getAttribute('width')) / (pano.naturalHeight || +pano.getAttribute('height'));
    G.W = W; G.H = H;
    G.fw = Math.max(W, H * 1.5); G.fh = G.fw / 1.5;
    G.fx = W >= H * 1.15 ? Math.min(0, W * 0.49 - G.fw * 0.555) : W / 2 - G.fw * 0.324;   /* keep the logo clear of the title; centred on phones */
    G.fy = Math.min(0, H * 0.48 - G.fh * 0.45);
    frameEl.style.width = G.fw + 'px';
    G.gh = H * 0.84; G.gw = G.gh * STRIP; G.k = G.gh / 1024;    /* the painted landscape strip */
    ground.style.height = G.gh + 'px'; ground.style.width = G.gw + 'px';
    G.hz = LAND.tree[1] * G.k;                                   /* where the tree stands */
    G.th = H * 1.6; tree.style.height = G.th + 'px'; tree.style.width = 'auto';
    G.tx = LAND.tree[0] * G.k;
    G.pan0 = clamp(G.tx - W * 0.6, 0, G.gw - W);
    far.forEach(function (o) { o.style.width = (+o.getAttribute('data-w') * Math.min(W, H * 1.7)) + 'px'; });
  }
  var J = [                                      /* sky actors, in screen space */
    { a: 'plane', w: [0.28, 0.44], kf: [[0, 0.88, 'B'], [0.5, 0.8, 0.5], [1, 0.66, 'T']] },
    { a: 'jet', w: [0.36, 0.52], kf: [[0, 'L', 0.74], [0.5, 0.45, 0.66], [1, 'R', 0.56]], rot: function (r) { return clamp(r, -14, 4); } },
    { a: 'drone', w: [0.31, 0.5], kf: [[0, 'L', 0.34], [0.45, 0.2, 0.28], [1, 'L', 0.16]], rot: function (r, vx) { return clamp(vx / 600, -1, 1) * 8; } },
    { a: 'heli', w: [0.46, 0.62], kf: [[0, 'L', 0.16], [0.5, 0.55, 0.12], [1, 'R', 0.1]], rot: function (r, vx) { return 3 + clamp(vx / 400, 0, 1) * 8; } }
  ];
  function carAt(u, W, H) {
    var k = G.k, cw = ACT.car ? ACT.car.offsetWidth : 300, L0 = LAND.launch[0] * k, Ly = LAND.launch[1] * k;
    var land = LAND.launch[0] + 460, Tx = land * k, Ty = yAt(LAND.track, land) * k + 6, x, y, s = 1, pitch = 0, air = 0;
    if (u < 0.42) {                                                           /* the trail */
      var t = Math.pow(u / 0.42, 1.25); x = lerp(G.pan0 - cw, L0, t); y = yAt(LAND.trail, x / k) * k + 10;
      var y2 = yAt(LAND.trail, x / k + 20) * k + 10; pitch = Math.atan2(y2 - y, 20 * k) * D * 0.8;
    } else if (u < 0.62) {                                                    /* the jump, shrinking into the distance */
      var tj = (u - 0.42) / 0.2, hgt = H * 0.22; x = lerp(L0, Tx, tj); y = lerp(Ly, Ty, tj) - 4 * hgt * tj * (1 - tj);
      s = lerp(1, 0.5, sm(tj)); air = 1; pitch = -18 * (1 - 2 * tj);
    } else {                                                                  /* along the far bank */
      var tb = (u - 0.62) / 0.38; x = Tx + tb * W * 1.1; y = yAt(LAND.track, x / k) * k + 6; s = 0.5;
    }
    var spin = x / (cw * 0.125 * s) * D + air * 900;
    return { x: x, y: y, s: s, pitch: pitch, spin: spin };
  }
  function scene(p) {
    var W = G.W, H = G.H, cam = sm(win(p, 0.02, 0.8)) * DROP * H, now = performance.now();
    /* opening frame + far clouds */
    frameEl.style.transform = 'translate(' + G.fx.toFixed(1) + 'px,' + (G.fy - cam * 1.05).toFixed(1) + 'px)';
    if (skyB) skyB.style.translate = (Math.sin(now / 9000) * G.fw * 0.008).toFixed(1) + 'px ' + (Math.sin(now / 7000) * G.fh * 0.004).toFixed(1) + 'px';
    if (skyF) skyF.style.translate = (Math.sin(now / 6500 + 1) * -G.fw * 0.012).toFixed(1) + 'px ' + (Math.cos(now / 8000) * G.fh * 0.005).toFixed(1) + 'px';
    var p0 = ACT.plane0, u0 = win(p, 0.04, 0.22);
    if (p0) {
      if (u0 <= 0 || u0 >= 1) show(p0, 0);
      else { show(p0, 1); fly(p0, [[0, 0.66, 1.0], [0.35, 0.74, 0.72], [0.7, 0.9, 0.42], [1, 1.12, 0.16]], u0, G.fw, G.fh); }
    }
    var c = sm(win(p, 0, 0.06));
    show(copy, 1 - c); copy.style.translate = '0 ' + (-c * 60).toFixed(1) + 'px';
    show(hint, 1 - sm(win(p, 0, 0.03)));
    far.forEach(function (o, i) {
      var x = +o.getAttribute('data-x') * W + (i % 2 ? -1 : 1) * (p * W * 0.12 + Math.sin(now / (11000 + i * 1700) + i) * W * 0.02), y = +o.getAttribute('data-y') * H - cam * 0.72;
      o.style.transform = 'translate(' + (x - o.offsetWidth / 2).toFixed(1) + 'px,' + (y - o.offsetHeight / 2).toFixed(1) + 'px)';
    });
    /* sky actors */
    J.forEach(function (j) {
      var el = ACT[j.a]; if (!el) return;
      var u = win(p, j.w[0], j.w[1]);
      if (u <= 0 || u >= 1) { show(el, 0); return; }
      show(el, fadeIO(u, 0.06)); fly(el, j.kf, u, W, H, j.rot);
    });
    /* the ground: rises into view; the camera follows the car once it is on the move */
    var k = G.k, cw = ACT.car ? ACT.car.offsetWidth : 300, uc = win(p, 0.6, 0.92), c = carAt(clamp(uc, 0, 1), W, H);
    var pan = uc <= 0 ? G.pan0 : clamp(Math.max(G.pan0, c.x - W * 0.42), 0, G.gw - W);
    G.pan = pan;
    var gTop = (DROP + 1) * H - G.gh - cam;
    ground.style.transform = 'translate(' + (-pan).toFixed(1) + 'px,' + gTop.toFixed(1) + 'px)';
    var tb = G.hz, tw = tree.offsetWidth, sway = Math.sin(now / 2300) * 1.1 + Math.sin(now / 900) * 0.25;
    tree.style.transformOrigin = '28% 100%';
    tree.style.transform = 'translate(' + (G.tx - tw * 0.28).toFixed(1) + 'px,' + (tb - G.th).toFixed(1) + 'px) rotate(' + sway.toFixed(2) + 'deg)';
    /* the FPV drone weaves round the crown: behind the tree on the far half of each lap */
    var f = ACT.fpv, uf = win(p, 0.46, 0.72);
    if (f) {
      if (uf <= 0 || uf >= 1) show(f, 0);
      else {
        var th = uf * Math.PI * 2 * 2.25, fx = G.tx + tw * 0.17, fy = tb - G.th * lerp(0.72, 0.5, uf);
        var front = Math.sin(th) > 0;
        f.style.zIndex = front ? 3 : 1; tree.style.zIndex = 2;
        show(f, fadeIO(uf, 0.08));
        put(f, fx + Math.cos(th) * tw * 0.62, fy + Math.sin(th) * G.th * 0.05 + Math.sin(th * 0.5) * G.th * 0.03, -Math.sin(th) * 10, -Math.sin(th) >= 0 ? 1 : -1, front ? 1 : 0.82);
      }
    }
    /* the car: along the winding trail, off the kicker at the water's edge, over the lake to the far bank, then along it */
    var car = ACT.car;
    if (car) {
      if (uc <= 0) show(car, 0);
      else {
        var ch = car.offsetHeight;
        show(car, 1);
        car._ang = car._ang === undefined ? c.pitch : car._ang + (c.pitch - car._ang) * 0.3;
        car.style.transform = 'translate(' + (c.x - cw * 0.4655).toFixed(1) + 'px,' + (c.y - ch * 0.8516).toFixed(1) + 'px) rotate(' + car._ang.toFixed(2) + 'deg) scale(' + c.s.toFixed(3) + ')';
        $$('.car-w', car).forEach(function (wh) { wh.style.transform = 'rotate(' + c.spin.toFixed(1) + 'deg)'; });
        /* a puff of dirt where it lands on the far bank */
        var d = (clamp(uc, 0, 1) - 0.62) / 0.12;
        dust.forEach(function (s, i) {
          var tt = (d - i * 0.012) / 0.7;
          if (tt <= 0 || tt >= 1) { show(s, 0); return; }
          var a = (15 + (i * 37) % 60) / D, v = (0.5 + ((i * 13) % 9) / 10) * cw * 0.5 * c.s, side = i % 2 ? 1 : -1;
          show(s, (1 - tt) * 0.85); put(s, c.x + side * Math.cos(a) * v * tt, c.y - 4 - Math.sin(a) * v * tt + ch * 0.7 * c.s * tt * tt, 0, 0, (0.5 + tt * 1.3) * c.s);
        });
      }
    }
    /* the boat: runs alongside the car on the lake, then U-turns toward us and splashes the screen */
    var boat = ACT.boat, ub = win(p, 0.78, 0.97), bs = ACT.bsplash, burst = ACT.burst;
    if (boat) {
      if (ub <= 0 || ub >= 1) { show(boat, 0); show(bs, 0); show(burst, 0); }
      else {
        var bw = boat.offsetWidth, bh = boat.offsetHeight, wy = LAND.water * k, turn = 0.62;
        var bx, by, bsc = 0.8, flip = 1, spray = 0.85;
        var ax = pan + W * 0.5;                                             /* alongside the car */
        if (ub < turn) { var t1 = ub / turn; bx = lerp(pan - bw, ax - bw * 0.3, sm(Math.min(1, t1 * 1.6))); by = wy; }
        else {                                                              /* the U-turn, toward the viewer */
          var t2 = (ub - turn) / (1 - turn), e = sm(t2);
          bx = ax - bw * 0.3 + Math.sin(e * Math.PI) * W * 0.12; by = lerp(wy, H * 1.05 - gTop, Math.pow(e, 1.6));
          flip = Math.cos(e * Math.PI); bsc = lerp(0.8, 3.2, Math.pow(e, 2)); spray = 1;
          if (Math.abs(flip) < 0.08) flip = flip < 0 ? -0.08 : 0.08;
        }
        var fade = Math.min(sm(ub / 0.06), 1);
        show(boat, fade); put(boat, bx, by, 0, flip.toFixed(3), bsc);
        show(bs, spray * fade); put(bs, bx - flip * bw * 0.46 * bsc, by + bh * 0.1 * bsc, 0, flip > 0 ? -1 : 1, (0.7 + 0.3 * Math.abs(flip)) * bsc);
        var bu = (ub - turn - 0.08) / 0.3;                                  /* the spray that hits the screen */
        if (bu > 0) { show(burst, Math.min(1, bu * 3) * (1 - sm((bu - 0.7) / 0.3))); put(burst, bx, by - bh * bsc * 0.4, 0, 1, 0.8 + Math.pow(bu, 1.5) * 9); }
        else show(burst, 0);
      }
    }
    /* the splash: a wave rises and covers the scene, then the page carries on below it */
    if (wave) {
      var w = sm(win(p, 0.95, 1)), wh = wave.offsetHeight, top = H - w * (H + wh * 0.35);
      wave.style.transform = 'translateY(' + top.toFixed(1) + 'px)';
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

  var raf = 0, ps = -1, last = 0;
  function target() { var top = rest(jr); return clamp(-top / Math.max(1, jr.offsetHeight - innerHeight), 0, 1); }
  function frame(now) {
    var dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    var vh = innerHeight, y = scrollY, max = Math.max(1, root.scrollHeight - vh);
    bar.style.scale = (y / max).toFixed(4) + ' 1';
    if (jr) {
      if (pin.offsetWidth !== G.W || pin.offsetHeight !== G.H) layout(pin.offsetWidth, pin.offsetHeight);
      var t = target();
      ps = ps < 0 ? t : ps + (t - ps) * (1 - Math.exp(-dt * 7));      /* glide toward the scroll position */
      if (Math.abs(t - ps) < 0.0002) ps = t;
      var top = rest(jr);
      if (top < vh && top + jr.offsetHeight > 0) scene(ps);
    }
    scrubs.forEach(function (s) {
      var tt = rest(s[0]), own = s[0].offsetHeight;
      if (tt > vh + 300 || tt + own < -300) return;
      s[1](clamp((vh - tt) / (vh + own), 0, 1), s[0]);
    });
    gears.forEach(function (g, i) { g.style.rotate = ((i % 2 ? -1 : 1) * y * 0.22) + 'deg'; });
    raf = requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf) { last = 0; raf = requestAnimationFrame(frame); } });
  raf = requestAnimationFrame(frame);
  window.__rcScene = function (p) { layout(pin.offsetWidth, pin.offsetHeight); ps = p; scene(p); };   /* testing hook */

  /* ---- reveals: each block plays once as it comes into view ---- */
  var plays = [];
  function reveal(el, prep, play) { if (!el) return; prep(el); plays.push([el, play]); }
  $$('.h-title').forEach(function (t) {
    var ch = split(t);
    reveal(t, function () { ch.forEach(function (c) { c.style.transform = 'translateY(115%)'; }); },
      function () { animate(ch, { translateY: ['115%', '0%'], duration: 900, delay: stagger(24), ease: 'outExpo' }); });
  });
  reveal($('#ladder'), function (l) {
    $$('.rung', l).forEach(function (r) { r.style.opacity = 0; }); $$('.gear', l).forEach(function (g) { g.style.transform = 'scale(0)'; });
  }, function () {
    var l = $('#ladder');
    animate($$('.rung', l), { opacity: [0, 1], translateY: [60, 0], duration: 1100, delay: stagger(140), ease: 'outExpo',
      onComplete: function () { $$('.rung', l).forEach(function (r) { r.style.transform = ''; }); } });
    animate($$('.gear', l), { scale: [0, 1], rotate: [-120, 0], duration: 1200, delay: stagger(140, { start: 240 }), ease: SPRING });
  });
  $$('.h-list li').forEach(function (li) {
    reveal(li, function () { li.style.opacity = 0; },
      function () { animate(li, { opacity: [0, 1], translateX: [-40, 0], duration: 800, ease: 'outExpo' }); });
  });
  $$('#you, .h-form').forEach(function (c) {
    reveal(c, function () { c.style.opacity = 0; },
      function () { animate(c, { opacity: [0, 1], translateY: [50, 0], duration: 1000, ease: 'outExpo', onComplete: function () { c.style.transform = ''; } }); });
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
