"""Huisjes voor het vikingdorp (v1).

Vier gebouwen in dezelfde stijl als de speler en de bomen: NES-palet, zwarte omlijning,
licht van linksboven en 2.5D (je kijkt een beetje van bovenaf, dus je ziet veel dak).

  langhuis.png   88x69  dak van houten spanen, drakenkoppen, schilden aan de muur
  hut.png        48x55  strodak, puntgevel naar voren, muur van boomstammen
  smidse.png     60x56  open afdak, stenen haard met gloeiende kolen, schoorsteen, aambeeld
  opslag.png     40x58  voorraadhuisje op palen met grasdak en laddertje
  kraam.png      44x42  marktkraam met eten (vis, brood, appels, kaas) onder een gestreept doek

Elk plaatje heeft zijn schaduw erin (naar rechtsonder, want het licht komt van linksboven).
Het ankerpunt is het midden van de drempel van de deur: zie ANKER onderaan.

Gebruik: python3 tools/huisjes.py [uitvoermap]   (standaard assets/dorp)
"""
import math
import os
import sys
from PIL import Image


def hx(h):
    return (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), 255)


def ruis(x, y, s=0):
    """Vaste pseudo-ruis in [0, 1), zodat de sheet elke keer hetzelfde wordt."""
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65536


ZWART = (0, 0, 0, 255)
# hout: [glans, licht, midden, donker, nerf]
HOUT = [hx(c) for c in ('#e4a868', '#c48848', '#8c5018', '#5c3008', '#3c1c00')]
# dakspanen (roodbruin): [glans, licht, midden, donker, lijn]
SPAAN = [hx(c) for c in ('#f0a870', '#e0905c', '#b05830', '#703018', '#401008')]
# stro: [glans, licht, midden, donker, lijn]
STRO = [hx(c) for c in ('#fce0a8', '#f8d878', '#e4a830', '#ac7c00', '#6c4400')]
# steen: [glans, licht, midden, donker, voeg]
STEEN = [hx(c) for c in ('#fcfcfc', '#bcbcbc', '#8c8c8c', '#5c5c5c', '#383838')]
# gras op het dak: [glans, licht, midden, donker, lijn]
GRAS = [hx(c) for c in ('#b8f818', '#58d854', '#00a800', '#006800', '#003800')]
IJZER = [hx(c) for c in ('#fcfcfc', '#bcbcbc', '#7c7c7c', '#404040')]
GLOED = [hx(c) for c in ('#fcfc80', '#f8d800', '#f87800', '#d82800', '#881400')]
ROOD = [hx(c) for c in ('#f87858', '#d82800', '#881400')]
GEEL = [hx(c) for c in ('#fce0a8', '#f8b800', '#ac7c00')]
BLAUW = [hx(c) for c in ('#3cbcfc', '#0058f8', '#0000bc')]
BINNEN = [hx(c) for c in ('#3c1c00', '#241000', '#140800')]   # donker interieur
SCHADUW = (0, 0, 0, 90)


