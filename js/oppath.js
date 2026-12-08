/* Operator Path (2026-12-07): all paths on one page: a row of level cards per vehicle (RC cars, planes, boats).
   Car requirements tied to the club API (l1 = car quiz, l2 = skill, build = car repair, l3) are ticked from your sign-in and can't be
   ticked by hand. Everything else is a personal checklist saved on this device (localStorage rc.op.v1); a Level 3 still signs you off
   in person. The plane and boat quizzes store their passes as p-quiz / b-quiz.
   2026-12-08: the badges live inside the level cards (one badge = one data-k, ticked everywhere it shows). The waiver (box
   `waiver`) and the photo badges (`data-badge`: p-repair, b-care, solder, from the API's `badges`) are ticked when a Level 3
   passes the photo sent with "Submit a photo" (RC.photo); .pstat shows "waiting" / "sent back" for your latest photo. */
(function () {
  var KEY = 'rc.op.v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };

  /* the personal ticks */
  function draw() {
    var o = load(), m = window.RC && RC.me && RC.me(), me = m && RC.board && (RC.board.drivers || []).filter(function (d) { return d.slug === m.slug; })[0];
    var lv = m ? m.level : 0;
    $$('.opreq input[data-k]').forEach(function (c) {
      var k = c.getAttribute('data-k');
      if (c.hasAttribute('data-badge')) {
        var got = !!(me && (me.badges || []).indexOf(k) >= 0);
        c.checked = got; c.title = got ? 'Passed by a Level 3' : 'Send a photo; a Level 3 passes it';
      } else if (c.hasAttribute('data-api')) {
        var on = !!(me && me[k]) || (k === 'l1' && !!lv) || (k === 'l3' && lv === 'mentor');
        c.checked = on; c.title = on ? 'Checked off on your sign-in' : (m ? 'A Level 3 checks this off' : 'Sign in to see your check-offs');
      } else {
        c.checked = !!o[k];
      }
    });
    /* your latest photo of each kind */
    $$('.pstat[data-kind]').forEach(function (el) {
      var k = el.getAttribute('data-kind'), x = window.RC && RC.subFor && RC.subFor(k), box = document.querySelector('.opreq input[data-k="' + k + '"]');
      var done = box && box.checked, btn = el.parentNode.querySelector('.photo[data-photo="' + k + '"]');
      el.className = 'pstat' + (x ? ' ' + x.status : '');
      el.textContent = done ? 'Passed' : !x ? '' : x.status === 'pending' ? 'Waiting for a Level 3' : x.status === 'fail' ? 'Sent back' + (x.reviewNote ? ': ' + x.reviewNote : '') + '. Try again.' : 'Passed';
      if (btn) btn.hidden = !!done || !!(x && x.status === 'pending');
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
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.photo[data-photo]');
    if (!b || !window.RC || !RC.photo) return;
    e.preventDefault(); RC.photo(b.getAttribute('data-photo'), b.getAttribute('data-hint'));
  });
  document.addEventListener('rc:board', draw);
  document.addEventListener('auth:change', draw);
  window.addEventListener('storage', function (e) { if (e.key === KEY) draw(); });
  draw();
})();
