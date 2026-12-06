"""Cut the RC Club poster's watercolour art into transparent PNGs for the site (2026-12-06).

The poster (design/poster.webp, 1294x2000) is watercolour on cream paper. Each piece is turned
into colour-over-transparency: divide by the local paper colour (so paper -> white), lift the
paper's fibre texture to pure white, then "colour to alpha" against white. The pieces then sit on
the site's own paper like they were painted on it. Halftone dots and the poster's black
JOIN TODAY lettering are removed first (inpainted) so they don't come along.

Run:  python design/extract.py      -> img/art/*.webp (+ design/sheet.png to look at)
"""
import numpy as np, cv2
from pathlib import Path
from PIL import Image
from scipy import ndimage as ndi

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'img' / 'art'; OUT.mkdir(parents=True, exist_ok=True)
src = np.asarray(Image.open(HERE / 'poster.webp').convert('RGB')).astype(np.float32) / 255
H, W, _ = src.shape

# ---- local paper colour --------------------------------------------------------------------
P0 = np.array([240, 235, 227], np.float32) / 255
diff = np.abs(src - P0).max(2)
paperish = diff < 0.06
fill = np.where(paperish[..., None], src, P0)
paper = np.stack([ndi.gaussian_filter(fill[..., k], 60) for k in range(3)], 2)

# ---- halftone dots and the JOIN TODAY lettering --------------------------------------------
lum = src.mean(2)
dark = lum < 0.30
lab, n = ndi.label(dark)
sizes = ndi.sum(dark, lab, range(1, n + 1))
objs = ndi.find_objects(lab)
kill = np.zeros_like(dark)
for i, (sz, sl) in enumerate(zip(sizes, objs), 1):
    h = sl[0].stop - sl[0].start; w = sl[1].stop - sl[1].start
    y0 = sl[0].start
    dotlike = 8 <= sz <= 700 and 0.5 < h / max(w, 1) < 2 and sz > 0.45 * h * w
    # the lettering: big dark strokes whose top is in the JOIN TODAY band (y 1500-1560)
    letter = 1495 <= y0 <= 1570 and sz > 600
    # the "or DM ..." line at the bottom right
    dm = y0 >= 1930 and sl[1].start > 760
    if dotlike or letter or dm:
        kill |= lab == i
kill[1925:, 760:] |= lum[1925:, 760:] > 0.75     # its white outline
kill = ndi.binary_dilation(kill, iterations=3)
work = (src * 255).astype(np.uint8)
work = cv2.inpaint(work, kill.astype(np.uint8) * 255, 7, cv2.INPAINT_TELEA).astype(np.float32) / 255
# where the strokes crossed plain paper, inpaint leaves a smudge: paper wins outside the art
work = np.where((kill & (ndi.gaussian_filter(paperish.astype(np.float32), 6) > 0.6))[..., None], paper, work)

def cut(name, box, clear=(), fade=0, lift=0.93):
    x0, y0, x1, y1 = box
    c = work[y0:y1, x0:x1]; p = paper[y0:y1, x0:x1]
    t = np.clip(c / p, 0, 1)                                    # paper -> 1
    t = np.clip((t - 0) / lift, 0, 1)                           # fibre texture -> white
    a = np.clip(1 - t.min(2), 0, 1)                             # colour to alpha (against white)
    a = np.where(a < 0.035, 0, a)
    col = np.where(a[..., None] > 0, 1 - (1 - t) / np.maximum(a[..., None], 1e-4), 1)
    for (cx0, cy0, cx1, cy1) in clear:                            # poster coords: not part of this piece
        a[max(cy0 - y0, 0):max(cy1 - y0, 0), max(cx0 - x0, 0):max(cx1 - x0, 0)] = 0
    if fade:                                                     # soften a cut edge at the bottom
        ramp = np.clip(np.arange(a.shape[0])[::-1] / fade, 0, 1) ** 1.5
        a = a * ramp[:, None]
    rgba = np.dstack([np.clip(col, 0, 1), a])
    im = Image.fromarray((rgba * 255 + 0.5).astype(np.uint8), 'RGBA')
    bb = im.getbbox(); im = im.crop(bb)
    im.save(OUT / f'{name}.webp', 'WEBP', quality=88, method=6)
    im.save(HERE / f'cut-{name}.png')
    return im

PIECES = {
    'logo':  dict(box=(36, 470, 1294, 1505), clear=[(1000, 470, 1294, 560)]),   # logo + car on top + boat in the C
    'drone': dict(box=(14, 14, 478, 292)),
    'heli':  dict(box=(458, 262, 836, 476)),
    'plane': dict(box=(930, 14, 1240, 520)),
    'jet':   dict(box=(0, 1585, 690, 1972), clear=[(440, 1585, 690, 1712), (636, 1712, 690, 1972)], fade=40),
    'jeep':  dict(box=(700, 1610, 1294, 1935), fade=40),
}
made = {k: cut(k, **v) for k, v in PIECES.items()}

# a contact sheet on the site's paper colour, to look at
sheet = Image.new('RGB', (1600, 1500), (238, 232, 222))
x = y = 20; rowh = 0
for k, im in made.items():
    t = im.copy(); t.thumbnail((520, 520))
    if x + t.width > 1580: x = 20; y += rowh + 20; rowh = 0
    sheet.paste(t, (x, y), t); x += t.width + 20; rowh = max(rowh, t.height)
sheet.save(HERE / 'sheet.png')
print({k: im.size for k, im in made.items()})
