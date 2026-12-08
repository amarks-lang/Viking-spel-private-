"""Bomen- en houtblokken-spritesheets (v2).

Elke boom is opgebouwd uit dezelfde onderdelen in alle bladstanden: een stam, takken (het
skelet) en bladplukken die aan de takken hangen. Per bladstand blijven er minder plukken over,
zodat je de takken steeds beter ziet. Elke pluk wordt als bolletje belicht van linksboven,
met een donkere rand waar hij voor een andere pluk hangt, en een zwarte omlijning om het geheel.

  bomen_spritesheet.png       8 rijen (soorten) x 5 kolommen (vol, minder, weinig, kaal, stronk),
                              elk 32x40, voet van de stam op (16, 38). Geen schaduw: die tekent het spel.
  houtblokken_spritesheet.png 8 rijen van 12x8, zelfde volgorde.

Gebruik: python3 tools/bomen.py [uitvoermap]   (standaard assets/wereld)
"""
import math
import os
import sys
from PIL import Image

FW, FH = 32, 40
BX, BY = 16, 38          # voet van de stam
SOORTEN = ['eik', 'berk', 'spar', 'den', 'lijsterbes', 'esdoorn', 'appel', 'jong']


def hx(h):
    return (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), 255)


def ruis(x, y, s=0):
    """Vaste pseudo-ruis in [0, 1), zodat de sheet elke keer hetzelfde wordt."""
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65536


# ------------------------------------------------------------------ paletten
# blad: [lijn, donker, midden, licht, glans]   hout: [glans, midden, donker, nerf]
BLAD = {
    'eik':        ['#003800', '#006800', '#00a800', '#58d854', '#b8f818'],
    'berk':       ['#1c4800', '#3c8400', '#68c000', '#a8e830', '#e0f890'],
    'spar':       ['#002010', '#004428', '#00783c', '#20a858', '#78d890'],
    'den':        ['#002c14', '#0c5828', '#1a8c3c', '#48b850', '#a0e070'],
    'lijsterbes': ['#003000', '#106010', '#289828', '#60c848', '#b8f070'],
    'esdoorn':    ['#500c00', '#a81000', '#e45c10', '#fc9838', '#f8d800'],
    'appel':      ['#003800', '#006800', '#00a800', '#58d854', '#b8f818'],
    'jong':       ['#003800', '#007800', '#20b820', '#68e060', '#c8fc58'],
}
BRUIN = ['#c48848', '#8c5018', '#5c3008', '#3c1c00']
HOUT = {
    'eik': BRUIN,
    'berk': ['#fcfcfc', '#dcdcd4', '#a0a098', '#202020'],
    'spar': ['#9c6c40', '#684018', '#3c2008', '#281000'],
    'den': ['#e0905c', '#b05830', '#703018', '#401008'],
    'lijsterbes': ['#a89070', '#786040', '#4c3820', '#302010'],
    'esdoorn': ['#b48058', '#805030', '#503018', '#301808'],
    'appel': ['#a87850', '#784820', '#4c2c10', '#2c1400'],
    'jong': ['#a87850', '#784820', '#4c2c10', '#2c1400'],
}
KERN = ['#fce0a8', '#e0b070', '#ac7c00']     # zaagvlak: licht, jaarring, hart
KERN_BERK = ['#fcf0d0', '#e8c890', '#ac7c00']
VRUCHT = {'appel': ['#fcbcb0', '#f83800', '#a81000'], 'lijsterbes': ['#f87858', '#d82800', '#881400']}
ZWART = (0, 0, 0, 255)


class Doek:
    """32x40-canvas met per pixel een kleur en een label (wat er ligt)."""

    def __init__(s, w=FW, h=FH):
        s.w, s.h = w, h
        s.c = [[None] * w for _ in range(h)]
        s.t = [[None] * w for _ in range(h)]

    def zet(s, x, y, kleur, tag):
        if 0 <= x < s.w and 0 <= y < s.h:
            s.c[y][x] = kleur
            s.t[y][x] = tag

    def tag(s, x, y):
        return s.t[y][x] if 0 <= x < s.w and 0 <= y < s.h else None

    def beeld(s):
        im = Image.new('RGBA', (s.w, s.h), (0, 0, 0, 0))
        P = im.load()
        for y in range(s.h):
            for x in range(s.w):
                if s.c[y][x]:
                    P[x, y] = s.c[y][x]
        return im


