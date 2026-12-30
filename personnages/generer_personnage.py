"""Dessine le personnage en pixel art (48x64) et ses agrandissements."""
from pathlib import Path
from PIL import Image, ImageDraw

W, H = 48, 64
OUT = (38, 24, 32, 255)
SK, SK_L, SK_D = "#eba98a", "#f8c8a8", "#cc8068"
HAIR, HAIR_D = "#f0eee6", "#bdbab8"
BLK, BLK_L, BLK_D = "#2b2b35", "#41414f", "#1c1c25"
OR, OR_D = "#f47a25", "#c25516"
JEAN, JEAN_D = "#3d5078", "#2c3a5a"

im = Image.new("RGBA", (W, H))
d = ImageDraw.Draw(im)
def r(x0, y0, x1, y1, c): d.rectangle((x0, y0, x1, y1), fill=c)
def p(c, *pts): d.point(pts, fill=c)

# jambes et chaussures
r(16, 52, 22, 59, JEAN); r(25, 52, 31, 59, JEAN)
r(16, 52, 17, 59, JEAN_D); r(25, 52, 26, 59, JEAN_D)
r(23, 52, 24, 53, JEAN_D)
r(14, 59, 22, 61, BLK_L); r(25, 59, 33, 61, BLK_L)
r(14, 61, 22, 61, "#e8e8e8"); r(25, 61, 33, 61, "#e8e8e8")
# bras
for x0, x1, dark in ((9, 13, 9), (34, 38, 38)):
    r(x0, 37, x1, 43, BLK); r(x0, 44, x1, 50, SK)
    r(dark, 37, dark, 43, BLK_D); r(dark, 44, dark, 50, SK_D)
    r(x0, 43, x1, 43, BLK_D)
# torse
r(14, 35, 33, 52, BLK); r(12, 36, 35, 40, BLK)
r(14, 41, 15, 52, BLK_D); r(32, 41, 33, 52, BLK_D)
# lisere orange des epaules et des manches
for s in (lambda x: x, lambda x: 47 - x):
    p(OR, *[(s(x), y) for x, y in ((15,35),(14,36),(13,36),(12,37),(11,38),(11,39),(10,40),(10,41),(10,42))])
# cou et tour de cou orange
r(20, 33, 27, 36, SK_D); r(21, 37, 26, 37, SK_D)
for i in range(7):
    p(OR, (18 + i // 2, 35 + i), (29 - i // 2, 35 + i))
    p(OR_D, (19 + i // 2, 35 + i), (28 - i // 2, 35 + i))
r(22, 42, 25, 43, OR); r(23, 44, 24, 45, "#c9ccd2")

# tete
d.polygon([(16,5),(31,5),(35,9),(36,14),(36,26),(33,31),(29,34),(18,34),(14,31),(11,26),(11,14),(12,9)], fill=SK)
r(35, 15, 36, 26, SK_D); r(34, 26, 34, 29, SK_D)
# oreilles
r(8, 18, 10, 23, SK); r(37, 18, 39, 23, SK_D); r(9, 20, 9, 22, SK_D)
# cheveux blancs courts : couronne et cotes, front degarni
r(16, 3, 31, 5, HAIR); r(13, 5, 17, 6, HAIR); r(30, 5, 34, 6, HAIR)
p(HAIR, *[(x, 2) for x in (17, 19, 22, 24, 27, 30)])
p(HAIR_D, *[(x, 5) for x in (18, 20, 23, 25, 28)])
for s in (lambda x: x, lambda x: 47 - x):
    for y, a, b in ((7,11,14),(8,10,13),(9,10,13),(10,9,12),(11,10,12),(12,9,12),(13,10,11),(14,9,11),(15,10,11),(16,9,10),(17,9,10)):
        p(HAIR, *[(s(x), y) for x in range(a, b + 1)])
    p(HAIR_D, *[(s(x), y) for x, y in ((12,8),(12,10),(11,12),(11,14),(10,16))])
# reflet du front
r(18, 8, 25, 9, SK_L); r(17, 10, 20, 10, SK_L)
# barbe naissante
ST = "#d9b3a0"
for y in range(26, 35):
    for x in range(11, 37):
        if im.getpixel((x, y))[3] and (y >= 30 or x < 15 or x > 32) and (x + y) % 2 == 0:
            p(ST, (x, y))
p(ST, *[(x, 26) for x in range(19, 29, 2)])
# sourcils, yeux, lunettes
r(14, 14, 20, 14, HAIR_D); r(27, 14, 33, 14, HAIR_D)
FR = "#26222b"
for x in (13, 26):
    r(x + 1, 16, x + 7, 22, "#f7ddcc")
    r(x + 1, 16, x + 7, 16, FR); r(x + 2, 23, x + 6, 23, FR)
    r(x, 17, x, 21, FR); r(x + 8, 17, x + 8, 21, FR)
    p(FR, (x + 1, 22), (x + 7, 22))
    r(x + 3, 18, x + 5, 20, "#ffffff"); r(x + 4, 18, x + 5, 20, "#4f7285")
    p("#1b2630", (x + 4, 19), (x + 5, 19)); p("#ffffff", (x + 2, 17), (x + 6, 21))
r(22, 18, 25, 18, FR); r(10, 18, 12, 18, FR); r(35, 18, 37, 18, FR)
# nez, joues, sourire
r(23, 20, 24, 23, SK_L); r(22, 23, 25, 24, "#e08f78"); p(SK_D, (22, 25), (25, 25))
r(14, 25, 17, 26, "#e88e7c"); r(30, 25, 33, 26, "#e88e7c")
r(18, 27, 29, 27, "#8e3b3b"); r(19, 28, 28, 29, "#ffffff"); r(20, 30, 27, 30, "#b85a55")
p("#8e3b3b", (17, 26), (30, 26), (18, 28), (29, 28))

# contour automatique
src = im.copy()
for y in range(H):
    for x in range(W):
        if src.getpixel((x, y))[3] == 0 and any(
            0 <= x + a < W and 0 <= y + b < H and src.getpixel((x + a, y + b))[3]
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            im.putpixel((x, y), OUT)

ici = Path(__file__).parent
im.save(ici / "personnage_48x64.png")
im.resize((W * 16, H * 16), Image.NEAREST).save(ici / "personnage_768x1024.png")
