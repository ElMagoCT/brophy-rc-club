"""Builds the knowledge-badge lessons (2026-12-08): level-1/battery/ and level-1/radio/.
Each = 1 Watch (a club video) -> 2 Look (a graphic) -> 3 Quiz (js/lesson.js; a pass ticks the badge on the Operator Path).
The radio lesson's graphic is the labelled remote from car/index.html (#remote .rmt blocks + its pin script), copied in.
Run from the repo root:  python design/mk_lessons.py"""
import json, os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(R, p), encoding='utf-8').read()

head = rd('level-1/plane-quiz/index.html')
head = head[:head.index('<body')]
head = head.replace('<link rel="stylesheet" href="../../css/signin.css">', '<link rel="stylesheet" href="../../css/signin.css">\n<link rel="stylesheet" href="../../css/lesson.css?v=1">')
assert 'lesson.css' in head
if 'focus.css' not in head:  # 2026-12-08: the lessons are focus pages (the path banner from js/paths.js + js/rc.js)
    head = head.replace('css/lesson.css?v=1">', 'css/lesson.css?v=1">\n<link rel="stylesheet" href="../../css/focus.css?v=2">')
assert 'focus.css' in head

def page(slug, title, sub, intro, art, video_html, look_html, lesson, extra_js=''):
    h = head.replace('<title>Plane quiz', '<title>' + title)
    h = re.sub(r'<title>[^<]*</title>', '<title>' + title + ' · Operator Path · Brophy RC</title>', h)
    h = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="Brophy RC knowledge badge: ' + title + '. Watch, look, then a short quiz.">', h)
    return h + '''<body data-focus="''' + lesson['badge'] + '''" data-focus-path="cars">
<div class="wrap">

  <header class="title">
    <div class="dots"></div>
    <div>
      <h1>''' + title.split(' ')[0] + ' <span class="a">' + ' '.join(title.split(' ')[1:]) + '''</span></h1>
      <div class="sub">''' + sub + '''</div>
      <p>''' + intro + '''</p>
    </div>
    <img class="art" src="../../img/scene/''' + art + '''" alt="" style="width:min(150px,24vw)">
  </header>

  <div class="card">
    <h2><span class="n">1</span> Watch</h2>
''' + video_html + '''
  </div>

  <div class="card lesson-look">
    <h2><span class="n">2</span> Look</h2>
''' + look_html + '''
  </div>

  <div class="card" id="quizCard">
    <h2><span class="n">3</span> Quiz</h2>
    <div id="done" class="qres pass" hidden></div>
    <p class="note gate" id="gate" hidden>The quiz opens when you've watched the video to the end. <button type="button" class="mlink" id="skip">Already watched it?</button></p>
    <div id="quizBody">
      <p>''' + str(len(lesson['quiz'])) + ''' questions, all from the video and the pictures above. Get every one right and the badge is yours.</p>
      <div class="qprog" aria-hidden="true"><i id="bar"></i></div>
      <div class="qcount" id="qcount"></div>
      <form id="quiz" class="one" novalidate></form>
      <div class="acts" style="margin-top:12px">
        <button class="btn" id="back" type="button">&larr; Back</button>
        <button class="btn primary" id="next" type="button">Next &rarr;</button>
        <button class="btn primary" id="submit" type="submit" form="quiz" hidden>Check my answers</button>
      </div>
      <div class="msg" id="qmsg" role="status" aria-live="polite"></div>
      <div id="qres" class="qres" hidden></div>
    </div>
  </div>

  <footer>
    <span>Questions: ask a Level 3.</span>
  </footer>
</div>
<script src="https://elmagoct.github.io/brophy-fpv-club/config.js"></script>
<script src="../../js/paths.js?v=1"></script>
<script src="../../js/rc.js?v=6"></script>
<script src="../../js/videos.js?v=4"></script>
<script>window.LESSON = ''' + json.dumps(lesson, ensure_ascii=False) + ''';</script>
<script>GS_VIDEOS.mount(document);</script>
<script src="../../js/lesson.js?v=2"></script>
''' + extra_js + '''</body>
</html>
'''

