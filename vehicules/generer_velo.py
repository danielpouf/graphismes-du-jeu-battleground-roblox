"""Velo d'enfant en pixel art, meme style que personnage_v2. Coordonnees = photo (700x700) / 5."""
import math
from pathlib import Path
from PIL import Image, ImageDraw

W, H, K = 124, 124, 5
OX, OY = 8, 11                      # recadrage, en pixels finaux
OUT, HALO = "#1a1420", "#f5eedc"
G, G_L, G_D, G_DD = "#8fd62a", "#c6f45c", "#62a01c", "#417214"
T, T_L, T_D = "#2f2f39", "#4d4d5a", "#212129"      # pneus
M, M_L = "#3a3a46", "#74748a"                      # metal noir
OR, OR_L, OR_D = "#ff8a22", "#ffb45c", "#c8590f"
GR, GR_L = "#a9acb8", "#e6e8ee"
im = Image.new("RGBA", (W, H))
def q(p): return (round(p[0] / K) - OX, round(p[1] / K) - OY)
def Q(pts): return [q(p) for p in pts]

def contour(img, coul, dehors=False):
    s = img.copy().load()
    vide = None
    if dehors:                      # seulement l'exterieur, pas entre les rayons
        a = img.getchannel("A").point(lambda v: 255 if v else 0)
        a = a.crop((-1, -1, W + 1, H + 1)); ImageDraw.floodfill(a, (0, 0), 128)
        vide = a.load()
    dr = ImageDraw.Draw(img)
    for y in range(H):
        for x in range(W):
            if s[x, y][3] or (vide and vide[x+1, y+1] != 128): continue
            if any(0 <= a < W and 0 <= b < H and s[a, b][3] for a, b in ((x+1,y),(x-1,y),(x,y+1),(x,y-1))):
                dr.point((x, y), fill=coul)

class Couche:
    def __init__(self): self.i = Image.new("RGBA", (W, H)); self.d = ImageDraw.Draw(self.i)
    def poly(self, pts, c): self.d.polygon(Q(pts), fill=c); return self
    def line(self, pts, c, w=1): self.d.line(Q(pts), fill=c, width=w, joint="curve"); return self
    def ell(self, cx, cy, rx, ry, c):
        a, b = q((cx - rx, cy - ry)), q((cx + rx, cy + ry)); self.d.ellipse((*a, *b), fill=c); return self
    def pose(self, trait=True):
        if trait: contour(self.i, OUT)
        im.alpha_composite(self.i)

def tube(pts, w, c, clair, fonce):
    """Tube : ombre dessous, reflet dessus."""
    l = Couche(); l.line(pts, c, w)
    l.i.alpha_composite(Image.new("RGBA", (W, H)))
    base = l.i.copy(); s = base.load()
    for y in range(H):
        for x in range(W):
            if s[x, y][3]:
                haut = y == 0 or not s[x, y-1][3]; bas = y == H-1 or not s[x, y+1][3]
                if haut and clair: l.d.point((x, y), fill=clair)
                elif bas: l.d.point((x, y), fill=fonce)
    l.pose()

def roue(cx, cy, rx, ry, ix, iy, dx, n, phase):
    """Pneu crante + jante + rayons ; le trou reste transparent."""
    l = Couche(); l.ell(cx, cy, rx, ry, T)
    # ombre a droite et en bas, reflet en haut a gauche
    o = Couche(); o.ell(cx, cy, rx, ry, T_D); o.d.ellipse((*q((cx-rx-14, cy-ry-10)), *q((cx+rx-16, cy+ry-14))), fill=(0,0,0,0))
    l.i.alpha_composite(o.i)
    for k in range(0, 360, 9):      # crampons
        a = math.radians(k); c = T_L if 150 < k < 320 else "#3b3b47"
        for f in (0.97, 0.90) if k % 18 else (0.94,):
            l.d.point(q((cx + rx*f*math.cos(a), cy + ry*f*math.sin(a))), fill=c)
    hx = cx - dx
    l.ell(hx, cy, ix+9, iy+9, T_L).ell(hx, cy, ix+5, iy+5, OUT)
    l.d.ellipse((*q((hx-ix, cy-iy)), *q((hx+ix, cy+iy))), fill=(0,0,0,0))
    l.pose()
    r = Couche()
    for k in range(n):
        a = math.radians(phase + k*360/n)
        r.line([(hx, cy), (hx + ix*math.cos(a), cy + iy*math.sin(a))], GR if math.cos(a) < .3 else "#85899a")
    r.pose(False)
    return hx

