"""Crew-sprites (v2), in dezelfde stijl als tools/speler.py: met de hand gepixelde lagen
(benen, romp, armen, hoofd, wapens) die per frame worden samengesteld.
Elk frame 20x24, voeten op rij 21, schaduw in het plaatje. Voorkant: stil, stap L, stap R.

Uitvoer:
  assets/crew/viking_<naam>.png     20x24, stilstaand (zoals voorheen)
  assets/crew/crew_spritesheet.png  120x24, de zes stilstaande figuren naast elkaar (zoals voorheen)
  assets/crew/crew_lopen.png        60x144, per figuur een rij: stil, stap L, stap R

Gebruik: python3 tools/crew.py [uitvoermap]"""
import os
import sys
from PIL import Image

PAL = {
    'K': (0, 0, 0), 'H': (188, 188, 188), 'h': (124, 124, 124), 'W': (252, 252, 252),
    'G': (248, 184, 0), 'g': (172, 124, 0), 'S': (252, 188, 176), 's': (224, 144, 112),
    'B': (228, 92, 16), 'b': (168, 16, 0), 'O': (252, 152, 56),
    'T': (0, 88, 248), 't': (0, 0, 188), 'L': (80, 48, 0), 'p': (136, 20, 0),
    'N': (252, 224, 168), 'n': (228, 164, 76), 'w': (172, 124, 0), 'f': (136, 112, 0),
    'R': (216, 40, 0), 'r': (136, 20, 0),                       # rood (cape, tuniek)
    'Y': (248, 216, 120), 'y': (252, 160, 68),                  # blond
    'A': (0, 136, 136), 'a': (0, 64, 88),                       # groenblauw
    'P': (104, 68, 252), 'q': (68, 40, 188), 'V': (152, 120, 248),  # paars
    'e': (60, 188, 252), 'E': (164, 228, 252),                  # runengloed
}
FW, FH = 20, 24


def L(rows, x=0, y=0):
    return (rows, x, y)


def kleur(laag, **m):
    """Zelfde laag in andere kleuren, bv. kleur(ROMP, T='R', t='r')."""
    tab = str.maketrans(''.join(m), ''.join(m.values()))
    return ([r.translate(tab) for r in laag[0]], laag[1], laag[2])


def spiegel(laag):
    rows, x, y = laag
    w = max(len(r) for r in rows)
    return ([r.ljust(w, '.')[::-1] for r in rows], FW - x - w, y)


def blit(img, layer, dx=0, dy=0):
    rows, x0, y0 = layer
    P = img.load()
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c in '. ':
                continue
            X, Y = x0 + i + dx, y0 + j + dy
            if 0 <= X < FW and 0 <= Y < FH:
                P[X, Y] = PAL[c] + (255,)


def schaduw(img, w=7):
    P = img.load()
    for y in range(20, 24):
        for x in range(FW):
            if ((x + .5 - 10) / w) ** 2 + ((y + .5 - 21.5) / 2.0) ** 2 <= 1:
                P[x, y] = (0, 0, 0, 90)