# ---------------------------------------------------------------- battery
BATT_LOOK = r'''    <h3 class="lk-h">Look first</h3>
    <div class="lk-tabs" role="tablist" id="pkTabs">
      <button type="button" role="tab" data-s="ok" aria-selected="true">Healthy</button>
      <button type="button" role="tab" data-s="puffy" aria-selected="false">Puffy</button>
      <button type="button" role="tab" data-s="hurt" aria-selected="false">Damaged</button>
    </div>
    <svg class="lk-svg" viewBox="0 0 640 250" role="img" aria-labelledby="pkCap">
      <line x1="40" y1="214" x2="600" y2="214" class="lk-ground"/>
      <g id="pk">
        <path id="pkBody" class="lk-pack" d=""/>
        <rect x="200" y="112" width="190" height="46" rx="4" class="lk-label"/>
        <text x="295" y="132" class="lk-lt">3S LiPo</text>
        <text x="295" y="150" class="lk-ls">11.1 V &#183; 2200 mAh</text>
        <path d="M470 128 C520 128 520 90 560 90" class="lk-wire red" id="wRed"/>
        <path d="M470 140 C525 140 530 104 560 104" class="lk-wire blk"/>
        <rect x="556" y="80" width="34" height="34" rx="4" class="lk-plug" id="pkPlug"/>
        <text x="573" y="72" class="lk-tag">main plug</text>
        <path d="M470 176 C510 176 515 196 545 196" class="lk-bal"/>
        <rect x="542" y="188" width="26" height="16" rx="2" class="lk-white"/>
        <text x="555" y="236" class="lk-tag">balance plug</text>
        <g id="pkNick" opacity="0"><circle cx="512" cy="118" r="13" class="lk-ring"/><path d="M504 110l16 16M520 110l-16 16" class="lk-x"/></g>
        <g id="pkDent" opacity="0"><path d="M150 88 q14 16 34 4" class="lk-dent"/></g>
      </g>
    </svg>
    <p class="lk-cap" id="pkCap"></p>

    <h3 class="lk-h">Charging, in order</h3>
    <div class="lk-steps" id="chSteps"></div>
    <svg class="lk-svg" viewBox="0 0 640 260" role="img" aria-labelledby="chCap">
      <rect x="20" y="196" width="600" height="14" class="lk-table" id="cTable"/>
      <text x="40" y="236" class="lk-tag" id="cTableT" text-anchor="start">hard surface (never carpet or a couch)</text>
      <g id="cBag"><path d="M50 196 V96 q0 -14 14 -14 H222 q14 0 14 14 V196 Z" class="lk-bag"/><text x="143" y="72" class="lk-tag">LiPo bag</text></g>
      <g id="cPack"><rect x="78" y="140" width="130" height="50" rx="8" class="lk-pack"/><text x="143" y="170" class="lk-ls">3S LiPo</text></g>
      <path id="cBal" d="M208 152 C270 152 280 150 330 150" class="lk-bal"/>
      <g id="cChg"><rect x="330" y="120" width="120" height="76" rx="8" class="lk-chg"/><text x="390" y="112" class="lk-tag">the box charger</text>
        <circle id="cLed" cx="420" cy="140" r="9" class="lk-led"/></g>
      <path id="cCord" d="M450 176 C510 176 520 120 566 120" class="lk-cord"/>
      <g id="cWall"><rect x="566" y="92" width="40" height="58" rx="5" class="lk-wall"/><circle cx="580" cy="114" r="3" class="lk-hole"/><circle cx="592" cy="114" r="3" class="lk-hole"/><text x="586" y="80" class="lk-tag">wall</text></g>
      <g id="cHeat" opacity="0"><path d="M110 128 q8 -12 0 -24 q-8 -12 0 -24" class="lk-heat"/><path d="M143 128 q8 -12 0 -24 q-8 -12 0 -24" class="lk-heat"/><path d="M176 128 q8 -12 0 -24 q-8 -12 0 -24" class="lk-heat"/></g>
      <g id="cPerson"><circle cx="290" cy="40" r="14" class="lk-person"/><path d="M290 54 v40 M270 70 h40" class="lk-person"/><text x="290" y="16" class="lk-tag">someone there</text></g>
    </svg>
    <p class="lk-cap" id="chCap"></p>
    <p class="note"><b>If it goes wrong</b> (a pack swells, smokes or gets really hot while charging): don't grab it. Unplug the charger at the wall if you can do it safely, get back, and get a Level 3.</p>
'''
BATT_JS = r'''<script>
/* the battery lesson's two graphics: pack states, and the charging steps */
(function(){
  var $=function(i){return document.getElementById(i)};
  function body(b){ /* b = bulge in px: a flat pack is a rounded box; puffy bows the top and bottom out */
    return 'M110 80 Q290 '+(80-b)+' 470 80 Q480 80 480 92 V188 Q480 200 470 200 Q290 '+(200+b)+' 110 200 Q100 200 100 188 V92 Q100 80 110 80 Z'}
  var S={ok:[0,'Flat and firm, no cuts or nicks on the wires, the plugs not melted: good to use.'],
         puffy:[34,'Puffy or swollen means gas is building up inside. Don’t use it and don’t charge it. Give it to a Level 3.'],
         hurt:[0,'A cut or nicked wire, a melted plug, a dent, or a pack that’s hot: same thing. Don’t use it, don’t charge it, give it to a Level 3.']};
  var tabs=[].slice.call(document.querySelectorAll('#pkTabs button'));
  function pk(s){ tabs.forEach(function(t){t.setAttribute('aria-selected',t.dataset.s===s?'true':'false')});
    $('pkBody').setAttribute('d',body(S[s][0])); $('pkBody').classList.toggle('bad',s!=='ok');
    $('pkNick').setAttribute('opacity',s==='hurt'?1:0); $('pkDent').setAttribute('opacity',s==='hurt'?1:0);
    $('pkCap').textContent=S[s][1]; }
  tabs.forEach(function(t){t.onclick=function(){pk(t.dataset.s)}}); pk('ok');

  var ALL=['cTable','cTableT','cBag','cPack','cBal','cChg','cCord','cWall','cPerson'];
  var ST=[['Cool and check',['cPack','cHeat'],'Let the pack cool down after driving, then look at it again. Puffy or dented means it doesn’t get charged.','off'],
          ['In the bag',['cBag','cPack','cTable','cTableT'],'It goes in the LiPo bag, on a hard surface. Never carpet or a couch.','off'],
          ['Charger in the wall',['cChg','cCord','cWall'],'Plug the box charger into the wall.','off'],
          ['Balance plug in',['cBal','cChg','cPack'],'Then the battery’s small white balance plug goes into the charger.','off'],
          ['Red: charging',['cChg','cPerson'],'Red means it’s charging. Somebody stays with it the whole time, every time. No overnight, no backpacks.','red'],
          ['Green: unplug',['cChg','cBal'],'Green means it’s full. Unplug it as soon as it’s green.','green']];
  var box=$('chSteps');
  ST.forEach(function(s,i){var b=document.createElement('button');b.type='button';b.innerHTML='<i>'+(i+1)+'</i>'+s[0];b.onclick=function(){ch(i)};box.appendChild(b)});
  function ch(i){ var s=ST[i]; [].forEach.call(box.children,function(b,k){b.classList.toggle('on',k===i);b.classList.toggle('past',k<i)});
    ALL.forEach(function(id){$(id).classList.toggle('dim',s[1].indexOf(id)<0)});
    $('cHeat').setAttribute('opacity',i===0?1:0);
    $('cLed').setAttribute('class','lk-led '+s[3]); $('chCap').textContent=(i+1)+'. '+s[2]; }
  ch(0);
})();
</script>
'''
BATT = {'badge': 'battery', 'name': 'Battery care', 'video': 'rc-battery', 'quiz': [
    {'q': 'Our car battery is a 3S LiPo. That means...', 'a': ['Three batteries you can swap one at a time', 'Three cells in a row, 11.1 volts in all', 'It charges in 3 seconds'], 'r': 1},
    {'q': 'A pack looks puffy or swollen. You...', 'a': ["Don't use it and don't charge it: give it to a Level 3", 'Use it, but drive gently', 'Press it flat, then charge it'], 'r': 0},
    {'q': 'The car keeps getting slower. That means...', 'a': ['Turn the speed dial up', 'Keep driving until it stops', 'The battery is low: stop, switch the car off and unplug it'], 'r': 2},
    {'q': 'You just finished driving. Before the pack is charged...', 'a': ['Let it cool down and check it again', 'Charge it right away while it is warm', 'Put it in the freezer'], 'r': 0},
    {'q': 'Where does a pack go while it charges?', 'a': ['On the couch, so it is soft', 'In the LiPo bag, on a hard surface', 'In your backpack'], 'r': 1},
    {'q': 'The charger light turns green. You...', 'a': ['Leave it overnight to top it off', 'Plug in a second pack too', 'Unplug it: green means full'], 'r': 2},
    {'q': 'A pack starts smoking while it charges. You...', 'a': ["Don't grab it: unplug at the wall if it's safe, get back, get a Level 3", 'Pick it up and run it outside', 'Pour water on it'], 'r': 0},
    {'q': 'While a pack is charging...', 'a': ['You can leave once the light is red', 'Somebody stays with it the whole time', 'It is fine overnight in the bag'], 'r': 1},
]}

