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
  /* ---- watercolour water FX, all drawn in code (2026-12-07): the boat's wake on the lake (a canvas inside the ground,
     under the boat) and the splash (a canvas over the scene): droplets thrown up in the U-turn, then blots on the "lens" */
  var wakeC = document.createElement('canvas'), fxC = document.createElement('canvas');
  wakeC.style.cssText = 'position:absolute;left:0;top:0;z-index:3;pointer-events:none';
  fxC.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;z-index:6;pointer-events:none';
  if (ground) ground.appendChild(wakeC);
  if (pin) pin.appendChild(fxC);
  var wx = wakeC.getContext('2d'), fxg = fxC.getContext('2d'), DPR = Math.min(1, window.devicePixelRatio || 1), fxOn = false, wkOn = false;   /* 1x at most, and allocated only while drawn
     (2026-12-10: the two full-screen canvases at devicePixelRatio were most of the tab's ~1 GB of GPU memory) */
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }   /* repeatable noise */
  var DROPS = [], BLOOMS = [];
  function splat(size, seed, lobes, pale) {
    var dc = document.createElement('canvas'); dc.width = dc.height = size; var g = dc.getContext('2d'), c0 = size / 2, r0 = size * 0.3, n = 40;
    function shape(sc) {
      g.beginPath();
      for (var i = 0; i <= n; i++) {
        var an = i / n * Math.PI * 2, j = i % n;
        var rr = r0 * sc * (1 + 0.16 * Math.sin(an * lobes + seed) + 0.1 * Math.sin(an * (lobes + 3) + seed * 1.7) + 0.12 * (rnd(seed * 97 + j) - 0.5));
        var x = c0 + Math.cos(an) * rr, y = c0 + Math.sin(an) * rr;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.closePath();
    }
    g.filter = 'blur(' + (size * 0.025).toFixed(1) + 'px)';           /* the wash bleeds into the paper */
    shape(1.06); g.fillStyle = pale ? 'rgba(214,234,243,0.22)' : 'rgba(120,175,200,0.35)'; g.fill();
    g.filter = 'none';
    var gr = g.createRadialGradient(c0 - r0 * 0.2, c0 - r0 * 0.2, 0, c0, c0, r0 * 1.15);
    gr.addColorStop(0, pale ? 'rgba(246,251,253,0.30)' : 'rgba(214,234,242,0.5)'); gr.addColorStop(0.7, pale ? 'rgba(206,230,240,0.30)' : 'rgba(150,196,214,0.55)');
    gr.addColorStop(1, pale ? 'rgba(96,152,188,0.6)' : 'rgba(72,124,160,0.7)');
    shape(1); g.fillStyle = gr; g.fill();
    g.lineWidth = Math.max(1, size * 0.012); g.strokeStyle = 'rgba(58,104,140,0.5)'; g.stroke();   /* the hard pigment edge a drying drop leaves */
    for (var k2 = 0; k2 < (pale ? 3 : 7); k2++) {                                    /* little satellite flecks */
      var a2 = rnd(seed * 13 + k2) * Math.PI * 2, d2 = r0 * (1.25 + rnd(seed * 7 + k2) * 0.5), rs = r0 * (0.05 + rnd(seed * 3 + k2) * 0.1);
      g.fillStyle = 'rgba(90,145,180,0.55)'; g.beginPath(); g.arc(c0 + Math.cos(a2) * d2, c0 + Math.sin(a2) * d2, rs, 0, Math.PI * 2); g.fill();
    }
    return dc;
  }
  for (var dv = 0; dv < 8; dv++) { DROPS.push(splat(128, dv + 1, 3 + dv % 3, false)); BLOOMS.push(splat(256, dv + 20, 4 + dv % 3, true)); }
  function fitFX(W, H) {
    fxOn = wkOn = false; fxC.width = fxC.height = wakeC.width = wakeC.height = 0;   /* allocated in scene() only while drawn */
    wakeC.style.width = W + 'px'; wakeC.style.height = G.gh + 'px';
  }
  var fill = null;
  if (wave) {
    fill = document.createElement('div');
    fill.className = 'h-wash';                 /* a see-through wash cut to the wave's own outline, laid OVER it: no flat block
                                                  behind the wave, so no hard line through its dips (Micah 2026-12-10) */
    fill.style.transform = 'translateY(300vh)';
    wave.parentNode.insertBefore(fill, wave.nextSibling);
  }
  var LAND = {"trail": [[0, 920], [164, 918], [328, 905], [492, 886], [655, 862], [819, 841], [983, 828], [1147, 829], [1311, 848], [1475, 865], [1579, 875], [1743, 876], [1827, 868], [2150, 717]], "track": [[1490, 467], [1800, 467], [2109, 447], [2419, 460], [2729, 466], [2978, 473], [3288, 461], [3598, 454], [3907, 455], [4217, 465]], "launch": [2150, 727], "tree": [1595, 440], "water": 650};
  /* Brophy front lawn (2026-12-08): the campus layer (campus.webp) spans the whole strip, 4488 x CH.hu strip units, its
     bottom at strip y CH.bot: 2nd hall (left edge) | walkway | left hall with the open arch the car drives out of
     (CH.arch) | bell tower (foot = LAND.tree, top CH.top) | chapel nave | covered walkway to the end under a mountain line.
     arcade_front.webp = the walkway's front piers, in front of the car once it lands behind them (CH.a0.., CH.af) */
  var CH = { hu: 1683, bot: 500, top: -1010, arch: [1260, 440], sArch: 0.36, a0: 1460, af: 490, ah: 326,
    tt: [1471.5, -1680.1, 246.5, 1157.1], orb: -1010 };   /* tt = tower_top.webp (x, y, w, h): the bell tower made extra tall (2026-12-08) so the
    aircraft fly past it as the camera sinks; orb = where the FPV drone's laps are measured from (the old tower top).
    2026-12-10, Micah: more compact vertically, tower less exaggerated: tower_top sits 660 units (two shaft sections) lower,
    its plain bottom section covering campus2's shaft, and the camera drops less (DROP) */
  /* the arcade's piers (arcade_front.webp: 33 px wide every 122.7 px from x 106; 2271 px = 3028 units). pierFrom(x, 'left')
     = clip line (mid-opening, left of the pier) of the first pier whose left edge is past x; 'right' = first whose right edge is */
  function pierFrom(x, side) {
    var u = 3028 / 2271, i = Math.max(0, Math.ceil(((x - CH.a0) / u - 106 - (side === 'right' ? 33 : 0)) / 122.7));
    return CH.a0 + (106 + i * 122.7 - 45) * u;
  }   /* the trail ends up the ramp at the tip of the near shore */
  var STRIP = 0;   /* set from the image */
  var DROP = 2.55;                                /* the camera sinks DROP screen-heights */
  var G = {};                                    /* layout, recomputed on resize */
  function layout(W, H) {
    var pano = $('.h-pano'); STRIP = (pano.naturalWidth || +pano.getAttribute('width')) / (pano.naturalHeight || +pano.getAttribute('height'));
    G.W = W; G.H = H;
    G.fw = Math.max(W, H * 1.5); G.fh = G.fw / 1.5;
    G.fx = W >= H * 1.15 ? Math.min(0, W * 0.49 - G.fw * 0.555) : W / 2 - G.fw * 0.324;   /* keep the logo clear of the title; centred on phones */
    G.fy = Math.min(0, H * (W >= H * 1.15 ? 0.48 : W >= H * 0.8 ? 0.4 : 0.3) - G.fh * 0.45);   /* tall screens: the logo sits higher, clear of the title */
    frameEl.style.width = G.fw + 'px';
    G.gh = H * 0.84; G.gw = G.gh * STRIP; G.k = G.gh / 1024;    /* the painted landscape strip */
    ground.style.height = G.gh + 'px'; ground.style.width = G.gw + 'px';
    G.hz = LAND.tree[1] * G.k;                                   /* where the tree stands */
    G.th = CH.hu * G.k; tree.style.height = G.th + 'px'; tree.style.width = G.gw + 'px';
    tree.style.transform = 'translate(0px,' + ((CH.bot - CH.hu) * G.k).toFixed(1) + 'px)';
    var ttop = $('.h-towertop');
    if (ttop) { ttop.style.width = (CH.tt[2] * G.k) + 'px'; ttop.style.height = (CH.tt[3] * G.k) + 'px';
      ttop.style.transform = 'translate(' + (CH.tt[0] * G.k).toFixed(1) + 'px,' + (CH.tt[1] * G.k).toFixed(1) + 'px)'; }
    $$('.h-arcade').forEach(function (arc) { arc.style.height = (CH.ah * G.k) + 'px'; arc.style.width = ((4488 - CH.a0) * G.k) + 'px';
      arc.style.transform = 'translate(' + (CH.a0 * G.k).toFixed(1) + 'px,' + ((CH.af - CH.ah) * G.k).toFixed(1) + 'px)'; });
    var ax = CH.arch[0];
    /* the car's route (2026-12-08, Micah: "drive out of the gate better and have a path coming from that gate"): from the
       dark inside of the iron gate, straight out toward us, then a smooth curve down the lawn onto the trail to the kicker.
       The control points are smoothed (Catmull-Rom) so the car and the dirt path drawn under it follow the same line. */
    var ctl = [[ax, CH.arch[1] - 30], CH.arch, [ax + 6, 520], [ax + 40, 640], [ax + 110, 760]].concat(LAND.trail.filter(function (q) { return q[0] > ax + 190; }));
    G.route = [];
    for (var ci = 0; ci < ctl.length - 1; ci++) {
      var c0 = ctl[Math.max(0, ci - 1)], c1 = ctl[ci], c2 = ctl[ci + 1], c3 = ctl[Math.min(ctl.length - 1, ci + 2)];
      for (var cs = 0; cs < 8; cs++) { var t = cs / 8, t2 = t * t, t3 = t2 * t;
        G.route.push([0, 1].map(function (d) { return 0.5 * (2 * c1[d] + (c2[d] - c0[d]) * t + (2 * c0[d] - 5 * c1[d] + 4 * c2[d] - c3[d]) * t2 + (3 * c1[d] - c0[d] - 3 * c2[d] + c3[d]) * t3); })); }
    }
    G.route.push(ctl[ctl.length - 1]);
    drawPath(G.route.filter(function (q) { return q[0] < LAND.launch[0] - 260; }), G.k);   /* stops short of the kicker ramp */
    G.routeL = [0]; for (var ri = 1; ri < G.route.length; ri++) G.routeL.push(G.routeL[ri - 1] + Math.hypot(G.route[ri][0] - G.route[ri - 1][0], G.route[ri][1] - G.route[ri - 1][1]));
    G.tx = LAND.tree[0] * G.k;
    G.pan0 = clamp(Math.min(G.tx - W * 0.42, CH.arch[0] * G.k - Math.max(W * 0.12, 95)), 0, G.gw - W);   /* tower left of centre, the gate always in view; Loyola Academy runs off the left edge */
    far.forEach(function (o) { o.style.width = (+o.getAttribute('data-w') * Math.min(W, H * 1.7)) + 'px'; });
    fitFX(W, H);
    if (wave) { wave.style.height = Math.min(W * 1.04 * 567 / 1400, H * 0.6).toFixed(1) + 'px'; wave.style.objectFit = 'cover'; wave.style.objectPosition = '50% 0';
      fill.style.height = wave.style.height; }
  }
  var J = [                                      /* sky actors, in screen space */
    { a: 'plane', w: [0.28, 0.44], kf: [[0, 0.88, 'B'], [0.5, 0.8, 0.5], [1, 0.66, 'T']] },
    { a: 'jet', w: [0.36, 0.52], kf: [[0, 'L', 0.74], [0.5, 0.45, 0.66], [1, 'R', 0.56]], rot: function (r) { return clamp(r, -14, 4); } },
    { a: 'drone', w: [0.31, 0.5], kf: [[0, 'L', 0.34], [0.45, 0.2, 0.28], [1, 'L', 0.16]], rot: function (r, vx) { return clamp(vx / 600, -1, 1) * 8; } }
  ];   /* the helicopter is not a sky actor any more: it circles the tall bell tower (scene(), after the FPV drone) */
  /* the dirt path from the gate, under the car: a tapering ribbon along G.route (narrow in the gateway, wide near us) */
  function drawPath(R, k) {
    var svg = $('.h-path');
    if (!svg) {
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'h-path'); svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = '<path class="p-edge"/><path class="p-fill"/><path class="p-rut"/>';
      var chapel = $('.h-chapel'); chapel.parentNode.insertBefore(svg, chapel.nextSibling);
    }
    svg.setAttribute('width', G.gw); svg.setAttribute('height', G.gh); svg.setAttribute('viewBox', '0 0 4488 1024');
    function ribbon(grow) {
      var Lft = [], Rgt = [];
      R.forEach(function (q, i) {
        var a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
        var w = (18 + 62 * clamp((q[1] - CH.arch[1] + 30) / 420, 0, 1)) * grow * Math.min(1, (R.length - 1 - i) / 6 + 0.25);   /* fades out into the grass at its end */
        Lft.push((q[0] - dy / n * w).toFixed(1) + ',' + (q[1] + dx / n * w).toFixed(1));
        Rgt.push((q[0] + dy / n * w).toFixed(1) + ',' + (q[1] - dx / n * w).toFixed(1));
      });
      return 'M' + Lft.join('L') + 'L' + Rgt.reverse().join('L') + 'Z';
    }
    $('.p-edge', svg).setAttribute('d', ribbon(1.18));
    $('.p-fill', svg).setAttribute('d', ribbon(1));
    $('.p-rut', svg).setAttribute('d', 'M' + R.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L'));
  }
  function carAt(u, W, H) {
    var k = G.k, cw = ACT.car ? ACT.car.offsetWidth : 300, L0 = LAND.launch[0] * k, Ly = LAND.launch[1] * k;
    var land = LAND.launch[0] + 460, Tx = land * k, Ty = yAt(LAND.track, land) * k + 6, x, y, s = 1, pitch = 0, air = 0;
    if (u < 0.42) {                                                           /* out of the chapel's arch, down the lawn, along the trail */
      var t = Math.pow(clamp((u - 0.15) / 0.27, 0, 1), 1.1), RL = G.routeL,   /* waits in the arch until the camera has come down to it */ L = t * RL[RL.length - 1], i = 1;
      while (i < RL.length - 1 && RL[i] < L) i++;
      var a0 = G.route[i - 1], a1 = G.route[i], f = clamp((L - RL[i - 1]) / Math.max(1, RL[i] - RL[i - 1]), 0, 1);
      x = lerp(a0[0], a1[0], f) * k; y = lerp(a0[1], a1[1], f) * k + 10;
      s = lerp(CH.sArch, 1, sm(clamp((y / k - CH.arch[1] + 30) / 400, 0, 1)));   /* small in the gateway, full size on the lawn */
      pitch = clamp(Math.atan2(a1[1] - a0[1], a1[0] - a0[0]) * D * 0.45, -16, 16);
    } else if (u < 0.62) {                                                    /* the jump, shrinking into the distance */
      var tj = (u - 0.42) / 0.2, hgt = H * 0.22; x = lerp(L0, Tx, tj); y = lerp(Ly, Ty, tj) - 4 * hgt * tj * (1 - tj);
      s = lerp(1, 0.5, sm(tj)); air = 1; pitch = -18 * (1 - 2 * tj);
    } else {                                                                  /* along the far bank */
      var tb = (u - 0.62) / 0.38; x = Tx + tb * W * 1.7; y = yAt(LAND.track, x / k) * k + 6; s = 0.5;
    }
    var spin = x / (cw * 0.125 * s) * D + air * 900;
    return { x: x, y: y, s: s, pitch: pitch, spin: spin };
  }
  function boatPath(W, H, k, panF, gTop, bw) {
    /* the U-turn loops round the Bronco fountain (2026-12-08): the statue stands at the turn's centre (Xc, depth sdep),
       so the boat runs up behind it, swings round its right side and comes back in front of it, toward us.
       R keeps the hull clear of the statue body (half-width shalf) at the far right of the loop, where the boat
       changes layer from behind the statue to in front of it; on narrow screens the loop moves left to fit. */
    var S = { PX: 1720 * k, wy: LAND.water * k, ybot: H * 1.08 - gTop, UA: 0.4, UB: 0.72, D0: -0.21, D1: 0.5, sdep: 0.2 };   /* D0 = the run-up's depth (up behind the statue, 2026-12-08: it used to plough through the base), sdep = the statue's */
    S.W = W; S.bh = Math.min(H * 0.32, W * 0.42); S.shalf = S.bh * 0.3;   /* horse + base; the pool reaches ~0.5 bh */
    S.R = Math.max(W * 0.2, S.shalf + bw * 0.55 + W * 0.02);
    S.Xc = Math.min(panF + W * 0.42, panF + W - S.R - bw * 0.75); S.dist = Math.max(W * 0.3, S.Xc - S.PX);
    S.v = Math.PI * S.R / (S.UB - S.UA);              /* speed through the turn */
    S.m = Math.min(2.5, S.v * S.UA / S.dist);        /* the run-up ends at exactly that speed (cubic ease from rest) */
    return S;
  }
  function boatAt(S, u) {
    var x, th = 0, dep;
    if (u < S.UA) { var t = u / S.UA; x = S.PX + S.dist * ((S.m - 2) * t * t * t + (3 - S.m) * t * t); }
    else if (u < S.UB) { th = (u - S.UA) / (S.UB - S.UA) * Math.PI; x = S.Xc + S.R * Math.sin(th); }
    else { th = Math.PI; x = S.Xc - S.v * 0.7 * (u - S.UB); }
    dep = u < S.UA ? S.D0 : u < S.UB ? S.D0 + Math.pow((1 - Math.cos(th)) / 2, 1.3) * (S.D1 - S.D0) : S.D1 + (u - S.UB) / (1 - S.UB) * (1.1 - S.D1);   /* tight loop round the statue, then out at us */
    var flip = Math.cos(th); if (Math.abs(flip) < 0.08) flip = flip < 0 ? -0.08 : 0.08;
    return { x: x, y: lerp(S.wy, S.ybot, dep), sc: lerp(0.8, 3.2, Math.pow(clamp(dep, 0, 1), 1.8)) * (dep < 0 ? 1 + dep * 0.6 : 1), flip: flip, th: th, dep: dep, behind: th < Math.PI / 2 };
  }
  function drawWake(S, ub, now, pan, bw, bh) {
    var c = wx;
    if (ub <= 0) {                                   /* parked: slow rings lapping round the hull */
      var b0 = boatAt(S, 0);
      for (var r = 0; r < 3; r++) {
        var ph = ((now / 2600) + r / 3) % 1;
        c.strokeStyle = 'rgba(255,255,255,' + (0.35 * (1 - ph)).toFixed(3) + ')'; c.lineWidth = 1.5;
        c.beginPath(); c.ellipse(b0.x - pan, b0.y + bh * 0.28 * b0.sc, bw * b0.sc * (0.45 + ph * 0.35), bh * b0.sc * (0.14 + ph * 0.1), 0, 0, Math.PI * 2); c.stroke();
      }
      return;
    }
    var N = 46, L = [], Rr = [], C = [];
    for (var i = 0; i <= N; i++) {                   /* points the stern passed, newest first */
      var u = ub - i * 0.006; if (u < 0) break;
      var a = boatAt(S, u), a2 = boatAt(S, Math.max(0, u - 0.002));
      var hx = a.x - a2.x, hy = a.y - a2.y, hl = Math.hypot(hx, hy);
      if (hl < 0.01) { hx = 1; hy = 0; } else { hx /= hl; hy /= hl; }
      var sx = a.x - hx * bw * 0.42 * a.sc - pan, sy = a.y + bh * 0.25 * a.sc;
      var age = i / N, spread = bw * a.sc * (0.08 + age * 0.75), sq = 0.35;   /* the V opens with age, flattened onto the water */
      L.push([sx - hy * spread, sy + hx * spread * sq, age, a.sc]); Rr.push([sx + hy * spread, sy - hx * spread * sq, age, a.sc]); C.push([sx, sy, age, a.sc]);
    }
    c.lineCap = 'round';
    [L, Rr].forEach(function (arm) {                  /* the two arms of the V: a few loose washes, not one hard line */
      for (var pass = 0; pass < 3; pass++) for (var j = 1; j < arm.length; j++) {
        var A0 = arm[j - 1], A1 = arm[j], al = Math.pow(1 - A1[2], 1.3) * (pass ? 0.28 : 0.75);
        c.strokeStyle = 'rgba(255,255,255,' + al.toFixed(3) + ')'; c.lineWidth = (pass ? 7 : 2.6) * A1[3] * (1 + A1[2]);
        c.beginPath(); c.moveTo(A0[0] + pass * 1.5, A0[1] + pass); c.lineTo(A1[0] + pass * 1.5, A1[1] + pass); c.stroke();
      }
    });
    for (var j2 = 0; j2 < C.length; j2++) {          /* churned foam straight behind the stern */
      var P = C[j2], fa = Math.pow(1 - P[2], 1.5) * 0.5, rr2 = bw * 0.07 * P[3] * (1 + P[2] * 2);
      c.fillStyle = 'rgba(250,252,252,' + fa.toFixed(3) + ')';
      c.beginPath(); c.ellipse(P[0] + (rnd(j2) - 0.5) * rr2, P[1], rr2 * 1.6, rr2 * 0.5, 0, 0, Math.PI * 2); c.fill();
    }
  }
  function drawSpray(S, ub, now, pan, gTop, bw, bh) {
    /* little watercolour droplets flicked off both sides of the hull, more as it picks up speed; they keep
       splashing (on the clock) even while the page is still, because the boat never stops */
    var c = fxg, b = boatAt(S, ub), b2 = boatAt(S, Math.max(0, ub - 0.004));
    var hx = b.x - b2.x, hy = b.y - b2.y, hl = Math.hypot(hx, hy) || 1, spd = clamp(hl / (S.W * 0.006), 0.25, 1.6);
    hx /= hl; hy /= hl;
    var go = clamp(ub / 0.1, 0, 1);
    if (b.behind) go *= clamp((Math.abs(b.x - S.Xc) - S.shalf) / (bw * 0.5 * b.sc), 0, 1);   /* hidden behind the statue */
    var cx = b.x - pan, cy = b.y + gTop + bh * 0.22 * b.sc, sc = b.sc;
    for (var i = 0; i < 34; i++) {
      var ph = (now / (430 + rnd(i) * 260) + rnd(i + 11)) % 1;              /* each drop's own life, 0..1 */
      var side = i % 2 ? 1 : -1, along = (rnd(i + 20) - 0.15) * bw * 0.32 * sc;
      var x0 = cx + hx * along, y0 = cy + hy * along;
      var back = (0.2 + rnd(i + 30) * 0.6) * bw * 0.5 * sc * spd, up = (0.15 + rnd(i + 40) * 0.35) * bh * 1.6 * sc * spd;
      var out = side * (0.1 + rnd(i + 50) * 0.3) * bh * 0.6 * sc;
      var x = x0 - hx * back * ph - hy * out * ph, y = y0 - hy * back * ph + hx * out * ph * 0.4 - up * ph + up * 1.4 * ph * ph;
      var sz = bw * sc * (0.025 + rnd(i + 60) * 0.035) * (1 - ph * 0.4);
      c.globalAlpha = go * Math.min(1, spd) * Math.sin(ph * Math.PI) * 0.9;
      c.drawImage(DROPS[i % DROPS.length], x - sz / 2, y - sz / 2, sz, sz);
    }
    c.globalAlpha = 1;
  }
  function drawSplash(S, ub, W, H, pan, gTop, bw, bh) {
    var c = fxg, ND = 130, from = S.UA + (S.UB - S.UA) * 0.45;
    for (var i = 0; i < ND; i++) {                   /* a sheet of spray off the outside of the turn, at us */
      var born = from + (1 - from) * 0.85 * rnd(i + 3), age = (ub - born) / 0.12;
      if (age <= 0 || age >= 1) continue;
      var b = boatAt(S, born), x0 = b.x - pan - b.flip * bw * 0.3 * b.sc, y0 = b.y + gTop;
      var vx = (rnd(i + 50) - 0.5) * W * 0.6, vy = -(0.14 + rnd(i + 90) * 0.36) * H, gz = H * 1.1;
      var x = x0 + vx * age, y = y0 + vy * age + gz * age * age, sz = bw * b.sc * (0.05 + rnd(i + 7) * 0.09) * (1 + age * 2.4);
      c.globalAlpha = Math.min(1, (1 - age) * 1.8) * 0.9;
      c.save(); c.translate(x, y); c.rotate(Math.atan2(vy + 2 * gz * age, vx)); c.drawImage(DROPS[i % DROPS.length], -sz * 0.65, -sz / 2, sz * 1.3, sz); c.restore();
    }
    c.globalAlpha = 1;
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
    /* far clouds; the ones over the lake (data-wind) drift on the wind, slide back with parallax as the camera pans after
       the car, and wrap round, so they pass by instead of tagging along (Micah 2026-12-07) */
    var dpan = (G.pan === undefined ? G.pan0 : G.pan) - G.pan0;
    far.forEach(function (o, i) {
      var ow = o.offsetWidth, oh = o.offsetHeight, wind = o.getAttribute('data-wind');
      var x = +o.getAttribute('data-x') * W, y = +o.getAttribute('data-y') * H - cam * 0.72;
      if (wind === null) x += (i % 2 ? -1 : 1) * (p * W * 0.12 + Math.sin(now / (11000 + i * 1700) + i) * W * 0.02);
      else {
        var span = W + ow * 1.2;
        x += +wind * W * now / 1000 - dpan * 0.22;
        x = ((x + ow * 0.6) % span + span) % span - ow * 0.6;
        y += Math.sin(now / 5200 + i) * H * 0.006;
      }
      o.style.transform = 'translate(' + (x - ow / 2).toFixed(1) + 'px,' + (y - oh / 2).toFixed(1) + 'px)' + (o.hasAttribute('data-flip') ? ' scaleX(-1)' : '');
    });
    /* sky actors */
    J.forEach(function (j) {
      var el = ACT[j.a]; if (!el) return;
      var u = win(p, j.w[0], j.w[1]);
      if (u <= 0 || u >= 1) { show(el, 0); return; }
      show(el, fadeIO(u, 0.06)); fly(el, j.kf, u, W, H, j.rot);
    });
    /* the ground: rises into view; the camera follows the car once it is on the move */
    var k = G.k, cw = ACT.car ? ACT.car.offsetWidth : 300, UC0 = 0.6, UC1 = 0.97, uc = win(p, UC0, UC1), c = carAt(clamp(uc, 0, 1), W, H);
    /* the camera follows the car, then glides to a stop (no jolt) so the car drives off in the background */
    var PA = 0.83, PD = 0.035, pe = p < PA ? p : PA + 2 * PD * (function (x) { return x - x * x / 2; })(Math.min(1, (p - PA) / (2 * PD)));
    var cf = carAt(clamp(win(pe, UC0, UC1), 0, 1), W, H);
    var pan = uc <= 0 ? G.pan0 : clamp(Math.max(G.pan0, cf.x - W * 0.42), 0, G.gw - W);
    G.pan = pan;
    var gTop = (DROP + 1) * H - G.gh - cam;
    ground.style.transform = 'translate(' + (-pan).toFixed(1) + 'px,' + gTop.toFixed(1) + 'px)';
    /* the FPV drone laps the bell tower, working down it as the camera sinks: behind the tower on the far half of each lap */
    var f = ACT.fpv, uf = win(p, 0.47, 0.61);
    if (f) {
      if (uf <= 0 || uf >= 1) show(f, 0);
      else {
        var th = Math.PI * 1.5 + uf * Math.PI * 2, fx = G.tx, fy = clamp(H * 0.36 - gTop, (CH.orb - 300) * k, -560 * k);   /* round the bell tower: one lap, starting and ending behind the shaft
           bit (2026-12-10, Micah: it went round an extra time), it holds about a third of the way down the screen so the
           whole lap is seen, but never below y -560, 150 units over the nave's crest, so the far half of the lap is only ever behind
           the tower's shaft, never behind (through) a wall. The heli circles first (p 0.34-0.5), so only one is lapping at a time */
        var front = Math.sin(th) > 0;
        f.style.zIndex = front ? 3 : 1; tree.style.zIndex = 2;
        show(f, 1);   /* no fade: the lap starts and ends right behind the shaft, so it appears from and vanishes behind the tower */
        put(f, fx + Math.cos(th) * 260 * k, fy + Math.sin(th) * 40 * k + Math.sin(th * 0.5) * 30 * k, -Math.sin(th) * 10, -Math.sin(th) >= 0 ? 1 : -1, 0.91 + 0.09 * Math.sin(th));   /* depth scale with no jump at the front/back switch */
      }
    }
    /* the helicopter circles the tall bell tower too (2026-12-08, Micah: "make the helicopter circle the chapel like the
       plane does"), higher up its shaft and earlier in the drop: it holds about a third of the way down the screen while
       the camera sinks past the tower, behind the shaft on the far half of each lap */
    var hl = ACT.heli, uh = win(p, 0.34, 0.5);
    if (hl) {
      if (uh <= 0 || uh >= 1) show(hl, 0);
      else {
        var hth = Math.PI * 1.5 + uh * Math.PI * 2, hfront = Math.sin(hth) > 0;
        var hy = clamp(H * 0.32 - gTop, (CH.tt[1] + 430) * k, (CH.orb + 200) * k);   /* the belfry and below, where the tower is wide enough to hide it */
        hl.style.zIndex = hfront ? 3 : 1;
        show(hl, 1);   /* like the drone: comes out from behind the tower and goes back behind it, no fading in mid-air */
        put(hl, G.tx + Math.cos(hth) * Math.min(340 * k, W * 0.36), hy + Math.sin(hth) * 50 * k, 3 - Math.sin(hth) * 6, -Math.sin(hth) >= 0 ? 1 : -1, 0.85 + 0.15 * Math.sin(hth));   /* smaller at the back, so it hides wholly behind the shaft */
      }
    }
    /* the car: along the winding trail, off the kicker at the water's edge, over the lake to the far bank, then along it */
    var car = ACT.car;
    if (car) {
      if (uc <= 0) show(car, 0);
      else {
        var ch = car.offsetHeight;
        show(car, clamp((uc - 0.1) / 0.03, 0, 1));
        car.style.zIndex = 6;
        /* in the shade of the gateway until it rolls out into the sun */
        var lit = clamp((c.y / k - CH.arch[1] + 20) / 70, 0, 1);
        if (uc >= 0.42) lit = 1;   /* the gate's shade only matters on the way out of it: the jump lifts the car above the gate's
           line, which used to fade it back to black mid-air (Micah 2026-12-10) */
        car.style.filter = lit < 1 ? 'brightness(' + (0.25 + 0.75 * lit).toFixed(2) + ')' : '';
        /* through the arcade, not popping behind it: from the moment it crosses the pier line (uc 0.56), the piers ahead of
           it are drawn over it (.h-arcade-f, a clipped copy above the car) and the ones it is still over stay under it, so
           its nose goes behind the next pier while its tail is still in front of the last one. A pier only moves to the
           front layer once it is clear of the car, so nothing ever jumps. */
        var arf = $('.h-arcade-f');
        if (arf) {
          var cl = c.x / k - cw * 0.43 * c.s / k, cr = c.x / k + cw * 0.49 * c.s / k, bnd = Infinity;
          if (uc > 0.56) {
            if (G.arcB0 === undefined) G.arcB0 = pierFrom(cr, 'left');   /* first pier wholly ahead of the car as it crosses */
            bnd = Math.max(G.arcB0, pierFrom(cl, 'right'));             /* ...then every pier not yet behind its tail */
          } else G.arcB0 = undefined;
          arf.style.clipPath = bnd === Infinity ? 'inset(0 0 0 100%)' : 'inset(0 0 0 ' + Math.max(0, (bnd - CH.a0) * k).toFixed(1) + 'px)';
        }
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
    /* the boat: parked at the left end of the lake from the start, it pulls away alongside the car, never stops,
       swings into one smooth U-turn toward us (the water runs to the bottom of the picture past the ramp) and
       splashes the screen; a watercolour wake trails it */
    var boat = ACT.boat, U0 = 0.75, U1 = 0.975, ub = win(p, U0, U1), bs = ACT.bsplash;
    if (ACT.burst) show(ACT.burst, 0);
    var wkNeed = !!boat && ub < 1 && p > 0.7, fxNeed = wkNeed && ub > 0;   /* the canvases hold memory only while the boat is on the water */
    if (wkNeed !== wkOn) { wkOn = wkNeed; wakeC.width = wkNeed ? Math.round(W * DPR) : 0; wakeC.height = wkNeed ? Math.round(G.gh * DPR) : 0; }
    if (fxNeed !== fxOn) { fxOn = fxNeed; fxC.width = fxNeed ? Math.round(W * DPR) : 0; fxC.height = fxNeed ? Math.round(H * DPR) : 0; }
    if (wkOn) { wx.setTransform(DPR, 0, 0, DPR, 0, 0); wx.clearRect(0, 0, W, G.gh); wakeC.style.transform = 'translateX(' + pan.toFixed(1) + 'px)'; }
    if (fxOn) { fxg.setTransform(DPR, 0, 0, DPR, 0, 0); fxg.clearRect(0, 0, W, H); }
    if (boat) {
      var bw = boat.offsetWidth, bh = boat.offsetHeight;
      var panF = clamp(Math.max(G.pan0, carAt(clamp(win(PA + PD, UC0, UC1), 0, 1), W, H).x - W * 0.42), 0, G.gw - W);
      var BS = boatPath(W, H, k, panF, gTop, bw);
      /* the Brophy Bronco on its fountain base, in the middle of the boat's loop */
      var bro = $('.h-bronco');
      if (bro) {
        var bh2 = BS.bh; bro.style.height = bh2.toFixed(1) + 'px'; bro.style.width = 'auto';
        var bx = BS.Xc, by = lerp(BS.wy, BS.ybot, BS.sdep);
        bro.style.transform = 'translate(' + (bx - bh2 * 0.46).toFixed(1) + 'px,' + (by - bh2 * 0.87).toFixed(1) + 'px)';
      }
      if (ub >= 1) { show(boat, 0); show(bs, 0); }
      else {
        var b = boatAt(BS, Math.max(0, ub)), bob = Math.sin(now / 700) * 1.5 * (ub <= 0 ? 1 : 0.3);
        show(boat, 1); put(boat, b.x, b.y + bob, 0, b.flip.toFixed(3), b.sc);
        boat.style.zIndex = b.behind ? 4 : 9;   /* behind the statue on the far side of the loop, in front on the near side */
        show(bs, 0);
        if (ub > 0) drawSpray(BS, ub, now, pan, gTop, bw, bh);
        drawWake(BS, ub, now, pan, bw, bh);
        if (ub > 0) drawSplash(BS, ub, W, H, pan, gTop, bw, bh);
      }
    }
    /* the wave: rises out of the boat's wash and stops as the floor of the scene, its foot fading to paper right at
       the bottom of the screen, so "No gear? Drive ours" follows straight under it (Micah 2026-12-07) */
    if (wave) {
      var w = sm(win(p, 0.9, 1)), wh = wave.offsetHeight, top = H + 2 - w * (wh + 2);   /* its bottom edge ends on the screen's */
      wave.style.transform = 'translateY(' + top.toFixed(1) + 'px)';
      fill.style.transform = wave.style.transform;                                     /* the wash rides exactly on the wave */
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
  /* the footer crawler loops on its own (CSS .fl-run) */
  var gears = $$('.rung .gear svg');

  var raf = 0, ps = -1, pv = 0, last = 0;
  function target() { var top = rest(jr); return clamp(-top / Math.max(1, jr.offsetHeight - innerHeight), 0, 1); }
  function frame(now) {
    var dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    var vh = innerHeight, y = scrollY, max = Math.max(1, root.scrollHeight - vh);
    bar.style.scale = (y / max).toFixed(4) + ' 1';
    if (jr) {
      if (pin.offsetWidth !== G.W || pin.offsetHeight !== G.H) layout(pin.offsetWidth, pin.offsetHeight);
      var t = target();
      /* a damped spring toward the scroll position (Micah 2026-12-08): the scene has momentum, so it eases round
         when you change direction and coasts a little after you stop instead of halting dead */
      if (ps < 0) { ps = t; pv = 0; }
      else { var w = 4.2, n = 4, h = dt / n; for (var i = 0; i < n; i++) { pv += (w * w * (t - ps) - 2 * w * pv) * h; ps += pv * h; } ps = clamp(ps, 0, 1); }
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
  window.__rcScene = function (p) { layout(pin.offsetWidth, pin.offsetHeight); ps = p; pv = 0; scene(p); };   /* testing hook */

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
