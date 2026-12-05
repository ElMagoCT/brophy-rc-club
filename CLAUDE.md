# Brophy RC: notes for Claude

Training site for the Brophy FPV Club's 1/14 scale RC cars. Static files, published by
GitHub Pages from `main` (.github/workflows/pages.yml) at
https://elmagoct.github.io/brophy-rc-club/. Made 2026-12-04.

## Levels (Micah's rules)
- **Level 1**: watch the how-to video, pass the quiz (8 of 10). Drives on the slow setting, remote locked.
- **Level 2**: a mentor watches them drive and ticks the box. Then they set their own speed.
- **Mentor**: two races, each ticked by a mentor. Mentors tick everyone else's boxes.
  Micah T. (`micah-t`) and Ben H. (`ben-h`) are mentors from the start.

## Sign-in and data
- No sign-in code here. Every page loads the FPV site's
  `https://elmagoct.github.io/brophy-fpv-club/config.js` by its absolute URL. All ElMagoCT
  Pages sites share the `elmagoct.github.io` origin, so the FPV sign-in (localStorage
  `fpv.auth.v1`), `FPV.post` (adds the token, opens the sign-in sheet on a 401) and the
  Google client all just work. Change sign-in in the FPV repo, not here.
- Levels live on the club API (brophy-fpv-club-api, Netlify), endpoint `/api/rc`, file
  `netlify/functions/rc.mjs`; state in the control repo at `rc/drivers.json`.
  GET = board + me; POST `{op:'quiz', answers}` grades and files Level 1;
  POST `{op:'check', driver, box, on}` (mentors only; no self-ticks; l2 needs l1, races need l2).
- The quiz's right answers are only on the API (`KEY` in rc.mjs). `js/quiz.js` holds the
  questions in the same order: an option's position is its answer index. Change both together.

## Video
- `media/rc-driving*.mp4` (dark/light), posters (2.0 s frame), `rc-driving.vtt`. Entry in
  `js/videos.js` (a copy of the FPV `groundschool/gs-videos.js` player).
- Source: `C:\Users\micah\fpv-gs-videos\rc-driving` (film.html, script.txt, vo/). Same
  pipeline as the FPV ground-school remakes: Micah's ElevenLabs voice, `tools/timing.py`,
  `tools/render.js ... dark|light`.
- The quiz opens after 90 % of the video (localStorage `rc.watched.v1`) or "Already watched it?".

## Still open
- The car and remote model: Micah is sending the product link. `remote/index.html` draws a
  generic pistol-grip remote and says the model is coming; replace it with the real one's
  parts, binding and trim steps, and redo the remote scenes in the video if they differ.

## Local testing
- Serve the folder (launch.json `rc-club-site`, 127.0.0.1:5194). On localhost the FPV
  config.js honours localStorage `fpv.dev.api` (point it at a mock of the API).
- python's http.server has no byte ranges, so seeking a video fails locally; Pages is fine.
