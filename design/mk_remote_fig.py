# Builds the Equipment page's remote graphic from the 3D remote stills (renders/remote_web) + anchors.json.
# Writes img/remote/{outside,lid}.webp into the RC site and remote_fig.json = {view: <figure> html}.
import json, os
from PIL import Image
SRC = r'C:\Users\micah\fpv-gs-videos\rc-driving\v3\renders\remote_web'
SITE = r'C:\Users\micah\brophy-rc-club'
SCR = r'C:\Users\micah\AppData\Local\Temp\claude\s\247485080119\scratchpad'
OUT = os.path.join(SITE, 'img', 'remote'); os.makedirs(OUT, exist_ok=True)
A = json.load(open(os.path.join(SRC, 'anchors.json')))

# view: still, crop box (0..1 of the still), caption, items: (n, anchor names, pin position in still coords)
VIEWS = [
  ('outside', 'side', (0.04, 0.0, 0.98, 0.97), 'Outside', [
    (1, ['wheel'],   (0.93, 0.30)),
    (2, ['trigger'], (0.86, 0.50)),
    (3, ['lid'],     (0.20, 0.06)),
    (4, ['ch3'],     (0.50, 0.03)),
    (5, ['led'],     (0.95, 0.06)),
    (6, ['base'],    (0.90, 0.80)),
  ]),
  ('lid', 'controls', (0.22, 0.21, 0.78, 0.85), 'Under the lid (open)', [
    (7,  ['st_left', 'st_right'], (0.50, 0.30)),
    (8,  ['dr_left', 'dr_right'], (0.50, 0.405)),
    (9,  ['th_dial'],             (0.355, 0.55)),
    (10, ['power'],               (0.70, 0.80)),
  ]),
]
NAMES = {1:'Steering wheel',2:'Trigger',3:'Lid',4:'CH3 and CH4 buttons',5:'Power light',6:'Base',7:'Steering trim',8:'Steering amount',9:'Speed dial',10:'Power button'}
TAG = ('lid', (0.375, 0.70), 'LEVEL 1: 25%')   # just under the dial's printed 25
ALT = {
  'outside': 'The club remote from the side: steering wheel, trigger, lid, extra buttons, power light and base, numbered 1 to 6',
  'lid': 'The club remote with the lid open: steering trim, steering amount trim, speed dial set to 25 and power button, numbered 7 to 10',
}

def crop_pt(p, c):
    return ((p[0] - c[0]) / (c[2] - c[0]), (p[1] - c[1]) / (c[3] - c[1]))

figs = {}
for key, still, c, cap, items in VIEWS:
    im = Image.open(os.path.join(SRC, still + '.png')).convert('RGBA')
    W, H = im.size
    im = im.crop((round(c[0] * W), round(c[1] * H), round(c[2] * W), round(c[3] * H)))
    im.thumbnail((900, 900), Image.LANCZOS)
    im.save(os.path.join(OUT, key + '.webp'), quality=86, method=6)
    w, h = im.size
    pts = A[still]['points']
    vw, vh = 1000, round(1000 * h / w)
    svg, pins = [], []
    for n, names, pin in items:
        px, py = crop_pt(pin, c)
        for nm in names:
            ax, ay = crop_pt(pts[nm], c)
            svg.append(f'<line class="ld" x1="{px*vw:.0f}" y1="{py*vh:.0f}" x2="{ax*vw:.0f}" y2="{ay*vh:.0f}"/>'
                       f'<circle class="tip" cx="{ax*vw:.0f}" cy="{ay*vh:.0f}" r="7"/>')
        pins.append(f'<button type="button" class="pin" data-n="{n}" style="left:{px*100:.1f}%;top:{py*100:.1f}%" aria-label="{n}: {NAMES[n]}" aria-describedby="rp-{n}">{n}</button>')
    extra = ''
    if key == TAG[0]:
        tx, ty = crop_pt(TAG[1], c)
        extra = f'<span class="tag25" style="left:{tx*100:.1f}%;top:{ty*100:.1f}%">{TAG[2]}</span>'
    figs[key] = f'''<figure>
      <figcaption>{cap}</figcaption>
      <div class="pic"><img src="../img/remote/{key}.webp?v=3" width="{w}" height="{h}" alt="{ALT[key]}" loading="lazy">
        <svg viewBox="0 0 {vw} {vh}" preserveAspectRatio="none" aria-hidden="true">{''.join(svg)}</svg>
        {''.join(pins)}{extra}</div>
    </figure>'''
json.dump(figs, open(os.path.join(SCR, 'remote_fig.json'), 'w'))
print('sizes', [Image.open(os.path.join(OUT, k + '.webp')).size for k in figs],
      [os.path.getsize(os.path.join(OUT, k + '.webp')) // 1024 for k in figs], 'KB')
