"""Alle vijanden voor het eiland, behalve de gewone wolf (die staat in tools/wolf.py).

  plekken.png + plekken.json  ruïne (zuilen, muur, grafheuvel), grotingang, palissadepaal, vaandel, vijandige hut en kist.
                             In de json staat per stuk [x, y, w, h, voet_x, voet_y]; tools/bouw_wereld.py bakt hem in het spel.
  buit.png                   vakjes van 12x10: pijl, steen, web, wolvenhuid, berenvacht, vlees, botje, runensteen.

  vijanden_spritesheet.png   elk vak 32x32, voeten op (16, 30): ankerpunt bij tekenen x - 16, y - 30.
                             Een rij per vijand (zie RIJEN), 4 kolommen: 0 stil, 1 stap A, 2 stap B, 3 aanval.
                             Geen schaduw: die tekent het spel.

  Dieren (zwijn, beer, spin, raaf, wolvenleider) zijn in zijaanzicht en kijken naar rechts; naar links
  spiegelt het spel ze. Mensen en wezens (rover, rivaal, boogschutter, draugr, trol, vaettr) kijken naar
  voren, net als de crew, en worden niet gespiegeld: zo blijft het wapen in de rechterhand.
  De mensen zijn gebouwd met de lagen van tools/crew.py (romp, benen, armen), met een eigen hoofd en wapen.
  De raaf heeft andere kolommen: 0 en 1 vliegen (vleugels op/neer), 2 zitten, 3 duik.

Gebruik: python3 tools/vijanden.py [uitvoermap]   (standaard assets/bos)
"""
import json
import os
import sys
from PIL import Image
import crew as C
from crew import L, kleur
from pixel import S, render, hx
import wolf as WOLF

CW, CH, VX, VY = 32, 32, 16, 30      # vak en voetpunt
RIJEN = ['zwijn', 'beer', 'rover', 'rivaal', 'boogschutter', 'draugr', 'trol', 'vaettr', 'spin', 'raaf', 'wolvenleider']

# extra kleuren voor de crew-lagen
C.PAL.update({
    'D': (0, 120, 0), 'd': (0, 72, 0),                 # bosgroen (kap, tuniek)
    'k': (60, 60, 60), 'j': (88, 88, 104), 'J': (48, 48, 64),   # zwart-grijs (baard, kleding)
    'U': (148, 172, 188), 'u': (92, 112, 132),         # draugr-huid
    'X': (172, 80, 32), 'x': (112, 48, 16),            # roest
    'Z': (196, 136, 72),                               # zak / leer licht
})


# ================================================================ MENSEN (met de crew-lagen)
def vflip(laag):
    rows, x, y = laag
    return (rows[::-1], x, y)


ARM_OP = L([".KK.", "KSsK", "KSsK", "KTtK", "KTtK", "KTTK", "KKK."], 0, 4)   # rechterarm omhoog (aanval)

RV_HOOFD = L([          # rover: groene kap, doek voor de mond, alleen de ogen zijn te zien
    "....................",
    "........KKKK........",
    "......KKDDDDKK......",
    ".....KDDDDDDDdK.....",
    "....KDDDDDDDDddK....",
    "...KDDDDDDDDDDddK...",
    "..KDDDDDDDDDDDDddK..",
    "..KDDSSSSSSSSSSddK..",
    "..KDSKKSSSSSSKKsdK..",
    "..KDSSSSSSSSSSSsdK..",
    "..KDkkkkkkkkkkkkdK..",
    "..KDkjkkkkkkkkjkdK..",
    "...KDkkkkkkkkkkdK...",
    "....KKDDDDDDDDKK....",
])
DOLK = L([".KK.", "KGgK", ".KLK", ".KWK", ".KHK", "..K."], 1, 15)
ZAK = L([".KK..", "KZnK.", "KZZnK", "KZnnK", ".KKK."], 15, 15)

RI_HOOFD = L([          # rivaliserende viking: ijzeren hoorntjeshelm, zwarte baard
    "..K..............K..",
    ".KWK....KKKK....KWK.",
    ".KWK..KKjjjjKK..KHK.",
    ".KWHKKjjjjjjjjKKHHK.",
    "..KHKjjjjjjjjjjKHK..",
    "...KjjjjjjjjjjjjK...",
    "..KRRRRRRRRRRRRRrK..",
    "...KjKSSSSSSSSKJK...",
    "...KSSKSSSSSSKSsK...",
    "...KkkkkSSssSkkkK...",
    "..KkkkkkkkkkkkkkkK..",
    "..KkkkjkkkkkjkkkkK..",
    "...KkkkkkjkkkkkkK...",
    "....KkkkkkkkkkkK....",
    ".....KKkkkkkkKK.....",
    ".......KKKKKK.......",
])
RI_SCHILD = L([
    "..KKKK..",
    ".KRkkRK.",
    "KRRkkRrK",
    "KkkGgkkK",
    "KkkggkjK",
    "KRRkkrrK",
    ".KrkjrK.",
    "..KKKK..",
], 12, 12)

