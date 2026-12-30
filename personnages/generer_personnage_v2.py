"""Personnage en pixel art detaille (112x162) : ombres a droite, contour sombre, halo creme."""
from pathlib import Path
from PIL import Image, ImageDraw

W, H = 112, 162
OUT, HALO = "#1a1420", "#f5eedc"
SK, SK_L, SK_D, SK_DD = "#e8a583", "#f8c5a2", "#c67d5e", "#9a5844"
HR, HR_L, HR_D, HR_DD = "#dcdad6", "#f8f7f2", "#b0adb0", "#88858e"
BK, BK_L, BK_D = "#23232b", "#393943", "#17171d"
OR, OR_D = "#ff8a22", "#c8590f"
JN, JN_L, JN_D = "#2b3553", "#404f75", "#1c2338"
im = Image.new("RGBA", (W, H))

def voisins(x, y): return ((x+1, y), (x-1, y), (x, y+1), (x, y-1))
def contour(img, coul):
    src = img.copy(); s = src.load()
    dr = ImageDraw.Draw(img)
    for y in range(H):
        for x in range(W):
            if not s[x, y][3] and any(0 <= a < W and 0 <= b < H and s[a, b][3] for a, b in voisins(x, y)):
                dr.point((x, y), fill=coul)

class Piece:
    """Une forme pleine ; les details peints dessus restent dans la forme."""
    def __init__(self, pts, base):
        self.m = Image.new("L", (W, H)); ImageDraw.Draw(self.m).polygon(pts, fill=255)
        self.l = Image.new("RGBA", (W, H)); self.d = ImageDraw.Draw(self.l)
        self.d.rectangle((0, 0, W, H), fill=base)
    def poly(self, pts, c): self.d.polygon(pts, fill=c); return self
    def line(self, pts, c, w=1): self.d.line(pts, fill=c, width=w); return self
    def rect(self, x0, y0, x1, y1, c): self.d.rectangle((x0, y0, x1, y1), fill=c); return self
    def dots(self, pts, c): self.d.point(pts, fill=c); return self
    def pose(self, trait=True):
        c = Image.new("RGBA", (W, H)); c.paste(self.l, (0, 0), self.m)
        if trait: contour(c, OUT)
        im.alpha_composite(c)

# --- jambes, chaussettes, chaussures
for x, sombre in ((41, False), (60, True)):
    b = SK_D if sombre else SK
    j = Piece([(x, 132), (x+10, 132), (x+9, 150), (x, 150)], b)
    j.rect(x+7, 130, x+11, 150, SK_DD if sombre else SK_D)
    j.dots([(x+2,137),(x+3,138),(x+5,140),(x+4,141),(x+2,143),(x+3,144),(x+6,137),(x+5,145)], SK_DD if sombre else SK_D)
    j.rect(x, 147, x+11, 151, JN_D); j.pose()
for x in (37, 58):
    s = Piece([(x+3,149),(x+13,149),(x+16,153),(x+16,159),(x,159),(x,154)], "#4b4b55")
    s.poly([(x+11,149),(x+17,149),(x+17,159),(x+12,159)], "#33333b")
    for y in (150, 152, 154): s.line([(x+6, y), (x+9, y)], "#7d7a92")
    s.rect(x, 156, x+17, 160, "#85858e"); s.rect(x+12, 156, x+17, 160, "#686872"); s.pose()

# --- short
s = Piece([(35,111),(76,111),(76,133),(57,133),(56,122),(55,133),(35,133)], JN)
s.rect(68, 111, 76, 134, JN_D).rect(50, 116, 54, 134, JN_D).rect(55, 111, 56, 134, OUT)
s.rect(35, 111, 76, 117, JN_D)  # ombre portee du ventre
s.rect(39, 125, 48, 130, JN_L).line([(39,124),(48,124)], JN_D)
s.rect(61, 125, 70, 130, JN_L).line([(61,124),(70,124)], JN_D)
s.line([(38,118),(38,122)], JN_L).line([(58,118),(58,131)], JN_L)
s.line([(36,132),(75,132)], JN_D); s.pose()

