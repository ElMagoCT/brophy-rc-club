/* Knowledge-badge lessons (2026-12-08, Micah: "make each requirement a link to a video -> graphic/model -> quiz to get each
   knowledge badge ... you can't check boxes yourself"). A lesson page sets window.LESSON = { badge, video, pass, quiz:[{q, a:[..], r}] }
   and has #lsteps (1 Watch, 2 Look, 3 Quiz), #quiz, #qcount, #bar, #back, #next, #submit, #qmsg, #qres, #gate.
   - The quiz opens once the lesson video has played to 90 % (gsv-progress) or "Already watched it?".
   - Graded in the page (like the plane quiz). A pass ticks the badge on the Operator Path: localStorage rc.op.v1[badge],
     which oppath.js shows as a locked, ticked box (nobody can tick a badge box by hand). */
(function () {
  var L = window.LESSON, Q = L.quiz, N = Q.length, PASS = L.pass || N, OP = 'rc.op.v1', SEEN = 'rc.seen.v1';
  function load(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
  function save(k, o) { try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) {} }
  var $ = function (id) { return document.getElementById(id); };
  /* 2026-12-08: the way back is to the path this lesson was opened from (js/paths.js, ?from) */
  var PT = window.RC_PATHS, PID = PT && (PT.current || PT.pick('cars')), PNAME = PT ? PT.get(PID).name : 'the Operator Path';
  function backA(cls) { return '<a class="' + cls + '" href="' + (PT ? PT.back(PID) : '../') + '">' + (PT ? 'Back to ' + esc(PNAME) + ' on the Operator Path' : 'Back to the Operator Path') + ' &rarr;</a>'; }
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };

  /* gate */
  function seen() {
    var v = window.GS_VIDEOS && GS_VIDEOS[L.video];
    if (v && !/^[\w-]{11}$/.test(v.yt || '')) return true;          /* no video uploaded yet: nothing to wait for */
    var w = false; try { w = L.video === 'rc-driving' && localStorage.getItem('rc.watched.v1') === '1'; } catch (e) {}
    return w || !!load(SEEN)[L.video] || !!load(SEEN)['lesson:' + L.badge];
  }
  function gate() {
    var open = seen() || !L.video, done = !!load(OP)[L.badge];
    $('gate').hidden = open; $('quizBody').hidden = !open;
    $('done').hidden = !done;
    if (done) $('done').innerHTML = '<b>Badge earned.</b> ' + esc(L.name) + ' is ticked on your Operator Path. ' + backA('mlink');
  }
  $('skip').onclick = function () { var o = load(SEEN); o['lesson:' + L.badge] = Date.now(); save(SEEN, o); gate(); };
  document.addEventListener('gsv-progress', function (e) {
    var d = e.detail || {};
    if (d.id === L.video && d.d && d.t / d.d > 0.9 && !seen()) { var o = load(SEEN); o[L.video] = Date.now(); save(SEEN, o); gate(); }
  });
  window.addEventListener('storage', gate);

  /* the quiz: one question at a time */
  var form = $('quiz'), cur = 0;
  Q.forEach(function (q, i) {
    var f = document.createElement('fieldset'); f.className = 'q'; f.id = 'f' + i; f.style.border = '0'; f.style.margin = '0';
    f.innerHTML = '<legend class="qt"><span class="num">' + (i + 1) + '</span>' + esc(q.q) + '</legend>' +
      q.a.map(function (a, k) { return '<label><input type="radio" name="q' + i + '" value="' + k + '"> <span>' + esc(a) + '</span></label>'; }).join('');
    form.appendChild(f);
  });
  var qs = [].slice.call(form.querySelectorAll('.q'));
  function picked(i) { return form.querySelector('input[name="q' + i + '"]:checked'); }
  function show(i) {
    cur = Math.max(0, Math.min(N - 1, i));
    qs.forEach(function (f, k) { f.classList.toggle('cur', k === cur); });
    $('qcount').textContent = 'Question ' + (cur + 1) + ' of ' + N;
    $('bar').style.width = ((cur + 1) / N * 100) + '%';
    $('back').disabled = cur === 0;
    $('next').hidden = cur === N - 1; $('next').disabled = !picked(cur);
    $('submit').hidden = cur !== N - 1;
  }
  $('back').onclick = function () { show(cur - 1); };
  $('next').onclick = function () { if (picked(cur)) show(cur + 1); };
  form.addEventListener('change', function () {
    $('next').disabled = !picked(cur);
    var at = cur; if (at < N - 1) setTimeout(function () { if (cur === at && picked(at)) show(at + 1); }, 380);
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var wrong = [], msg = $('qmsg'), res = $('qres');
    for (var i = 0; i < N; i++) {
      var p = picked(i);
      if (!p) { msg.className = 'msg bad'; msg.textContent = 'Answer all ' + N + ' questions.'; show(i); return; }
      var bad = +p.value !== Q[i].r; qs[i].classList.toggle('miss', bad); if (bad) wrong.push(i);
    }
    msg.textContent = ''; res.hidden = false;
    var got = N - wrong.length;
    if (got >= PASS) {
      var o = load(OP); o[L.badge] = Date.now(); save(OP, o);
      res.className = 'qres pass'; res.innerHTML = '<b>' + got + ' of ' + N + '.</b> Passed: you have the ' + esc(L.name) + ' badge.<div class="backpath">' + backA('btn primary') + '</div>';
      gate();
    } else {
      res.className = 'qres fail';
      res.innerHTML = '<b>' + got + ' of ' + N + '.</b> You need ' + (PASS === N ? 'all ' + N : PASS) + '. Look again at ' +
        wrong.map(function (i) { return '<button type="button" class="mlink qjump" data-i="' + i + '">question ' + (i + 1) + '</button>'; }).join(', ') + ', then check again.';
      show(wrong[0]);
    }
  });
  $('qres').addEventListener('click', function (e) { var b = e.target.closest('.qjump'); if (b) show(+b.getAttribute('data-i')); });
  show(0); gate();
})();