BS_HOOFD = L([          # boogschutter: leren kap, korte bruine baard
    "....................",
    "........KKKK........",
    "......KKZZnnKK......",
    ".....KZZnnnnnwK.....",
    "....KZnnnnnnnnwK....",
    "...KnnnnnnnnnnwwK...",
    "..KLLLLLLLLLLLLLLK..",
    "..KnSSSSSSSSSSSSwK..",
    "..KnSSKSSSSSSKSswK..",
    "..KnSSSSSssSSSSswK..",
    "..KnLSSSSKKSSSSLwK..",
    "...KLLLSSSSSSLLLK...",
    "....KLLLLLLLLLLK....",
    ".....KKKKKKKKKK.....",
])
BOOG = L([".KK..", ".KwK.", "..KwK", "..KwK", "..KwK", "..KwK", "..KwK", "..KwK", "..KwK", "..KwK", ".KwK.", ".KK.."], 15, 8)
PIJLEN = L(["KRK", "KWK", ".K."], 4, 6)   # veren van de pijlkoker boven de schouder

DR_HOOFD = L([          # draugr: roestige helm, blauwgrijze huid, gloeiende ogen, rafelige baard
    "....................",
    "........KKKK........",
    "......KKXXxxKK......",
    ".....KXXXXxxxxK.....",
    "....KXXXxXXXxxxK....",
    "...KXXXXXXXXXXxxK...",
    "...KhhhhhhhhhhhhK...",
    "...KUKKUUUUUUKKuK...",
    "...KUKeUUUUUUeKuK...",
    "...KUUUUUuuUUUUuK...",
    "...KUUKKKKKKKKUuK...",
    "...KHUKWKWKWKKuhK...",
    "..KHHHHHUHHHHUHHhK..",
    "...KHHHhHHHHhHHhK...",
    "....KHhKHHHhKHhK....",
    ".....KK.KhhK.KK.....",
])
DR_ROMP = L([
    "..KjjjjjjjjjjjjjJK..",
    "..KjjjjJjjjjjjjjJK..",
    "..KjjjjjjjjjjjJjJK..",
    "..KjJjjjjjjjjjjJJK..",
    "..KjjjjjjjJjjjjJJK..",
    "..KjjjjjjjjjjjJJJK..",
    "..KxxxxxxXxxxxxxxK..",
    "...KjJKjjJKjJjJK....",
    "...KKK.KKK.KKKKK....",
], 0, 10)
ROESTZWAARD = kleur(C.ZWAARD, W='X', H='x', h='x', G='h', g='h')


def mens(benen, romp, hoofd, arm_r, arm_l, wapen, extra_voor=(), extra_achter=(), aanval=False, b=0, sw=0):
    """Lagen voor een mens van voren. arm_r = kijkerslinks (wapenhand)."""
    lagen = [(l, 0, b) for l in extra_achter] + [(benen, 0, 0), (romp, 0, b), (hoofd, 0, b)]
    if aanval:
        rows, x, y = vflip(wapen)
        lagen += [(arm_r[1], 0, b), ((rows, x, 7 - len(rows)), 0, b)]
    else:
        lagen += [(arm_r[0], 0, b + sw), (wapen, 0, b + sw)]
    lagen += [(arm_l, 0, b - sw)] + [(l, 0, b - sw) for l in extra_voor]
    return lagen


def mens_frame(maak, kol):
    c = [0, 1, 2, 0][kol]
    b = [0, 1, 1, 0][kol]
    sw = [0, -1, 1, 0][kol]
    lagen = maak(C.BENEN[c], b, sw, kol == 3)
    im = Image.new('RGBA', (C.FW, C.FH), (0, 0, 0, 0))
    for laag, dx, dy in lagen:
        C.blit(im, laag, dx, dy)
    C.omlijn(im)
    return im          # 20x24, voeten op rij 21


def rover(benen, b, sw, op):
    R = lambda l: kleur(l, T='n', t='w')
    return mens(benen, R(C.ROMP), RV_HOOFD, (R(C.ARM_L), R(ARM_OP)), R(C.ARM_R), DOLK, extra_voor=[ZAK], aanval=op, b=b, sw=sw)