class Doek:
    """Canvas met per pixel een kleur en een label, zodat de omlijning het silhouet volgt."""

    def __init__(s, w, h):
        s.w, s.h = w, h
        s.c = [[None] * w for _ in range(h)]

    def zet(s, x, y, kleur):
        if 0 <= x < s.w and 0 <= y < s.h:
            s.c[y][x] = kleur

    def leeg(s, x, y):
        return not (0 <= x < s.w and 0 <= y < s.h) or s.c[y][x] is None

    def rechthoek(s, x0, y0, x1, y1, kleur):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                s.zet(x, y, kleur)

    def plaatje(s, rijen, x0, y0, pal):
        """Klein met de hand gepixeld stukje: elke letter is een kleur uit pal, '.' is leeg."""
        for j, r in enumerate(rijen):
            for i, ch in enumerate(r):
                if ch != '.':
                    s.zet(x0 + i, y0 + j, pal[ch])

    def omlijn(s):
        """Elke lege pixel naast een gekleurde wordt zwart (4-buren), net als bij de speler."""
        todo = []
        for y in range(s.h):
            for x in range(s.w):
                if s.c[y][x] is None and any(
                        not s.leeg(x + a, y + b) and s.c[y + b][x + a] != ZWART
                        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    todo.append((x, y))
        for x, y in todo:
            s.c[y][x] = ZWART

    def schaduw(s, punten):
        """Schaduw op de grond: alleen waar nog niets staat, halfdoorzichtig."""
        for x, y in punten:
            if s.leeg(x, y) and 0 <= x < s.w and 0 <= y < s.h:
                s.c[y][x] = SCHADUW

    def beeld(s):
        im = Image.new('RGBA', (s.w, s.h), (0, 0, 0, 0))
        P = im.load()
        for y in range(s.h):
            for x in range(s.w):
                if s.c[y][x]:
                    P[x, y] = s.c[y][x]
        return im


def grondschaduw(d, x0, x1, ybasis, diepte=3, rechts=4, ytop=None):
    """Schaduw naar rechtsonder: een strook onder het gebouw en een strook langs de rechterkant."""
    pts = []
    for y in range(ybasis + 1, ybasis + 1 + diepte):
        k = y - ybasis
        for x in range(x0 + k + 1, x1 + rechts - k + 2):
            pts.append((x, y))
    if ytop is not None:
        for y in range(ytop, ybasis + 1):
            for x in range(x1 + 1, x1 + 1 + rechts):
                pts.append((x, y))
    d.schaduw(pts)


# ------------------------------------------------------------------ onderdelen
def planken(d, x0, y0, x1, y1, breed=4, pal=HOUT, rechtsdonker=0):
    """Staande planken: een donkere voeg links, een glansrandje, ruis voor de nerf.
    rechtsdonker: zoveel kolommen aan de rechterkant liggen in de schaduw."""
    g, l, m, dk, n = pal
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            k = (x - x0) % breed
            kl = dk if k == 0 else (l if k == 1 else m)
            if k > 1 and ruis(x, y // 3, 11) < 0.12:
                kl = dk
            if x > x1 - rechtsdonker:
                kl = {l: m, m: dk, dk: n}.get(kl, kl)
            d.zet(x, y, kl)


def stammen(d, x0, y0, x1, y1, pal=HOUT, uitsteek=2):
    """Liggende boomstammen van 3 px hoog, met ronde koppen die op de hoeken uitsteken."""
    g, l, m, dk, n = pal
    for y in range(y0, y1 + 1):
        r = (y - y0) % 3
        for x in range(x0, x1 + 1):
            kl = l if r == 0 else (m if r == 1 else dk)
            if r == 1 and ruis(x // 3, y, 21) < 0.18:
                kl = dk
            if x > x1 - 2:
                kl = {l: m, m: dk, dk: n}.get(kl, kl)
            d.zet(x, y, kl)
    # koppen van de stammen op de hoeken: rond, met jaarring
    for y in range(y0, y1 - 1, 3):
        for kant, x in (('l', x0 - uitsteek), ('r', x1 + 1)):
            kop = ["GLm", "Lnm", "mmd"] if kant == 'l' else ["Lmd", "mnd", "mdd"]
            pal_k = {'G': g, 'L': l, 'm': m, 'd': dk, 'n': n}
            d.plaatje(kop[:3], x if kant == 'l' else x, y, pal_k)


def schild(d, cx, cy, veld, band=None):
    """Rond schild (9x9): houten rand, gekleurd veld, ijzeren knop in het midden."""
    for y in range(-4, 5):
        for x in range(-4, 5):
            r = math.hypot(x, y)
            if r > 4.6:
                continue
            if r > 3.6:
                kl = HOUT[3] if (x + y > 1) else HOUT[1]
            else:
                kl = veld[1]
                if band and (x == 0 or y == 0):
                    kl = band[1]
                if x + y > 3:
                    kl = (band if band and (x == 0 or y == 0) else veld)[2]
                elif x + y < -3:
                    kl = (band if band and (x == 0 or y == 0) else veld)[0]
            d.zet(cx + x, cy + y, kl)
    d.plaatje(["Gm", "md"], cx, cy, {'G': IJZER[0], 'm': IJZER[2], 'd': IJZER[3]})
    d.zet(cx - 1, cy - 1, IJZER[1])


def deur(d, x0, y0, w, h, rond=True):
    """Houten deur met ijzeren banden en een kozijn. Bovenkant licht gebogen."""
    g, l, m, dk, n = HOUT
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            u = x - x0
            v = y - y0
            if rond and v < 2 and (u < 2 - v or u > w - 3 + v):
                continue
            if u == 0 or v == 0 or (rond and v == 1 and (u == 1 or u == w - 2)):
                kl = l                                   # kozijn, licht van links
            elif u == w - 1:
                kl = n
            else:
                kl = dk if (u - 1) % 3 == 0 else m       # deurplanken
                if u >= w - 3:
                    kl = dk if kl == m else n
            if v in (3, h - 4) and 0 < u < w - 2:
                kl = IJZER[2] if u > 1 else IJZER[1]     # ijzeren banden
            d.zet(x, y, kl)
    d.zet(x0 + w - 3, y0 + h // 2, GEEL[1])              # ring als deurklink
    d.zet(x0 + w - 3, y0 + h // 2 + 1, GEEL[2])


def stenen_rij(d, x0, y0, x1, y1, pal=STEEN, seed=0):
    """Gestapelde stenen: rijen van 3 hoog met verspringende voegen, licht linksboven."""
    g, l, m, dk, v = pal
    for y in range(y0, y1 + 1):
        r = (y - y0) // 3
        rv = (y - y0) % 3
        for x in range(x0, x1 + 1):
            breed = 5 + int(ruis(r, (x + r * 3) // 5, seed) * 2)
            k = (x + r * 3) % breed
            if rv == 2:
                kl = v if k else dk
            elif k == 0:
                kl = v
            elif rv == 0 and k == 1:
                kl = g if ruis(x, y, seed) < 0.5 else l
            elif rv == 0 or k == 1:
                kl = l
            else:
                kl = m
            if x > x1 - 2 and kl in (l, m):
                kl = dk
            d.zet(x, y, kl)


# ------------------------------------------------------------------ langhuis
def langhuis():
    W, H = 88, 69
    d = Doek(W, H)
    cx = 43.5
    nok = lambda x: 10 + round(4 * ((x - cx) / 40) ** 2)   # nok buigt naar de uiteinden omlaag
    goot = 41
    g, l, m, dk, lijn = SPAAN

    # muur (eerst, het dak hangt er overheen)
    planken(d, 8, 43, 79, 59, breed=4, rechtsdonker=6)
    for x in range(8, 80):
        d.zet(x, 43, HOUT[4])                              # schaduw onder de dakrand
        d.zet(x, 44, HOUT[3])
    stenen_rij(d, 7, 60, 80, 62, seed=3)                    # stenen voet
    # hoekpalen
    for y in range(43, 60):
        d.zet(8, y, HOUT[0]); d.zet(9, y, HOUT[1])
        d.zet(78, y, HOUT[3]); d.zet(79, y, HOUT[4])
    deur(d, 38, 44, 12, 18)
    for i, (sx, veld, band) in enumerate(((19, ROOD, GEEL), (29, BLAUW, None),
                                          (58, GEEL, ROOD), (68, ROOD, None))):
        schild(d, sx, 51, veld, band)

    # achterste dakhelling: smalle strook boven de nok (ligt in het licht)
    for x in range(4, 84):
        for y in range(nok(x) - 3, nok(x)):
            kl = g if (x + y) % 4 == 0 else l
            d.zet(x, y, kl)
    # voorste dakhelling: rijen spanen die de bocht van de nok volgen
    rijen = 8
    for x in range(3, 85):
        yt = nok(x)
        for y in range(yt, goot + 1):
            t = (y - yt) / (goot + 1 - yt)
            r = int(t * rijen)
            # laatste pixelrij van een rij spanen is de schaduwrand
            onderrand = int((y + 1 - yt) / (goot + 1 - yt) * rijen) != r
            off = 2 if r % 2 else 0
            k = (x + off) % 4
            boven = int((y - 1 - yt) / (goot + 1 - yt) * rijen) != r   # eerste pixelrij van de rij
            basis = g if t < 0.25 else (l if t < 0.6 else m)
            if y == yt:
                kl = lijn if x % 3 else dk                 # nokbalk
            elif onderrand:
                kl = lijn if k == 0 else dk                # schaduw onder de rij spanen
            elif k == 0:
                kl = dk                                     # naad tussen twee spanen
            elif boven or k == 1:
                kl = g if basis != m else l                 # glanskant linksboven
            else:
                kl = basis
            if k == 3 and not onderrand and y != yt and kl == basis and basis != g:
                kl = {l: m, m: dk}[basis]                   # rechterkant van elke spaan iets donkerder
            # licht van links: rechts loopt het dak iets donkerder af
            if x > 74 and kl in (l, m):
                kl = m if kl == l else dk
            if y >= goot - 1:
                kl = dk if y == goot - 1 else lijn          # dikke dakrand
            d.zet(x, y, kl)
    # windveren langs de uiteinden van het dak
    for x0, pal in ((3, (HOUT[0], HOUT[1])), (83, (HOUT[3], HOUT[4]))):
        for y in range(nok(x0) - 3, goot + 1):
            d.zet(x0, y, pal[0]); d.zet(x0 + 1, y, pal[1])
    # rookgat op de nok
    d.plaatje([".LLLLLL.",
               "LGllllmd",
               "LnnnnnnD",
               "LnnnnnnD",
               "dDDDDDDD"], 40, nok(43) - 2,
              {'L': HOUT[1], 'G': HOUT[0], 'l': HOUT[1], 'm': HOUT[2], 'd': HOUT[3],
               'n': BINNEN[2], 'D': HOUT[4]})
    # drakenkoppen op de uiteinden van de nok (links kijkt naar links, rechts naar rechts)
    kop = ["..GGL....",
           ".GLLLm...",
           "GLWLLmd..",
           "LLmmLmd..",
           ".d.dLLmd.",
           ".....Lmd.",
           ".....Lmd.",
           ".....Lmd.",
           ".....Lmd."]
    pal_kop = {'G': HOUT[0], 'L': HOUT[1], 'm': HOUT[2], 'd': HOUT[3], 'W': GEEL[1]}
    d.plaatje(kop, -2, nok(3) - 11, pal_kop)
    spiegel = [r[::-1].replace('G', 'q').replace('d', 'G').replace('q', 'd') for r in kop]
    pal_r = {'G': HOUT[2], 'L': HOUT[3], 'm': HOUT[3], 'd': HOUT[1], 'W': GEEL[1]}
    d.plaatje(spiegel, 81, nok(84) - 11, pal_r)

    d.omlijn()
    grondschaduw(d, 7, 80, 63, diepte=3, rechts=4, ytop=44)
    return d.beeld(), (43, 62)


# ------------------------------------------------------------------ hut
def strodak(d, x0, x1, ytop, apex, ybot, nokx, pal=STRO, rand=3):
    """Dak met de nok naar de kijker toe: linkerhelling in het licht, rechterhelling in de schaduw.
    De voorrand loopt als een omgekeerde V van apex (midden) naar ybot (zijkanten)."""
    g, l, m, dk, lijn = pal
    breed = max(nokx - x0, x1 - nokx)
    for x in range(x0, x1 + 1):
        yb = apex + round(abs(x + 0.5 - nokx) / breed * (ybot - apex))
        links = x < nokx
        for y in range(ytop, yb + 1):
            # afgeronde achterhoeken: stro is zacht
            hoek = min(x - x0, x1 - x)
            if y - ytop < 2 - hoek:
                continue
            # lagen stro met een golvende onderrand, strohalmen als korte verticale streepjes
            # lagen stro van 6 px: boven licht, onder donker, met een rafelige onderrand
            laag = (y - ytop) // 6
            in_laag = (y - ytop) % 6
            hang = ruis(x, laag, 29) < 0.45                 # deze halm hangt 1 px verder door
            streep = ruis(x, (y + int(ruis(x, 0, 30) * 4)) // 3, 31) < 0.28   # donkere halm
            tinten = [g, l, l, m, m, dk] if links else [l, m, m, dk, dk, lijn]
            kl = tinten[in_laag]
            if hang and in_laag == 5:
                kl = tinten[3]
            if hang and in_laag == 0 and laag > 0:
                kl = tinten[5]                              # doorhangende halm van de laag erboven
            if streep and 0 < in_laag < 5:
                kl = tinten[min(5, in_laag + 2)]
            if abs(x + 0.5 - nokx) < 1.5:
                kl = (dk if (y // 3) % 2 else m) if links else (lijn if (y // 3) % 2 else dk)
            if y >= yb - rand + 1:                          # dikke voorrand met franje
                kl = l if links else m
                if (x + y) % 3 == 0:
                    kl = g if links else l
                if y == yb or (y == yb - 1 and ruis(x, 0, 33) < 0.4):
                    kl = dk if links else lijn
            d.zet(x, y, kl)
        # franje: hier en daar een halm onder de rand
        if ruis(x, 1, 34) < 0.35:
            d.zet(x, yb + 1, dk if links else lijn)


def hut():
    W, H = 48, 55
    d = Doek(W, H)
    # gevel en muur
    stammen(d, 6, 29, 41, 49, uitsteek=2)
    planken(d, 10, 18, 37, 28, breed=3, rechtsdonker=4)    # puntgevel (wordt door het dak afgekapt)
    for x in range(6, 42):
        d.zet(x, 29, HOUT[4])
    deur(d, 19, 32, 10, 18)
    # rookluik in de gevel
    d.plaatje(["LLLL", "Lnnd", "Lnnd"], 22, 24, {'L': HOUT[1], 'n': BINNEN[2], 'd': HOUT[4]})
    strodak(d, 2, 45, 3, 21, 31, 24.0)
    d.omlijn()
    grondschaduw(d, 4, 44, 50, diepte=3, rechts=3, ytop=30)
    return d.beeld(), (23, 49)


# ------------------------------------------------------------------ smidse
def smidse():
    W, H = 60, 56
    d = Doek(W, H)
    # interieur onder het afdak, met de stenen achtermuur in het halfdonker
    for y in range(26, 47):
        for x in range(5, 55):
            d.zet(x, y, BINNEN[0] if (x + (y // 3) * 2) % 6 else BINNEN[1])
    for y in range(26, 29):
        for x in range(5, 55):
            d.zet(x, y, BINNEN[2])                          # diepe schaduw onder het dak
    # gereedschap aan de achterwand: hamer, tang, hoefijzer
    gr = {'I': IJZER[1], 'i': IJZER[2], 'H': HOUT[2]}
    d.plaatje(["III", ".H.", ".H.", ".H."], 30, 31, gr)
    d.plaatje(["i.i", "i.i", ".I.", "I.I", "I.I"], 35, 30, gr)
    d.plaatje(["IIi", "I.i", "I.i"], 40, 31, gr)
    # haard van steen, met gloeiende kolen bovenop
    stenen_rij(d, 7, 35, 24, 46, seed=7)
    for x in range(7, 25):                                  # bovenkant van de haard
        d.zet(x, 33, STEEN[1]); d.zet(x, 34, STEEN[2])
    kolen = ["..BAAB..",
             ".BCAACB.",
             "DCBCCBCD"]
    d.plaatje(kolen, 11, 31, {'A': GLOED[0], 'B': GLOED[1], 'C': GLOED[2], 'D': GLOED[3]})
    # schoorsteen: van de haard tot boven het dak
    stenen_rij(d, 11, 0, 19, 30, seed=9)
    for x in range(11, 20):
        d.zet(x, 0, STEEN[4]); d.zet(x, 1, STEEN[4] if 12 <= x <= 18 else STEEN[1])
    d.zet(11, 0, STEEN[1]); d.zet(19, 0, STEEN[3])
    # afdak: planken die naar de kijker toe aflopen
    g, l, m, dk, n = HOUT
    for y in range(8, 26):
        for x in range(2, 58):
            if 11 <= x <= 19 and y < 24:
                continue                                    # de schoorsteen steekt erdoor
            k = (x - 2) % 5
            kl = dk if k == 0 else (g if k == 1 else (l if y < 16 else m))
            if k > 1 and ruis(x, y // 4, 41) < 0.1:
                kl = dk
            if x > 51 and kl in (g, l, m):
                kl = {g: l, l: m, m: dk}[kl]
            if y in (12, 20) and k:
                kl = m if kl != dk else dk                  # dwarslatten
            if y >= 24:
                kl = dk if y == 24 else n                   # voorrand
            d.zet(x, y, kl)
    for y in range(8, 25):                                   # zijkanten
        d.zet(2, y, HOUT[0]); d.zet(57, y, HOUT[4])
    # palen
    for px, licht in ((4, True), (53, False)):
        for y in range(25, 48):
            d.zet(px, y, HOUT[1] if licht else HOUT[2])
            d.zet(px + 1, y, HOUT[2] if licht else HOUT[3])
            d.zet(px + 2, y, HOUT[3] if licht else HOUT[4])
    # aambeeld op een stronk, vooraan in het licht
    d.plaatje(["GIIIIIIIIi..",
               "IIIIIIIIIiii",
               "..iiiiiiii..",
               "....iiii....",
               "...LmmmmD...",
               "...lLmmmD...",
               "...lmmmmD...",
               "...lmmmDD..."], 28, 40,
              {'G': IJZER[0], 'I': IJZER[1], 'i': IJZER[2], 'L': HOUT[0], 'l': HOUT[1],
               'm': HOUT[2], 'D': HOUT[3]})
    # ton met water
    d.plaatje([".LLLLL.",
               "LBBBBBd",
               "LBbbbBd",
               "LlmmmDd",
               "IiiiiII",
               "LlmmmDd",
               "LlmmmDd",
               "IiiiiII",
               ".lmmmD."], 44, 39,
              {'L': HOUT[0], 'l': HOUT[1], 'm': HOUT[2], 'D': HOUT[3], 'd': HOUT[4],
               'B': BLAUW[0], 'b': BLAUW[1], 'I': IJZER[2], 'i': IJZER[1]})
    d.omlijn()
    grondschaduw(d, 3, 57, 48, diepte=3, rechts=3, ytop=9)
    return d.beeld(), (30, 47)


# ------------------------------------------------------------------ opslag
def grasdak(d, x0, x1, ytop, apex, ybot, nokx):
    g, l, m, dk, lijn = GRAS
    breed = max(nokx - x0, x1 - nokx)
    for x in range(x0, x1 + 1):
        yb = apex + round(abs(x + 0.5 - nokx) / breed * (ybot - apex))
        links = x < nokx
        for y in range(ytop, yb + 1):
            hoek = min(x - x0, x1 - x)
            if y - ytop < 2 - hoek:
                continue
            # graspollen: per blokje van 3x2 een toon, met een licht puntje linksboven
            r = ruis((x + (y // 2) % 2) // 3, y // 2, 51)
            bx, by = (x + (y // 2) % 2) % 3, y % 2
            if links:
                kl = l if r < 0.7 else m
                if bx == 0 and by == 0:
                    kl = g
                elif bx == 2 and by == 1:
                    kl = m
            else:
                kl = m if r < 0.7 else dk
                if bx == 0 and by == 0:
                    kl = l
                elif bx == 2 and by == 1:
                    kl = dk
            if abs(x + 0.5 - nokx) < 1.0:
                kl = m if links else dk
            if ruis(x // 2, y // 2, 52) < 0.05 and bx == 1 and by == 0:
                kl = GEEL[1] if ruis(x, y, 53) < 0.5 else (252, 252, 252, 255)   # bloemetjes
            if y >= yb - 1:                                  # houten dakrand onder het gras
                kl = HOUT[1] if links else HOUT[3]
                if y == yb:
                    kl = HOUT[3] if links else HOUT[4]
            d.zet(x, y, kl)
        # graspollen die over de rand hangen, en bovenaan
        if ruis(x, 2, 54) < 0.3:
            d.zet(x, ytop - 1, l if links else m)


def opslag():
    W, H = 40, 58
    d = Doek(W, H)
    # palen met platte stenen erop (tegen de ratten)
    for px in (8, 29):
        for y in range(41, 52):
            d.zet(px, y, HOUT[1]); d.zet(px + 1, y, HOUT[2]); d.zet(px + 2, y, HOUT[3])
        d.plaatje(["GLLLlm", ".mmmd."], px - 1, 40, {'G': STEEN[0], 'L': STEEN[1], 'l': STEEN[2],
                                                    'm': STEEN[2], 'd': STEEN[3]})
    # dikke balk onder het huisje
    for x in range(5, 35):
        d.zet(x, 38, HOUT[1] if x < 32 else HOUT[2])
        d.zet(x, 39, HOUT[3])
    # kamer van staande planken
    planken(d, 6, 16, 33, 37, breed=3, rechtsdonker=3)
    deur(d, 15, 22, 10, 16)
    # laddertje naar de deur
    for y in range(38, 53):
        d.zet(16, y, HOUT[1]); d.zet(23, y, HOUT[3])
        if (y - 38) % 3 == 2:
            for x in range(17, 23):
                d.zet(x, y, HOUT[2] if x < 21 else HOUT[3])
    grasdak(d, 2, 37, 3, 15, 24, 20.0)
    d.omlijn()
    # schaduw onder het huisje: tussen de palen ligt de grond in de schaduw
    d.schaduw([(x, y) for y in range(41, 53) for x in range(5, 38)
               if y >= 50 or True])
    grondschaduw(d, 6, 35, 52, diepte=3, rechts=3, ytop=17)
    return d.beeld(), (20, 52)


# ------------------------------------------------------------------ marktkraam (eten)
def kraam():
    W, H = 44, 42
    d = Doek(W, H)
    wit = [hx('#fcfcfc'), hx('#dcdcdc'), hx('#a8a8a8')]
    # donker onder het doek, achterwand
    d.rechthoek(4, 14, 39, 30, BINNEN[0])
    for x in range(4, 40):
        d.zet(x, 14, BINNEN[2]); d.zet(x, 15, BINNEN[1])
    # palen
    for px, licht in ((3, True), (39, False)):
        for y in range(12, 37):
            d.zet(px, y, HOUT[1] if licht else HOUT[3])
            d.zet(px + 1, y, HOUT[2] if licht else HOUT[4])
    # toonbank: bovenblad en voorkant van planken
    for x in range(5, 39):
        d.zet(x, 24, HOUT[0] if x < 34 else HOUT[1])
        d.zet(x, 25, HOUT[1] if x < 34 else HOUT[2])
    for y in range(26, 34):
        for x in range(5, 39):
            k = x % 4
            kl = HOUT[3] if y in (26, 33) else (HOUT[2] if k else HOUT[3])
            if x > 35 and kl == HOUT[2]:
                kl = HOUT[3]
            d.zet(x, y, kl)
    # eten op de toonbank: vis, brood, appels, kaas
    vis = {'W': IJZER[0], 'I': IJZER[1], 'i': IJZER[2], 'B': BLAUW[1], 'K': ZWART}
    d.plaatje(["..IIIIi.i", ".IKIIIiii", "IWWWIIi.i", ".iiiiii.."], 6, 20, vis)
    brood = {'G': GEEL[0], 'L': STRO[1], 'm': STRO[2], 'd': STRO[3]}
    d.plaatje([".GLLm.", "GLmLmd", "Lmmmdd"], 16, 21, brood)
    appel = {'A': ROOD[0], 'R': ROOD[1], 'r': ROOD[2], 'g': GRAS[2]}
    for ax, ay in ((24, 21), (27, 21), (25, 19)):
        d.plaatje([".g.", "ARR", "RRr"], ax, ay, appel)
    kaas = {'G': GEEL[0], 'Y': GEEL[1], 'y': GEEL[2]}
    d.plaatje([".GGGY", "GYYYy", "YYYyy"], 31, 21, kaas)
    # mand met appels naast de kraam
    d.plaatje([".ARRA.", "LmLmLm", "mLmLmd", ".mmmd."], 36, 34,
              {'A': ROOD[0], 'R': ROOD[1], 'L': STRO[2], 'm': STRO[3], 'd': HOUT[3]})
    # gestreept doek als dak (rood-wit, net als het zeil), met een geschulpte voorrand
    for y in range(2, 15):
        for x in range(1, 43):
            hoek = min(x - 1, 42 - x)
            if y - 2 < 2 - hoek:
                continue
            band = (x - 1) // 6
            kl = (ROOD if band % 2 == 0 else wit)
            k = (x - 1) % 6
            tint = kl[0] if (k == 0 and y < 10) else kl[1]
            if x > 36 or y > 10:
                tint = kl[2] if x > 36 and y > 10 else kl[1] if y <= 10 else kl[2]
            d.zet(x, y, tint)
    for x in range(1, 43):                                  # schulpjes onder de voorrand
        k = (x - 1) % 6
        if 1 <= k <= 4:
            d.zet(x, 15, (ROOD if ((x - 1) // 6) % 2 == 0 else wit)[2])
            if 2 <= k <= 3:
                d.zet(x, 16, (ROOD if ((x - 1) // 6) % 2 == 0 else wit)[2])
    d.omlijn()
    grondschaduw(d, 3, 41, 37, diepte=3, rechts=3, ytop=4)
    return d.beeld(), (21, 36)


GEBOUWEN = {'langhuis': langhuis, 'hut': hut, 'smidse': smidse, 'opslag': opslag, 'kraam': kraam}


def maak_alles():
    return {n: f() for n, f in GEBOUWEN.items()}


if __name__ == '__main__':
    uit = sys.argv[1] if len(sys.argv) > 1 else 'assets/dorp'
    os.makedirs(uit, exist_ok=True)
    for naam, (im, anker) in maak_alles().items():
        im.save(os.path.join(uit, naam + '.png'))
        print(naam, im.size, 'anker', anker)
