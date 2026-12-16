# Brophy RC: notes for Claude

Training site for the Brophy FPV Club's 1/14 scale RC cars. Static files, published by
GitHub Pages from `main` (.github/workflows/pages.yml) at
https://elmagoct.github.io/brophy-rc-club/. Made 2026-12-04.

## Levels (Micah's rules, 2026-12-06 wording)
"While you're level one, you'll be limited to x power and a level 3 person will set the speed. Once you
finish level two by proving competency and doing a build session, you can set it yourself, and then
level 3 you can help others through the process and help manage the club." x was 70%; Micah 2026-12-07: "our remotes have a dial, not a switch. make it 50% speed for L1", so x = **50%**, and after driving them (2026-12-08): "50% is too fast for sure, so make it 25%", so x = **25%** on the
remote's speed dial.
- **Level 1**: watch the how-to video, pass the quiz (8 of 10). Drives at 25%, set by a Level 3 on the remote's speed dial.
  Anyone Level 1 can race.
- **Level 2**: a Level 3 ticks **Skill** (API box `l2`: placed well in a race, or drove with skill and
  responsibility), **Build** (a build session: a repair or rebuild on a club car) and **Waiver** (box `waiver`, 2026-12-08:
  the equipment use waiver, `waiver/` terms + `waiver/sign.html` printable; liable for club cars, others' cars,
  people; borrowing rules). The driver photographs the signed paper / finished build and sends it from the Operator
  Path (`RC.photo`, POST `{op:'submit',kind,photo,note}`); Level 3s pass or send back on Check-offs (`op:'review'`).
  Badge kinds `p-repair`, `b-care`, `solder` work the same way (`me.badges`). Then they set
  their own speed. Micah: "its chill for people to be level 2 for now".
