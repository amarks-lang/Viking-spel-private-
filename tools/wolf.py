"""Wolf: de eerste vijand in de bossen.

  wolf_spritesheet.png   2 rijen (grijze wolf, zwarte roedelleider) x 5 kolommen, elk 24x20.
                         De wolf kijkt naar rechts; naar links wordt gespiegeld (hij heeft geen wapen).
                         Voeten op rij 17, ankerpunt bij tekenen: x - 12, y - 17. Geen schaduw: die tekent het spel.
                         Kolom 0 stil, 1 stap A, 2 stap B, 3 sprong (bek open), 4 huilen (zittend, kop omhoog).

Opgebouwd uit lagen (verre poten, staart, lijf, buik, kop, snuit, oren, nabije poten), met licht van
linksboven en een zwarte omlijning, via tools/pixel.py.
Gebruik: python3 tools/wolf.py [uitvoermap]   (standaard assets/bos)
"""
import os
import sys
from PIL import Image
from pixel import S, render, hx

FW, FH = 24, 20
# labels: 1 verre poten, 2 lijf, 3 buik, 4 kop, 5 snuit, 6 oor, 7 staart, 8 nabije poten, 9 vacht donker (rug)
PAL = {
    'grijs': {1: '#545454', 2: '#7c7c7c', 3: '#bcbcbc', 4: '#7c7c7c', 5: '#bcbcbc', 6: '#545454', 7: '#7c7c7c', 8: '#7c7c7c', 9: '#545454'},
    'zwart': {1: '#202020', 2: '#3c3c3c', 3: '#7c7c7c', 4: '#3c3c3c', 5: '#7c7c7c', 6: '#202020', 7: '#3c3c3c', 8: '#3c3c3c', 9: '#202020'},
}
OOG = '#d82800'


def poot(s, l, x, top, bot, voet_dx=0, dik=2):
    """Poot van (x, top) naar (x + voet_dx, bot), 2 px dik."""
    s.poly(l, [(x, top), (x + dik - 1, top), (x + dik - 1 + voet_dx, bot), (x + voet_dx, bot)])


def frame(kol):
    s = S(FW, FH)
    if kol == 4:                                   # huilen: zittend, kop omhoog
        poot(s, 1, 9, 12, 17, 0)
        s.poly(7, [(6, 15), (1, 15), (0, 13), (3, 12), (7, 13)])          # staart op de grond
        s.ell(2, (5, 8, 14, 17))                                          # zittend lijf
        s.ell(3, (10, 10, 14, 16))                                        # borst
        s.poly(9, [(6, 9), (10, 7), (12, 8), (8, 11)])
        poot(s, 8, 12, 12, 17, 0)
        poot(s, 8, 6, 14, 17, 0, dik=3)                                   # achterpoot
        s.ell(2, (10, 3, 16, 9))                                          # kop
        s.poly(2, [(14, 2), (17, 0), (18, 1), (16, 5)])                   # snuit omhoog
        s.poly(6, [(10, 4), (10, 1), (12, 3)])                            # oor
        return s, [(14, 4)], [(18, 1)], []
    bob = 1 if kol in (1, 2) else 0
    if kol == 3:                                   # sprong: gestrekt, poten naar voren en achter
        bob = -2
        poot(s, 1, 5, 11 + bob, 15, -3)
        poot(s, 1, 16, 11 + bob, 14, 3)
    else:
        sp = {0: (0, 0), 1: (-2, 2), 2: (2, -2)}[kol]
        poot(s, 1, 7, 11 + bob, 17, sp[1])
        poot(s, 1, 16, 11 + bob, 17, sp[0])
    s.poly(7, [(6, 8 + bob), (2, 5 + bob), (0, 7 + bob), (1, 10 + bob), (5, 11 + bob)])   # staart
    s.ell(2, (4, 6 + bob, 18, 13 + bob))                                   # lijf
    s.ell(3, (7, 10 + bob, 16, 13 + bob))                                  # buik
    s.poly(9, [(5, 7 + bob), (14, 6 + bob), (16, 7 + bob), (6, 9 + bob)])  # donkere rug
    if kol == 3:
        poot(s, 8, 7, 11 + bob, 15, -4)
        poot(s, 8, 15, 11 + bob, 13, 4)
    else:
        sp = {0: (0, 0), 1: (2, -2), 2: (-2, 2)}[kol]
        poot(s, 8, 9, 11 + bob, 17, sp[1])
        poot(s, 8, 14, 11 + bob, 17, sp[0])
    hy = bob + (1 if kol == 3 else 0)
    s.ell(2, (14, 3 + hy, 20, 9 + hy))                                     # kop
    if kol == 3:                                                           # bek open
        s.poly(2, [(18, 5 + hy), (22, 5 + hy), (22, 6 + hy), (19, 7 + hy)])
        s.poly(3, [(18, 8 + hy), (21, 9 + hy), (21, 10 + hy), (18, 9 + hy)])
    else:
        s.poly(2, [(18, 5 + hy), (22, 6 + hy), (22, 8 + hy), (18, 9 + hy)])  # snuit
        s.poly(3, [(18, 8 + hy), (21, 8 + hy), (18, 9 + hy)])                # lichte onderkaak
    s.poly(6, [(14, 4 + hy), (15, 0 + hy), (17, 4 + hy)])                  # oor
    oog = [(18, 5 + hy)]
    neus = [(22, 5 + hy) if kol == 3 else (22, 6 + hy)]
    tand = [(21, 6 + hy), (20, 8 + hy)] if kol == 3 else []
    return s, oog, neus, tand


def wolf(soort, kol):
    s, oog, neus, tand = frame(kol)
    im = render(s, {k: v[1:] for k, v in PAL[soort].items()}, outline='000000', shade=1, hl=True, flat=(3, 9))
    P = im.load()
    for x, y in oog:
        P[x, y] = hx(OOG[1:])
    for x, y in neus:
        P[x, y] = (0, 0, 0, 255)
    for x, y in tand:
        P[x, y] = hx('fcfcfc')
    return im


def maak(map_=os.path.join(os.path.dirname(__file__), '..', 'assets', 'bos')):
    soorten = list(PAL)
    sheet = Image.new('RGBA', (FW * 5, FH * len(soorten)), (0, 0, 0, 0))
    for r, s in enumerate(soorten):
        for k in range(5):
            sheet.paste(wolf(s, k), (k * FW, r * FH))
    sheet.save(os.path.join(map_, 'wolf_spritesheet.png'))
    return sheet


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'assets', 'bos')
    os.makedirs(out, exist_ok=True)
    maak(out)
    print('klaar:', out)