# ---------------------------------------------------------------- radio
car = rd('car/index.html')
if '<div class="rmt">' in car:
    a = car.index('<div class="rmt">'); b = car.index('<table class="who-sets">', a)
    rmt = car[a:b].replace('src="../img/', 'src="../../img/').replace('href="../', 'href="../../')
else:  # 2026-12-08: the remote left car/ (Equipment = resources); the radio lesson is its own source since
    car = rd('level-1/radio/index.html')
    a = car.index('<div class="rmt">'); b = car.index('\n    <h3 class="lk-h">Setting up a remote', a)
    rmt = car[a:b]
sa = car.index('/* remote figure:'); sa = car.rindex('<script>', 0, sa); sb = car.index('</script>', sa) + len('</script>')
RADIO_JS = car[sa:sb] + '\n'
RADIO_LOOK = '''    <p>Point at (or tap) a number to find it in the list. The lid flips forward to show 7 to 10.</p>
    ''' + rmt + '''
    <h3 class="lk-h">Setting up a remote</h3>
    <ol class="h-list pre">
      <li><i>01</i><span><b>Remote on first, then the car.</b> Off is the other way round: car first, then the remote.</span></li>
      <li><i>02</i><span><b>Binding</b> (pairing a remote to a car's receiver) is done with a Level 3, using the manual.</span></li>
      <li><i>03</i><span><b>Steering trim</b> (7): set it so the car drives straight when you let go of the wheel.</span></li>
      <li><i>04</i><span><b>Steering amount</b> (8): how far the front wheels turn at full lock. Lower = gentler turns.</span></li>
      <li><i>05</i><span><b>Speed dial</b> (9): 0 to 100, the white dot is the pointer. Level 1 = 25%, set by a Level 3.</span></li>
      <li><i>06</i><span><b>Check every control</b> with the wheels off the ground: wheel right = wheels turn right, trigger in = forward.</span></li>
      <li><i>07</i><span><b>Failsafe test</b>, wheels still off the ground: switch the remote off. The motor has to stop.</span></li>
    </ol>
'''
RADIO = {'badge': 'radio', 'name': 'Radio setup', 'video': 'rc-driving', 'quiz': [
    {'q': 'What do you switch on first?', 'a': ['The car, then the remote', 'The remote, then the car', 'Either order is fine'], 'r': 1},
    {'q': 'The steering trim (7) is for...', 'a': ['Making the car drive straight when you let go of the wheel', 'Top speed', 'Braking harder'], 'r': 0},
    {'q': 'The second trim row (8), steering amount, sets...', 'a': ['How fast the car goes', 'How hard it brakes', 'How far the front wheels turn at full lock'], 'r': 2},
    {'q': 'The speed dial (9) is at 25. The car gets...', 'a': ['About a quarter of its power', '25 mph', 'Full power for 25 seconds'], 'r': 0},
    {'q': 'On Level 1, who sets the speed dial and the trims?', 'a': ['You', 'A Level 3', 'Nobody: they stay at 100'], 'r': 1},
    {'q': 'Failsafe test: wheels off the ground, you switch the remote off. The motor should...', 'a': ['Keep running at the last speed', 'Speed up', 'Stop'], 'r': 2},
]}

pages = {
    'level-1/battery/index.html': page('Battery Care', 'Battery Care', 'Knowledge badge &middot; every path &middot; 8 questions',
        'LiPo packs are the one part of RC that can start a fire. Watch the video, go through the two pictures, then the quiz. The badge counts on every path.',
        'car.webp', '    <div class="gsv" data-gsv="rc-battery"></div>', BATT_LOOK, BATT, BATT_JS),
    'level-1/radio/index.html': page('Radio Setup', 'Radio Setup', 'Knowledge badge &middot; every path &middot; 6 questions',
        'Every control on the club remote, and how to set one up safely. Watch the remote part of the car video, go through the labelled remote, then the quiz.',
        'car.webp', '    <p>The remote part starts at <b>4:58</b> (&ldquo;The remote&rdquo;) and runs through &ldquo;Level 1&rdquo;.</p>\n    <div class="gsv" data-gsv="rc-driving"></div>', RADIO_LOOK, RADIO, RADIO_JS),
}
for p, html in pages.items():
    os.makedirs(os.path.dirname(os.path.join(R, p)), exist_ok=True)
    open(os.path.join(R, p), 'w', encoding='utf-8', newline='\n').write(html)
    print('wrote', p, len(html))