def rivaal(benen, b, sw, op):
    R = lambda l: kleur(l, T='k', t='J')
    return mens(benen, R(C.ROMP), RI_HOOFD, (R(C.ARM_L), R(ARM_OP)), R(C.ARM_R), C.BIJL, extra_voor=[RI_SCHILD], aanval=op, b=b, sw=sw)


def boogschutter(benen, b, sw, op):
    R = lambda l: kleur(l, T='D', t='d')
    if op:   # boog gespannen voor de borst
        boog = L(["KKKKKKKKK.", "KwwwwwwwwK", "KKKKKKKKK.", ".KWWWWWK..", ".KKKKKKK.."], 5, 15)
        return [(benen, 0, 0), (R(C.ROMP), 0, b), (BS_HOOFD, 0, b), (PIJLEN, 0, b), (R(C.ARM_L), 0, b), (R(C.ARM_R), 0, b), (boog, 0, b)]
    return mens(benen, R(C.ROMP), BS_HOOFD, (R(C.ARM_L), R(ARM_OP)), R(C.ARM_R), L(["."], 0, 0),
                extra_voor=[BOOG], extra_achter=[PIJLEN], aanval=False, b=b, sw=sw)


def draugr(benen, b, sw, op):
    R = lambda l: kleur(l, T='j', t='J', S='U', s='u')
    return mens(kleur(benen, p='J', L='J'), DR_ROMP, DR_HOOFD, (R(C.ARM_L), R(ARM_OP)), R(C.ARM_R), ROESTZWAARD, aanval=op, b=b, sw=sw)


# ================================================================ DIEREN EN WEZENS (met tools/pixel.py)
class SS(S):
    """Zelfde tekenaar, maar alle maten worden vergroot met factor f (voor de wolvenleider)."""
    def __init__(s, w, h, f):
        super().__init__(w, h)
        s.f = f
    def poly(s, l, p, o=None): super().poly(l, [(x * s.f, y * s.f) for x, y in p], o)
    def ell(s, l, b, o=None): super().ell(l, [v * s.f for v in b], o)


def poot(s, l, x, top, bot, dx=0, dik=2):
    s.poly(l, [(x, top), (x + dik - 1, top), (x + dik - 1 + dx, bot), (x + dx, bot)])


def zwijn(kol):
    """Everzwijn 24x20, voeten op rij 17. Kolom 3: kop omlaag, stormt."""
    s = S(24, 20)
    b = 1 if kol in (1, 2) else 0
    st = {0: (0, 0), 1: (-1, 1), 2: (1, -1), 3: (-2, 2)}[kol]
    poot(s, 1, 6, 12 + b, 17, st[1]); poot(s, 1, 15, 12 + b, 17, st[0])
    s.ell(2, (2, 5 + b, 19, 15 + b))                            # romp, hoog bij de schouders
    s.poly(4, [(5, 6 + b), (9, 3 + b), (14, 3 + b), (17, 5 + b), (10, 7 + b)])   # borstels op de rug
    s.ell(3, (6, 11 + b, 15, 15 + b))
    k = 2 if kol == 3 else 0
    s.poly(2, [(14, 6 + b + k), (20, 8 + b + k), (21, 13 + b + k), (15, 14 + b)])  # kop
    s.ell(3, (19, 9 + b + k, 23, 13 + b + k))                   # snuit
    s.poly(6, [(14, 7 + b + k), (15, 3 + b + k), (17, 7 + b + k)])               # oor
    poot(s, 8, 8, 12 + b, 17, st[0]); poot(s, 8, 13, 12 + b, 17, st[1])
    s.px(7, (1, 7 + b), (0, 6 + b))                              # staartje
    im = render(s, {1: '503000', 2: '6c4c30', 3: 'a87850', 4: '2c2018', 6: '3c2810', 7: '503000', 8: '6c4c30'},
                outline='000000', shade=1, hl=True, flat=(4,))
    P = im.load()
    P[18, 9 + b + k] = hx('d82800')                              # oog
    P[22, 10 + b + k] = (0, 0, 0, 255)
    for x, y in ((20, 13 + b + k), (21, 12 + b + k)):            # slagtand
        P[x, y] = hx('fcfcfc')
    return im, (12, 17)


