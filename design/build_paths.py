"""Builds the "bring your own" paths on level-1/ (the Operator Path) from PATHS below.

Micah, 2026-12-08: one path per RC skill, all on the Operator Path. The club cars stay as they are (renamed "Club RC cars").
Every other path is a few lessons, then videos you film yourself: paste a Google Drive link and the box ticks.
"The club isn't providing something, so it doesn't need to be super monitored": the links are kept on this device
(localStorage rc.clips.v1, see js/oppath.js), and nobody signs anything off.
Run:  python design/build_paths.py   (rewrites the <section class="oppath"> blocks after the cars, keeps everything else)

2026-12-08 (Micah: no site nav on videos/quizzes, the path banner carries the path's own resources; "you can make a level 3 quiz too"):
every requirement link goes to a focus page and carries ?from=<path id> (add_from), the how-to videos open level-1/watch/, and each
path has Level 1/2/3 quizzes on level-1/q/ (questions in js/quizbank.js, resources in js/paths.js): "%q1".."%q3" in a level list
become the quiz item, ticked by rc.op.v1[<key>-quiz-l<N>] (planes/boats Level 1 keep p-quiz / b-quiz and their own pages).
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / "level-1" / "index.html"
GEAR = '<div class="gear"><svg viewBox="0 0 100 100" aria-hidden="true"><use href="#gear" fill="url(#rg)"/></svg><b>{n}</b></div>'


def video(k, vid, what):
    return (f'<li><label><input type="checkbox" data-k="{k}" data-seen="{vid}" disabled> <span>Watch the {what} video</span></label>'
            f' <a class="req" href="watch/?v={vid}">Video &rarr;</a></li>')


def quiz(k, href, what):
    return (f'<li><label><input type="checkbox" data-k="{k}" data-lesson="1" disabled> <span>Pass the {what}</span></label>'
            f' <a class="req" href="{href}">Quiz &rarr;</a></li>')


def badge(k, href, name):
    return (f'<li class="bdgreq"><label><input type="checkbox" data-k="{k}" data-lesson="1" disabled> <span><b class="bico" aria-hidden="true">'
            f'&#9733;</b> {name} badge</span></label> <a class="req" href="{href}">Lesson &rarr;</a> <span class="how">video, pictures, quiz</span></li>')


def clip(k, text, hint=""):
    h = f' <span class="how">{hint}</span>' if hint else ""
    return (f'<li class="clipreq"><label><input type="checkbox" data-k="{k}" data-clip="1" disabled> <span><b class="vico" aria-hidden="true">'
            f'&#9654;</b> {text}</span></label> <button type="button" class="req clip" data-clip="{k}">Add video link</button>{h}</li>')


def tip(text, href=None, label=None):
    a = f' <a class="req" href="{href}">{label} &rarr;</a>' if href else ""
    return f'<li class="tip"><span>{text}</span>{a}</li>'


BATTERY = badge("battery", "battery/", "Battery care")
RADIO = badge("radio", "radio/", "Radio setup")
TRUST = clip("trust", "Pass the FAA <b>TRUST</b> test (free, online) and link a picture of your certificate",
             '<a href="https://www.faa.gov/uas/recreational_flyers/knowledge_test_updates" target="_blank" rel="noopener">faa.gov</a>')
SIM = tip("Practise on the club sim PCs first: it costs nothing to crash there.", "#sims", "Sims")
SLIP = "https://elmagoct.github.io/slipstream-rc/"


def slip(text, course=None, label="Drive it"):
    q = f"?course={course}" if course else ""
    return (f'<li class="tip"><span>{text}</span> <a class="req" href="{SLIP}{q}" target="_blank" '
            f'rel="noopener">{label} &rarr;</a></li>')

PATHS = [
    dict(id="planes", key="p", path="plane", img="plane.webp", title="RC planes",
         blurb="Bring your own plane (a foam trainer is the way to start). Learn on the ground and in the sim, then film yourself.",
         levels=[
             ("Ground school", [video("p-video", "rc-skill-planes", "planes how-to"),
                                quiz("p-quiz", "plane-quiz/", "plane quiz, 10 of 10"), BATTERY, SIM,
                                tip("Before every flight: the preflight list.", "#preflight", "Checklist")]),
             ("First flights", ["%q2", clip("p-clip-circuit", "Take off, fly one circuit and land on the field"),
                                clip("p-clip-eight", "A figure 8, both turns the same height"), RADIO]),
             ("Pilot", ["%q3", clip("p-clip-aero", "A loop and a roll, level at the end of each"),
                        clip("p-clip-deadstick", "A power-off (dead-stick) landing", "motor off on the downwind leg"),
                        "@p-repair"]),
         ]),
    dict(id="helicopters", key="h", path="heli", img="heli.webp", title="RC helicopters",
         blurb="Coaxial or collective pitch, bring your own. Helis are all about hovering: get it rock still before you go anywhere.",
         levels=[
             ("Ground school", [video("h-video", "rc-skill-helicopters", "helicopters how-to"), "%q1", BATTERY,
                                tip("PicaSim on the club sim PCs has helicopters: hover there first.", "#sims", "Sims")]),
             ("Hover", ["%q2", clip("h-clip-hover", "30 seconds of hover, tail toward you, inside a 1 m circle"),
                        clip("h-clip-turn", "Hover, turn slowly to face sideways, hold it, turn back"), RADIO]),
             ("Pilot", ["%q3", clip("h-clip-nosein", "30 seconds of nose-in hover (facing you)"),
                        clip("h-clip-circuit", "Fly a circuit and land on a spot you marked")]),
         ]),
    dict(id="boats", key="b", path="boat", img="boat.webp", title="RC boats",
         blurb="Bring your own boat. The water does not give boats back, so it's all about launching, running and getting it home.",
         levels=[
             ("Water basics", [video("b-video", "rc-skill-boats", "boats how-to"),
                               quiz("b-quiz", "boat-quiz/", "boat quiz, 8 of 8"), BATTERY,
                               tip("Never wade or swim after a boat. The rules and the preflight:", "#boatrules", "Rules"),
                               slip("Learn jet boat steering in Slipstream RC first: no throttle, no turn.", "willow")]),
             ("Skipper", ["%q2", clip("b-clip-launch", "Launch from the shore, run a lap and bring it back in"),
                          clip("b-clip-eight", "A figure 8 round two markers, both ways"), RADIO]),
             ("Captain", ["%q3", clip("b-clip-speed", "A full-speed straight and a clean turn without a spin-out"), "@b-care"]),
         ]),
    dict(id="crawlers", key="r", path="crawl", img="jeep.webp", title="Rock crawlers",
         blurb="Bring your own crawler. Slow is the whole sport: pick a line and put every tyre where you want it.",
         levels=[
             ("Basics", [video("r-video", "rc-skill-crawling", "rock crawling how-to"), "%q1", BATTERY,
                         slip("Pick lines in Slipstream RC's Crawl Hall (pick the crawler, then the map): centre lane first.", label="Crawl")]),
             ("Trail", ["%q2", clip("r-clip-step", "Climb a step taller than your tyres without bouncing it"),
                        clip("r-clip-off", "Go down a steep drop slowly, all four wheels on the ground"), RADIO]),
             ("Crawler", ["%q3", clip("r-clip-side", "A side-hill traverse without tipping over"),
                          clip("r-clip-course", "A course of 5 gates you set up, no gate touched, no reverse")]),
         ]),
    dict(id="camera-drones", key="c", path="cam", img="drone.webp", title="Camera drones",
         blurb="DJI and friends, bring your own. Know where you're allowed to fly, then get smooth.",
         levels=[
             ("Ground school", [video("c-video", "rc-skill-cinema-drones", "camera drones how-to"), "%q1", BATTERY,
                                TRUST]),
             ("Smooth", ["%q2", clip("c-clip-reveal", "A slow reveal: rise or fly forward past something to show the view"),
                         clip("c-clip-orbit", "An orbit round a person or a tree, the subject staying in the middle")]),
             ("Filmmaker", ["%q3", clip("c-clip-edit", "A 30-second edit of a place, made from your own shots")]),
         ]),
    dict(id="fpv-drones", key="f", path="fpv", img="fpv.webp", title="FPV drones",
         blurb="Goggles, acro mode and a lot of sim time. The FPV Club has the full Pilot Path; this is the short version.",
         levels=[
             ("Ground school", [video("f-video", "rc-skill-fpv-drones", "FPV drones how-to"), "%q1", BATTERY, TRUST,
                                tip("Learn in a sim before the real thing.", "#sims", "Sims")]),
             ("First packs", ["%q2", clip("f-clip-laps", "Three clean laps round two markers, with a spotter next to you"),
                              clip("f-clip-gap", "Fly through a gap (two trees, a gate) and back")]),
             ("Pilot", ["%q3", clip("f-clip-trick", "A power loop or a split-S over something"), "@solder",
                        tip("The rest of the way:", "https://elmagoct.github.io/brophy-fpv-club/", "FPV Club Pilot Path")]),
         ]),
]


HEADER_P = ("<b>Club RC cars</b> are the club's own trucks: their levels are checked off by a Level 3 and saved to your sign-in. "
            "Everything else is gear you bring yourself, so those paths are lighter: a few lessons (a video, sometimes a quiz), then "
            "film yourself doing each trick and paste a <b>Google Drive link</b> (shared as &ldquo;Anyone with the link&rdquo;). "
            "The box ticks itself, and the links stay on this device to show anyone who asks. Badges sit inside the levels that "
            "need them, and the same badge (battery care, radio setup) counts everywhere it appears.")
SIMS_P = ("<b>Slipstream RC</b> is the club's own driving sim: cars, trucks, crawlers and jet boats, with the "
          "MT14R on a copy of Brophy's front lawn and the Dec 9 club meeting course. It runs free in your browser (WebGL 2, keyboard "
          "or an Xbox controller), on the club sim PCs, and as a Windows download. For planes, gliders and helicopters the sim PCs "
          "run <b>PicaSim</b>. Practise as much as you like before the real thing.")


# links to focus pages (level-1/<page>/ and ../waiver/) carry ?from=<path id>, so the page shows that path's banner
FOCUS_HREF = re.compile(r'href="((?:battery|radio|plane-quiz|boat-quiz|quiz|q|watch|car)/|\.\./waiver/)([^"#]*)(#[^"]*)?"')


def add_from(html, pid):
    def f(m):
        q = m.group(2)
        if "from=" in q:
            return m.group(0)
        q = (q + "&amp;" if q else "?") + "from=" + pid
        return f'href="{m.group(1)}{q}{m.group(3) or ""}"'
    return FOCUS_HREF.sub(f, html)


def level_quiz(p, n):
    return quiz(f'{p["key"]}-quiz-l{n}', f'q/?path={p["id"]}&amp;l={n}', f"Level {n} quiz, every answer right")


def item(p, x, photo_items):
    if x.startswith("@"):
        return photo_items[x[1:]]
    if x.startswith("%q"):
        return level_quiz(p, int(x[2:]))
    return x


def section(p, photo_items):
    cards = []
    for i, (name, items) in enumerate(p["levels"], 1):
        lis = "".join(item(p, x, photo_items) for x in items)
        cards.append(f'<div class="opcard" data-l="{i}">{GEAR.format(n=i)}<div class="k">Level {i}</div><div class="n">{name}</div>'
                     f'<ul class="opreq">{lis}</ul></div>')
    return (f'<section class="oppath" id="{p["id"]}" data-path="{p["path"]}"><div class="opbanner"><img src="../img/scene/{p["img"]}" alt="" '
            f'loading="lazy"><div><h2>{p["title"]}</h2><p>{p["blurb"]} Ticks and video links are saved on this device.</p></div></div>'
            f'<div class="oprow">{add_from("".join(cards), p["id"])}</div></section>')


def main():
    raw = PAGE.read_bytes().decode("utf-8")
    nl = "\r\n" if "\r\n" in raw else "\n"
    s = raw.replace("\r\n", "\n")
    photo_items = {k: re.search(r'<li class="bdgreq"><label><input type="checkbox" data-k="%s".*?</li>' % k, s, re.S).group(0)
                   for k in ("p-repair", "b-care", "solder")}
    # their "... video" links went to skills/ (no longer linked from the site): the path's watch page now
    photo_items = {k: re.sub(r'href="\.\./skills/#([\w-]+)"', lambda m: 'href="watch/?v=rc-skill-%s"' % m.group(1), v)
                   for k, v in photo_items.items()}
    # Build sessions are a club-car thing (Car Basics): open them under the Club RC cars banner
    photo_items = {k: re.sub(r'href="car/(?:\?from=[\w-]+)?#build"', 'href="car/?from=cars#build"', v)
                   for k, v in photo_items.items()}
    first = s.index('<section class="oppath" id="planes"')
    tail = s.index("\n", s.rindex('<section class="oppath"'))
    jump = ('<nav class="opjump" aria-label="Paths"><a href="#cars">Club RC cars</a>'
            + "".join(f'<a href="#{p["id"]}">{p["title"].replace("RC ", "")[:1].upper() + p["title"].replace("RC ", "")[1:]}</a>' for p in PATHS) + "</nav>\n")
    body = "\n".join(section(p, photo_items) for p in PATHS)
    s = s[:first] + body + s[tail:]
    # the jump row sits right above the first path, the car path is "Club RC cars"
    s = re.sub(r'<nav class="opjump".*?</nav>\n', "", s, flags=re.S)
    cars = s.index('<section class="oppath" id="cars"')
    s = s[:cars] + jump + s[cars:]
    s = s.replace("<h2>RC cars</h2><p>The club's 1/14 brushless trucks.", "<h2>Club RC cars</h2><p>The club's own 1/14 brushless trucks, shared by everyone.")
    old_sub = re.search(r'<div class="sub">[^<]*</div>', s).group(0)
    s = s.replace(old_sub, '<div class="sub">Club cars &middot; and everything you bring yourself</div>', 1)
    hp = re.search(r'(<header class="opban">.*?<p>)(.*?)(</p>)', s, re.S)
    s = s[:hp.start(2)] + HEADER_P + s[hp.end(2):]
    s = re.sub(r'(<section class="card" id="sims">\s*<h2>The sims</h2>\s*<p>).*?(</p>)', lambda m: m.group(1) + SIMS_P + m.group(2), s, flags=re.S)
    PAGE.write_bytes(s.replace("\n", nl).encode("utf-8"))
    print("paths:", ", ".join(p["id"] for p in PATHS))


if __name__ == "__main__":
    main()