def roulette(cx, cy, r):
    l = Couche(); l.ell(cx+7, cy, r, r+3, T_D).ell(cx, cy, r, r+3, T).ell(cx, cy, r-10, r-7, "#5b5b68").ell(cx, cy, r-15, r-12, M)
    l.line([(cx-r+16, cy), (cx+r-16, cy)], M_L).line([(cx, cy-r+13), (cx, cy+r-13)], M_L)
    l.ell(cx, cy, 5, 5, GR_L).pose()

# --- arriere-plan
roulette(270, 503, 24)
roue(195, 425, 93, 117, 60, 82, 0, 12, 10)
Couche().poly([(140,385),(158,350),(176,346),(172,366),(150,390)], OR).line([(148,378),(162,354)], OR_L).pose()
# garde-boue arriere
Couche().line([(166,303),(190,304),(215,320),(238,345),(252,372)], M, 4).line([(168,299),(192,300),(218,317)], M_L).pose()
# tige de selle
Couche().line([(276,190),(283,272)], M, 4).line([(272,190),(279,270)], M_L).line([(272,250),(290,250)], GR).pose()
Couche().poly([(236,230),(262,228),(262,254),(238,256)], M).poly([(242,234),(257,233),(257,248),(243,250)], "#c0303c").line([(244,236),(250,236)], "#ff7c7c").pose()

# --- cadre
tube([(288,328),(240,350),(160,405)], 3, G_D, G, G_DD)                       # hauban
tube([(330,296),(420,294),(455,268)], 3, G, G_L, G_D)                       # tube haut
tube([(286,308),(330,292)], 3, G, G_L, G_D)
tube([(283,276),(322,392)], 5, G, G_L, G_D)                                 # tube de selle
tube([(462,268),(395,325),(325,398)], 7, G, G_L, G_D)                       # tube diagonal
l = Couche()                                                              # marquage stylise
for x, y in ((352,368),(366,356),(380,343),(394,330),(408,317)): l.line([(x, y), (x+6, y+10)], "#ffffff")
l.pose(False)
Couche().line([(336,290),(346,290)], OR, 2).pose(False)
c = Couche().poly([(443,228),(470,224),(484,300),(458,306)], G)             # douille
c.poly([(464,224),(474,224),(488,304),(470,306)], G_D).line([(448,232),(460,298)], G_L)
c.line([(460,246),(464,268)], "#ffffff").pose()

# --- carter de chaine, base et pedalier
c = Couche().poly([(190,388),(270,374),(310,374),(328,395),(332,430),(318,465),(292,483),(262,484),(192,452),(178,430)], M)
c.poly([(290,476),(262,482),(196,452),(186,436),(262,466),(300,462),(324,440),(318,466)], T_D).line([(196,388),(268,376),(306,377)], M_L)
c.poly([(196,396),(240,384),(262,392),(240,408),(228,424),(200,416)], OR).line([(204,398),(236,390)], OR_L)
c.poly([(236,384),(280,386),(264,396),(268,404),(248,404)], GR_L).line([(212,408),(228,414)], OR_D)
c.line([(208,450),(246,458)], GR_L)
c.pose()
tube([(158,424),(242,427)], 3, G, G_L, G_D)
c = Couche().ell(292, 424, 26, 34, T_D).ell(290, 422, 19, 26, M).ell(290, 422, 7, 8, GR); c.pose()
Couche().line([(290,424),(326,426)], M_L, 2).pose()
Couche().poly([(302,414),(350,410),(352,432),(304,438)], M).poly([(308,421),(330,419),(330,429),(308,431)], OR).line([(308,421),(328,419)], OR_L).pose()

# --- stabilisateur avant-plan
Couche().line([(156,424),(150,456),(116,490),(92,508)], M, 2).line([(152,424),(146,454)], M_L).pose()
Couche().ell(158, 424, 9, 9, GR).pose()
roulette(84, 513, 30)