# --- bras (avant-bras, puis manche)
def bras(f, sombre):
    b, o = (SK_D, SK_DD) if sombre else (SK, SK_D)
    P = lambda *q: [(f(x), y) for x, y in q]
    a = Piece(P((25,88),(34,88),(34,103),(36,106),(36,110),(33,114),(28,114),(25,110),(26,104)), b)
    cote = [(86,86),(92,86),(92,115),(87,115),(87,104)] if sombre else [(32,86),(35,86),(37,115),(34,115),(34,108),(32,102)]
    a.poly(cote, o)
    a.dots(P((28,95),(30,98),(28,101),(31,94),(29,104)), o)
    a.line(P((30,110),(30,113)), o).line(P((32,110),(32,113)), o); a.pose()
    m = Piece(P((37,69),(31,72),(27,79),(24,87),(25,92),(35,93),(38,84)), BK_D if sombre else BK)
    if not sombre: m.line([(29,79),(27,87)], BK_L)
    m.line(P((36,70),(33,74),(30,81),(28,88),(28,93)), OR_D if sombre else OR, 1)
    m.line(P((35,84),(33,89)), BK_D if not sombre else BK); m.pose()
bras(lambda x: x - 2, False); bras(lambda x: 113 - x, True)

# --- t-shirt
t = Piece([(45,66),(66,66),(75,69),(77,78),(76,86),(78,94),(79,102),(78,109),(74,113),(66,115),(45,115),(37,113),(33,109),(32,102),(33,94),(35,86),(34,78),(36,69)], BK)
t.poly([(68,64),(84,64),(84,116),(64,116),(71,110),(74,102),(73,94),(69,84)], BK_D)
# ventre : reflet arrondi en haut a gauche, ombre dessous
t.poly([(37,95),(41,91),(47,89),(51,90),(44,93),(40,98),(38,104),(36,102)], BK_L)
t.line([(33,107),(39,110),(47,112),(64,112),(72,110)], BK_D, 2)
t.line([(38,74),(38,82),(37,87)], BK_L, 2)
for l in ([(40,84),(46,86)], [(66,85),(61,87)], [(36,104),(39,107)], [(66,104),(62,108)]): t.line(l, BK_D)
t.line([(45,67),(40,69),(36,73)], OR).line([(66,67),(71,69),(75,73)], OR_D)
t.line([(30,108),(36,112),(45,114),(66,114)], OR, 2).line([(66,114),(75,112),(81,108)], OR_D, 2); t.pose()
# cou
c = Piece([(48,60),(63,60),(63,67),(59,71),(52,71),(48,67)], SK_D)
c.rect(46, 58, 66, 64, SK_DD); c.pose()
# tour de cou orange et mousqueton
d = ImageDraw.Draw(im)
d.line([(47,67),(48,74),(54,87)], fill=OR, width=2); d.line([(64,67),(63,74),(57,87)], fill=OR_D, width=2)
d.rectangle((53,87,58,90), fill=OR); d.rectangle((57,87,58,90), fill=OR_D)
d.rectangle((55,91,56,94), fill="#c9ccd6"); d.point((56,94), fill="#85858e")

# --- oreilles
for pts, b, o in (([(33,35),(37,34),(38,46),(35,46),(33,42)], SK, SK_D), ([(78,35),(74,34),(73,46),(76,46),(78,42)], SK_D, SK_DD)):
    e = Piece(pts, b); x = 35 if b == SK else 76
    e.line([(x,38),(x,42)], o); e.pose()
# --- cheveux (derriere le front)
h = Piece([(36,36),(34,31),(35,29),(33,26),(35,24),(34,20),(37,19),(37,15),(40,15),(41,11),(44,12),(46,8),(49,10),(52,7),(55,9),(58,7),(61,9),(65,8),(67,11),(71,12),(71,15),(75,17),(74,20),(77,23),(75,26),(77,29),(75,31),(75,36)], HR)
h.poly([(68,8),(80,14),(80,38),(72,38),(73,24)], HR_D)
for l in ([(36,30),(38,22)], [(39,19),(42,14)], [(45,13),(47,10)], [(51,11),(52,9)], [(57,11),(59,9)]): h.line(l, HR_L, 2)
for l in ([(37,34),(37,30)], [(38,26),(39,23)], [(42,18),(44,15)], [(49,13),(50,11)], [(55,12),(55,10)], [(62,13),(63,10)]): h.line(l, HR_D)
for l in ([(74,32),(74,28)], [(73,24),(72,20)], [(69,17),(68,14)]): h.line(l, HR_DD)
h.pose()
# --- visage
F = [(43,17),(47,14),(52,13),(60,13),(65,14),(69,17),(72,23),(73,31),(74,40),(73,49),(70,56),(65,61),(60,64),(51,64),(46,61),(41,56),(38,49),(37,40),(38,31),(39,23)]
v = Piece(F, SK)
v.poly([(66,12),(76,16),(76,52),(66,64),(59,66),(65,58),(69,50),(70,34),(69,22)], SK_D)
v.poly([(45,19),(49,16),(57,16),(56,19),(49,21),(45,25),(43,24)], SK_L)
v.line([(49,25),(60,25)], SK_D).line([(51,22),(61,22)], "#d9946f")
v.rect(39, 45, 44, 47, "#ee8e78").rect(65, 45, 69, 47, "#c96c58")
# barbe naissante poivre et sel
for y in range(45, 65):
    for x in range(36, 76):
        if (y >= 57 or x < 42 or x > 69 or (y == 49 and 48 < x < 63)) and (x + 2*y) % 4 == 0:
            v.dots([(x, y)], "#e6d2c4" if x < 66 else "#b99a8c")