def beer(kol):
    """Beer 32x26, voeten op rij 24. Kolom 3: rechtop met klauwen omhoog."""
    s = S(32, 26)
    if kol == 3:
        poot(s, 1, 12, 18, 24, 0, 4); poot(s, 8, 17, 18, 24, 0, 4)
        s.ell(2, (9, 4, 24, 23))
        s.ell(3, (12, 10, 21, 21))
        s.poly(2, [(9, 8), (4, 1), (7, 0), (12, 6)]); s.poly(2, [(22, 7), (27, 0), (30, 1), (24, 9)])   # armen omhoog
        s.ell(2, (13, 0, 24, 9))                                  # kop
        s.ell(3, (20, 3, 26, 8))
        s.ell(6, (13, -1, 16, 2)); s.ell(6, (20, -1, 23, 2))
        im = render(s, {1: '502000', 2: '884010', 3: 'c48848', 6: '502000', 8: '884010'}, outline='000000', shade=1, hl=True)
        P = im.load()
        P[20, 4] = (0, 0, 0, 255); P[25, 5] = (0, 0, 0, 255)
        for x, y in ((4, 0), (6, -1 + 1), (28, 0), (30, 0)):
            if 0 <= y: P[x, y] = hx('fcfcfc')
        return im, (16, 24)
    b = 1 if kol in (1, 2) else 0
    st = {0: (0, 0), 1: (-2, 2), 2: (2, -2)}[kol]
    poot(s, 1, 7, 15 + b, 24, st[1], 4); poot(s, 1, 20, 15 + b, 24, st[0], 4)
    s.ell(2, (2, 6 + b, 27, 21 + b))                             # grote romp
    s.ell(4, (6, 6 + b, 20, 11 + b))                             # bult op de schouders (lichter)
    s.ell(3, (8, 15 + b, 22, 21 + b))
    s.ell(2, (20, 6 + b, 30, 15 + b))                            # kop
    s.ell(3, (26, 10 + b, 31, 15 + b))                           # snuit
    s.ell(6, (20, 5 + b, 23, 8 + b))                             # oor
    poot(s, 8, 10, 15 + b, 24, st[0], 4); poot(s, 8, 17, 15 + b, 24, st[1], 4)
    im = render(s, {1: '502000', 2: '884010', 3: 'c48848', 4: '985020', 6: '502000', 8: '884010'}, outline='000000', shade=1, hl=True, flat=(4,))
    P = im.load()
    P[26, 9 + b] = (0, 0, 0, 255); P[30, 11 + b] = (0, 0, 0, 255)
    for x in (10, 13, 17, 20):                                   # klauwen
        P[x + (st[0] if x in (10, 20) else st[1]) * 0, 24] = hx('fcfcfc')
    return im, (16, 24)


def spin(kol):
    """Reuzenspin 26x18, voeten op rij 16. Kolom 3: voorpoten omhoog."""
    s = S(26, 18)
    o = {0: 0, 1: 1, 2: -1, 3: 0}[kol]
    for i in range(4):                                          # verre poten (donker)
        kx = 7 + i * 4
        s.line(1, [(kx, 9), (kx - 2 + (o if i % 2 else -o), 3), (kx - 4 + i * 2 + (o if i % 2 else -o), 16)])
    s.ell(2, (1, 3, 14, 14))                                     # achterlijf
    s.ell(3, (12, 6, 20, 13))                                    # kop-borststuk
    for i in range(4):                                          # nabije poten
        kx = 9 + i * 3
        if kol == 3 and i == 3:
            s.line(4, [(kx, 10), (kx + 6, 2), (kx + 9, 0)])
            continue
        s.line(4, [(kx, 11), (kx + 2 + (-o if i % 2 else o), 5), (kx + 4 + i * 2 + (-o if i % 2 else o), 16)])
    im = render(s, {1: '202020', 2: '303030', 3: '404040', 4: '505050'}, outline='000000', shade=1, hl=True)
    P = im.load()
    for x, y in ((6, 6), (7, 7), (6, 8), (7, 9), (8, 8), (5, 10), (6, 10), (7, 10), (8, 10)):  # rode zandloper op de rug
        P[x, y] = hx('d82800')
    for x, y in ((18, 8), (19, 9), (17, 9)):                     # ogen
        P[x, y] = hx('f83800')
    return im, (13, 16)


def raaf(kol):
    """Raaf 18x14, kolom 0/1 vliegen, 2 zitten, 3 duik. 'Voeten' op rij 13."""
    s = S(18, 14)
    if kol == 2:
        s.ell(2, (3, 5, 13, 12)); s.ell(2, (10, 2, 16, 8)); s.poly(3, [(4, 8), (0, 11), (5, 11)])
        s.poly(4, [(15, 5), (17, 6), (15, 7)])
        s.line(5, [(8, 12), (8, 13)]); s.line(5, [(10, 12), (10, 13)])
    else:
        y = 4 if kol != 3 else 5
        s.ell(2, (3, y, 13, y + 5)); s.ell(2, (10, y - 2, 15, y + 3)); s.poly(3, [(4, y + 2), (0, y + 4), (4, y + 4)])
        s.poly(4, [(14, y), (17, y + 1), (14, y + 2)])
        if kol == 0:
            s.poly(3, [(5, y + 1), (8, y - 4), (11, y - 4), (11, y + 1)])
        elif kol == 1:
            s.poly(3, [(5, y + 3), (8, y + 8), (11, y + 8), (11, y + 3)])
        else:
            s.poly(3, [(4, y + 1), (2, y - 2), (9, y), (11, y + 1)])
    im = render(s, {2: '202020', 3: '383838', 4: '7c7c7c', 5: 'f8b800'}, outline='000000', shade=0)
    P = im.load()
    ey = 4 if kol == 2 else (3 if kol != 3 else 4)
    P[13, ey] = hx('fcfcfc')
    return im, (9, 13)


