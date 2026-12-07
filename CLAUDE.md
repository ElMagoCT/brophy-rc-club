# Brophy RC: notes for Claude

Training site for the Brophy FPV Club's 1/14 scale RC cars. Static files, published by
GitHub Pages from `main` (.github/workflows/pages.yml) at
https://elmagoct.github.io/brophy-rc-club/. Made 2026-12-04.

## Levels (Micah's rules, 2026-12-06 wording)
"While you're level one, you'll be limited to x power and a level 3 person will set the speed. Once you
finish level two by proving competency and doing a build session, you can set it yourself, and then
level 3 you can help others through the process and help manage the club." x was 70%; Micah 2026-12-07: "our remotes have a dial, not a switch. make it 50% speed for L1", so x = **50%** on the
remote's speed dial.
- **Level 1**: watch the how-to video, pass the quiz (8 of 10). Drives at 50%, set by a Level 3 on the remote's speed dial.
  Anyone Level 1 can race.
- **Level 2**: a Level 3 ticks **Skill** (API box `l2`: placed well in a race, or drove with skill and
  responsibility) and **Build** (a build session: a repair or rebuild on a club car). Then they set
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
Oswald ("DRIVE [start] TODAY" = the poster's "JOIN [QR] TODAY"). Light only. `css/rc.css` is the whole
theme; `css/signin.css` styles the FPV sign-in sheet (fpv-site.css and js/theme.js are no longer used).
The watercolour pieces in `img/art/` were cut from the poster by `design/extract.py` (no logo SVG was
found on this PC; swap one in if Micah has it). `img/mark.svg` = steering wheel on a red gear (favicon
and site bar). New pages: copy the head from `design/head.txt`.

## Home page motion (2026-12-06)
Micah asked for a dynamic home page in the style of animejs.com / motion.dev. `js/home.js` + anime.js
4.0.2 (jsdelivr, global `anime`): curtain + hero intro timeline, split-letter headings, ticker, scroll-scrubbed
"DRIVE [start] TODAY", gears that turn with the scroll, art that flies/drives in, magnetic buttons, curtain on
leaving. It is extra: no anime.js = the static page. It follows the device's reduce-motion setting unless the
visitor uses the footer "Motion" switch (localStorage `rc.motion`) or `?motion=1`. Micah's own PC has Windows
animations off, so test with `?motion=1`. Scroll/pointer effects use the CSS `translate`/`rotate`/`scale`
properties so they don't fight anime's `transform`.

## The car
Jyscend 1/14 brushless 4x4 truggy (Amazon B0FKG62FT2): 3S LiPo, rated ~50 mph, splash-resistant,
2.4 GHz pistol-grip remote with ST/TH trims, a speed DIAL (not a 70/100% switch) and a light button.
`car/` explains it (parts, how it works, the remote, who sets what by level, LiPo care, water, build
sessions); `remote/` redirects there. `design/build_car_page.py` built car/ from `design/car.body.html`.

## Video
- `media/rc-driving.mp4` + `.jpg` poster + `rc-driving.vtt`, one look (the light-only site points
  src and srcLight at the same file). Entry in `js/videos.js` (a copy of the FPV
  `groundschool/gs-videos.js` player).
- Source: `C:/Users/micah/fpv-gs-videos/rc-driving` (v2, 2026-12-06, in the poster look: film.html,
  script.txt, vo/; the old notebook-look v1 is in v1/). Micah's ElevenLabs voice "The Micah Tucker",
  eleven_v4. Pipeline: `tools/align.py`, `tools/timing.py . 0.4 1.8 "RC cars"`,
  `tools/render.js film.html light out/... vo/take.mp3 0.4`.
- Every quiz question is answered in the video: change the script and the quiz together.
- The quiz is its own page, `level-1/quiz/` (the Driver Path page links to it). It opens after 90 % of
  the video (localStorage `rc.watched.v1`, set on the Driver Path page) or "Already watched it?".
- Nav: "Home" and "Driver Path" (= `level-1/`, the video + quiz that earn Level 1). Ranks stay Level 1/2/3.

## Local testing
- Serve the folder (launch.json `rc-club-site`, 127.0.0.1:5194). On localhost the FPV
  config.js honours localStorage `fpv.dev.api` (point it at a mock of the API).
- python's http.server has no byte ranges, so seeking a video fails locally; Pages is fine.