v.pose(False)
# contour de la machoire seulement (le front se fond dans les cheveux)
c = Image.new("RGBA", (W, H)); c.paste(v.l, (0, 0), v.m); contour(c, OUT)
bas = Image.new("L", (W, H)); ImageDraw.Draw(bas).rectangle((0, 47, W, H), fill=255)
im.paste(c, (0, 0), Image.composite(c.getchannel("A"), Image.new("L", (W, H)), bas))
d = ImageDraw.Draw(im)
L = lambda pts, c, w=1: d.line(pts, fill=c, width=w)
R = lambda a, b, c, e, k: d.rectangle((a, b, c, e), fill=k)
# favoris
for x, y0, y1, c in ((37,30,37,HR),(38,28,33,HR),(39,26,29,HR_D),(74,30,37,HR_D),(73,28,33,HR_D),(72,26,29,HR_DD)): L([(x,y0),(x,y1)], c)
# sourcils
L([(42,31),(45,29),(51,30)], HR_DD); L([(60,30),(66,29),(69,31)], HR_DD)
# lunettes rondes noires
FR = "#211e28"
for x, sombre in ((41, 0), (58, 1)):
    q = [(x+2,33),(x+10,33),(x+12,35),(x+12,40),(x+9,44),(x+3,44),(x,40),(x,35)]
    d.polygon(q, fill="#f3c9ad" if not sombre else "#deab8e")
    R(x+3, 36, x+9, 40, "#ffffff"); R(x+5, 36, x+8, 40, "#5b8094"); R(x+6, 37, x+7, 39, "#182532")
    d.point((x+6, 37), fill="#ffffff"); L([(x+3,35),(x+9,35)], SK_DD)
    d.point([(x+3,36),(x+9,36),(x+3,40),(x+9,40)], fill=SK)
    L([(x+4,42),(x+8,42)], SK_D)
    L([(x+10,36),(x+11,35)], "#ffffff"); L([(x+2,41),(x+3,42)], "#fff1e2")
    L(q + [q[0]], FR); L([(x+1,34),(x+11,34)], FR)
L([(53,36),(58,36)], FR); L([(54,35),(57,35)], FR)
L([(36,35),(41,35)], FR); L([(70,35),(75,35)], FR); d.point([(40,35),(71,35)], fill="#c9ccd6")
# nez
L([(55,39),(55,45)], SK_L, 2); L([(58,40),(58,45)], SK_D)
R(53, 46, 58, 47, "#e39079"); d.point([(52,47),(59,47)], fill=SK_D); L([(54,48),(57,48)], SK_DD)
# sourire
d.polygon([(46,51),(65,51),(63,56),(59,58),(52,58),(48,56)], fill="#ffffff")
L([(48,55),(51,57),(60,57),(63,55)], "#e4dfd8")
L([(45,50),(47,51),(64,51),(66,50)], "#5d1f34"); L([(50,59),(61,59)], "#b9604f")
L([(44,48),(43,51)], SK_D); L([(67,48),(68,51)], SK_DD)

contour(im, HALO)
ici = Path(__file__).parent
im.save(ici / "personnage_v2_112x162.png")
im.resize((W*6, H*6), Image.NEAREST).save(ici / "personnage_v2_672x972.png")
