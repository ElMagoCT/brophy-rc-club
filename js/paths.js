/* The path table (2026-12-08, Micah: "for each thing, like the Club RC cars, on the top should be links to the other resources
   for that car in that top banner, saying like level 1 quiz, level 2 quiz, or other like videos, and a home button ... Same for the
   rest of the things"). ONE table, used by:
     js/rc.js           the path banner that replaces the site bar on a focus page (<body data-focus="<resource key>">)
     level-1/watch/     the how-to video page (?v=<GS_VIDEOS id>&from=<path id>)
     level-1/q/         the quiz page (?path=<path id>&l=<1|2|3>), questions in js/quizbank.js
   Load it before rc.js. Each path:
     name     shown in the banner          art   img/scene/<art>, the Operator Path banner picture
     anchor   level-1/#<anchor>             key   prefix of the quiz ticks in localStorage rc.op.v1 (<key>-quiz-l<N>)
     res      the path's own resources, in banner order: { k: resource key, label, url (from the site root) }
              k = video | basics | quiz-l1 | quiz-l2 | quiz-l3 | battery | radio | waiver.
              Every url gets &from=<path id> added by RC_PATHS.href().
   A focus page names its resource key in <body data-focus="..."> and its default path in data-focus-path (shared pages:
   battery/radio fall back to 'cars'); ?from=<path id> wins. */
(function () {
  function q(path, l) { return 'level-1/q/?path=' + path + '&l=' + l; }
  function w(v) { return 'level-1/watch/?v=' + v; }
  var BAT = { k: 'battery', label: 'Battery care', url: 'level-1/battery/' };
  var RAD = { k: 'radio', label: 'Radio setup', url: 'level-1/radio/' };
  function quizzes(path, l1) {
    return [{ k: 'quiz-l1', label: 'Level 1 quiz', url: l1 || q(path, 1) }, { k: 'quiz-l2', label: 'Level 2 quiz', url: q(path, 2) },
      { k: 'quiz-l3', label: 'Level 3 quiz', url: q(path, 3) }];
  }
  var P = {
    cars: { name: 'Club RC cars', art: 'car.webp', anchor: 'cars', key: 'car', video: 'rc-driving',
      res: [{ k: 'video', label: 'How-to video', url: w('rc-driving') }, { k: 'basics', label: 'Car Basics', url: 'level-1/car/' }]
        .concat(quizzes('cars', 'level-1/quiz/'), [BAT, RAD, { k: 'waiver', label: 'Waiver', url: 'waiver/' }]) },
    planes: { name: 'RC planes', art: 'plane.webp', anchor: 'planes', key: 'p', video: 'rc-skill-planes',
      res: [{ k: 'video', label: 'How-to video', url: w('rc-skill-planes') }].concat(quizzes('planes', 'level-1/plane-quiz/'), [BAT, RAD]) },
    helicopters: { name: 'RC helicopters', art: 'heli.webp', anchor: 'helicopters', key: 'h', video: 'rc-skill-helicopters',
      res: [{ k: 'video', label: 'How-to video', url: w('rc-skill-helicopters') }].concat(quizzes('helicopters'), [BAT, RAD]) },
    boats: { name: 'RC boats', art: 'boat.webp', anchor: 'boats', key: 'b', video: 'rc-skill-boats',
      res: [{ k: 'video', label: 'How-to video', url: w('rc-skill-boats') }].concat(quizzes('boats', 'level-1/boat-quiz/'), [BAT, RAD]) },
    crawlers: { name: 'Rock crawlers', art: 'jeep.webp', anchor: 'crawlers', key: 'r', video: 'rc-skill-crawling',
      res: [{ k: 'video', label: 'How-to video', url: w('rc-skill-crawling') }].concat(quizzes('crawlers'), [BAT, RAD]) },
    'camera-drones': { name: 'Camera drones', art: 'drone.webp', anchor: 'camera-drones', key: 'c', video: 'rc-skill-cinema-drones',
      res: [{ k: 'video', label: 'How-to video', url: w('rc-skill-cinema-drones') }].concat(quizzes('camera-drones'), [BAT]) },
    'fpv-drones': { name: 'FPV drones', art: 'fpv.webp', anchor: 'fpv-drones', key: 'f', video: 'rc-skill-fpv-drones',
      res: [{ k: 'video', label: 'How-to video', url: w('rc-skill-fpv-drones') }].concat(quizzes('fpv-drones'), [BAT]) }
  };
  var ORDER = ['cars', 'planes', 'helicopters', 'boats', 'crawlers', 'camera-drones', 'fpv-drones'];
  /* the quizzes that already had their own pages: they keep their localStorage keys */
  var LEGACY_KEYS = { 'planes:1': 'p-quiz', 'boats:1': 'b-quiz' };

  var me = document.currentScript && document.currentScript.src || '';
  var BASE = me.replace(/js\/paths\.js(\?.*)?$/, '');
  function param(n) { var m = new RegExp('[?&]' + n + '=([^&#]*)').exec(location.search); return m ? decodeURIComponent(m[1]) : ''; }

  window.RC_PATHS = {
    BASE: BASE, ORDER: ORDER, P: P, param: param,
    get: function (id) { return P[id] || null; },
    /* ?from wins, then the page's own default, then the cars */
    pick: function (def) { var f = param('from'); return P[f] ? f : P[def] ? def : 'cars'; },
    /* a resource's address, carrying ?from (the #hash stays last) */
    href: function (id, url) {
      var h = '', i = url.indexOf('#'); if (i >= 0) { h = url.slice(i); url = url.slice(0, i); }
      return BASE + url + (url.indexOf('?') >= 0 ? '&' : '?') + 'from=' + id + h;
    },
    back: function (id) { return BASE + 'level-1/#' + P[id].anchor; },
    /* the localStorage rc.op.v1 key a quiz pass writes */
    quizKey: function (id, l) { return LEGACY_KEYS[id + ':' + l] || P[id].key + '-quiz-l' + l; },
    /* which path a how-to video belongs to */
    forVideo: function (v) { for (var i = 0; i < ORDER.length; i++) if (P[ORDER[i]].video === v) return ORDER[i]; return ''; }
  };
})();