# ------------------------------------------------------------------ hout
def stam(d, hout, top, wb, wt, wortel=True, buig=0.0, vlek=None):
    """Stam van de voet omhoog: rond belicht (links licht, rechts donker), schors-nerven,
    wortels die uitwaaieren. buig verschuift de top een paar pixels opzij."""
    g, m, dk, n = map(hx, hout)
    for y in range(top, BY + 1):
        f = (BY - y) / max(1, BY - top)
        w = wb + (wt - wb) * f
        if wortel:
            w += {BY: 4, BY - 1: 2, BY - 2: 1}.get(y, 0)
        cx = BX + buig * f * f
        xl = round(cx - w / 2)
        xr = round(cx + w / 2) - 1
        for x in range(xl, xr + 1):
            u = (x - xl + 0.5) / (xr - xl + 1)
            kl = g if u < 0.3 else (m if u < 0.68 else dk)
            if vlek == 'berk':
                if ruis(x // 2, y, 7) < 0.22 and 0.1 < u < 0.95 and y < BY - 1:
                    kl = n
            elif 0.25 < u < 0.9 and ruis(x, (y + x * 3) // 4, 3) < 0.3 and y < BY - 1:
                kl = dk if kl != dk else n          # verticale schorsgroeven
            if wortel and y == BY and wb >= 5 and (abs(u - 0.3) < 0.06 or abs(u - 0.72) < 0.06):
                kl = n                              # gleuf tussen de wortels
            d.zet(x, y, kl, 'hout')


def tak(d, hout, pts, dik=1):
    """Polylijn van takken. Dik 2: de rechter/onderste pixel is donker, zodat de tak rond oogt."""
    g, m, dk, _ = map(hx, hout)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        steil = abs(y1 - y0) >= abs(x1 - x0)
        for i in range(n + 1):
            x = round(x0 + (x1 - x0) * i / n)
            y = round(y0 + (y1 - y0) * i / n)
            if dik >= 2:
                d.zet(x, y, g if steil else m, 'hout')
                if steil:
                    d.zet(x + 1, y, dk, 'hout')
                else:
                    d.zet(x, y + 1, dk, 'hout')
            else:
                d.zet(x, y, m, 'hout')


# ------------------------------------------------------------------ blad
LICHT = (-0.48, -0.62, 0.62)   # van linksboven, iets naar de kijker toe


def pluk(d, blad, cx, cy, rx, ry, pid, kantel=(0.0, 0.0), golf=6, fase=0.0, seed=0):
    """Bladpluk: een bobbelig bolletje. Belichting per pixel als op een bol, plus de plek in
    de kruin (kantel: rechtsonder in de kruin is donkerder). Waar de pluk voor iets anders
    hangt, krijgt hij een donkere lijn."""
    lijn = hx(blad[0])
    tinten = [hx(c) for c in blad[1:]]
    for y in range(int(cy - ry - 2), int(cy + ry + 2)):
        for x in range(int(cx - rx - 2), int(cx + rx + 2)):
            dx = (x + 0.5 - cx) / rx
            dy = (y + 0.5 - cy) / ry
            r = math.hypot(dx, dy)
            hoek = math.atan2(dy, dx)
            grens = 1 + 0.13 * math.sin(hoek * golf + fase) - 0.05 * (ruis(x, y, seed) < 0.3)
            if r > grens:
                continue
            nz = math.sqrt(max(0.0, 1 - min(1.0, r / grens) ** 2))
            b = (dx / grens) * LICHT[0] + (dy / grens) * LICHT[1] + nz * LICHT[2]
            b += kantel[1]
            # golvende bandranden volgen de bladbobbels, een beetje ruis voor de blaadjes
            b += 0.10 * math.sin(hoek * golf + fase + 1.3) * r
            b += (ruis(x, y, seed + 5) - 0.5) * 0.12
            b -= 0.16
            if b > 0.86:
                k = tinten[3]
            elif b > 0.5:
                k = tinten[2]
            elif b > 0.0:
                k = tinten[1]
            else:
                k = tinten[0]
            # blaadjes: kleine donkere tikjes in de middentint, lichte tikjes in de schaduw
            if k == tinten[1] and (x * 2 + y * 3 + seed) % 7 == 0 and ruis(x, y, seed + 2) < 0.6:
                k = tinten[0]
            elif k == tinten[2] and (x * 3 + y + seed) % 9 == 0:
                k = tinten[3]
            rand = r > grens - 1.25 / min(rx, ry)
            onder = d.tag(x, y)
            if rand and onder is not None and onder != pid and (dy > -0.2 or dx > 0.2):
                k = lijn
            d.zet(x, y, k, pid)


def laag(d, blad, cx, ytop, ybot, hw, pid, seed=0):
    """Laag van een naaldboom: een hangende driehoek met getande onderrand."""
    lijn = hx(blad[0])
    t = [hx(c) for c in blad[1:]]
    for y in range(ytop, ybot + 3):
        for x in range(int(cx - hw - 2), int(cx + hw + 3)):
            u = (x + 0.5 - cx) / hw
            f = (y - ytop + 1) / (ybot - ytop + 1)
            if abs(u) > min(1.0, f ** 0.85 * 1.05):
                continue
            # onderrand: tanden en hangende puntjes
            ond = ybot + (1 if (x + seed) % 3 == 0 else 0) + (1 if abs(u) > 0.7 else 0)
            if y > ond:
                continue
            b = -u * 0.55 + 0.2 - (0.55 if y >= ond - 1 else 0) + (0.25 if y < ytop + (ybot - ytop) * 0.35 else 0)
            # naaldbosjes: schuine streepjes
            if (x - y * (1 if u < 0 else -1) + seed) % 4 == 0:
                b -= 0.35
            b += (ruis(x, y, seed) - 0.5) * 0.2
            k = t[3] if b > 0.75 and ruis(x, y, seed + 3) < 0.6 else t[2] if b > 0.35 else t[1] if b > -0.15 else t[0]
            onder = d.tag(x, y)
            if y >= ond and onder is not None and onder != pid:
                k = lijn
            d.zet(x, y, k, pid)


def vrucht(d, kleur, x, y, groot=True):
    g, m, dk = map(hx, kleur)
    if groot:
        d.zet(x, y, g, 'vrucht'); d.zet(x + 1, y, m, 'vrucht')
        d.zet(x, y + 1, m, 'vrucht'); d.zet(x + 1, y + 1, dk, 'vrucht')
    else:
        d.zet(x, y, m, 'vrucht')


def schaduw_onder_blad(d, hout):
    """Stam en takken direct onder bladeren liggen in de schaduw."""
    dk = hx(hout[2])
    for y in range(d.h):
        for x in range(d.w):
            if d.t[y][x] == 'hout':
                boven = [d.tag(x, y - i) for i in (1, 2)]
                if any(b and b.startswith('p') for b in boven):
                    d.c[y][x] = dk


def omlijn(d, dik_onder=False):
    todo = []
    for y in range(d.h):
        for x in range(d.w):
            if d.c[y][x] is not None:
                continue
            if any(0 <= x + a < d.w and 0 <= y + b < d.h and d.c[y + b][x + a] not in (None, ZWART)
                   for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                todo.append((x, y))
    for x, y in todo:
        d.c[y][x] = ZWART
        d.t[y][x] = 'lijn'


# ------------------------------------------------------------------ soorten
# Per soort: stam, takken (altijd getekend; in de kale stand zie je alleen dit) en plukken.
# Een pluk heeft per bladstand (vol, minder, weinig) een schaal; 0 = weg.

def P(cx, cy, rx, ry, st=(1, 1, 1), **kw):
    return dict(cx=cx, cy=cy, rx=rx, ry=ry, st=st, kw=kw)


SOORT = {}

SOORT['eik'] = dict(
    stam=dict(top=17, wb=8, wt=5, buig=-0.5),
    takken=[
        ([(14, 22), (10, 17), (6, 13), (4, 10)], 2), ([(6, 13), (3, 14)], 1), ([(4, 10), (3, 7)], 1),
        ([(18, 21), (22, 16), (26, 12), (28, 9)], 2), ([(26, 12), (29, 13)], 1), ([(28, 9), (29, 6)], 1),
        ([(15, 18), (15, 11), (13, 6), (12, 3)], 2), ([(15, 11), (19, 6), (20, 3)], 1),
        ([(13, 6), (10, 4)], 1), ([(22, 16), (23, 11)], 1), ([(10, 17), (9, 21)], 1),
    ],
    plukken=[
        P(16, 6.5, 7, 5, (1, 0, 0)), P(9, 8.5, 6, 5, (1, 1, 0)), P(23, 8.5, 6, 5, (1, 1, 0)),
        P(4.5, 13.5, 4, 4, (1, 1, 0.85)), P(27.5, 12.5, 4, 4, (1, 0, 0)),
        P(12, 14, 7, 5.5, (1, 0, 0)), P(21, 14, 6.5, 5.5, (1, 0.85, 0)),
        P(8, 19.5, 5, 3.5, (1, 0, 0)), P(24, 19, 5, 3.5, (1, 1, 0.8)), P(16, 18.5, 5, 3.5, (1, 0, 0)),
        P(12.5, 3.5, 4, 3, (0, 1, 0.9)), P(28.5, 8, 3, 3, (0, 0, 1)),
    ],
)

SOORT['berk'] = dict(
    stam=dict(top=6, wb=5, wt=3, buig=0.6, vlek='berk'),
    takhout=['#a0a098', '#68645c', '#383430', '#202020'],   # berkentakjes zijn donker
    takken=[
        ([(16, 21), (12, 17), (9, 15), (7, 16)], 1), ([(17, 18), (21, 14), (24, 13), (26, 15)], 1),
        ([(16, 14), (12, 10), (10, 9)], 1), ([(17, 11), (21, 7), (23, 7)], 1),
        ([(16, 8), (15, 4), (16, 1)], 1), ([(9, 15), (8, 19)], 1), ([(24, 13), (25, 18)], 1),
    ],
    plukken=[
        P(16, 4, 4.5, 3.5, (1, 0, 0), golf=9), P(11, 9.5, 4, 4, (1, 0, 0), golf=9),
        P(22, 8, 4, 4, (1, 1, 0), golf=9), P(16, 10.5, 4, 3.5, (1, 0, 0), golf=9),
        P(8, 16, 3.5, 4.5, (1, 1, 0.8), golf=9), P(25.5, 15, 3.5, 4.5, (1, 0, 0), golf=9),
        P(12.5, 14, 3.5, 3.5, (1, 0, 0), golf=9), P(20.5, 13, 3.5, 3.5, (1, 0, 0), golf=9),
        P(16, 2.5, 2.5, 2.5, (0, 1, 1)), P(10.5, 9, 2.5, 2.5, (0, 0, 1)),
    ],
)

SOORT['den'] = dict(
    stam=dict(top=9, wb=6, wt=4, buig=1.0),
    takken=[
        ([(16, 18), (10, 13), (5, 11)], 2), ([(10, 13), (8, 9)], 1),
        ([(17, 14), (23, 10), (28, 9)], 2), ([(23, 10), (24, 6)], 1),
        ([(17, 10), (14, 5), (14, 2)], 1), ([(18, 9), (21, 4)], 1), ([(16, 22), (12, 19)], 1),
    ],
    plukken=[
        P(16, 4, 6, 3, (1, 1, 0.85)), P(9, 8, 6, 3, (1, 0, 0)), P(23.5, 7, 6, 3, (1, 0, 0)),
        P(6, 11.5, 4.5, 2.5, (1, 1, 0)), P(27, 10, 4, 2.5, (1, 0, 0)),
        P(14, 12, 6, 3, (1, 0, 0)), P(21, 12, 5, 2.5, (1, 1, 0)),
        P(11, 18, 4, 2, (1, 0, 0)), P(24.5, 5.5, 3, 2, (0, 0, 1)),
    ],
)

SOORT['lijsterbes'] = dict(
    stam=dict(top=16, wb=6, wt=4, buig=0.5),
    takken=[
        ([(15, 22), (10, 16), (6, 12)], 2), ([(10, 16), (5, 18)], 1), ([(6, 12), (5, 8)], 1),
        ([(17, 20), (22, 14), (26, 11)], 2), ([(22, 14), (27, 16)], 1),
        ([(16, 16), (15, 9), (16, 3)], 1), ([(15, 9), (11, 5)], 1), ([(16, 8), (21, 5)], 1),
    ],
    plukken=[
        P(15.5, 5.5, 6, 4.5, (1, 0, 0)), P(9, 9, 5, 4.5, (1, 1, 0)), P(22, 8.5, 5.5, 4.5, (1, 0, 0)),
        P(6, 14, 4.5, 4, (1, 1, 0.8)), P(26, 13, 4.5, 4, (1, 0, 0)),
        P(13, 14, 6, 4.5, (1, 0, 0)), P(20.5, 15, 5.5, 4, (1, 1, 0)),
        P(16, 3, 3.5, 3, (0, 1, 0.9)),
    ],
    vruchten=[(8, 13, 4), (20, 9, 2), (13, 17, 5), (24, 15, 6), (5, 16, 3), (15, 5, 7), (17, 4, 7)],
)

SOORT['esdoorn'] = dict(
    stam=dict(top=18, wb=8, wt=5, buig=0.5),
    takken=[
        ([(14, 22), (9, 17), (5, 14)], 2), ([(9, 17), (8, 11), (6, 7)], 1), ([(5, 14), (2, 13)], 1),
        ([(18, 21), (23, 16), (27, 13)], 2), ([(23, 16), (24, 10), (26, 6)], 1),
        ([(16, 19), (16, 10), (15, 3)], 2), ([(16, 10), (12, 5)], 1), ([(16, 9), (20, 4)], 1),
    ],
    plukken=[
        P(16, 6, 7.5, 5, (1, 0, 0), golf=5), P(8.5, 9, 6, 5, (1, 1, 0), golf=5),
        P(23.5, 9, 6, 5, (1, 0, 0), golf=5),
        P(5, 15, 4.5, 4, (1, 0, 0)), P(27, 14.5, 4.5, 4, (1, 1, 0.8)),
        P(12, 15, 7, 5, (1, 0, 0)), P(21, 16, 6.5, 5, (1, 0, 0)),
        P(16, 19.5, 6, 3.5, (1, 1, 0)), P(6.5, 7.5, 3.5, 3, (0, 1, 0.9)), P(15, 3.5, 3.5, 2.5, (0, 0, 1)),
    ],
)

SOORT['appel'] = dict(
    stam=dict(top=19, wb=7, wt=5, buig=0.0),
    takken=[
        ([(14, 23), (9, 18), (5, 15)], 2), ([(9, 18), (7, 12)], 1), ([(5, 15), (3, 12)], 1),
        ([(18, 22), (23, 18), (28, 15)], 2), ([(23, 18), (25, 12)], 1), ([(28, 15), (29, 11)], 1),
        ([(16, 20), (17, 12), (16, 6)], 2), ([(17, 12), (21, 8)], 1), ([(16, 8), (12, 7)], 1),
    ],
    plukken=[
        P(16, 8, 8, 6, (1, 0, 0)), P(8, 12, 6.5, 5.5, (1, 1, 0)), P(24, 11.5, 6.5, 5.5, (1, 0, 0)),
        P(4.5, 15.5, 4, 3.5, (1, 0, 0)), P(27.5, 15, 4, 3.5, (1, 1, 0.8)),
        P(12, 17, 6.5, 4.5, (1, 0, 0)), P(21, 17.5, 6.5, 4.5, (1, 0, 0)),
        P(17, 6, 4.5, 3.5, (0, 1, 0.9)), P(7, 11, 3, 3, (0, 0, 1)),
    ],
    vruchten=[(9, 9, 1), (20, 7, 0), (25, 13, 2), (13, 15, 5), (5, 14, 3), (19, 17, 6),
              (14, 5, 0), (27, 16, 4), (17, 5, 7), (23, 9, 2)],
)

SOORT['jong'] = dict(
    stam=dict(top=24, wb=3, wt=2, buig=0.0, wortel=False),
    takken=[
        ([(16, 30), (16, 18), (16, 15)], 1), ([(16, 27), (12, 23), (11, 21)], 1),
        ([(16, 25), (20, 21), (21, 19)], 1), ([(16, 22), (18, 18)], 1), ([(16, 20), (14, 17)], 1),
    ],
    plukken=[
        P(16, 18.5, 5.5, 4.5, (1, 0, 0)), P(12, 22, 3.5, 3, (1, 1, 0)), P(20.5, 21, 3.5, 3, (1, 0, 0)),
        P(16, 23.5, 4, 2.5, (1, 0, 0)), P(16.5, 16, 3, 2.5, (0, 1, 1)), P(21, 19.5, 2.5, 2, (0, 0, 1)),
    ],
)


def naaldboom(d, kol):
    """Spar: stam die doorloopt tot de punt, hangende takken in kransen, lagen naalden."""
    hout, blad = HOUT['spar'], BLAD['spar']
    stam(d, hout, 2, 5, 1.5)
    kransen = [(30, 12), (25, 11), (20, 9), (15, 8), (10, 6), (6, 4)]
    for y, w in kransen:
        tak(d, hout, [(16, y - 2), (16 - w // 2, y), (16 - w, y + 2)], 1)
        tak(d, hout, [(17, y - 2), (17 + w // 2, y), (17 + w, y + 2)], 1)
    # lagen van onder naar boven; per stand: (ytop, ybot, halve breedte) of None
    lagen = [
        ((19, 31, 13.5), (21, 31, 10.5), None),
        ((14, 26, 11.5), None, (16, 26, 8)),
        ((9, 21, 9.5), (11, 21, 8), None),
        ((5, 16, 7.5), (6, 16, 6.5), (8, 16, 5)),
        ((1, 11, 5.5), (2, 11, 5), (3, 10, 3.5)),
    ]
    if kol < 3:
        for i, st in enumerate(lagen):
            if st[kol]:
                a, b, hw = st[kol]
                laag(d, blad, 16.5, a, b, hw, 'p%d' % i, seed=i * 2)
    schaduw_onder_blad(d, hout)


def loofboom(d, soort, kol):
    S = SOORT[soort]
    hout, blad = HOUT[soort], BLAD[soort]
    st = dict(S['stam'])
    stam(d, hout, **st)
    for pts, dik in S['takken']:
        tak(d, S.get('takhout', hout), pts, dik)
    if kol < 3:
        pl = [(i, p) for i, p in enumerate(S['plukken']) if p['st'][kol]]
        pl.sort(key=lambda ip: ip[1]['cy'])
        for i, p in pl:
            sch = p['st'][kol]
            kw = dict(p['kw'])
            kw.setdefault('fase', i * 1.7)
            kw.setdefault('seed', i * 13 + 1)
            # kantel: lager en rechts in de kruin = donkerder
            kantel = (0, -0.12 * (p['cy'] - 10) / 10 - 0.08 * (p['cx'] - 16) / 12)
            pluk(d, blad, p['cx'], p['cy'], p['rx'] * sch, p['ry'] * sch, 'p%d' % i, kantel=kantel, **kw)
        for x, y, i in S.get('vruchten', []):
            if i < len(S['plukken']) and S['plukken'][i]['st'][kol] and d.tag(x, y) == 'p%d' % i:
                vrucht(d, VRUCHT[soort], x, y, groot=(soort == 'appel'))
                if soort == 'lijsterbes':
                    for a, b in ((1, 0), (0, 1), (1, 1), (-1, 1)):
                        if (x + a + y + b) % 2 == 0 or (a, b) == (1, 1):
                            d.zet(x + a, y + b, hx(VRUCHT['lijsterbes'][1 if (a + b) < 2 else 2]), 'vrucht')
                    d.zet(x, y, hx(VRUCHT['lijsterbes'][0]), 'vrucht')
    schaduw_onder_blad(d, hout)


STRONK = {
    # K omlijning, E zaagvlak, R jaarring, C hart, g/m/d schors licht/midden/donker, n nerf
    'groot': [
        "...KKKKKKK...",
        "..KEEEEEEEK..",
        ".KEERRRRREEK.",
        ".KERECCERERK.",
        ".KEERRRRRERK.",
        ".KgEEEEEEEdK.",
        ".KggmmmmmddK.",
        ".KggmnmmmddK.",
        ".KggmnmmdddK.",
        "KggmmmmmmdddK",
        "KgKgmmmmmdKdK",
        ".K.KKKKKKK.K.",
    ],
    'middel': [
        "...KKKKK...",
        "..KEEEEEK..",
        ".KERRRRREK.",
        ".KEREECRRK.",
        ".KgERRRREK.",
        ".KggEEEEdK.",
        ".KggmmmddK.",
        ".KggmnmddK.",
        "KggmmmmdddK",
        "KgKmmmmdKdK",
        ".K.KKKKK.K.",
    ],
    'klein': [
        "..KKKK..",
        ".KEERRK.",
        ".KgECdK.",
        ".KggmdK.",
        ".KggmdK.",
        "..KKKK..",
    ],
}


def stronk(d, soort):
    """Stronk: kort stuk stam met het zaagvlak van bovenaf (jaarringen) en een eigen schaduw,
    want het spel tekent geen schaduw onder een omgehakte boom."""
    maat = 'klein' if soort == 'jong' else 'groot' if soort in ('eik', 'esdoorn', 'appel') else 'middel'
    sjab = STRONK[maat]
    g, m, dk, n = map(hx, HOUT[soort])
    kern = [hx(c) for c in (KERN_BERK if soort == 'berk' else KERN)]
    pal = {'K': ZWART, 'E': kern[0], 'R': kern[1], 'C': kern[2], 'g': g, 'm': m, 'd': dk, 'n': n}
    w, h = len(sjab[0]), len(sjab)
    x0, y0 = BX - w // 2, BY + 1 - h + 1
    # schaduw eerst, half doorzichtig, iets naar rechtsonder
    for y in range(BY - 2, FH):
        for x in range(FW):
            if ((x + 0.5 - BX - 1) / (w / 2 + 1.5)) ** 2 + ((y + 0.5 - BY) / 2.0) ** 2 <= 1:
                d.c[y][x] = (0, 0, 0, 90)
    for j, r in enumerate(sjab):
        for i, ch in enumerate(r):
            if ch == '.':
                continue
            k = pal[ch]
            if soort == 'berk' and ch in 'gmd' and ruis(i // 2, j, 7) < 0.22 and ch != 'g':
                k = n
            d.c[y0 + j][x0 + i] = k


def boom(soort, kol):
    d = Doek()
    if kol == 4:
        stronk(d, soort)
        return d.beeld()
    if soort == 'spar':
        naaldboom(d, kol)
    else:
        loofboom(d, soort, kol)
    omlijn(d)
    return d.beeld()


# ------------------------------------------------------------------ houtblokken
# Een liggend blok in 2.5D: links het zaagvlak (jaarringen), rechts de schors, een kwast bovenop.
BLOK = [
    "........KK..",
    ".KKKKKKKmgK.",
    "KEEKggggggnK",
    "KRCRKmmnmmmK",
    "KERRKmmmmmdK",
    "KEEKddddnddK",
    ".KKKKKKKKKK.",
    "............",
]
BLOK_TAK = [
    "............",
    "............",
    ".........KK.",
    ".KKKKKKKKLLK",
    "KEggggggmKK.",
    "KEdddddddK..",
    ".KKKKKKKK...",
    "............",
]


def blok(soort):
    hout = [hx(c) for c in HOUT[soort]]
    kern = [hx(c) for c in (KERN_BERK if soort == 'berk' else KERN)]
    pal = {'K': ZWART, 'g': hout[0], 'm': hout[1], 'd': hout[2], 'n': hout[3],
           'E': kern[0], 'R': kern[1], 'C': kern[2], 'L': hx(BLAD['jong'][2])}
    if soort == 'berk':      # wit met zwarte vlekjes
        pal['m'] = hout[1]
    sjab = BLOK_TAK if soort == 'jong' else BLOK
    im = Image.new('RGBA', (12, 8), (0, 0, 0, 0))
    P = im.load()
    for y, r in enumerate(sjab):
        for x, ch in enumerate(r):
            if ch != '.':
                P[x, y] = pal[ch]
    if soort == 'berk':
        for x, y in ((6, 3), (7, 3), (10, 4), (8, 5), (9, 2)):
            P[x, y] = hout[3]
    for x in range(2, 11):          # schaduwtje
        if P[x, 7][3] == 0:
            P[x, 7] = (0, 0, 0, 70)
    return im


def maak(map_=os.path.join(os.path.dirname(__file__), '..', 'assets', 'wereld')):
    sheet = Image.new('RGBA', (FW * 5, FH * len(SOORTEN)), (0, 0, 0, 0))
    for r, s in enumerate(SOORTEN):
        for k in range(5):
            sheet.paste(boom(s, k), (k * FW, r * FH))
    blokken = Image.new('RGBA', (12, 8 * len(SOORTEN)), (0, 0, 0, 0))
    for r, s in enumerate(SOORTEN):
        blokken.paste(blok(s), (0, r * 8))
    sheet.save(os.path.join(map_, 'bomen_spritesheet.png'))
    blokken.save(os.path.join(map_, 'houtblokken_spritesheet.png'))
    return sheet, blokken


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'assets', 'wereld')
    os.makedirs(out, exist_ok=True)
    maak(out)
    print('klaar:', out)
