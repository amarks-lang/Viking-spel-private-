"""Vecht-spritesheet van de speler: hakken/slaan en het schild in alle acht richtingen.
Gebruikt dezelfde lagen als tools/speler.py, maar in een groter vak, zodat de bijl ver kan uithalen.

Elk vak is 32x32. Het lijf staat erin zoals in een gewoon frame van 20x24, verschoven met (6, 8),
dus de voeten staan op (16, 29) en het ankerpunt is x - 16, y - 29.

Rijen 0-7: hakken, rijen 8-15: schild, in de richtingvolgorde
  onder, boven, rechts, links, rechts-onder, links-onder, rechts-boven, links-boven.
Hakken: kolom 0 uithalen, kolom 1 slaan. Schild: kolom 0 stil, 1 stap L, 2 stap R.

De bijl zit altijd in de rechterhand en het schild in de linkerhand, dus niets wordt zomaar gespiegeld:
waar een hand achter het lijf zit, wordt hij eerst getekend.
Gebruik: python3 tools/speler_vechten.py [uitvoer.png]"""
import sys, os
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import speler as S
from speler import L

PAL = dict(S.PAL, R=(216, 40, 0))
VW = VH = 32
OX, OY = 6, 8   # waar het lijf (20x24) in het vak staat
RICHTINGEN = ['down', 'up', 'right', 'left', 'downright', 'downleft', 'upright', 'upleft']


def blit(img, layer, dx=0, dy=0, flip=False):
    """Als speler.blit, maar in een vak van 32x32; spiegelen gaat om het lijf van 20 breed."""
    rows, x0, y0 = layer
    P = img.load()
    for j, r in enumerate(rows):
        if flip:
            r = r[::-1].translate(str.maketrans('Wh', 'hW'))
        for i, c in enumerate(r):
            if c in '. ':
                continue
            X = (S.FW - 1 - (x0 + len(rows[j]) - 1 - i) if flip else x0 + i) + dx + OX
            Y = y0 + j + dy + OY
            if 0 <= X < VW and 0 <= Y < VH:
                P[X, Y] = PAL[c] + (255,)


def schaduw(img, w=7):
    P = img.load()
    for y in range(VH):
        for x in range(VW):
            if ((x + .5 - 10 - OX) / w) ** 2 + ((y + .5 - 21.5 - OY) / 2.0) ** 2 <= 1:
                P[x, y] = (0, 0, 0, 90)


