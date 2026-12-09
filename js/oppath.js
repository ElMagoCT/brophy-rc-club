/* Operator Path (2026-12-07): all paths on one page: a row of level cards per vehicle (RC cars, planes, boats).
   Car requirements tied to the club API (l1 = car quiz, l2 = skill, build = car repair, l3) are ticked from your sign-in and can't be
   ticked by hand. Everything else is a personal checklist saved on this device (localStorage rc.op.v1); a Level 3 still signs you off
   in person. The plane and boat quizzes store their passes as p-quiz / b-quiz.
   2026-12-08: the badges live inside the level cards (one badge = one data-k, ticked everywhere it shows). The waiver (box
   `waiver`) and the photo badges (`data-badge`: p-repair, b-care, solder, from the API's `badges`) are ticked when a Level 3
   passes the photo sent with "Submit a photo" (RC.photo); .pstat shows "waiting" / "sent back" for your latest photo.
   2026-12-08 late (Micah: "you can't check boxes yourself ... just go through the lesson and complete the short quiz"): nobody ticks a
   box by hand any more. data-lesson = ticked by a lesson/quiz page (rc.op.v1[k]: battery/, radio/, plane-quiz/, boat-quiz/);
   data-seen = ticked once that video played to 90 % (rc.seen.v1, written by videos.js); data-person = signed off in person by a
   Level 3 (no tick here, and it doesn't hold a level card back from "done"). The waiver's Photo button opens a print-first prompt.
   2026-12-08 night (Micah: the other skills are "a few lessons, then submit a Google Drive link to a video of you doing X trick ...
   it doesn't need to be super monitored"): data-clip = a trick you film yourself. "Add video link" opens a small field under the item;
   the link is kept on this device (rc.clips.v1 {k: url}) and ticks the box; the item then links to the video. */
(function () {
  var KEY = 'rc.op.v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function load2(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };

  var CLIPS = 'rc.clips.v1';
  function clips() { return load2(CLIPS); }
  function saveClip(k, url) { var o = clips(); if (url) o[k] = url; else delete o[k]; try { localStorage.setItem(CLIPS, JSON.stringify(o)); } catch (e) {} }

  /* "Add video link": a small field under the item */
  function clipEditor(btn) {
    var k = btn.getAttribute('data-clip'), li = btn.closest('li'), ed = li.querySelector('.clipedit');
    if (ed) { ed.remove(); return; }
    ed = document.createElement('form'); ed.className = 'clipedit';
    ed.innerHTML = '<input type="url" required placeholder="https://drive.google.com/..." aria-label="Link to your video">'
      + '<button type="submit" class="btn primary">Save</button>' + (clips()[k] ? ' <button type="button" class="btn rm">Remove</button>' : '')
      + '<p class="small muted">Upload the video to Google Drive, Share &rarr; General access: <b>Anyone with the link</b>, copy the link and paste it here.</p>';
    var inp = ed.querySelector('input'); inp.value = clips()[k] || '';
    ed.addEventListener('submit', function (e) {
      e.preventDefault(); var v = inp.value.trim();
      if (!/^https:\/\/\S+$/.test(v)) { inp.setCustomValidity('Paste the whole link, starting with https://'); inp.reportValidity(); return; }
      saveClip(k, v); ed.remove(); draw();
    });
    inp.addEventListener('input', function () { inp.setCustomValidity(''); });
    var rm = ed.querySelector('.rm'); if (rm) rm.onclick = function () { saveClip(k, ''); ed.remove(); draw(); };
    li.appendChild(ed); inp.focus();
  }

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
      } else if (c.hasAttribute('data-seen')) {
        var id = c.getAttribute('data-seen'), sn = load2('rc.seen.v1'), w = false;
        try { w = id === 'rc-driving' && localStorage.getItem('rc.watched.v1') === '1'; } catch (e) {}
        c.checked = w || !!sn[id]; c.title = c.checked ? 'Watched' : 'Ticks itself when you watch the video to the end';
      } else if (c.hasAttribute('data-clip')) {
        var url = clips()[k], li = c.closest('li'), btn = li && li.querySelector('.clip[data-clip]'), a = li && li.querySelector('a.cliplink');
        c.checked = !!url; c.title = url ? 'Video linked' : 'Ticks itself when you add a link to your video';
        if (btn) btn.textContent = url ? 'Change link' : 'Add video link';
        if (url && !a && btn) { a = document.createElement('a'); a.className = 'req cliplink'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Your video ↗'; btn.parentNode.insertBefore(a, btn); }
        if (a) { if (url) a.href = url; else a.remove(); }
      } else if (c.hasAttribute('data-person')) {
        c.checked = false; c.title = 'A Level 3 signs this off in person';
      } else {
        c.checked = !!o[k]; c.title = c.checked ? 'Passed' : 'Ticks itself when you pass the lesson quiz';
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
      var boxes = card.querySelectorAll('input[data-k]:not([data-person])'), all = boxes.length > 0;
      [].forEach.call(boxes, function (b) { if (!b.checked) all = false; });
      card.classList.toggle('done', all);
    });
  }
  document.addEventListener('click', function (e) {
    var cb = e.target.closest && e.target.closest('.clip[data-clip]');
    if (cb) { e.preventDefault(); clipEditor(cb); return; }
    var b = e.target.closest && e.target.closest('.photo[data-photo]');
    if (!b || !window.RC || !RC.photo) return;
    e.preventDefault();
    var k = b.getAttribute('data-photo'), hint = b.getAttribute('data-hint'), dlg = document.getElementById('wvDlg');
    if (k === 'waiver' && dlg && dlg.showModal) {
      document.getElementById('wvGo').onclick = function () { dlg.close(); RC.photo(k, hint); };
      document.getElementById('wvNo').onclick = function () { dlg.close(); };
      dlg.showModal(); return;
    }
    RC.photo(k, hint);
  });
  document.addEventListener('rc:board', draw);
  document.addEventListener('auth:change', draw);
  window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === CLIPS || e.key === 'rc.seen.v1' || e.key === 'rc.watched.v1') draw(); });
  document.addEventListener('gsv-progress', function (e) { var d = e.detail || {}; if (d.d && d.t / d.d > 0.9) setTimeout(draw, 50); });
  draw();
})();
