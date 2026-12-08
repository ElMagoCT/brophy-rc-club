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
  bar.innerHTML =
    '<nav class="sitenav" aria-label="Site">' +
      '<a class="mark" href="' + BASE + '"><img src="' + BASE + 'img/mark.svg" alt=""><span>Brophy RC</span></a>' +
      link('', 'home', 'Home') +
      link('level-1/', 'l1', 'Operator Path') +
      link('car/', 'car', 'Equipment') +
      link('skills/', 'skills', 'Other skills') +
      /* only Level 3s see it (and the page itself says so to anyone else) */
      link('mentors/', 'mentors', 'Check-offs', ' id="rcMentors" hidden') +
    '</nav>' +
    '<div class="sitme">' +
      '<button type="button" class="mebtn" id="rcMe" aria-haspopup="dialog" aria-expanded="false"></button>' +
      '<div class="mepanel" id="rcPanel" role="dialog" aria-label="Profile" hidden></div>' +
    '</div>';
  (document.querySelector('.wrap') || document.body).insertAdjacentElement('afterbegin', bar);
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
    bar.querySelector('#rcMentors').hidden = !(m && m.level === 'mentor');
    btn.innerHTML = m
      ? '<span class="av">' + esc(initials(m.name)) + '</span><span class="t"><b>' + esc(m.pending ? 'Signed in' : RC.levelName(m.level)) + '</b><small>' + esc(m.name) + '</small></span>'
      : '<span class="av none">?</span><span class="t"><b>Sign in</b></span>';
    if (open) drawPanel();
  }
  function drawPanel() {
    var m = RC.me();
    if (!m) { close(); return; }
    var next = m.level === 0 ? '<a class="mgo" href="' + BASE + 'level-1/">Start the Operator Path &rarr;</a>'
      : m.level === 1 ? '<div class="mhint">You drive at 50%, set by a Level 3, and you can race. Next: show skill and responsibility (placing well in a race counts) and do a build session (a repair or rebuild). That&rsquo;s Level 2.</div>'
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

  draw();
  if (!window.FPV) {
    /* the sign-in script is blocked or failed: the board still loads, signed out */
    btn.title = 'Sign-in could not load. Reload the page.';
  }
  RC.load();
})();