def omlijn(img):
    P = img.load()
    vast = lambda x, y: 0 <= x < VW and 0 <= y < VH and P[x, y][3] == 255 and P[x, y][:3] != (0, 0, 0)
    todo = [(x, y) for y in range(VH) for x in range(VW) if P[x, y][3] != 255 and
            any(vast(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in todo:
        P[x, y] = (0, 0, 0, 255)


def frame(lagen):
    im = Image.new('RGBA', (VW, VH), (0, 0, 0, 0))
    schaduw(im)
    for laag, dx, dy, *f in lagen:
        blit(im, laag, dx, dy, bool(f and f[0]))
    omlijn(im)
    return im


def donker(layer):
    """Verre arm: alles een tint donkerder."""
    rows, x, y = layer
    return ([r.translate(str.maketrans('TS', 'ts')) for r in rows], x, y)


# ---------------------------------------------------------------- NIEUWE LAGEN
ARM_OP = L([             # arm recht omhoog, hand boven (naast het hoofd)
    ".KK.",
    "KSSK",
    "KSsK",
    "KTtK",
    "KTtK",
    "KTtK",
    "KTtK",
    ".KK.",
], -1, 3)
BIJL_HOOG = L([          # bijl hoog opgeheven: kop boven, steel omlaag de hand in
    ".KKKK.",
    "KWHHwK",
    "KHHhwK",
    "KhhKwK",
    ".KKKwK",
    "...KwK",
    "...KwK",
    "...KwK",
], -4, -4)
ARM_VOOR = L([           # arm naar voren-onder, voor de buik langs (slaan naar beneden)
    "KKK...",
    "KTTK..",
    "KTtTK.",
    ".KTtSK",
    "..KSSK",
    "...KK.",
], 2, 10)
BIJL_NEER = L([          # bijl naar beneden geslagen, voor de benen
    "..K.",
    ".KwK",
    ".KwK",
    ".KwK",
    "KWKwK",
    "KHHwK",
    "KhHLK",
    ".KKK.",
], 4, 15)
ARM_KRUIS = L([          # arm schuin over het lijf naar rechts-onder
    "KKK.......",
    "KTTKK.....",
    ".KTtTKK...",
    "..KKTtTKK.",
    "....KKtSSK",
    "......KSsK",
    ".......KK.",
], 2, 10)
ARM_SCHUIN_OP = L([      # arm schuin omhoog naar rechts-boven
    "...KKK.",
    "..KSSK.",
    "..KSsK.",
    ".KTtK..",
    "KTtK...",
    "KTTK...",
    ".KK....",
], 15, 5)
ARM_ZIJ_NEER = L([       # arm schuin naar links-onder (slaan naar links-onder)
    "KKKK",
    "KTTK",
    "KTtK",
    "KTtK",
    "KSsK",
    "KSSK",
    ".KK.",
], 0, 11)

# het ronde schild: rood en goud in vieren, met een stalen knop in het midden
SCHILD_V = L([
    "...KKKK...",
    ".KKRRGGKK.",
    ".KRRRGGGK.",
    "KRRRRGGGgK",
    "KRRRWHGGgK",
    "KGGGHhRRpK",
    "KGGGGRRRpK",
    ".KgGGRRpK.",
    ".KKggppKK.",
    "...KKKK...",
])
SCHILD_Z = L([           # van opzij: smal, met de rand van het hout en de knop die uitsteekt
    ".KKK..",
    "KLRRK.",
    "KLRGGK",
    "KLRGGK",
    "KLRHWK",
    "KLGHhK",
    "KLGRpK",
    "KLGRpK",
    "KLgpK.",
    ".KKK..",
])
SCHILD_A = L([           # achterkant: planken met de handgreep
    "...KKKK...",
    ".KKnnwnKK.",
    ".KnnwnnwK.",
    "KnnwnnwnwK",
    "KLLLLLLLLK",
    "KnLLLLLLwK",
    "KnnwnnwnwK",
    ".KnwnnwwK.",
    ".KKwwwwKK.",
    "...KKKK...",
])


def op(layer, x, y):
    return (layer[0], x, y)


def maak():
    sheet = Image.new('RGBA', (VW * 3, VH * 16), (0, 0, 0, 0))
    zet = lambda im, c, r: sheet.paste(im, (c * VW, r * VH))
    R = {k: i for i, k in enumerate(RICHTINGEN)}
    BH1 = S.BIJL_HAK1          # bijl gestrekt opzij: steel horizontaal, kop aan het eind

    # ------------------------------------------------ HAKKEN
    # onder: bijl hoog naast het hoofd, dan voor de benen omlaag
    zet(frame([(BIJL_HOOG, 0, 0), (ARM_OP, 0, 0), (S.BENEN_V[0], 0, 0), (S.ROMP_V, 0, 0), (S.HOOFD_V, 0, 0),
               (S.ARM_R, 0, 0)]), 0, R['down'])
    zet(frame([(S.BENEN_V[1], 0, 0), (S.ROMP_V, 0, 1), (S.HOOFD_V, 0, 1), (S.ARM_R, 0, 1),
               (BIJL_NEER, 0, 1), (ARM_VOOR, 0, 1)]), 1, R['down'])
    # boven: bijl hoog rechts naast het hoofd, dan vooruit (boven het hoofd uit)
    zet(frame([(BIJL_HOOG, 0, 0, True), (ARM_OP, 0, 0, True), (S.BENEN_V[0], 0, 0), (S.ROMP_A, 0, 0),
               (S.HOOFD_A, 0, 0), (S.ARM_L, 0, 0)]), 0, R['up'])
    zet(frame([(op(BIJL_HOOG, 2, -7), 0, 0, True), (op(ARM_OP, 12, 0), 0, 1), (S.BENEN_V[2], 0, 0),
               (S.ROMP_A, 0, 1), (S.HOOFD_A, 0, 1), (S.ARM_L, 0, 1)]), 1, R['up'])
    # rechts: de bestaande hak-frames
    zet(frame([(S.BENEN_Z[0], 0, 0), (S.BIJL_HAK0, 0, 0), (S.ARM_HAK0, 0, 0), (S.ROMP_Z, 0, 0),
               (S.HELM_Z, 0, 0), (S.HOORN_Z, 0, 0)]), 0, R['right'])
    zet(frame([(S.BENEN_Z[1], 0, 0), (S.ROMP_Z, 1, 1), (S.HELM_Z, 1, 1), (S.HOORN_Z, 1, 1),
               (S.ARM_HAK1, 1, 1), (S.BIJL_HAK1, 1, 1)]), 1, R['right'])
    # links: de bijl zit in de verre rechterhand, dus achter het lijf; de linkerarm hangt vooraan
    zet(frame([(S.BIJL_HAK0, 0, 0, True), (donker(S.ARM_HAK0), 0, 0, True), (S.BENEN_Z[0], 0, 0, True),
               (S.ROMP_Z, 0, 0, True), (S.HELM_Z, 0, 0, True), (S.HOORN_Z, 0, 0, True),
               (S.ARM_Z, 0, 0, True)]), 0, R['left'])
    zet(frame([(S.BIJL_HAK1, 1, 1, True), (donker(S.ARM_HAK1), 1, 1, True), (S.BENEN_Z[1], 0, 0, True),
               (S.ROMP_Z, 1, 1, True), (S.HELM_Z, 1, 1, True), (S.HOORN_Z, 1, 1, True),
               (S.ARM_Z, 1, 1, True)]), 1, R['left'])
    # rechts-onder: bijlarm vooraan links, haalt hoog uit en slaat schuin over het lijf naar rechts-onder
    zet(frame([(S.ARM_R, -1, 0), (BIJL_HOOG, 1, 0), (ARM_OP, 1, 0), (S.BENEN_D[0], 0, 0), (S.ROMP_D, 0, 0),
               (S.HOOFD_DR, 0, 0)]), 0, R['downright'])
    zet(frame([(S.ARM_R, -1, 1), (S.BENEN_D[1], 0, 0), (S.ROMP_D, 0, 1), (S.HOOFD_DR, 0, 1),
               (op(BH1, 11, 12), 0, 1), (ARM_KRUIS, 0, 1)]), 1, R['downright'])
    # links-onder: bijlarm achter het lijf, komt naar voren en slaat naar links-onder
    zet(frame([(BIJL_HOOG, 1, 0), (donker(ARM_OP), 1, 0), (S.BENEN_D[0], 0, 0, True), (S.ROMP_D, 0, 0, True),
               (S.HOOFD_DR, 0, 0, True), (S.ARM_R, -1, 0)]), 0, R['downleft'])
    zet(frame([(op(BH1, 19, 12), 0, 1, True), (S.BENEN_D[1], 0, 0, True), (S.ROMP_D, 0, 1, True),
               (S.HOOFD_DR, 0, 1, True), (S.ARM_R, -1, 1), (ARM_ZIJ_NEER, 0, 1)]), 1, R['downleft'])
    # rechts-boven: bijlarm vooraan rechts, haalt hoog uit en slaat naar rechts-boven
    zet(frame([(S.ARM_L, 1, 0), (BIJL_HOOG, -1, 0, True), (ARM_OP, -1, 0, True), (S.BENEN_D[0], 0, 0, True),
               (S.ROMP_U, 0, 0), (S.HOOFD_UR, 0, 0)]), 0, R['upright'])
    zet(frame([(S.ARM_L, 1, 1), (op(BH1, 19, 3), 0, 1), (ARM_SCHUIN_OP, 0, 1), (S.BENEN_D[1], 0, 0, True),
               (S.ROMP_U, 0, 1), (S.HOOFD_UR, 0, 1)]), 1, R['upright'])
    # links-boven: bijlarm rechts achter het lijf, slaat over het hoofd naar links-boven
    zet(frame([(BIJL_HOOG, -1, 0, True), (donker(ARM_OP), -1, 0, True), (S.BENEN_D[0], 0, 0),
               (S.ROMP_U, 0, 0, True), (S.HOOFD_UR, 0, 0, True), (S.ARM_L, 1, 0)]), 0, R['upleft'])
    zet(frame([(op(BH1, 18, 3), 0, 1, True), (donker(ARM_SCHUIN_OP), 0, 1, True), (S.BENEN_D[1], 0, 0),
               (S.ROMP_U, 0, 1, True), (S.HOOFD_UR, 0, 1, True), (S.ARM_L, 1, 1)]), 1, R['upleft'])

    # ------------------------------------------------ SCHILD (de schildarm zit achter het schild)
    bob = [0, 1, 1]
    for c in range(3):
        b, sw = bob[c], [0, -1, 1][c]
        rij = lambda r: 8 + R[r]
        zet(frame([(S.BENEN_V[c], 0, 0), (S.ROMP_V, 0, b), (S.HOOFD_V, 0, b),
                   (S.ARM_L, 0, b + sw), (S.BIJL_V, 0, b + sw), (op(SCHILD_V, 8, 10), 0, b)]), c, rij('down'))
        zet(frame([(op(SCHILD_A, -3, 7), 0, b), (S.BENEN_V[c], 0, 0), (S.ROMP_A, 0, b), (S.HOOFD_A, 0, b),
                   (S.ARM_R, 0, b - sw), (S.BIJL_A, 0, b - sw)]), c, rij('up'))
        zet(frame([(S.BENEN_Z[c], 0, 0), (S.ROMP_Z, 0, b), (S.HELM_Z, 0, b), (S.HOORN_Z, 0, b),
                   (op(SCHILD_Z, 13, 9), 0, b), (S.ARM_Z, sw, b), (S.BIJL_Z, sw, b)]), c, rij('right'))
        zet(frame([(S.BIJL_Z, -sw, b, True), (S.ARM_Z_VER, -sw, b, True), (S.BENEN_Z[c], 0, 0, True),
                   (S.ROMP_Z, 0, b, True), (S.HELM_Z, 0, b, True), (S.HOORN_Z, 0, b, True),
                   (op(SCHILD_Z, 13, 9), 0, b, True)]), c, rij('left'))
        zet(frame([(S.BENEN_D[c], 0, 0), (S.ROMP_D, 0, b), (S.HOOFD_DR, 0, b),
                   (S.ARM_L, 1, b + sw), (S.BIJL_V, 1, b + sw), (op(SCHILD_V, 10, 11), 0, b)]), c, rij('downright'))
        zet(frame([(S.BIJL_V, 1, b + sw), (S.ARM_L, 1, b + sw), (S.BENEN_D[c], 0, 0, True),
                   (S.ROMP_D, 0, b, True), (S.HOOFD_DR, 0, b, True), (op(SCHILD_V, 0, 11), 0, b)]), c, rij('downleft'))
        zet(frame([(op(SCHILD_A, 13, 6), 0, b), (S.BENEN_D[c], 0, 0, True), (S.ROMP_U, 0, b), (S.HOOFD_UR, 0, b),
                   (S.ARM_R, -1, b - sw), (S.BIJL_A, -1, b - sw)]), c, rij('upright'))
        zet(frame([(op(SCHILD_A, -4, 6), 0, b), (S.BIJL_A, -1, b - sw), (S.ARM_R, -1, b - sw), (S.BENEN_D[c], 0, 0),
                   (S.ROMP_U, 0, b, True), (S.HOOFD_UR, 0, b, True)]), c, rij('upleft'))
    return sheet


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'assets/speler/speler_vechten.png')
    maak().save(out)
    print('opgeslagen:', out)