def trol(kol):
    """Trol 32x32, voeten op rij 30. Kolom 3: rotsblok boven het hoofd."""
    s = S(32, 32)
    b = 1 if kol in (1, 2) else 0
    st = {0: (0, 0), 1: (-1, 0), 2: (0, -1), 3: (0, 0)}[kol]
    s.rect(1, (9, 22, 13, 30 + st[0] - (1 if kol == 1 else 0))); s.rect(1, (18, 22, 22, 30 + st[1] - (1 if kol == 2 else 0)))   # benen
    s.ell(2, (6, 9 + b, 26, 27 + b))                             # buik
    s.ell(3, (10, 15 + b, 22, 26 + b))
    s.rect(4, (8, 22 + b, 23, 25 + b))                           # lendendoek
    s.ell(2, (10, 1 + b, 22, 13 + b))                            # kop
    s.ell(5, (14, 6 + b, 18, 11 + b))                            # neus
    if kol == 3:
        s.poly(2, [(7, 12), (3, 4), (6, 2), (10, 10)]); s.poly(2, [(25, 12), (28, 4), (25, 2), (22, 10)])
        s.ell(6, (8, -2, 24, 4))
    else:
        s.poly(2, [(7, 12 + b), (2, 20 + b), (3, 25 + b), (8, 18 + b)]); s.poly(2, [(25, 12 + b), (30, 20 + b), (29, 25 + b), (24, 18 + b)])
        s.ell(5, (1, 22 + b, 6, 27 + b)); s.ell(5, (26, 22 + b, 31, 27 + b))   # vuisten
    s.px(7, (15, 0 + b), (16, 0 + b), (17, 1 + b), (14, 1 + b))  # haarpluk
    im = render(s, {1: '5c7c28', 2: '7c9c38', 3: 'a8bc58', 4: '503000', 5: '7c9c38', 6: '7c7c7c', 7: '503000'},
                outline='000000', shade=1, hl=True)
    P = im.load()
    for x, y in ((13, 5 + b), (19, 5 + b)):
        P[x, y] = hx('f8b800')
    for x, y in ((14, 11 + b), (18, 11 + b), (14, 10 + b), (18, 10 + b)):
        P[x, y] = hx('fcfcfc')                                   # slagtanden
    return im, (16, 30)


def vaettr(kol):
    """Bosgeest 20x24, zweeft. 'Voeten' op rij 21 (de grond onder hem)."""
    s = S(20, 24)
    b = [0, -1, -2, -1][kol]
    s.poly(2, [(5, 10 + b), (15, 10 + b), (16, 18 + b), (13, 16 + b), (10, 20 + b), (7, 16 + b), (4, 18 + b)])   # wapperend lijf
    s.ell(2, (5, 3 + b, 15, 12 + b))                             # kop
    s.poly(3, [(6, 4 + b), (3, 0 + b), (4, -1 + b), (7, 2 + b)]); s.poly(3, [(14, 4 + b), (17, 0 + b), (16, -1 + b), (13, 2 + b)])   # takgewei
    if kol == 3:
        s.poly(2, [(5, 11 + b), (0, 8 + b), (1, 7 + b), (6, 10 + b)]); s.poly(2, [(15, 11 + b), (20, 8 + b), (19, 7 + b), (14, 10 + b)])
    else:
        s.poly(2, [(5, 11 + b), (3, 16 + b), (4, 16 + b), (6, 12 + b)]); s.poly(2, [(15, 11 + b), (17, 16 + b), (16, 16 + b), (14, 12 + b)])
    s.px(4, (7, 13 + b), (12, 14 + b), (9, 16 + b))              # bladeren op het lijf
    im = render(s, {2: 'b8f8b8', 3: '8c5018', 4: '58d854'}, outline='005800', shade=1, hl=False)
    P = im.load()
    for x, y in ((8, 7 + b), (11, 7 + b), (8, 8 + b), (11, 8 + b)):
        P[x, y] = (0, 0, 0, 255)
    for x, y in ((8, 7 + b), (11, 7 + b)):
        P[x, y] = hx('f8f878') if kol == 3 else (0, 0, 0, 255)
    return im, (10, 21)


