"""Stenen: rotsblokken om steen uit te hakken, en de steenblokjes die eruit vallen.

  stenen_spritesheet.png   2 rijen (grijs graniet, mossige kei) x 4 kolommen, elk 24x20,
                           voet (midden van de onderkant) op (12, 17). Geen schaduw: die tekent het spel.
                           Kolom 0 heel, 1 gebarsten, 2 gebroken (een stuk eraf), 3 gruis (leeggehakt).
  steenblokken_spritesheet.png  2 rijen van 10x8 in dezelfde volgorde: het blokje dat je oppakt.
                           Rij 0 is ook het steen-icoon in de HUD.

Licht van linksboven, zwarte omlijning, net als de bomen.
Gebruik: python3 tools/stenen.py [uitvoermap]   (standaard assets/wereld)
"""
import os
import sys
from PIL import Image

FW, FH = 24, 20
ZWART = (0, 0, 0, 255)


def hx(h):
    return (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), 255)


def ruis(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65536


# steen: [glans, licht, midden, schaduw, donker]
STEEN = {
    'graniet': ['#fcfcfc', '#bcbcbc', '#9c9c9c', '#7c7c7c', '#545454'],
    'mos':     ['#e4e4d4', '#a8b0a0', '#888c80', '#646860', '#404440'],
}
MOS = ['#b8f818', '#58d854', '#00a800']

# een rotsblok = een paar bolletjes (cx, cy, rx, ry); het voorste (grootste cy) wint
BLOKKEN = [(12, 11, 9, 6.5), (7, 12, 5, 4.5), (16, 9, 5.5, 5), (13, 14, 7, 3.5)]
# kolom 2: het stuk rechtsboven is eraf gehakt
BLOKKEN_GEBROKEN = [(11, 12, 8, 5.5), (7, 13, 5, 4), (13, 15, 6.5, 3)]
SCHEUREN = {
    1: [[(13, 6), (12, 8), (13, 10), (11, 12)], [(6, 11), (8, 12)]],
    2: [[(13, 6), (12, 8), (13, 10), (11, 12), (12, 14)], [(6, 11), (8, 12), (9, 14)], [(15, 11), (17, 12)]],
}


def rots(soort, kol):
    pal = [hx(c) for c in STEEN[soort]]
    im = Image.new('RGBA', (FW, FH), (0, 0, 0, 0))
    P = im.load()
    if kol == 3:                 # gruis: een paar losse steentjes
        bolletjes = [(6, 15, 2.5, 1.8), (12, 16, 3, 1.8), (17, 15, 2, 1.5), (10, 12.5, 1.6, 1.2), (19, 17.5, 1.2, 1)]
    else:
        bolletjes = BLOKKEN_GEBROKEN if kol == 2 else BLOKKEN
    vorm = {}
    for i, (cx, cy, rx, ry) in enumerate(bolletjes):
        for y in range(FH):
            for x in range(FW):
                nx, ny = (x + .5 - cx) / rx, (y + .5 - cy) / ry
                if nx * nx + ny * ny <= 1:
                    if (x, y) not in vorm or cy >= bolletjes[vorm[(x, y)][0]][1]:
                        vorm[(x, y)] = (i, nx, ny)
    for (x, y), (i, nx, ny) in vorm.items():
        licht = -0.6 * nx - 0.8 * ny + (ruis(x, y, kol) - 0.5) * 0.35
        if ny < -0.35:
            licht += 0.25        # de bovenkant vangt het meeste licht (2.5D)
        c = pal[0] if licht > 0.95 else pal[1] if licht > 0.2 else pal[2] if licht > -0.35 else pal[3] if licht > -0.8 else pal[4]
        # donkere naad waar een bolletje voor een ander ligt
        for dx, dy in ((1, 0), (0, -1)):
            o = vorm.get((x + dx, y + dy))
            if o and o[0] != i and bolletjes[o[0]][1] < bolletjes[i][1] and dy == -1:
                c = pal[3]
        P[x, y] = c
    if soort == 'mos' and kol < 3:      # mos op de bovenkant
        for (x, y), (i, nx, ny) in vorm.items():
            if ny < -0.45 and ruis(x, y, 7) > 0.35 + 0.15 * kol:
                P[x, y] = hx(MOS[1] if nx < 0.1 else MOS[2])
                if ny < -0.75 and nx < 0:
                    P[x, y] = hx(MOS[0])
    for lijn in SCHEUREN.get(kol, []):  # scheuren
        for (x0, y0), (x1, y1) in zip(lijn, lijn[1:]):
            n = max(abs(x1 - x0), abs(y1 - y0))
            for k in range(n + 1):
                x, y = round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n)
                if (x, y) in vorm:
                    P[x, y] = ZWART
                    if (x - 1, y) in vorm and P[x - 1, y] != ZWART:
                        P[x - 1, y] = pal[0]
    if kol == 2:                        # vers breukvlak: lichter
        for (x, y), (i, nx, ny) in vorm.items():
            if i == 0 and nx > 0.2 and ny < 0:
                P[x, y] = pal[1] if ruis(x, y, 3) > 0.15 else pal[0]
    out = im.copy()
    O = out.load()
    for y in range(FH):
        for x in range(FW):
            if (x, y) in vorm:
                continue
            if any((x + dx, y + dy) in vorm for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                O[x, y] = ZWART
    return out


# steenblokje: bovenkant licht, voorkant midden, rechterkant donker
BLOKJE = [
    "..KKKKKK..",
    ".KggggllK.",
    "KgglllllmK",
    "KlllllllmK",
    "KmmmmmmmdK",
    "KmmmmmmddK",
    ".KKKKKKKK.",
    "..........",
]


def blokje(soort):
    pal = [hx(c) for c in STEEN[soort]]
    kl = {'K': ZWART, 'g': pal[0], 'l': pal[1], 'm': pal[2], 'd': pal[4]}
    im = Image.new('RGBA', (10, 8), (0, 0, 0, 0))
    P = im.load()
    for y, r in enumerate(BLOKJE):
        for x, ch in enumerate(r):
            if ch != '.':
                P[x, y] = kl[ch]
    P[4, 5] = pal[3]
    P[6, 4] = pal[3]          # putjes in de steen
    if soort == 'mos':
        for x, y in ((2, 2), (3, 2), (3, 1), (6, 3)):
            P[x, y] = hx(MOS[1])
    for x in range(2, 9):
        P[x, 7] = (0, 0, 0, 70)
    return im


def maak(map_=os.path.join(os.path.dirname(__file__), '..', 'assets', 'wereld')):
    soorten = list(STEEN)
    sheet = Image.new('RGBA', (FW * 4, FH * len(soorten)), (0, 0, 0, 0))
    blok = Image.new('RGBA', (10, 8 * len(soorten)), (0, 0, 0, 0))
    for r, s in enumerate(soorten):
        for k in range(4):
            sheet.paste(rots(s, k), (k * FW, r * FH))
        blok.paste(blokje(s), (0, r * 8))
    sheet.save(os.path.join(map_, 'stenen_spritesheet.png'))
    blok.save(os.path.join(map_, 'steenblokken_spritesheet.png'))
    return sheet, blok


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'assets', 'wereld')
    os.makedirs(out, exist_ok=True)
    maak(out)
    print('klaar:', out)
