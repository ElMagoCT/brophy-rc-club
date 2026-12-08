/* Operator Path (2026-12-07): one row of level cards per vehicle (RC cars, RC planes).
   Car requirements tied to the club API (l1 = car quiz, l2 = skill, build = car repair, l3) are ticked from your sign-in and can't be
   ticked by hand. Everything else is a personal checklist saved on this device (localStorage rc.op.v1); a Level 3 still signs you off
   in person. The plane and boat quizzes store their passes as p-quiz / b-quiz. */
(function () {
  var KEY = 'rc.op.v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };

  /* tabs: #cars / #planes */
  function showTab(t) {
    $$('.optabs [data-tab]').forEach(function (a) { a.setAttribute('aria-selected', a.getAttribute('data-tab') === t ? 'true' : 'false'); });
    $$('.oppath').forEach(function (s) { s.hidden = s.getAttribute('data-path') !== t; });
    try { localStorage.setItem('rc.op.tab', t); } catch (e) {}
  }
  $$('.optabs [data-tab]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); showTab(a.getAttribute('data-tab')); history.replaceState(null, '', a.getAttribute('href')); });
  });
  var start = location.hash === '#planes' ? 'plane' : location.hash === '#boats' ? 'boat' : location.hash === '#cars' ? 'car' : (function () { try { return localStorage.getItem('rc.op.tab') || 'car'; } catch (e) { return 'car'; } })();
  showTab(start);

  /* the personal ticks */
  function draw() {
    var o = load(), m = window.RC && RC.me && RC.me(), me = m && RC.board && (RC.board.drivers || []).filter(function (d) { return d.slug === m.slug; })[0];
    var lv = m ? m.level : 0;
    $$('.opreq input[data-k]').forEach(function (c) {
      var k = c.getAttribute('data-k');
      if (c.hasAttribute('data-api')) {
        var on = !!(me && me[k]) || (k === 'l1' && !!lv) || (k === 'l3' && lv === 'mentor');
        c.checked = on; c.title = on ? 'Checked off on your sign-in' : (m ? 'A Level 3 checks this off' : 'Sign in to see your check-offs');
      } else {
        c.checked = !!o[k];
      }
    });
    /* a level card is done when every box in it is ticked */
    $$('.opcard').forEach(function (card) {
      var boxes = card.querySelectorAll('input[data-k]'), all = boxes.length > 0;
      [].forEach.call(boxes, function (b) { if (!b.checked) all = false; });
      card.classList.toggle('done', all);
    });
  }
  document.addEventListener('change', function (e) {
    var c = e.target;
    if (!c.matches || !c.matches('.opreq input[data-k]') || c.hasAttribute('data-api')) return;
    var o = load(), k = c.getAttribute('data-k');
    if (c.checked) o[k] = Date.now(); else delete o[k];
    save(o);
    /* the same badge can appear in both paths: keep its boxes in step */
    $$('.opreq input[data-k="' + k + '"]').forEach(function (x) { x.checked = c.checked; });
    draw();
  });
  document.addEventListener('rc:board', draw);
  document.addEventListener('auth:change', draw);
  window.addEventListener('storage', function (e) { if (e.key === KEY) draw(); });
  draw();
})();