def wolvenleider(kol):
    """Een grote zilverwitte wolf: de wolf uit tools/wolf.py op 1,3x, met rode ogen en een litteken."""
    f = 1.3
    s0, oog, neus, tand = WOLF.frame(kol)
    s = SS(32, 27, f)
    # zelfde vormen opnieuw tekenen, maar vergroot: we tekenen het masker van de wolf op groter formaat
    small = s0.m
    big = small.resize((round(24 * f), round(20 * f)), Image.NEAREST)
    s.m.paste(big, (0, 0))
    pal = {1: '7c7c7c', 2: 'bcbcbc', 3: 'fcfcfc', 4: 'bcbcbc', 5: 'fcfcfc', 6: '7c7c7c', 7: 'bcbcbc', 8: 'bcbcbc', 9: '7c7c7c'}
    im = render(s, pal, outline='000000', shade=1, hl=True, flat=(3, 9))
    P = im.load()
    for x, y in oog:
        X, Y = round(x * f), round(y * f)
        P[X, Y] = hx('d82800'); P[X + 1, Y] = hx('d82800')
        P[X - 1, Y - 1] = hx('7c0000'); P[X - 1, Y + 1] = hx('7c0000')   # litteken over het oog
    for x, y in neus:
        P[round(x * f), round(y * f)] = (0, 0, 0, 255)
    for x, y in tand:
        P[round(x * f), round(y * f)] = hx('fcfcfc')
    return im, (16, round(17 * f))


DIEREN = {'zwijn': zwijn, 'beer': beer, 'spin': spin, 'raaf': raaf, 'trol': trol, 'vaettr': vaettr, 'wolvenleider': wolvenleider}
MENSEN = {'rover': rover, 'rivaal': rivaal, 'boogschutter': boogschutter, 'draugr': draugr}


def maak_sheet():
    sheet = Image.new('RGBA', (CW * 4, CH * len(RIJEN)), (0, 0, 0, 0))
    for r, naam in enumerate(RIJEN):
        for k in range(4):
            if naam in MENSEN:
                im, (ax, ay) = mens_frame(MENSEN[naam], k), (10, 21)
            else:
                im, (ax, ay) = DIEREN[naam](k)
            sheet.alpha_composite(im, (k * CW + VX - ax, r * CH + VY - ay))
    return sheet


# ================================================================ PLEKKEN: ruïne, grot, vijandig dorp, kist
def zuil(heel):
    """Stenen zuil 14x30 (heel) of afgebroken; voet op (7, 28)."""
    s = S(14, 30)
    top = 2 if heel else 12
    s.rect(2, (3, top + 3, 10, 26))
    s.rect(1, (1, 25, 12, 28))                                  # voetstuk
    if heel:
        s.rect(1, (1, top, 12, top + 3))                         # kapiteel
    else:
        s.poly(2, [(3, top + 3), (5, top), (7, top + 2), (9, top - 1), (10, top + 3)])
    for y in range(top + 6, 25, 5):
        s.line(3, [(4, y), (9, y)])
    im = render(s, {1: 'bcbcbc', 2: 'a8a8a8', 3: '7c7c7c'}, outline='000000', shade=1, hl=True, flat=(3,))
    if not heel:
        P = im.load()
        for x, y in ((3, 20), (4, 19), (4, 23)):
            P[x, y] = hx('00a800')                               # mos
    return im