- **Level 3** (the API's `mentor`, box `l3`), Micah 2026-12-06: "show particular passion and skill",
  gives time, and a *willingness* to share resources (not necessarily providing them); "a little
  responsibility and don't want too many L3's". No checklist: a Level 3 ticks it. Level 3s check everyone else
  off (`mentors/`, shown as "Check-offs") and help run the club. Micah T. (`micah-t`) and Ben H.
  (`ben-h`) are Level 3 from the start.

## Sign-in and data
- No sign-in code here. Every page loads the FPV site's
  `https://elmagoct.github.io/brophy-fpv-club/config.js` by its absolute URL. All ElMagoCT
  Pages sites share the `elmagoct.github.io` origin, so the FPV sign-in (localStorage
  `fpv.auth.v1`), `FPV.post` (adds the token, opens the sign-in sheet on a 401) and the
  Google client all just work. Change sign-in in the FPV repo, not here.
- Levels live on the club API (brophy-fpv-club-api, Netlify), endpoint `/api/rc`, file
  `netlify/functions/rc.mjs`; state in the control repo at `rc/drivers.json`.
  GET = board + me; POST `{op:'quiz', answers}` grades and files Level 1;
  POST `{op:'check', driver, box, on}`, box `l1|l2|build|l3` (Level 3s only; no self-ticks;
  l2 and build need l1, l3 needs l1 + l2 + build). The API still calls Level 3 "mentor".
- The quiz's right answers are only on the API (`KEY` in rc.mjs). `js/quiz.js` holds the
  questions in the same order: an option's position is its answer index. Change both together,
  and deploy the API when the site goes live (an old KEY grades the new questions wrong).

## Look (2026-12-06)
Themed on the club poster: cream watercolour paper, the red RC logo, halftone dots, thin condensed
Oswald ("DRIVE [start] TODAY" = the poster's "JOIN [QR] TODAY"). Light by default, with a dark palette. `css/rc.css` is the whole
theme; `css/signin.css` styles the FPV sign-in sheet (fpv-site.css and js/theme.js are no longer used).
The watercolour pieces in `img/art/` were cut from the poster by `design/extract.py` (no logo SVG was
found on this PC; swap one in if Micah has it). `img/mark.svg` = steering wheel on a red gear (favicon
and site bar). New pages: copy the head from `design/head.txt`.

## Home page (2026-12-07, v3) and themes
Micah: "for the website home page, i want the assets from the poster animated, not your unaesthetic model of the
car ... rc club is for everything, people just have to bring their own stuff. move the car model to just be a part
of the video and an optional window in the level 1 path." So:
- `index.html` + `css/home.css` + `js/home.js` (anime.js 4.0.2 from jsdelivr): hero = the poster logo with the
  drone/heli/plane/jet flying in and hovering; a pinned "Bring your own" section where scrolling flies each poster
  piece through (planes, drones, helicopters, jets, crawlers + cars); then "No gear? Drive ours" (the levels),
  the rules list, DRIVE [start] TODAY, the jeep. No 3D truck on the home page.
- The 3D truck renders (`img/truck/*.webp`, from fpv-gs-videos/rc-driving/v3/renders) are only in the optional
  "Look around the car" window on `level-1/` (a <details> card) and in the video.
- Motion is extra: no anime.js = a plain stacked page. Since 2026-12-07 it is ON by default, even when the device
  asks for reduced motion (Micah's PC has Windows animations off and he wanted the scroll scene back); only the footer
  "Motion" switch (localStorage `rc.motion`) or `?motion=0` turns it off.
- Light / dark (Micah: "automatically light or dark mode depending on the computer with a switch at the bottom"):
  each page's head sets `<html data-theme>` from localStorage `rc.theme` (nothing saved = follow the device);
  the footer "Theme" switch is in `js/rc.js`; the dark palette is the `html[data-theme="dark"]` block in rc.css.
  New pages need the head snippet (copy it from any page). The poster art was cut for cream paper, so it is
  brightened in dark mode and still looks best in light.
- `img/art/jeep.webp` was redone with ChatGPT (door decal removed, uncropped), background cut out.

## Operator Path (2026-12-07)
`level-1/` is the **Operator Path** (was Driver Path): a banner with RC cars / RC planes tabs; each path is a row of level cards
whose requirements are checkboxes linking to resources/quizzes, plus badges (battery care, car repair, plane repair), the sims and a
plane preflight list. Car boxes l1/l2/build/l3 come from the API (read-only); everything else is a personal checklist in localStorage
`rc.op.v1` (js/oppath.js). Since 2026-12-08 there is no separate badge list: each badge is an inline item on the vehicle's level card
(`li.bdgreq`, "What it takes" details); a shared `data-k` (battery, radio) ticks on every vehicle. Photo-backed items show a
"Submit a photo" button and a status (waiting / sent back + note / passed). Planes have no API tracking yet; the plane quiz (`level-1/plane-quiz/`) is a practice quiz graded in the
page (10/10) that ticks `p-quiz`. Home aircraft have CSS rotor overlays (.rotor disc/bar) for spinning props.

## The car
= JIUSI MT14R (sold as Jyscend). Manual self-hosted at `docs/car-manual-MT14R.pdf`; `car/#parts` lists part numbers.
Jyscend 1/14 brushless 4x4 truggy (Amazon B0FKG62FT2): 3S LiPo, rated ~50 mph, splash-resistant,
2.4 GHz pistol-grip remote: wheel, trigger, CH3/CH4 on top, and under a front-hinged lid the ST trim, a second
"Trim" row = STEERING AMOUNT (dual rate; Micah confirmed 2026-12-08, Amazon calls it "rudder amplitude"; not a throttle trim), the TH speed DIAL (not a 70/100% switch;
white dot = pointer) and a power push button + LED. No confirmed light button. The Equipment card's two labelled views
(img/remote/outside.webp, lid.webp, 2026-12-08) are renders of the 3D model in fpv-gs-videos/rc-driving/v3/blender/remote.py
(remote_stills.py -> renders/remote_web + anchors.json); pins/leader lines come from design/mk_remote_fig.py: if the
model changes, re-render and re-place pins from anchors.json. car/index.html is edited by hand now (design/car.body.html is old).
`car/` explains it (parts, how it works, the remote, who sets what by level, LiPo care, water, build
sessions); `remote/` redirects there. Since 2026-12-07 the nav calls `car/` **Equipment** (URL unchanged):
it opens with "Bring your own, or share ours" (#shelf): a shelf anyone can store stuff on with a name tag, and some club cars to share. `design/build_car_page.py` built car/ from `design/car.body.html`.

## Video
- Since 2026-12-08 the videos are **unlisted on YouTube, channel MT.Engineering** (Micah: "make the website take up less
  memory ... youtube unlisted from MT.engineering"); only the small `media/<id>.jpg` posters stay on the site. Entries in
  `js/videos.js` use `yt:'<11-char id>'`: our poster, then the YouTube IFrame API (youtube-nocookie) at the saved speed,
  firing `gsv-progress` on document every second (level-1/ unlocks the quiz at 90 % from it). Captions are burned in.
  Old mp4s stay in git history (Micah: "the git can store stuff but the site should be lighter"). Uploading: Studio in his
  personal Windows Chrome, switch account to MT.Engineering, files over 10 MB go in 9 MB pieces (see memory
  env_chrome_big_upload), then each draft: not made for kids, Unlisted, Save, "Publish anyway".
  A new cut = a new upload and a new id (YouTube can't replace a file).
- Source: `C:/Users/micah/fpv-gs-videos/rc-driving` (v2, 2026-12-06, in the poster look: film.html,
  script.txt, vo/; the old notebook-look v1 is in v1/). Micah's ElevenLabs voice "The Micah Tucker",
  eleven_v4. Pipeline: `tools/align.py`, `tools/timing.py . 0.4 1.8 "RC cars"`,
  `tools/render.js film.html light out/... vo/take.mp3 0.4`.
  Current is v3 (`rc-driving/v3`): timing lead 1.0 / tail 2.5, render lead 1.0. The 25% line was spliced in (v3/splice25.py) without re-timing.
- Every quiz question is answered in the video: change the script and the quiz together.
- The quiz is its own page, `level-1/quiz/` (the Driver Path page links to it). It opens after 90 % of
  the video (localStorage `rc.watched.v1`, set on the Driver Path page) or "Already watched it?".
- Nav: "Home" and "Driver Path" (= `level-1/`, the video + quiz that earn Level 1). Ranks stay Level 1/2/3.

## Local testing
- Serve the folder (launch.json `rc-club-site`, 127.0.0.1:5194). On localhost the FPV
  config.js honours localStorage `fpv.dev.api` (point it at a mock of the API).
- python's http.server has no byte ranges, so seeking a video fails locally; Pages is fine.

## Sim PCs
`tools/sims/` marks the club sim PCs' RC shortcuts (PicaSim; RC Simulation 2.0 until Slipstream RC replaced it) with red RC Club icons:
upload `rc-club-setup.bat` through Chrome Remote Desktop and run it as administrator. Not part of the site.

## Home scene, 2026-12-07 evening (Micah's notes)
- ground.webp v7: tiles 2-3 repainted by ChatGPT over a new guide (scratchpad land/guide_v2.py): the near shore ENDS at a bigger
  plank-and-dirt ramp (lip at strip px 2150,717); past it the lake runs to the bottom edge. The trail polyline climbs the ramp.
- The camera follows the car, then glides to a stop (PA/PD); the car drives off along the far bank in the background.
- The boat is parked at the lake's left end (x 1720) from the start, pulls away as the car jumps, never stops: one wide U-turn
  toward the viewer (boatPath/boatAt). Wake + splash are coded watercolour on canvases (drawWake under the boat, drawSplash over
  the scene: spray off the turn, then blooms on the lens that run down). The old splash.webp burst is hidden.
- Camera drone: painted blades removed (drone_np.webp); coded .rotor.prop props, neighbours counter-rotating.
- Later the same night: no painted splash images by the boat at all (splash.webp unused); drawSpray = coded droplets off the hull,
  drawSplash = spray off the turn; no lens blots. The wave rises 0.9-1 and ends as the scene's floor (masked to fade into paper,
  height <= 0.6H), so #levels (padding-top 6px) follows straight under it. Hero h1 is sized to its column (19cqi) so
  EVERYTHING never wraps its G; tall screens put the logo higher (G.fy). Checked at 1600x900, 390x844, 2560x1080, 1024x768.

## /old/ and the footer (2026-12-07 late)
- Micah: "make the current version ../old". `old/` is a frozen copy of the home page as it was before the Brophy campus
  repaint (its own home.css/home.js, every other path ../, noindex). Never overwrite an image old/ uses: new art gets new names.
- Footer (home only): `.footland` = full-bleed coded watercolour desert (inline SVG, turbulence-wobbled paths), the crawler
  (img/scene/jeep.webp) loops across it on its own (CSS fl-drive 16 s, bob, dust puffs; parked in the middle with motion off),
  and the footer text sits in the dirt.

## Brophy campus scene (2026-12-08)
Micah: the home scroll scene is Brophy's front lawn (from his Google Earth recording + photos). Plan approved first
(design/scene_plan.png); all positions are ground-strip units (strip 4488 x 1024, screen px = units * G.k).
- Layers back to front: ground_brophy.webp (all grass, pond, ramp) / campus.webp (`.h-tree`, 3366x1262 = 4488 x 1683
  units, bottom at y 500): 2nd hall at the left edge (330-750), walkway, left hall with the open arch the car drives out
  of (1260, 440), bell tower with the cross (centre 1595, top -1010), nave, covered walkway to the end with a mountain line
  (no building right of the chapel, Micah's call) / car / arcade_front.webp (`.h-arcade`, the walkway's front piers,
  x 1460-4488, base y 490) / boat, bronco.webp fountain, wave. Constants: `CH` in js/home.js.
- Car waits in the arch (scale CH.sArch 0.72), rolls down to the trail, jumps and lands in the walkway behind the piers
  (car stays z-index 6; from uc 0.56 the piers ahead of it are drawn over it). FPV drone laps the tower and works down it. The boat's U-turn loops round the Bronco fountain (2026-12-08): statue at the turn centre (S.Xc, depth S.sdep 0.14, loop depth S.D1 0.34); boat z 4 behind it on the far side, 9 in front on the near side; the switch is at the loop's far right, clear of the statue. Front arches: .h-arcade-f (a clipped copy, z 7) covers the car's nose as it lands, piers flip only once clear (pierFrom).
- v2 left side (2026-12-08 late, Micah: the left buildings looked weird, should be almost out of frame; chapel further
  left and exaggeratedly tall so the aircraft fly by it): campus2.webp = new tiles 1-2 (Loyola Academy running off the left
  edge, the pillared iron GATE the car drives out of at CH.arch, palms) + the old tiles 3-4; tower_top.webp (`.h-towertop`,
  CH.tt) carries the tower up to y -1680 (2026-12-10, Micah: more compact, less exaggerated: was -2340; clipped to end inside the
  ledge at y -600 that lines up with campus2's, DROP 2.55; heli laps once p 0.34-0.5, FPV drone 1.25 laps p 0.47-0.61 held on screen and
  above the nave crest so it never passes through a wall; the car stays lit once it jumps); G.pan0 puts the tower at 0.42W with the gate in view. Guide: design/campus_guide_v2.py.
  campus.webp (v1) is unused now. The boat's hull spray (drawSpray) works since S.W was set (it was NaN before).
- Art painted by ChatGPT (codex exec) over guide tiles; the sources/guides live in the session scratchpad (land/brophy/campus).
- Verify the scroll scene with Puppeteer (frameforge's), not the Browser pane: a hidden pane pauses requestAnimationFrame.

## Knowledge-badge lessons and locked boxes (2026-12-08 late)
Micah: "the battery care thing should be a lesson. just make each requirement a link to a video -> graphic/model -> quiz to get each
knowledge badge ... you can't check boxes yourself ... just go through the lesson and complete the short quiz."
- Knowledge badges = **battery care** (`level-1/battery/`) and **radio setup** (`level-1/radio/`): 1 Watch, 2 Look (battery: coded SVG
  pack states + charging steps; radio: the labelled remote copied from car/#remote), 3 Quiz (all right to pass). Built by
  `design/mk_lessons.py` (edit there, then run it); quiz logic `js/lesson.js`, styles `css/lesson.css`. A pass writes rc.op.v1[badge].
  Quiz opens after 90 % of the lesson video (rc.seen.v1) or "Already watched it?"; with no video uploaded yet it is open.
- Battery video = `rc-battery` in js/videos.js = YouTube UH3D37rzAJU (2:03, 1440p, source fpv-gs-videos/rc-skills/battery: film.html on
  the skills kit, Micah's voice take vo/takeA, render `node ../../tools/render.js film.html light out/battery.mp4 vo/take.mp3 0.4`). Radio uses rc-driving ("The remote" chapter at 4:58).
- Operator Path: no box can be ticked by hand. data-lesson (lesson/quiz pages), data-seen (video watched to 90 %, written by videos.js
  into rc.seen.v1), data-api (Level 3 on the API), data-badge (photo passed), data-person (signed off in person; not counted for a
  card's "done"). The waiver is one line with a Photo button that opens a print-and-sign-first dialog (#wvDlg) before RC.photo.
- rc-driving is now YouTube 5dlKYt7sktk (2026-12-08: "throttle trim" line replaced with "steering amount trim"; re-uploaded at 1440p).
- All 8 RC videos are 2560x1440 since 2026-12-08 (Micah: "higher resolution videos, 1440p ideally"): fpv-gs-videos/tools/render.js
  renders at deviceScaleFactor 2 by default (RENDER_SCALE=1 = 720p); rc-driving's Blender assets were re-rendered at 2x (see v3/PENDING.md).

## Print your own parts (car/#print, 2026-12-08)
Micah asked to be able to click any part on a 3D model to download its STL. `js/parts3d.js` is three.js 0.170 from jsdelivr
(importmap in car/index.html). It loads `car/print/car.glb` (2.9 MB: the Blender truck ghosted plus the printed parts placed on it)
and `car/print/parts.json`. Click a part and a card opens with TPU/PETG links to `car/print/stl/` (about 31 MB, fetched only when clicked).
car/print/ is generated by C:/Users/micah/mt14r-parts (tools/review.py or the quick tools/place.py, then site_export.py, then decimate_glb.py with the system python);
never hand-edit it. GLTFLoader strips ':' from node names, so the nodes are "part<id>" and "car<group>".

## Equipment = resources (2026-12-08 late)
Micah: Equipment should be resources ("the model, short explanation of our cars"), not a long scroll before the manual and
the printable parts. So car/ is now: shelf + club cars in one short card, Print your own parts (3D), Manual and parts, links to learn.
The training cards (the car, how it works, on/off + driving, who sets what, water, build sessions, if something's wrong) moved to
`level-1/car/` **Car Basics** (Operator Path links #driving/#build point there; the remote is on level-1/radio/, LiPo on level-1/battery/).

## One path per RC skill (2026-12-08 night)
Micah: a path for each of the other RC skills, combined into the Operator Path; the car path renamed **Club RC cars**; the others are
"a few lessons, then submit a Google Drive link to a video of you doing X trick ... the club isn't providing something, so it doesn't need
to be super monitored". level-1/ now has: Club RC cars (unchanged, API-tracked), then planes, helicopters, boats, rock crawlers, camera
drones, FPV drones, generated by `design/build_paths.py` (edit PATHS there and rerun; it rewrites the non-car sections, header and sims
text). Video items are `data-clip`: "Add video link" -> link kept on this device in localStorage `rc.clips.v1` (js/oppath.js), no API.
The old person-signed plane/boat items (buddy box, checkrides, figure-8 with a Level 3) were replaced by filmed tricks; the photo badges
p-repair, b-care and solder (API) stay in the planes, boats and FPV Level 3 cards.

## Focus pages and the path banner (2026-12-08 night)
Micah: no "Other skills" tab; on videos/quizzes/lessons "just put up a banner that says Club RC Cars, for example, with its logo, and
then the video or quiz ... filling up the page", the banner linking that path's own resources (Level 1/2/3 quizzes, videos) + Home.
- `js/paths.js` = THE path table (name, art, Operator Path anchor, quiz key prefix, ordered resources). A focus page sets
  `<body data-focus="<resource key>" data-focus-path="<default path>">` and loads paths.js before rc.js; rc.js then draws `.pathbar`
  (css/focus.css) instead of the site bar. Path = ?from, else the page default, else cars. Focus pages: battery/, radio/, quiz/,
  plane-quiz/, boat-quiz/, car/ (Car Basics), waiver/, watch/, q/. skills/ is linked from nowhere now (kept, noindex).
- `level-1/watch/?v=<GS_VIDEOS id>&from=<path>` = the how-to videos (the car video + "Look around the car" left the Operator Path page).
- `level-1/q/?path=<id>&l=<1|2|3>` = the path quizzes, questions in `js/quizbank.js` (format in its header), graded in the page, all
  right to pass; a pass writes rc.op.v1[<key>-quiz-l<N>] (car-, p-, h-, b-, r-, c-, f-). Cars L1 (API), planes L1 (p-quiz), boats L1
  (b-quiz) keep their own pages; q/ redirects there. build_paths.py adds the quiz items ("%q1".."%q3") and ?from on every link.

## Home page memory and the wave hand-over (2026-12-10)
Micah: the tab used ~1 GB; a hard line came with the wave and its dip looked bad; a rough edge above "You". Measured (headless, GPU):
most of it was the two full-screen effect canvases (wake + splash) at devicePixelRatio. Now they are at most 1x and only allocated
while the boat is on the water (fxOn/wkOn in js/home.js): 2560x1440@1.5x 1430 -> ~900 MB. The opaque blue block behind the wave is gone:
`.h-wash` is a translucent --wave-foot wash masked to the wave's own outline, laid over it; #levels' band fades to transparent so the
paper shows through. Home uses smaller actor copies img/scene/*_h.webp (old/ and other pages keep the originals); the join form iframe is lazy.

## Slipstream RC (2026-12-16)
Micah: "I've been working on making a sim myself ... put this one on the kiosks ... and implement it into the RC Club website" (and refund
RC Simulation 2.0 on Steam). Slipstream RC = https://elmagoct.github.io/slipstream-rc/ (repo ElMagoCT/slipstream-rc, public; Windows zip
from its latest release). Shortcuts: `?course=brophy` (MT14R, front lawn), `meeting` (Dec 9 club run), `chapel`, `willow`/`keys` (jet
boats), `ridge`, `garage`, `skip`, `campus-river`; no crawler shortcut. On the site: level-1/#sims card (text = SIMS_P in
design/build_paths.py, the buttons are hand-written after it), a tip on the Club RC cars L1 card (hand-written), `slip()` tips on the
boats and crawlers L1 cards (build_paths.py), one link in the home #levels lead, and quizbank's heli sim question. RC Simulation 2.0 is
no longer named anywhere on the site (old/ is frozen).
