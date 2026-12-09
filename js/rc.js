/* rc.js - shared by every page of the Brophy RC site (2026-12-04).

   Sign-in is the FPV Club site's own: each page loads
   https://elmagoct.github.io/brophy-fpv-club/config.js first (window.FPV: the token, FPV.post,
   FPV.ui() -> auth.js and its sign-in sheet). Both sites live on elmagoct.github.io, so a pilot
   signed in on one is signed in on the other, and Sign out here signs out there too.

   The RC levels come from the club API, GET/POST /api/rc (brophy-fpv-club-api, rc.mjs):
     RC.board  { drivers:[{slug,name,level,l1,l2,build,l3,auto}], me, pass, of }
     RC.me()   this browser's driver ({slug,name,level}) or null when signed out
     RC.load() re-reads the board (fires 'rc:board' on document)
     RC.post(body) -> the API's JSON (FPV.post: a refused sign-in opens the sheet and resends)
   level is 0 | 1 | 2 | 'mentor' ('mentor' is shown as Level 3 since 2026-12-06). */
(function () {
  var me0 = document.currentScript && document.currentScript.src || '';
  var BASE = me0.replace(/js\/rc\.js(\?.*)?$/, '');
  var FPVSITE = 'https://elmagoct.github.io/brophy-fpv-club/';
  function API() { return (window.FPV && FPV.API) || 'https://brophy-fpv-club-api.netlify.app'; }
  function auth() { return window.FPV && FPV.auth ? FPV.auth() : null; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var path = location.pathname;
  var page = /\/level-1\//.test(path) ? 'l1' : /\/(car|remote)\//.test(path) ? 'car' : /\/mentors\//.test(path) ? 'mentors' : /\/skills\//.test(path) ? 'skills' : 'home';

  var bar = document.createElement('header');
  bar.className = 'sitebar';
  function link(href, key, text, extra) {
    return '<a href="' + BASE + href + '"' + (page === key ? ' aria-current="page"' : '') + (extra || '') + '>' + text + '</a>';
  }
  var ME_HTML = '<div class="sitme">' +
      '<button type="button" class="mebtn" id="rcMe" aria-haspopup="dialog" aria-expanded="false"></button>' +
      '<div class="mepanel" id="rcPanel" role="dialog" aria-label="Profile" hidden></div>' +
    '</div>';
  /* A focus page (2026-12-08, Micah: "when you're doing videos and things specific to a badge, it should just put up a banner that
     says Club RC Cars, for example, with its logo ... there's not like a navigation between the videos and quizzes and stuff other
     than the operator path"): <body data-focus="<resource key>" data-focus-path="<default path>">. The site bar becomes the PATH
     BANNER: the path's art + name, Home, back to that path on the Operator Path, and only that path's own resources (js/paths.js),
     the current one marked. The path is ?from=<path id>, else the page's default, else the cars. */
  var FOCUS = document.body && document.body.getAttribute('data-focus'), PT = window.RC_PATHS;
  var FP = FOCUS && PT ? PT.pick(document.body.getAttribute('data-focus-path')) : '';
  if (FP) {
    var pp = PT.get(FP);
    bar.className = 'pathbar';
    bar.setAttribute('data-path', FP);
    bar.innerHTML =
      '<div class="pb-top">' +
        '<a class="pb-home" href="' + BASE + '" title="Brophy RC home"><img src="' + BASE + 'img/mark.svg" alt=""><span>Home</span></a>' +
        '<a class="pb-id" href="' + PT.back(FP) + '"><img class="pb-art" src="' + BASE + 'img/scene/' + pp.art + '" alt="">' +
          '<span class="pb-name"><small>Operator Path</small><b>' + esc(pp.name) + '</b></span></a>' +
        '<a class="pb-back" href="' + PT.back(FP) + '">&larr; <span>Back to the path</span></a>' +
        ME_HTML +
      '</div>' +
      '<nav class="pb-res" aria-label="' + esc(pp.name) + ' resources">' +
        pp.res.map(function (r) {
          return '<a href="' + PT.href(FP, r.url) + '"' + (r.k === FOCUS ? ' aria-current="page"' : '') + '>' + esc(r.label) + '</a>';
        }).join('') +
      '</nav>';
    document.documentElement.classList.add('focus');
    RC_PATHS.current = FP;
  } else {
    bar.innerHTML =
      '<nav class="sitenav" aria-label="Site">' +
        '<a class="mark" href="' + BASE + '"><img src="' + BASE + 'img/mark.svg" alt=""><span>Brophy RC</span></a>' +
        link('', 'home', 'Home') +
        link('level-1/', 'l1', 'Operator Path') +
        link('car/', 'car', 'Equipment') +
        /* only Level 3s see it (and the page itself says so to anyone else) */
        link('mentors/', 'mentors', 'Check-offs', ' id="rcMentors" hidden') +
      '</nav>' + ME_HTML;
  }
  (document.querySelector('.wrap') || document.body).insertAdjacentElement('afterbegin', bar);
  /* keep the marked resource in view when the row scrolls sideways (phones) */
  var curRes = bar.querySelector('.pb-res [aria-current]');
  if (curRes) { var row = curRes.parentNode; row.scrollLeft = Math.max(0, curRes.offsetLeft - row.clientWidth / 2 + curRes.offsetWidth / 2); }
  var btn = bar.querySelector('#rcMe'), panel = bar.querySelector('#rcPanel'), open = false;

  var RC = window.RC = { board: null, BASE: BASE, FPVSITE: FPVSITE, esc: esc };
  var LEVEL = { 0: 'Not started', 1: 'Level 1', 2: 'Level 2', mentor: 'Level 3' };
  RC.levelName = function (l) { return LEVEL[l] || LEVEL[0]; };
  RC.chip = function (l) {
    var c = l === 'mentor' ? 'mentor' : l === 2 ? 'l2' : l === 1 ? 'l1' : '';
    return '<span class="chip ' + c + '">' + esc(RC.levelName(l)) + '</span>';
  };
  RC.me = function () {
    var a = auth();
    if (!a || !a.pilot) return null;
    var m = RC.board && RC.board.me;
    if (m && m.slug) return m;
    return { slug: a.pilot.slug, name: a.pilot.name, level: 0, pending: true };
  };
  RC.signIn = function () {
    if (window.FPV && FPV.ui) FPV.ui().then(function (A) { A.sheet({ onDone: function () { RC.load(); } }); }, function () {});
  };
  RC.load = function () {
    var h = {}, a = auth();
    if (a && a.token) h['X-Pilot-Token'] = a.token;
    return fetch(API() + '/api/rc', { headers: h, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok) RC.board = j;
      else RC.board = RC.board || { drivers: [], me: null, error: (j && j.error) || 'error' };
    }, function () { RC.board = RC.board || { drivers: [], me: null, error: 'net' }; }).then(function () {
      draw();
      document.dispatchEvent(new CustomEvent('rc:board', { detail: RC.board }));
      return RC.board;
    });
  };
  /* a signed-in GET on /api/rc (the Level 3 review list and photos) */
  RC.get = function (query) {
    var h = {}, a = auth();
    if (a && a.token) h['X-Pilot-Token'] = a.token;
    return fetch(API() + '/api/rc?' + query, { headers: h, cache: 'no-store' }).then(function (r) { return r.json(); });
  };
  RC.post = function (body) {
    if (!window.FPV || !FPV.post) return Promise.reject(new Error('The sign-in script did not load. Reload the page.'));
    return FPV.post('/api/rc', body).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'The club server answered oddly. Try again.' }; });
    });
  };

  function initials(n) {
    var a = String(n || '?').trim().split(/\s+/);
    return ((a[0] || '?').charAt(0) + (a.length > 1 ? a[a.length - 1].charAt(0) : '')).toUpperCase();
  }
  function draw() {
    var m = RC.me();
    var ml = bar.querySelector('#rcMentors'); if (ml) ml.hidden = !(m && m.level === 'mentor');
    btn.innerHTML = m
      ? '<span class="av">' + esc(initials(m.name)) + '</span><span class="t"><b>' + esc(m.pending ? 'Signed in' : RC.levelName(m.level)) + '</b><small>' + esc(m.name) + '</small></span>'
      : '<span class="av none">?</span><span class="t"><b>Sign in</b></span>';
    if (open) drawPanel();
  }
  function drawPanel() {
    var m = RC.me();
    if (!m) { close(); return; }
    var next = m.level === 0 ? '<a class="mgo" href="' + BASE + 'level-1/">Start the Operator Path &rarr;</a>'
      : m.level === 1 ? '<div class="mhint">You drive at 25%, set by a Level 3, and you can race. Next: show skill and responsibility (placing well in a race counts), do a build session (a repair or rebuild) and sign the equipment use waiver. That&rsquo;s Level 2.</div>'
      : m.level === 2 ? '<div class="mhint">You set your own speed. Level 3 has no checklist: the Level 3s pick people who show particular passion and skill, put time into the club and are willing to share resources.</div>'
      : '<a class="mgo" href="' + BASE + 'mentors/">Check people off &rarr;</a>';
    panel.innerHTML =
      '<div class="mh">Brophy RC</div>' +
      '<div class="mname">' + esc(m.name) + '</div>' +
      '<div class="status">' + RC.chip(m.level) + '</div>' + next +
      '<div class="mrow"><span class="msign">Signed in with the club account</span>' +
      '<button type="button" class="mlink" data-act="out">Sign out</button></div>';
  }
  function close() { open = false; panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
  btn.addEventListener('click', function () {
    if (open) { close(); return; }
    if (!RC.me()) { RC.signIn(); return; }
    open = true; panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); drawPanel();
  });
  panel.addEventListener('click', function (e) {
    e.stopPropagation();
    var t = e.target.closest('button');
    if (t && t.getAttribute('data-act') === 'out') {
      close();
      FPV.ui().then(function (A) { A.signOut(); }, function () { FPV.signedOut(); document.dispatchEvent(new CustomEvent('auth:change', { detail: null })); });
    }
  });
  document.addEventListener('click', function (e) { if (open && e.target.isConnected && !bar.querySelector('.sitme').contains(e.target)) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) { close(); btn.focus(); } });
  /* signed in or out here or on another tab (config.js fires it) */
  document.addEventListener('auth:change', function () { RC.board = RC.board && { drivers: RC.board.drivers, me: null }; draw(); RC.load(); });

  /* the footer line every page shares */
  var foot = document.querySelector('footer');
  if (foot && !foot.querySelector('.sitelinks')) {
    var s = document.createElement('span'); s.className = 'sitelinks';
    s.innerHTML = 'Part of the <a href="' + FPVSITE + '">Brophy FPV Club</a> &middot; same sign-in &middot; <a href="' + FPVSITE + 'privacy/">Privacy</a>';
    foot.insertBefore(s, foot.firstChild);
  }

  /* light / dark: follows the device unless the visitor picks (localStorage rc.theme); each page's head
     sets <html data-theme> before first paint, this is the footer switch */
  (function () {
    var KEY = 'rc.theme', mq = window.matchMedia && matchMedia('(prefers-color-scheme: dark)');
    function saved() { try { var t = localStorage.getItem(KEY); return t === 'light' || t === 'dark' ? t : 'auto'; } catch (e) { return 'auto'; } }
    function apply() { var t = saved(); document.documentElement.setAttribute('data-theme', t === 'auto' ? (mq && mq.matches ? 'dark' : 'light') : t); }
    if (mq && mq.addEventListener) mq.addEventListener('change', apply);
    window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === null) { apply(); label(); } });
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'mlink themesw';
    function label() { var t = saved(); b.textContent = 'Theme: ' + (t === 'auto' ? 'auto' : t); b.title = 'Light, dark, or follow this device'; }
    b.onclick = function () {
      var next = { auto: 'light', light: 'dark', dark: 'auto' }[saved()];
      try { if (next === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, next); } catch (e) {}
      apply(); label();
    };
    label(); apply();
    if (foot) foot.appendChild(b);
  })();

  /* Photo submissions (2026-12-08): the signed equipment use waiver and the build / repair badges are proved with a
     picture, like the FPV Pilot Agreement. RC.photo(kind, title, hint) opens a small sheet: take a picture (phones open
     the camera) or choose a file, shrink it to a 1600 px JPEG, add a note, send it to /api/rc {op:'submit'}; a Level 3
     checks it on the Check-offs page. RC.subFor(kind) = your latest submission of that kind (from RC.board.me.subs). */
  RC.KINDS = { waiver: 'Equipment use waiver', build: 'Car repair', 'p-repair': 'Plane repair', 'b-care': 'Boat care', solder: 'Soldering' };
  RC.subFor = function (kind) {
    var m = RC.board && RC.board.me, l = (m && m.subs) || [];
    return l.filter(function (x) { return x.kind === kind; }).sort(function (a, b) { return b.at - a.at; })[0] || null;
  };
  RC.shrink = function (file) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var max = 1600, k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.8));
      };
      im.onerror = function () { URL.revokeObjectURL(u); no(new Error('That file is not a picture.')); };
      im.src = u;
    });
  };
  RC.photo = function (kind, hint) {
    if (!RC.me()) { RC.signIn(); return; }
    var old = document.getElementById('rcPhoto'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'rcPhoto'; d.className = 'photosheet'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Submit a photo');
    d.innerHTML = '<div class="ps-card"><div class="ps-k">Submit a photo</div><h3>' + esc(RC.KINDS[kind] || kind) + '</h3>' +
      '<p class="ps-hint">' + (hint || '') + '</p>' +
      '<label class="btn primary ps-pick">Take or choose a photo<input type="file" accept="image/*" capture="environment" hidden></label>' +
      '<img class="ps-img" alt="" hidden><textarea class="ps-note" maxlength="300" placeholder="A note for the Level 3 (optional)"></textarea>' +
      '<div class="ps-msg"></div><div class="acts"><button type="button" class="btn primary ps-send" disabled>Send for review</button><button type="button" class="btn ps-x">Cancel</button></div></div>';
    document.body.appendChild(d);
    var data = null, msg = d.querySelector('.ps-msg'), send = d.querySelector('.ps-send');
    function shut() { d.remove(); }
    d.addEventListener('click', function (e) { if (e.target === d) shut(); });
    d.querySelector('.ps-x').onclick = shut;
    d.querySelector('input[type=file]').onchange = function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      msg.textContent = 'Getting it ready…';
      RC.shrink(f).then(function (u) { data = u; var im = d.querySelector('.ps-img'); im.src = u; im.hidden = false; send.disabled = false; msg.textContent = ''; },
        function (er) { msg.textContent = er.message; });
    };
    send.onclick = function () {
      if (!data) return;
      send.disabled = true; msg.textContent = 'Sending…';
      RC.post({ op: 'submit', kind: kind, photo: data, note: d.querySelector('.ps-note').value }).then(function (j) {
        if (!j || !j.ok) {
          send.disabled = false;
          msg.textContent = j && j.code === 'op' ? 'Photo check-offs are not switched on at the club server yet. Show it to a Level 3 in person for now.' : (j && j.error) || 'Not sent. Try again.';
          return;
        }
        msg.textContent = 'Sent. A Level 3 will check it.'; setTimeout(shut, 1200); RC.load();
      }, function () { send.disabled = false; msg.textContent = 'Could not reach the club server.'; });
    };
  };

  draw();
  if (!window.FPV) {
    /* the sign-in script is blocked or failed: the board still loads, signed out */
    btn.title = 'Sign-in could not load. Reload the page.';
  }
  RC.load();
})();
