"""De drakar in drie staten: in aanbouw, heel en kapot. Plus kleine crewleden die aan boord zitten.

Het schip wordt in twee lagen getekend, zodat het spel de crew ertussen kan zetten:
  romp  = romp, schilden, dek, roeibanken, drakenkop en de viking aan het roer
  zeil  = mast, ra en zeil (staat 'boven' de crew die achter de mast zit)
Volgorde in het spel: romp -> crew achter de mast -> zeil -> crew voor de mast.

Uitvoer (assets/zee/):
  drakar_romp.png     16 x 3 frames van 48x48. Kolom = richting (zoals schip_spritesheet), rij = schade:
                      0 heel, 1 beschadigd (gaten, schilden kwijt), 2 kapot (grote gaten, water in de romp, kop afgebroken).
                      Midden van de romp op (24, 32).
  drakar_zeil.png     16 x 10 frames van 48x48. Rij = schade*3 + zeilstand (0 gestreken, 1 half, 2 vol);
                      rij 9 = afgebroken mast (wrak aan de steiger).
  drakar_aanbouw.png  5 frames van 48x40, zijaanzicht (boeg naar rechts) op bokken op het strand.
                      0 kiel en stevens, 1 spanten, 2 onderste planken, 3 romp dicht, 4 klaar (schilden en mast).
                      De grond (onder de bokken) ligt op (24, 36). Het spel tekent de schaduw.
  crew_aanboord.png   2 x 6 frames van 7x8. Kolom 0 = gezicht naar je toe, kolom 1 = rug naar je toe.
                      Rij = hoofdman, speervechter, berserker, schildmuur, schildmaagd, runenmeester
                      (zelfde volgorde als assets/crew). De voet van het figuurtje is (3, 7).

Gebruik: python3 tools/drakar.py
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from pixel import S, render, hx
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'zee')
F = 48; N = 16; YS = 0.6
PAL = {1: '7c4a1c', 2: 'c88848', 3: 'a06830', 4: 'f8b800', 5: 'd82800', 6: 'fcfcfc', 7: 'd82800', 8: '503000',
       9: 'bcbcbc', 10: 'e45c10', 11: 'fcbcb0', 12: '0058f8', 13: '201008', 14: 'e0b070', 15: '3cbcfc'}
#  13 = gat (bijna zwart), 14 = versplinterd hout (licht), 15 = water in de romp
HULL = [(18, 0), (14, 4), (6, 5.8), (-6, 5.8), (-14, 4), (-18, 0), (-14, -4), (-6, -5.8), (6, -5.8), (14, -4)]
SCHILDEN = [-11, -5.5, 0, 5.5, 11]
# welke schilden (index, kant) er bij schade af zijn
WEG = {0: set(), 1: {(1, 1), (3, -1)}, 2: {(1, 1), (3, -1), (0, -1), (2, 1), (4, 1), (4, -1)}}
# gaten in het dek (u, v): bij beschadigd de eerste twee, bij kapot alles
GATEN = [(6, 2), (-4, -2.5), (10, -1.5), (-9, 2), (1, -3)]


def proj(a):
    cx, cy = F / 2, F / 2 + 8
    d = (math.cos(a), math.sin(a) * YS); n = (-math.sin(a), math.cos(a) * YS)
    return d, n, (lambda u, v, h=0: (cx + u * d[0] + v * n[0], cy + u * d[1] + v * n[1] - h))


def romp(a, schade):
    s = S(F, F); d, n, P = proj(a)
    s.poly(1, [(x, y + 4) for x, y in [P(u, v) for u, v in HULL]])        # zijkant
    if schade:                                                            # scheuren in de zijkant
        for u in ([-8, 9] if schade == 1 else [-12, -8, 2, 9, 13]):
            for sd in (1, -1):
                x, y = P(u, 5.8 * sd if abs(u) < 7 else 4 * sd)
                s.line(13, [(x, y + 1), (x + 1, y + 3)], 1)
    for i, u in enumerate(SCHILDEN):                                      # schilden langs de reling
        for sd in (1, -1):
            if (i, sd) in WEG[schade]: continue
            x, y = P(u, 5.8 * sd); s.ell(4 if i % 2 else 5, (x - 1.5, y + .5, x + 1.5, y + 3.5))
    s.poly(2, [P(u, v) for u, v in HULL])                                 # dek
    s.poly(3, [P(u * .72, v * .6) for u, v in HULL])                      # binnenkant
    if schade == 2:                                                       # water in de romp
        s.poly(15, [P(u * .45, v * .35) for u, v in HULL])
    for u in (-7, -2, 3, 8): s.line(1, [P(u, -3), P(u, 3)], 1)            # roeibanken
    for k, (u, v) in enumerate(GATEN[:(3 if schade == 1 else 5) if schade else 0]):
        x, y = P(u, v); x, y = round(x), round(y)
        s.rect(13, (x - 1, y - 1, x, y)); s.px(13, (x + 1, y))
        s.px(14, (x + 1, y - 1), (x - 2, y), (x, y + 1))                  # splinters
    bx, by = P(18, 0); sx, sy = P(-18, 0)                                 # drakenkop en staart
    if schade < 2:
        s.line(1, [(bx, by), (bx + d[0] * 2, by - 4), (bx + d[0] * 3, by - 7)], 2); s.px(4, (bx + d[0] * 3, by - 8))
    else:                                                                 # kop afgebroken: alleen een stomp
        s.line(1, [(bx, by), (bx + d[0] * 1.5, by - 3)], 2); s.px(14, (bx + d[0] * 1.5, by - 4))
    s.line(1, [(sx, sy), (sx - d[0] * 2, sy - 4), (sx - d[0], sy - 6)], 2)
    hx_, hy = P(-12, 0); hx_, hy = round(hx_), round(hy)                  # viking aan het roer
    s.rect(10, (hx_ - 2, hy - 3, hx_ + 1, hy - 1)); s.rect(9, (hx_ - 2, hy - 6, hx_ + 1, hy - 4)); s.px(6, (hx_ - 3, hy - 6), (hx_ + 2, hy - 6))
    return render(s, PAL, outline='000000', shade=1, hl=True, flat=(8, 9, 10, 11, 13, 14, 15))


def zeil(a, stand, schade, gebroken=False):
    s = S(F, F); d, n, P = proj(a)
    mx, my = P(0, 0)
    if gebroken:                                                          # mast afgebroken, ra met zeil over het dek
        s.line(8, [(mx, my), (mx, my - 7)], 1); s.px(14, (mx, my - 8))
        a1 = P(-9, -4, 2); a2 = P(7, 5, 2)
        s.line(6, [a1, a2], 2); s.line(8, [(a1[0], a1[1] - 1), (a2[0], a2[1] - 1)], 1)
        s.px(7, ((a1[0] + a2[0]) / 2, (a1[1] + a2[1]) / 2 + 1))
        return render(s, PAL, outline='000000', shade=1, hl=True, flat=(8, 14))
    s.line(8, [(mx, my), (mx, my - 17)], 1)                               # mast
    a1 = (mx - n[0] * 11, my - n[1] * 11 - 16); a2 = (mx + n[0] * 11, my + n[1] * 11 - 16)
    if stand > 0:
        hgt = [0, 6, 11][stand]; bulge = 2 if stand == 2 else 1
        L = lambda t, k: (a1[0] + (a2[0] - a1[0]) * t + d[0] * bulge * k, a1[1] + (a2[1] - a1[1]) * t + hgt * k)
        q = lambda t0, t1: [L(t0, 0), L(t1, 0), L(t1, 1), L(t0, 1)]
        s.poly(6, q(0, 1))
        for t0, t1 in ((0, .2), (.4, .6), (.8, 1)): s.poly(7, q(t0, t1))
        breed = abs(a2[0] - a1[0]) > 6                                    # zie je het zeil van voren?
        if schade and breed:                                             # gaten en een rafelige onderrand
            gaten = [(.3, .55)] if schade == 1 else [(.3, .55), (.7, .35), (.55, .8)]
            for t, k in gaten[:1 if stand == 1 else 3]:
                x, y = L(t, k); s.px(0, (x, y), (x + 1, y))
                if schade == 2: s.px(0, (x, y + 1))
            for t in ([.15, .65] if schade == 1 else [.1, .25, .5, .65, .9]):
                x, y = L(t, 1); s.px(0, (x, y), (x, y - 1) if schade == 2 else (x, y))
        elif schade == 2 and stand:                                     # van opzij: zeil korter en gerafeld
            x, y = L(.5, 1); s.px(0, (x, y), (x + 1, y))
        s.line(8, [a1, a2], 1)
    else:
        s.line(8, [a1, a2], 1); s.line(6, [(a1[0], a1[1] + 1), (a2[0], a2[1] + 1)], 1)
    return render(s, PAL, outline='000000', shade=1, hl=True, flat=(8, 14))


# ------------------------------------------------------------------ in aanbouw (zijaanzicht op het strand)
def breedte(u):
    u = abs(u)
    for (u0, w0), (u1, w1) in zip([(0, 5.8), (6, 5.8), (14, 4), (18, 0)], [(6, 5.8), (14, 4), (18, 0), (99, 0)]):
        if u0 <= u <= u1: return w0 + (w1 - w0) * (u - u0) / (u1 - u0)
    return 0


def aanbouw(fase):
    AW, AH = 48, 40; G = 36; R = 3; D = 8                                 # grond, hoogte bokken, diepte romp
    s = S(AW, AH); cx = 24; kiel = G - R; dek = kiel - D
    zeeg = lambda u: 2 * (abs(u) / 18) ** 3                               # reling loopt op naar voor en achter
    def SP(u, t, kant):                                                   # punt op de romp: t=0 kiel, t=1 reling
        diep = D * (1 - t * t) * (1 - (abs(u) / 19) ** 2.2)
        return (cx + u, dek - zeeg(u) + YS * kant * breedte(u) * t + diep)
    def band(t0, t1, kant, l):
        us = [x / 2 for x in range(-34, 35)]
        s.poly(l, [SP(u, t1, kant) for u in us] + [SP(u, t0, kant) for u in reversed(us)])
    for u in (-10, 0, 10):                                                # bokken
        s.rect(8, (cx + u - 2, round(SP(u, 0, 1)[1]), cx + u + 2, G - 1))
    if fase >= 2:                                                         # verre kant, van binnen gezien
        band(0, .7 if fase == 2 else 1, -1, 3)
    if fase >= 1:                                                         # spanten
        for u in (-13, -9, -4.5, 0, 4.5, 9, 13):
            s.line(1, [SP(u, t / 6, -1) for t in range(6, -1, -1)] + [SP(u, t / 6, 1) for t in range(1, 7)], 1)
    if fase >= 3:                                                         # roeibanken
        for u in (-7, -2, 3, 8): s.line(1, [SP(u, 1, -1), SP(u, 1, 1)], 1)
    if fase >= 2:                                                         # dichtbije kant, van buiten
        band(0, .7 if fase == 2 else 1, 1, 2)
        if fase == 2: s.line(1, [SP(u / 2, .7, 1) for u in range(-34, 35)], 1)
        else:
            s.line(1, [SP(u / 2, .5, 1) for u in range(-30, 31)], 1)  # naad tussen de planken
            s.line(14, [SP(u / 2, 1, -1) for u in range(-34, 35)], 1)  # reling
    kl = [(x, y - 1) for x, y in (SP(u / 2, 0, 1) for u in range(-34, 35))]
    s.line(1, kl, 2)                                                      # kiel, loopt op naar voor en achter
    s.line(1, [kl[-1], (cx + 19, dek - 3), (cx + 19, dek - 7)], 2)       # voorsteven
    s.line(1, [kl[0], (cx - 19, dek - 3), (cx - 19, dek - 6)], 2)        # achtersteven
    if fase >= 3:                                                         # drakenkop en krul
        s.line(1, [(cx + 19, dek - 7), (cx + 21, dek - 10)], 2); s.px(4, (cx + 21, dek - 11))
        s.px(1, (cx - 18, dek - 7), (cx - 17, dek - 8))
    if fase >= 4:
        for i, u in enumerate(SCHILDEN):                                  # schilden aan de dichtbije kant
            x, y = SP(u, 1, 1); s.ell(4 if i % 2 else 5, (x - 1.5, y - .5, x + 1.5, y + 2.5))
        s.line(8, [(cx, dek), (cx, dek - 17)], 1)                         # mast met gestreken zeil
        s.line(8, [(cx - 1, dek - 16), (cx + 1, dek - 16)], 1)
        s.line(6, [(cx - 1, dek - 15), (cx + 1, dek - 15)], 1)
        hx_ = cx - 12; hy = round(dek - zeeg(12))                        # nog niemand aan het roer: alleen de roeispaan
        s.line(8, [(hx_ - 1, hy - 2), (hx_ - 2, hy + 4)], 1)
    return render(s, PAL, outline='000000', shade=1, hl=True, flat=(8, 14))


# ------------------------------------------------------------------ crew aan boord (7x8 met omlijning)
CP = {'H': 'bcbcbc', 'h': '7c7c7c', 'W': 'fcfcfc', 'G': 'f8b800', 'g': 'ac7c00', 'S': 'fcbcb0', 's': 'e09070',
      'K': '000000', 'B': 'e45c10', 'R': 'd82800', 'r': '881400', 'T': '0058f8', 't': '0000bc', 'Y': 'f8d878',
      'A': '008888', 'a': '004058', 'P': '6844fc', 'q': '4428bc', 'n': '503000', 'L': '503000'}
MINI = {   # (voorkant, achterkant), elk 5 breed en 6 hoog
    'hoofdman':     (['.GWG.', 'GGGGg', 'SKSKS', 'WWWWW', 'RWWWR', 'RTTTR'],
                     ['.GWG.', 'GGGGg', 'WWWWW', 'WWWWW', 'RRRRR', 'RRRRr']),
    'speervechter': (['.HWH.', 'HHHHh', 'YKSKY', 'YSSSY', 'RRRRR', 'RrRrR'],
                     ['.HWH.', 'HHHHh', 'YYYYY', 'YYYYY', 'RRRRR', 'RrRrR']),
    'berserker':    (['h...h', 'hHHHh', 'RKSKR', 'BBBBB', 'nSSSn', 'nSsSn'],
                     ['h...h', 'hHHHh', 'hHHHh', 'hhhhh', 'nhhhn', 'nSSSn']),
    'schildmuur':   (['.HWH.', 'HHHHh', 'HKKKh', 'hHHHh', 'TTGTt', 'tTTTt'],
                     ['.HWH.', 'HHHHh', 'HHHHh', 'hHHHh', 'hhhhh', 'hLLLh']),
    'schildmaagd':  (['.HWH.', 'HHHHh', 'RKSKR', 'RSSSR', 'AAAAA', 'AaAaA'],
                     ['.HWH.', 'HHHHh', 'RRRRR', 'RRRRR', 'AAAAA', 'AaAaA']),
    'runenmeester': (['.PPP.', 'PPPPq', 'PKSKq', 'PWWWq', 'PWWWq', 'qPPPq'],
                     ['.PPP.', 'PPPPq', 'PPPPq', 'PPPPq', 'PPPPq', 'qPPPq']),
}
VOLGORDE = ['hoofdman', 'speervechter', 'berserker', 'schildmuur', 'schildmaagd', 'runenmeester']


def mini(rows):
    im = Image.new('RGBA', (7, 8), (0, 0, 0, 0)); P = im.load()
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c != '.': P[x + 1, y + 1] = hx(CP[c])
    O = im.copy(); Q = O.load()
    for y in range(8):
        for x in range(7):
            if P[x, y][3]: continue
            if any(0 <= x + dx < 7 and 0 <= y + dy < 8 and P[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                Q[x, y] = (0, 0, 0, 255)
    return O


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    rs = Image.new('RGBA', (F * N, F * 3), (0, 0, 0, 0))
    zs = Image.new('RGBA', (F * N, F * 10), (0, 0, 0, 0))
    for i in range(N):
        a = i * 2 * math.pi / N
        for sch in range(3):
            rs.alpha_composite(romp(a, sch), (i * F, sch * F))
            for st in range(3): zs.alpha_composite(zeil(a, st, sch), (i * F, (sch * 3 + st) * F))
        zs.alpha_composite(zeil(a, 0, 2, gebroken=True), (i * F, 9 * F))
    rs.save(os.path.join(OUT, 'drakar_romp.png')); zs.save(os.path.join(OUT, 'drakar_zeil.png'))
    ab = Image.new('RGBA', (48 * 5, 40), (0, 0, 0, 0))
    for f in range(5): ab.alpha_composite(aanbouw(f), (f * 48, 0))
    ab.save(os.path.join(OUT, 'drakar_aanbouw.png'))
    cr = Image.new('RGBA', (14, 48), (0, 0, 0, 0))
    for r, naam in enumerate(VOLGORDE):
        for k in range(2): cr.alpha_composite(mini(MINI[naam][k]), (k * 7, r * 8))
    cr.save(os.path.join(OUT, 'crew_aanboord.png'))
    print('drakar: romp, zeil, aanbouw en crew aan boord opgeslagen in', os.path.normpath(OUT))