def muur():
    """Brokkelig muurstuk 34x22; voet op (17, 20)."""
    s = S(34, 22)
    s.poly(1, [(1, 20), (1, 8), (5, 6), (8, 9), (12, 3), (17, 5), (21, 2), (24, 8), (28, 7), (32, 11), (32, 20)])
    im = render(s, {1: 'a8a8a8'}, outline='000000', shade=1, hl=True)
    P = im.load()
    for y in range(9, 20, 4):                                    # voegen
        off = 0 if (y // 4) % 2 else 3
        for x in range(2, 32):
            if P[x, y][3] and P[x, y][:3] != (0, 0, 0):
                P[x, y] = hx('7c7c7c')
        for x in range(2 + off, 32, 6):
            for yy in range(y + 1, min(y + 4, 20)):
                if P[x, yy][3] and P[x, yy][:3] != (0, 0, 0):
                    P[x, yy] = hx('7c7c7c')
    for x, y in ((3, 18), (4, 17), (5, 18), (27, 18), (28, 17), (14, 6), (15, 6)):
        P[x, y] = hx('00a800')
    return im


def grafheuvel():
    """Grafheuvel 40x24 met een runensteen; voet op (20, 20)."""
    s = S(40, 24)
    s.ell(1, (1, 8, 38, 23))
    s.ell(2, (5, 9, 30, 19))
    s.poly(3, [(17, 14), (17, 3), (19, 0), (23, 1), (24, 14)])    # runensteen
    im = render(s, {1: '00a800', 2: '4cc44c', 3: '8c8c8c'}, outline='000000', shade=1, hl=True, flat=(2,))
    P = im.load()
    for x, y in ((19, 4), (20, 5), (21, 4), (20, 6), (20, 7), (19, 9), (21, 9), (20, 10), (20, 11)):
        P[x, y] = hx('d82800')                                   # runen
    return im


def grot():
    """Grotingang in een rotsheuvel 64x46; de opening ligt op (32, 42)."""
    s = S(64, 46)
    s.poly(1, [(1, 44), (3, 26), (10, 14), (20, 6), (32, 2), (44, 5), (54, 13), (61, 26), (62, 44)])
    s.poly(2, [(10, 22), (18, 12), (28, 9), (22, 18)])           # licht vlak linksboven
    s.poly(4, [(44, 14), (52, 20), (56, 34), (48, 26)])          # donker vlak rechts
    s.ell(3, (20, 22, 44, 50))                                   # de opening
    s.poly(5, [(22, 30), (26, 26), (30, 31)]); s.poly(5, [(34, 31), (38, 25), (42, 30)])   # druipstenen
    im = render(s, {1: '8c8c8c', 2: 'bcbcbc', 3: '000000', 4: '5c5c5c', 5: '7c7c7c'}, outline='000000', shade=1, hl=True, flat=(3, 2, 4))
    P = im.load()
    for x, y in ((6, 40), (7, 39), (8, 40), (56, 40), (57, 39), (14, 18), (46, 9), (47, 10)):
        P[x, y] = hx('00a800')
    return im


def palissade():
    """Een paal van de houten palissade 6x22; voet op (3, 20)."""
    s = S(6, 22)
    s.poly(1, [(0, 4), (2, 0), (3, 0), (5, 4), (5, 20), (0, 20)])
    im = render(s, {1: '8c5018'}, outline='000000', shade=1, hl=True)
    P = im.load()
    for y in (8, 15):
        for x in (1, 2, 3, 4):
            if P[x, y][:3] != (0, 0, 0): P[x, y] = hx('503000')
    return im


def vaandel():
    """Vaandelstok met zwart-rood schild 14x30; voet op (3, 28)."""
    s = S(14, 30)
    s.rect(1, (2, 2, 3, 28))
    s.poly(2, [(4, 3), (13, 3), (13, 12), (8, 15), (4, 12)])
    s.rect(3, (4, 6, 13, 8))
    im = render(s, {1: '503000', 2: '202020', 3: 'd82800'}, outline='000000', shade=1, hl=True)
    P = im.load()
    P[8, 10] = hx('f8b800'); P[9, 10] = hx('f8b800')
    return im


def vijandhut(hut):
    """De hut uit het eigen dorp, maar donker en verweerd: zo zie je dat het een vijandig dorp is."""
    im = hut.copy()
    P = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = P[x, y]
            if a == 0 or (r, g, b) == (0, 0, 0):
                continue
            if r > 150 and g > 110 and b < 120:                  # strodak geel -> donkergrijs riet
                v = (r + g) // 2
                P[x, y] = (v // 2 + 30, v // 2 + 20, v // 3 + 20, a)
            elif r > g > b:                                      # hout donkerder
                P[x, y] = (int(r * .6), int(g * .55), int(b * .55), a)
    return im


def kist(open_):
    """Schatkist 14x12; voet op (7, 11)."""
    s = S(14, 12)
    s.rect(1, (1, 5, 12, 11))
    if open_:
        s.rect(1, (1, 1, 12, 3)); s.rect(3, (2, 4, 11, 5))
    else:
        s.poly(1, [(1, 5), (2, 2), (11, 2), (12, 5)])
    s.rect(2, (1, 6, 12, 6)); s.rect(2, (6, 5, 7, 8))
    im = render(s, {1: '8c5018', 2: 'f8b800', 3: 'f8b800'}, outline='000000', shade=1, hl=True, flat=(3,))
    P = im.load()
    if open_:
        for x, y in ((4, 4), (8, 4), (6, 3)):
            P[x, y] = hx('fcfcfc')
    return im


def plekken():
    """Eén sheet met alle plekken, en hun posities (x, y, w, h, voet_x, voet_y) voor het spel."""
    hut = Image.open(os.path.join(os.path.dirname(__file__), '..', 'assets', 'dorp', 'hut.png')).convert('RGBA')
    stukken = [('zuil', zuil(True), (7, 28)), ('zuil_kapot', zuil(False), (7, 28)), ('muur', muur(), (17, 20)),
               ('grafheuvel', grafheuvel(), (20, 20)), ('grot', grot(), (32, 42)), ('paal', palissade(), (3, 20)),
               ('vaandel', vaandel(), (3, 28)), ('vijandhut', vijandhut(hut), (23, 49)), ('kist', kist(False), (7, 11)),
               ('kist_open', kist(True), (7, 11))]
    W = sum(im.width for _, im, _ in stukken) + len(stukken)
    H = max(im.height for _, im, _ in stukken)
    sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    x, pos = 0, {}
    for naam, im, (ax, ay) in stukken:
        sheet.paste(im, (x, 0))
        pos[naam] = (x, 0, im.width, im.height, ax, ay)
        x += im.width + 1
    return sheet, pos


# ================================================================ KLEINE DINGEN: projectielen en buit
def klein():
    """12 vakjes van 12x10: pijl, steen, web, wolvenhuid, berenvacht, vlees, beenderen, runensteen-icoon."""
    out = Image.new('RGBA', (12 * 8, 10), (0, 0, 0, 0))
    def put(i, s, pal, **kw):
        out.alpha_composite(render(s, pal, outline='000000', **kw), (i * 12, 0))
    s = S(12, 10); s.line(1, [(1, 5), (9, 5)]); s.poly(2, [(9, 3), (11, 5), (9, 7)]); s.px(3, (1, 4), (2, 4), (1, 6), (2, 6))
    put(0, s, {1: '8c5018', 2: 'bcbcbc', 3: 'fcfcfc'})                                          # pijl
    s = S(12, 10); s.ell(1, (3, 2, 9, 8)); put(1, s, {1: '8c8c8c'}, shade=1, hl=True)          # steen (trol)
    w = Image.new('RGBA', (12, 10), (0, 0, 0, 0)); P = w.load()                                 # web
    for i in range(12):
        for j in range(10):
            dx, dy = i - 5.5, (j - 4.5) * 1.2
            r = (dx * dx + dy * dy) ** .5
            if r < 5.6 and (abs(dx) < .6 or abs(dy) < .6 or abs(abs(dx) - abs(dy)) < .7 or abs(r - 2.5) < .5 or abs(r - 5) < .5):
                P[i, j] = (252, 252, 252, 230)
    out.alpha_composite(w, (24, 0))
    s = S(12, 10); s.poly(1, [(1, 3), (4, 2), (8, 2), (11, 3), (10, 6), (11, 8), (7, 7), (4, 7), (1, 8), (2, 5)])
    s.poly(2, [(4, 3), (8, 3), (8, 6), (4, 6)])
    put(3, s, {1: '7c7c7c', 2: 'bcbcbc'}, shade=1)                                              # wolvenhuid
    s = S(12, 10); s.poly(1, [(1, 3), (4, 1), (8, 1), (11, 3), (10, 6), (11, 9), (7, 8), (4, 8), (1, 9), (2, 5)])
    s.poly(2, [(4, 3), (8, 3), (8, 6), (4, 6)])
    put(4, s, {1: '683000', 2: 'a85018'}, shade=1)                                              # berenvacht
    s = S(12, 10); s.ell(1, (1, 2, 9, 8)); s.rect(2, (8, 4, 11, 5)); s.ell(2, (9, 3, 11, 6))
    put(5, s, {1: 'd82800', 2: 'fcfcfc'}, shade=1, hl=True)                                     # vlees
    s = S(12, 10); s.line(1, [(2, 7), (9, 2)]); s.px(1, (1, 6), (1, 8), (3, 8), (8, 1), (10, 1), (10, 3))
    put(6, s, {1: 'fcfcfc'})                                                                    # botje
    s = S(12, 10); s.poly(1, [(3, 9), (3, 2), (5, 0), (8, 1), (9, 9)])
    put(7, s, {1: '8c8c8c'}, shade=1, hl=True)                                                  # runensteen
    P = out.load()
    for x, y in ((89, 3), (90, 4), (89, 5), (90, 6)):
        P[x, y] = hx('3cbcfc')
    return out


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'assets', 'bos')
    os.makedirs(out, exist_ok=True)
    maak_sheet().save(os.path.join(out, 'vijanden_spritesheet.png'))
    sh, pos = plekken()
    sh.save(os.path.join(out, 'plekken.png'))
    with open(os.path.join(out, 'plekken.json'), 'w') as f:      # waar elk stuk in plekken.png staat: [x, y, w, h, voet_x, voet_y]
        json.dump({k: list(v) for k, v in pos.items()}, f)
    klein().save(os.path.join(out, 'buit.png'))
    print('klaar:', out)