# --- roue avant, fourche, garde-boue
hx = roue(524, 498, 113, 138, 74, 102, 6, 14, 5)
Couche().poly([(478,430),(496,432),(496,462),(476,500),(464,498),(470,478)], OR).line([(484,436),(484,460)], OR_L).pose()
Couche().line([(520,350),(528,430),(520,492)], T_D, 3).pose()
c = Couche().poly([(410,416),(424,388),(450,366),(486,352),(530,350),(552,362),(548,368),(500,370),(462,384),(436,402),(420,422)], M)
c.line([(418,404),(432,384),(456,366),(490,354),(526,353)], M_L); c.pose()
c = Couche().line([(468,312),(466,350),(478,420),(492,496)], M, 5).line([(460,314),(458,350),(470,420),(482,488)], M_L)
c.line([(466,424),(474,444)], OR, 2).pose()
Couche().line([(470,318),(500,322),(518,346)], M, 4).line([(470,314),(502,318)], M_L).pose()
Couche().poly([(488,390),(504,394),(508,420),(492,424)], GR).line([(490,394),(494,418)], GR_L).pose()
Couche().ell(506, 498, 16, 16, M).ell(504, 496, 8, 8, GR).pose()

# --- potence, guidon, poignees
Couche().line([(452,180),(456,226)], M, 4).line([(447,180),(451,224)], M_L).line([(444,214),(468,212)], GR).pose()
Couche().line([(484,164),(512,120),(546,100)], M, 3).line([(484,158),(510,115)], M_L).pose()
Couche().line([(330,100),(385,102),(410,122),(434,158),(452,172),(482,166)], M, 4).line([(334,96),(388,98),(412,118),(434,152)], M_L).pose()
def poignee(a, b, bout):
    l = Couche().line([a, b], G, 5).line([(a[0], a[1]-8), (b[0], b[1]-8)], G_L).line([(a[0], a[1]+9), (b[0], b[1]+9)], G_D)
    for i in range(1, 4):
        x = a[0] + (b[0]-a[0])*i/4; y = a[1] + (b[1]-a[1])*i/4
        l.line([(x, y-4), (x, y+5)], G_D)
    l.ell(*bout, 10, 17, G).ell(bout[0]+3, bout[1]+2, 4, 9, G_D).line([(bout[0]-5, bout[1]-10), (bout[0]-5, bout[1]+4)], G_L).pose()
poignee((300,99), (354,104), (294,98)); poignee((556,97), (532,102), (560,97))
# levier de frein et sonnette
Couche().line([(326,92),(372,94),(404,102)], GR, 2).pose()
Couche().ell(390, 88, 14, 12, M).line([(380,80),(392,78)], M_L).pose()
# mousse verte du guidon + reflecteur
c = Couche().poly([(414,150),(476,138),(500,150),(502,176),(476,186),(420,182)], G)
c.poly([(420,172),(476,176),(502,164),(502,178),(476,188),(420,184)], G_D).line([(418,152),(474,141)], G_L)
c.poly([(436,150),(450,148),(442,170),(428,170)], GR_L).pose()
Couche().poly([(478,128),(506,120),(516,132),(512,152),(482,154)], GR).poly([(484,132),(504,126),(506,134),(484,142)], GR_L).pose()
# cable de frein
Couche().line([(404,100),(450,104),(500,128),(532,165),(546,210),(538,255),(512,290),(486,308),(478,330)], OUT).pose(False)

# --- selle
c = Couche().poly([(186,168),(196,150),(214,143),(250,146),(296,144),(324,150),(332,162),(322,174),(290,178),(258,188),(226,188),(200,182)], M)
c.poly([(188,172),(230,178),(262,176),(300,166),(332,162),(324,175),(290,180),(258,190),(226,190),(198,184)], T_D)
c.line([(200,151),(214,146),(250,149),(296,147),(320,152)], M_L)
c.line([(210,148),(226,164),(234,184)], OR, 2).line([(282,158),(304,156)], GR_L).pose()

contour(im, HALO, dehors=True)
ici = Path(__file__).parent
im.save(ici / f"velo_{W}x{H}.png")
im.resize((W*6, H*6), Image.NEAREST).save(ici / f"velo_{W*6}x{H*6}.png")
print(im.getbbox())
