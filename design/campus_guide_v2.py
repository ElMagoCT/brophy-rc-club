"""v2 layout guide (Micah 2026-12-08 late): left side simplified to ONE two-storey building (Loyola Academy: gable roof,
ground-floor arched windows with black iron grilles) mostly out of frame, then the pillared iron GATE the car drives out of
(at the old arch, x 1260), then an exaggeratedly tall bell tower (same x as before, top raised from -1010 to -2300).
Tiles: 1 = x 0-1122, 2 = x 1122-2244 (both y -1183..500), 2t = above tile 2 (y -2866..-1183) for the tower's upper part.
Tile 3 (c_3.png) is kept: tile 2's right edge must join it."""
from PIL import Image, ImageDraw
H_U, BASE, BOTTOM = 1683, 440, 500
s = 1536 / H_U; TW = 1024 / s            # tile width in units (1122)
TOP = BOTTOM - H_U                       # -1183
CREAM, ROOF, DARK, PALM, TREE, IRON, LAWN, HEDGE = (236, 222, 196), (196, 96, 62), (70, 60, 70), (80, 120, 60), (60, 105, 60), (25, 25, 28), (110, 160, 80), (70, 120, 55)
img = Image.new('RGB', (2048, 1536 * 2), (255, 255, 255)); d = ImageDraw.Draw(img)   # x 0..2244, y -2866..500
Y0 = TOP - H_U
def P(x, y): return (x * s, (y - Y0) * s)
def rect(x0, y0, x1, y1, c): d.rectangle([P(x0, y0), P(x1, y1)], fill=c)
def poly(pts, c): d.polygon([P(*q) for q in pts], fill=c)
rect(0, BASE - 14, 1480, BOTTOM, LAWN)
# Loyola Academy: long two-storey block, its long side to us, running off the LEFT edge; low red-tile gable roof whose
# gable END faces right at x ~1000; upstairs square windows, ground floor round arches with black wrought-iron grilles; hedge
L0, L1, LH = -50, 1000, 600
rect(L0, BASE - LH, L1, BASE - 14, CREAM)
poly([(L0, BASE - LH), (L1, BASE - LH), (L1 - 60, BASE - LH - 90), (L0, BASE - LH - 90)], ROOF)
for x in range(60, 960, 130):
    rect(x, BASE - 520, x + 60, BASE - 400, DARK)                              # upstairs windows
    rect(x - 10, BASE - 280, x + 80, BASE - 30, IRON)                          # ground-floor arched window, iron grille
rect(L0, BASE - 90, L1 - 30, BASE - 14, HEDGE)
# the gate: two square cream pillars with caps, open black iron gates swung back, a shaded courtyard path behind (the car's exit)
for px in (1130, 1370):
    rect(px - 35, BASE - 330, px + 35, BASE - 14, CREAM); rect(px - 45, BASE - 350, px + 45, BASE - 320, (220, 205, 180))
rect(1165, BASE - 300, 1335, BASE - 14, (60, 55, 60))                          # shaded courtyard seen through the gate
rect(1165, BASE - 300, 1185, BASE - 14, IRON); rect(1315, BASE - 300, 1335, BASE - 14, IRON)   # gate leaves folded open
rect(1000, BASE - 260, 1095, BASE - 14, CREAM); rect(1405, BASE - 260, 1480, BASE - 14, CREAM)   # low walls
# palms by the gate
for x in (1060, 1440):
    rect(x, BASE - 700, x + 14, BASE - 14, (120, 90, 50)); d.ellipse([P(x - 100, BASE - 790), P(x + 110, BASE - 660)], fill=PALM)
# the bell tower, exaggeratedly tall: same footprint 1480-1710 (centre 1595), top -2300
tx0, tx1, cx, top = 1480, 1710, 1595, -2300
rect(tx0, top + 300, tx1, BASE - 14, CREAM)
for yy in range(top + 700, BASE - 300, 330): rect(tx0 - 8, yy, tx1 + 8, yy + 18, (215, 198, 170))   # string courses
for yy in range(top + 820, BASE - 400, 330): rect(cx - 18, yy, cx + 18, yy + 90, DARK)            # slit windows
rect(tx0 + 30, top + 140, tx1 - 30, top + 300, CREAM)
d.ellipse([P(tx0 + 55, top + 40), P(tx1 - 55, top + 170)], fill=CREAM)
rect(cx - 5, top - 40, cx + 5, top + 45, DARK); rect(cx - 22, top - 20, cx + 22, top - 10, DARK)
for yy in (top + 320, top + 520):
    for dx in (-50, 50): rect(cx + dx - 28, yy, cx + dx + 28, yy + 140, DARK)
rect(cx - 40, BASE - 190, cx + 40, BASE - 14, (110, 70, 40))
# chapel nave right of the tower (continues into the kept tile 3) and the covered walkway band along the bottom from 1460
n0, n1, NH = 1710, 2560, 760
rect(n0, BASE - NH + 60, n1, BASE - 14, (245, 238, 222))
for k in range(7):
    ncx = n0 + (n1 - n0) * (k + 0.5) / 7; d.ellipse([P(ncx - 60, BASE - NH), P(ncx + 60, BASE - NH + 120)], fill=(245, 238, 222))
    rect(ncx - 8, BASE - NH - 60, ncx + 8, BASE - NH + 20, CREAM)
rect(1460, BASE - 340, 2244, BASE - 300, ROOF); rect(1460, BASE - 300, 2244, BASE, (150, 135, 125))
for x in range(1540, 2244, 260): rect(x, BASE - 190, x + 70, BASE, (100, 70, 50))
rect(1460, BASE, 2244, BOTTOM, (205, 190, 170))
rect(2300 - 4, BASE - 620, 2300 + 8, BASE - 14, (120, 90, 50))
img.save('guide2_full.png')
img.crop((0, 1536, 1024, 3072)).save('guide_1.png')
img.crop((1024, 1536, 2048, 3072)).save('guide_2.png')
img.crop((1024, 0, 2048, 1536)).save('guide_2t.png')
print('ok')