def omlijn(img):
    P = img.load()
    vast = lambda x, y: 0 <= x < FW and 0 <= y < FH and P[x, y][3] == 255 and P[x, y][:3] != (0, 0, 0)
    todo = [(x, y) for y in range(FH) for x in range(FW)
            if P[x, y][3] != 255 and any(vast(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in todo:
        P[x, y] = (0, 0, 0, 255)


# ================================================================ GEDEELD (zelfde bouw als de speler)
ROMP = L([
    "..KTTTTTTTTTTTTTtK..",
    "..KTTTTTTTTTTTTTtK..",
    "..KTTTTTTTTTTTTTtK..",
    "..KTTTTTTTTTTTTttK..",
    "..KTTTTTTTTTTTTttK..",
    "..KTTTTTTTTTTTtttK..",
    "..KLLLLLLGgLLLLLLK..",
    "...KTTTTTTTTTTttK...",
    "...KKKKKKKKKKKKKK...",
], 0, 10)
BENEN = [
    L(["......KppKKppK......",
       ".....KLLLKKLLLK.....",
       ".....KKKKKKKKKK....."], 0, 19),
    L([".....KLLLKKppK......",
       ".....KKKKKLLLLK.....",
       "..........KKKKK....."], 0, 19),
    L(["......KppKKLLLK.....",
       ".....KLLLLKKKKK.....",
       ".....KKKKK.........."], 0, 19),
]
ARM_L = L(["KKK.", "KTTK", "KTtK", "KTtK", "KSsK", "KSsK", ".KK."], 0, 10)   # kijkerslinks = rechterhand
ARM_R = L([".KKK", "KTtK", "KttK", "KttK", "KSsK", "KssK", ".KK."], 16, 10)  # kijkersrechts = linkerhand
BIJL = L([
    "..K.",
    ".KwK",
    ".KwK",
    "KWKwK",
    "KHHwK",
    "KhHLK",
    ".KKK.",
], 0, 14)

# ================================================================ HOOFDMAN
# Gouden hoorntjeshelm met zilveren band en rode steentjes, borstelige witte wenkbrauwen,
# een lange witte baard tot over de riem, een bontkraag en een rode cape die onderaan uitwaaiert.
HM_HOOFD = L([
    "..K..............K..",
    ".KNK....KKKK....KNK.",
    ".KNK..KKNNGGKK..KnK.",
    ".KNNKKNNGGGGGgKKnnK.",
    "..KNKNGGGGGGGGgKnK..",
    "...KGGGGGGGGGGggK...",
    "..KHHRHHHHHHHHRHhK..",
    "...KWWWHSSSSHWWhK...",
    "...KSSKSSSSSSKSsK...",
    "...KWWWWWssWWWWhK...",
    "..KWWWWHWWWWHWWWhK..",
    "..KWHWWWWHWWWWWHhK..",
    "...KWWHWWWWHWWWhK...",
    "....KWWWHWWWWHhK....",
    ".....KWHWWWWHhK.....",
    "......KWWHWWhK......",
    ".......KKWWKK.......",
    ".........KK.........",
])
HM_CAPE = L([
    ".KRRRRRRRRRRRRRRRrK.",
    ".KRRRRRRRRRRRRRRRrK.",
    ".KRRRRRRRRRRRRRRRrK.",
    ".KRRRRRRRRRRRRRRRrK.",
    ".KRRRRRRRRRRRRRRRrK.",
    "KRRRRRRRRRRRRRRRRrrK",
    "KRRRRRRRRRRRRRRRRrrK",
    "KRRRRRRRRRRRRRRRRrrK",
    "KRRrRRRRRRRRRRRRrrrK",
    "KKRRrK........KrrrKK",
    ".KKKK..........KKKK.",
], 0, 10)
HM_KRAAG = L([           # bontkraag over de schouders
    ".KK..............KK.",
    "KnwK............KwfK",
    "KwnwK..........KwffK",
    ".KKK............KKK.",
], 0, 9)

# ================================================================ SPEERVECHTER
# Jong en snel: geen baard, leren kap met een stalen rand, lange blonde vlechten en een
# speer die hoog boven zijn hoofd uitsteekt.
SV_HOOFD = L([
    "....................",
    "........KKKK........",
    "......KKnnwwKK......",
    ".....KnnwwwwwfK.....",
    "....KnwwwwwwwwfK....",
    "...KwwwwwwwwwwffK...",
    "..KHHHHHHHHHHHHHhK..",
    "..KYYSSSSSSSSSSyYK..",
    "..KYSSKSSSSSSKSsYK..",
    "..KYSSKSSSSSSKSsYK..",
    "..KYSSSSSssSSSSsYK..",
    "..KYSSSSSKKSSSSsYK..",
    "..KYyKSSSSSSSSsKYyK.",
    "..KYyKKsSSSSssKKYyK.",
    "..KYyK.KKKKKK.KYyK..",
])
SV_VLECHT = L([
    "..KYyK......KYyK..",
    "..KyYK......KyYK..",
    "...KGK......KGK...",
    "...KYK......KYK...",
    "....K........K....",
], 1, 14)
SPEER = L([
    "..K.",
    ".KWK",
    ".KHK",
    "KWHhK",
    "KHHhK",
    ".KhK.",
    "KGgK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KKK",
], -1, 0)

# ================================================================ BERSERKER
# Wolvenkop als kap met oren, de vacht over de schouders, blote borst met blauwe oorlogsverf,
# een korte gevlochten baard en in elke hand een bijl.
BS_HOOFD = L([
    ".KK..............KK.",
    "KnwK............KwfK",
    "KwsfK..KKKKKK..KwsfK",
    "KwsswKKnnwwwwKKwssfK",
    ".KwwwnnwwwwwwwwwwfK.",
    ".KwwwwwwwwwwwwwwwfK.",
    "..KwKGKwwwwwwKGKffK.",
    "..KwwwwwfKKfwwwwwfK.",
    "..KfKSSSSSSSSSSKfK..",
    "..KfKSKSSSSSSKSKfK..",
    "..KfKTTSSssSSTTKfK..",
    "..KfKBOBBBBBBBbKfK..",
    "...KKOBBOBBOBBbKK...",
    "....KBBOBBOBBbbK....",
    ".....KbBBOBBbbK.....",
    "......KbBGGBbK......",
    ".......KKbbKK.......",
    ".........KK.........",
])
BS_ROMP = L([
    "..KSSSSSSSSSSSSSsK..",
    "..KSSTSSSSSSSSTSsK..",
    "..KSTSSSSSSSSSSTsK..",
    "..KSSSSSSsSSSSSssK..",
    "..KSSTTTSSsSTTTssK..",
    "..KSSSSSSsSSSSSssK..",
    "..KLLLLLLGgLLLLLLK..",
    "...KwnwfwnwfwnwfK...",
    "...KKKKKKKKKKKKKK...",
], 0, 10)
BS_VACHT = L([           # vacht van de wolvenkop over de schouders
    "KwwK............KwfK",
    "KwfK............KffK",
    ".KfK............KfK.",
    "..K..............K..",
], 0, 8)
BS_ARM_L = kleur(ARM_L, T='S', t='s')
BS_ARM_R = kleur(ARM_R, T='S', t='s')

# ================================================================ SCHILDMUUR
# De tank: een hoge gesloten helm met masker en een maliënkraag, en een groot rond schild
# dat bijna het hele lijf bedekt. Geen hoorns, zodat zijn silhouet rond en breed is.
SM_HOOFD = L([
    "........KKKK........",
    "......KKWWHHKK......",
    ".....KWWHHHHHhK.....",
    "....KWHHHHHHHHhK....",
    "....KWHHHHHHHHhK....",
    "...KHHHHHHHHHHhhK...",
    "...KGGGGGGGGGGGgK...",
    "...KHHHHHHHHHHhhK...",
    "...KHKKKKHHKKKKhK...",
    "...KHHHHHHHHHHhhK...",
    "...KhHHHHHHHHHhhK...",
    "..KhHhHhHhHhHhHhhK..",
    "..KhhHhHhHhHhHhhhK..",
    "...KKKKKKKKKKKKKK...",
])
SM_SCHILD = L([
    ".....KKKKKK.....",
    "...KKhHHHHhhKK..",
    "..KhRRRRNNNNhhK.",
    ".KhRRRRRNNNNNhhK",
    ".KHRRRRRNNNNNnhK",
    "KhRRRRKKKKNNNnhK",
    "KHRRRKWHHhKNNnhK",
    "KHNNNKHHhhKRRrhK",
    "KhNNNNKKKKRRRrhK",
    ".KhNNNNNRRRRRrhK",
    ".KhNNNNNRRRRrhK.",
    "..KhnnnnrrrrhK..",
    "...KKhhhhhhKK...",
    ".....KKKKKK.....",
], 3, 9)

# ================================================================ SCHILDMAAGD
# Rode vlechten onder een stalen helm met neusstuk, een zwaard in de rechterhand en een
# klein blauw-wit schild aan de linkerarm.
SG_HOOFD = L([
    "....................",
    "........KKKK........",
    "......KKWWHHKK......",
    ".....KWWHHHHHhK.....",
    "....KWHHHHHHHHhK....",
    "...KHHHHHHHHHHhhK...",
    "..KBHHHHHHHHHHHhbK..",
    "..KBBSSSSHhSSSSbbK..",
    "..KBSSKSSHhSSKSsbK..",
    "..KBSSSSSSSSSSSsbK..",
    "..KBSSSSSSSSSSSsbK..",
    "..KBbSSSSKKSSSsbbK..",
    "..KBbKsSSSSSSssKbbK.",
    "..KBbKKKsSSssKKKbbK.",
    "..KBbK..KKKK...KbbK.",
])
SG_VLECHT = L([
    "..KBbK......KBbK..",
    "..KbBK......KbBK..",
    "...KGK......KGK...",
    "...KBK......KbK...",
    "....K........K....",
], 1, 14)
ZWAARD = L([
    ".KKK.",
    "KGgGK",
    ".KLK.",
    ".KWK",
    ".KWhK",
    ".KHhK",
    ".KHhK",
    "..KhK",
    "..KK",
], 0, 14)
SG_SCHILD = L([
    "..KKKK..",
    ".KTWWTK.",
    "KTTWWTtK",
    "KWWGgWWK",
    "KWWggWhK",
    "KTTWWttK",
    ".KtWhtK.",
    "..KKKK..",
], 12, 12)

# ================================================================ RUNENMEESTER
# Paarse puntkap en mantel tot op de grond, een lange grijze baard en een kromme staf met
# een gloeiende runensteen.
RM_HOOFD = L([
    ".........KK.........",
    "........KVPK........",
    ".......KVPPqK.......",
    "......KVPPPPqK......",
    ".....KVPPPPPPqK.....",
    "....KVPPPPPPPPqK....",
    "...KVPPPPPPPPPqqK...",
    "...KPKKKKKKKKKKqK...",
    "...KPKHHHSSHHHKqK...",
    "...KPKSKSSSSKSKqK...",
    "..KVPKHHHssHHhKqqK..",
    "..KPPKHWHHHHWHhKqK..",
    "..KPKHHHWHHHHHhhKqK.",
    "..KPKHWHHHWHHhhhKqK.",
    "...KKHHHWHHHWHhhKK..",
    "....KHWHHHHWHhhK....",
    ".....KHHHWHHhhK.....",
    "......KHHHHhhK......",
    ".......KhHhhK.......",
    "........KKKK........",
])
RM_MANTEL = L([
    "..KPPPPPPPPPPPPPqK..",
    "..KPPPPPPPPPPPPPqK..",
    "..KPPPPPPPPPPPPqqK..",
    "..KPPPPPPPPPPPPqqK..",
    "..KPPPPPPPPPPPqqqK..",
    "..KVPPPPPPPPPPqqqK..",
    "..KVPLLLLGgLLLqqqK..",
    "..KVPPPPPPPPPPqqqK..",
    "..KVPPPPPPPPPPqqqK..",
    "..KVPPPPPPPPPPqqqK..",
    "...KKKKKKKKKKKKKK...",
], 0, 10)
RM_VOETEN = [
    L(["......KLLKKLLK......",
       "......KKKKKKKK......"], 0, 20),
    L([".....KLLLK..........",
       ".....KKKKK.........."], 0, 20),
    L(["..........KLLLK.....",
       "..........KKKKK....."], 0, 20),
]
RM_ARM_L = kleur(ARM_L, T='P', t='q')
RM_ARM_R = kleur(ARM_R, T='P', t='q')
STAF = L([
    ".KKK.",
    "KEeeK",
    "KeWeK",
    "KeeqK",
    ".KKK",
    ".KwK",
    "..KwK",
    "..KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KwK",
    ".KKK",
], 15, 1)


# ================================================================ SAMENSTELLEN
def frame(lagen):
    im = Image.new('RGBA', (FW, FH), (0, 0, 0, 0))
    schaduw(im)
    for laag, dx, dy in lagen:
        blit(im, laag, dx, dy)
    omlijn(im)
    return im


def hoofdman(c, b, sw):
    return [(HM_CAPE, 0, b), (BENEN[c], 0, 0), (kleur(ROMP), 0, b), (HM_KRAAG, 0, b),
            (ARM_L, 0, b + sw), (ARM_R, 0, b - sw), (HM_HOOFD, 0, b)]


def speervechter(c, b, sw):
    R = lambda l: kleur(l, T='R', t='r')
    return [(BENEN[c], 0, 0), (R(ROMP), 0, b), (SV_HOOFD, 0, b), (SV_VLECHT, 0, b),
            (SPEER, 0, b + sw), (R(ARM_L), 0, b + sw), (R(ARM_R), 0, b - sw)]


def berserker(c, b, sw):
    return [(BENEN[c], 0, 0), (BS_ROMP, 0, b), (BS_VACHT, 0, b), (BS_HOOFD, 0, b),
            (BS_ARM_L, 0, b + sw), (BIJL, 0, b + sw),
            (BS_ARM_R, 0, b - sw), (spiegel(BIJL), 0, b - sw)]


def schildmuur(c, b, sw):
    return [(BENEN[c], 0, 0), (kleur(ROMP, T='h', t='h'), 0, b), (SM_HOOFD, 0, b),
            (kleur(ARM_L, T='h', t='h'), 0, b + sw), (BIJL, 0, b + sw),
            (SM_SCHILD, 0, b)]


def schildmaagd(c, b, sw):
    A = lambda l: kleur(l, T='A', t='a')
    return [(BENEN[c], 0, 0), (A(ROMP), 0, b), (SG_HOOFD, 0, b), (SG_VLECHT, 0, b),
            (A(ARM_L), 0, b + sw), (ZWAARD, 0, b + sw),
            (A(ARM_R), 0, b - sw), (SG_SCHILD, 0, b - sw)]


def runenmeester(c, b, sw):
    return [(RM_VOETEN[c], 0, 0), (RM_MANTEL, 0, b), (RM_HOOFD, 0, b),
            (RM_ARM_L, 0, b + sw), (STAF, 0, b - sw), (RM_ARM_R, 0, b - sw)]


CREW = [('hoofdman', hoofdman), ('speervechter', speervechter), ('berserker', berserker),
        ('schildmuur', schildmuur), ('schildmaagd', schildmaagd), ('runenmeester', runenmeester)]


def maak():
    """Geeft {naam: [stil, stap L, stap R]}."""
    uit = {}
    for naam, f in CREW:
        uit[naam] = [frame(f(c, [0, 1, 1][c], [0, -1, 1][c])) for c in range(3)]
    return uit


if __name__ == '__main__':
    map_ = sys.argv[1] if len(sys.argv) > 1 else 'assets/crew'
    os.makedirs(map_, exist_ok=True)
    frames = maak()
    sheet = Image.new('RGBA', (FW * 6, FH), (0, 0, 0, 0))
    lopen = Image.new('RGBA', (FW * 3, FH * 6), (0, 0, 0, 0))
    for i, (naam, _) in enumerate(CREW):
        frames[naam][0].save(os.path.join(map_, f'viking_{naam}.png'))
        sheet.paste(frames[naam][0], (i * FW, 0))
        for c in range(3):
            lopen.paste(frames[naam][c], (c * FW, i * FH))
    sheet.save(os.path.join(map_, 'crew_spritesheet.png'))
    lopen.save(os.path.join(map_, 'crew_lopen.png'))
    print('opgeslagen in', map_)
