"""Speler-spritesheet (v2): met de hand gepixelde lagen (benen, romp, armen, hoofd, bijl)
die per frame worden samengesteld. Elk frame 20x24, voeten op rij 21, schaduw in het plaatje.
Gebruik: python3 tools/speler.py [uitvoer.png]"""
import sys
from PIL import Image

PAL = {
    'K': (0, 0, 0), 'H': (188, 188, 188), 'h': (124, 124, 124), 'W': (252, 252, 252),
    'G': (248, 184, 0), 'g': (172, 124, 0), 'S': (252, 188, 176), 's': (224, 144, 112),
    'B': (228, 92, 16), 'b': (168, 16, 0), 'T': (0, 88, 248), 't': (0, 0, 188),
    'L': (80, 48, 0), 'N': (252, 224, 168), 'n': (228, 164, 76), 'w': (172, 124, 0),
    'p': (136, 20, 0), 'O': (252, 152, 56), 'e': (60, 188, 252),
}
FW, FH = 20, 24


def L(rows, x=0, y=0):
    """Laag: lijst strings, met oorsprong (x, y)."""
    return (rows, x, y)


def blit(img, layer, dx=0, dy=0, flip=False):
    rows, x0, y0 = layer
    P = img.load()
    for j, r in enumerate(rows):
        if flip:   # spiegelen, maar het licht blijft van linksboven komen: glans <-> schaduw op staal
            r = r[::-1].translate(str.maketrans('Wh', 'hW'))
        for i, c in enumerate(r):
            if c in '. ':
                continue
            X = (FW - 1 - (x0 + len(rows[j]) - 1 - i) if flip else x0 + i) + dx
            Y = y0 + j + dy
            if 0 <= X < FW and 0 <= Y < FH:
                P[X, Y] = PAL[c] + (255,)


def schaduw(img, w=7):
    P = img.load()
    for y in range(20, 24):
        for x in range(FW):
            if ((x + .5 - 10) / w) ** 2 + ((y + .5 - 21.5) / 2.0) ** 2 <= 1:
                P[x, y] = (0, 0, 0, 90)


def omlijn(img):
    """Sluit het silhouet: elke lege pixel naast een gekleurde wordt zwart."""
    P = img.load()
    vast = lambda x, y: 0 <= x < FW and 0 <= y < FH and P[x, y][3] == 255 and P[x, y][:3] != (0, 0, 0)
    todo = []
    for y in range(FH):
        for x in range(FW):
            if P[x, y][3] == 255:
                continue
            if any(vast(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                todo.append((x, y))
    for x, y in todo:
        P[x, y] = (0, 0, 0, 255)


# ---------------------------------------------------------------- VOORKANT
HOOFD_V = L([
    "..K..............K..",
    ".KNK....KKKK....KNK.",
    ".KNK..KKWWHHKK..KnK.",
    ".KNNKKWWHHHHHhKKnnK.",
    "..KNKWHHHHHHHHhKnK..",
    "...KHHHHHHHHHHhhK...",
    "..KGGGgGGGGGGgGGgK..",
    "...KSSKSSSSSSKSsK...",
    "...KSSKSSssSSKSsK...",
    "...KBOOBBBBBBBBbK...",
    "..KBOBBBBbbBBBBBbK..",
    "..KOBBOBBBBBOBBbbK..",
    "...KOBBOBBBOBBbbK...",
    "....KBBBOBBBBbbK....",
    ".....KbBBBOBbbK.....",
    "......KKbbbbKK......",
    "........KKKK........",
])
ROMP_V = L([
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
ROMP_A = L([r if i != 6 else "..KLLLLLLLLLLLLLLK.." for i, r in enumerate(ROMP_V[0])], 0, 10)
BENEN_V = [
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
ARM_L = L(["KKK.", "KTTK", "KTtK", "KTtK", "KSsK", "KSsK", ".KK."], 0, 10)   # kijkerslinks
ARM_R = L([".KKK", "KTtK", "KttK", "KttK", "KSsK", "KssK", ".KK."], 16, 10)  # kijkersrechts
BIJL_V = L([             # bijl hangend in de hand, kop naar buiten
    "..K.",
    ".KwK",
    ".KwK",
    "KWKwK",
    "KHHwK",
    "KhHLK",
    ".KKK.",
], 0, 14)

# ---------------------------------------------------------------- ACHTERKANT
HOOFD_A = L(HOOFD_V[0][:7] + [
    "...KOOBBOOBBBOBbK...",
    "...KBOBBBOBBBBbbK...",
    "...KBBOBBBOBBBbbK...",
    "....KbBBOBBBBbbK....",
    "..KOKKbbbbbbbKKbK...",
    "..KK..KKKKKKK..KK...",
])
BIJL_A = L([
    ".K..",
    "KwK.",
    "KwK.",
    "KwKWK",
    "KwHHK",
    "KLHhK",
    ".KKK.",
], 15, 14)

# ---------------------------------------------------------------- ZIJKANT (naar rechts)
HELM_Z = L([
    "....................",
    ".......KKKKK........",
    ".....KKWWHHHKK......",
    "....KWWHHHHHHhK.....",
    "...KWHHHHHHHHHhK....",
    "...KHHHHHHHHHhhK....",
    "..KGGGGGGGGGGGGgK...",
    "...KOBBBSSSSKSSK....",
    "...KBOBsSSSSKSSSK...",
    "...KbBOsBBBOOBBBK...",
    "....KbBBBOOBBBBbK...",
    ".....KbBBBBBOBBBK...",
    "......KbBBBOBBBbK...",
    ".......KbBBBOBbbK...",
    "........KbBBBbbK....",
    ".........KbbbbK.....",
    "..........KKKK......",
])
HOORN_Z = L([
    "KK...",
    "KNK..",
    "KNNK.",
    ".KnnK",
], 6, 0)
ROMP_Z = L([
    "....KTTTTTTTTK......",
    "...KTTTTTTTTTtK.....",
    "...KTTTTTTTTTtK.....",
    "...KTTTTTTTTTtK.....",
    "...KTTTTTTTTttK.....",
    "...KTTTTTTTTttK.....",
    "...KLLLLLLLLLLK.....",
    "...KTTTTTTTTttK.....",
    "...KKKKKKKKKKKK.....",
], 0, 10)
BENEN_Z = [
    L(["......KppppK........",
       "......KLLLLLK.......",
       "......KKKKKKK......."], 0, 19),
    L(["....KLLK..KppK......",
       "....KKKK.KLLLLK.....",
       "..........KKKKK....."], 0, 19),
    L(["....KppK..KLLLK.....",
       "...KLLLK..KKKKK.....",
       "...KKKKK............"], 0, 19),
]
ARM_Z = L(["KKKK", "KTTK", "KTtK", "KTtK", "KSsK", "KSSK", ".KK."], 5, 10)
BIJL_Z = L([              # bijl hangend in de hand, kop naar voren
    "KwK...",
    "KwKKK.",
    "KwWHHK",
    "KwHhhK",
    ".KKKK.",
], 6, 15)
ARM_Z_VER = L(["KKKK", "KttK", "KttK", "KttK", "KssK", "KssK", ".KK."], 6, 10)  # verre arm (donker)

# ---------------------------------------------------------------- HAKKEN
ARM_HAK0 = L([           # arm omhoog naar achteren
    ".KK.",
    "KSSK",
    "KSsK",
    "KTtK",
    "KTtK",
    "KTTK",
    ".KKK",
], 5, 4)
BIJL_HAK0 = L([
    "KKKK..",
    "KWHhK.",
    "KHHhKK",
    ".KhKwK",
    "...KwK",
    "....KK",
], 1, 0)
ARM_HAK1 = L([           # arm gestrekt naar voren
    "KKKKKKK.",
    "KTTTTSSK",
    "KTttTSsK",
    ".KKKKKK.",
], 8, 11)
BIJL_HAK1 = L([
    "....KK",
    "...KWHK",
    "KKKKHHK",
    "wwwwHhK",
    "KKKKHhK",
    "...KhK.",
    "....K..",
], 13, 10)


# ---------------------------------------------------------------- SCHUIN (3/4-aanzicht)
# Het hele figuur is gedraaid, niet alleen verschoven: de helm blijft boven het lijf,
# het gezicht, de baard en de gesp schuiven binnen het lijf mee, de verre hoorn is korter
# en de voeten staan schuin achter elkaar.
HOOFD_DR = L([            # rechts-onder: zelfde ronde omtrek als de voorkant, gezicht en baard naar rechts gedraaid
    "..K.................",
    ".KNK....KKKK........",
    ".KNK..KKWWHHKK..K...",
    ".KNNKKWWHHHHHhKKnK..",
    "..KNKWHHHHHHHHhKnK..",
    "...KHHHHHHHHHHhhK...",
    "..KGGgGGGGGgGGGggK..",
    "...KBsSSSKSSSSKsK...",
    "...KBsSSSKSSssKsK...",
    "...KBBBBOOBBBBBbK...",
    "...KBOBBBBBBbbBBbK..",
    "...KOBBOBBBBOBBbbK..",
    "....KOBBOBBBOBBbbK..",
    ".....KBBOBBBBBbbK...",
    ".......KbBBOBbbK....",
    "........KKbbbKK.....",
    "..........KKK.......",
])
HOOFD_UR = L([            # rechts-boven: achterhoofd met oor, wang en een plukje baard rechts, zelfde omtrek als achterkant
    ".................K..",
    "........KKKK....KNK.",
    "...K..KKWWHHKK..KnK.",
    "..KNKKWWHHHHHhKKnnK.",
    "..KNKWHHHHHHHHhKnK..",
    "...KHHHHHHHHHHhhK...",
    "..KGGGGgGGGGGgGGgK..",
    "...KOOBBOOBBBBsSK...",
    "...KBOBBBOBBBbsSK...",
    "...KBBOBBBOBBbBBK...",
    "....KbBBOBBBbBBK....",
    "....KKbbbbbbbKBbK...",
    "......KKKKKKKKKK....",
])
ROMP_D = L([
    "...KTTTTTTTTTTttK...",
    "...KTTTTTTTTTTttK...",
    "...KTTTTTTTTTTttK...",
    "...KTTTTTTTTTTttK...",
    "...KTTTTTTTTTTttK...",
    "...KTTTTTTTTTtttK...",
    "...KLLLLLLLLLGgLK...",
    "...KTTTTTTTTTTttK...",
    "...KKKKKKKKKKKKKK...",
], 0, 10)
ROMP_U = L([r if i != 6 else "...KLLLLLLLLLLLLK..." for i, r in enumerate(ROMP_D[0])], 0, 10)
BENEN_D = [               # voeten schuin achter elkaar, tenen naar rechts
    L([".....KppK..KLLLK....",
       ".....KLLLLKKKKKK....",
       ".....KKKKKK........."], 0, 19),
    L(["....KLLLLK.KppK.....",
       "....KKKKKKKLLLLK....",
       "..........KKKKKK...."], 0, 19),
    L(["......KppKKLLLK.....",
       "......KLLLLKKKK.....",
       "......KKKKKK........"], 0, 19),
]

def frame(lagen):
    im = Image.new('RGBA', (FW, FH), (0, 0, 0, 0))
    schaduw(im)
    for laag, dx, dy, *f in lagen:
        blit(im, laag, dx, dy, bool(f and f[0]))
    omlijn(im)
    return im


def maak():
    sheet = Image.new('RGBA', (FW * 3, FH * 9), (0, 0, 0, 0))
    zet = lambda im, c, r: sheet.paste(im, (c * FW, r * FH))
    bob = [0, 1, 1]
    # rij 0: voorkant
    for c in range(3):
        b = bob[c]
        sw = [0, -1, 1][c]
        zet(frame([(BENEN_V[c], 0, 0), (ROMP_V, 0, b), (HOOFD_V, 0, b),
                   (ARM_L, 0, b + sw), (BIJL_V, 0, b + sw), (ARM_R, 0, b - sw)]), c, 0)
    # rij 1: achterkant (bijl nu aan kijkersrechts)
    for c in range(3):
        b = bob[c]
        sw = [0, -1, 1][c]
        zet(frame([(BENEN_V[c], 0, 0), (ROMP_A, 0, b), (HOOFD_A, 0, b),
                   (ARM_L, 0, b + sw), (ARM_R, 0, b - sw), (BIJL_A, 0, b - sw)]), c, 1)
    # rij 2: naar rechts
    for c in range(3):
        b = bob[c]
        sw = [0, -1, 1][c]
        zet(frame([(BENEN_Z[c], 0, 0), (ROMP_Z, 0, b), (HELM_Z, 0, b), (HOORN_Z, 0, b),
                   (ARM_Z, sw, b), (BIJL_Z, sw, b)]), c, 2)
    # rij 3: hakken naar rechts
    zet(frame([(BENEN_Z[0], 0, 0), (BIJL_HAK0, 0, 0), (ARM_HAK0, 0, 0), (ROMP_Z, 0, 0),
               (HELM_Z, 0, 0), (HOORN_Z, 0, 0)]), 0, 3)
    zet(frame([(BENEN_Z[1], 0, 0), (ROMP_Z, 1, 1), (HELM_Z, 1, 1), (HOORN_Z, 1, 1),
               (ARM_HAK1, 1, 1), (BIJL_HAK1, 1, 1)]), 1, 3)
    # rij 4: naar links (bijl in de verre rechterhand, achter het lijf)
    for c in range(3):
        b = bob[c]
        sw = [0, -1, 1][c]
        zet(frame([(BIJL_Z, -sw, b, True), (ARM_Z_VER, -sw, b, True), (BENEN_Z[c], 0, 0, True),
                   (ROMP_Z, 0, b, True), (HELM_Z, 0, b, True), (HOORN_Z, 0, b, True),
                   (ARM_Z, sw, b, True)]), c, 4)
    # rij 5-8: schuin. De bijl blijft in de rechterhand: dichtbij bij rechts-onder en
    # rechts-boven, achter het lijf bij links-onder en links-boven.
    for c in range(3):
        b = bob[c]
        sw = [0, -1, 1][c]
        # rechts-onder: verre (linker)arm achter het lijf, bijlarm vooraan links
        zet(frame([(ARM_R, -1, b - sw), (BENEN_D[c], 0, 0), (ROMP_D, 0, b), (HOOFD_DR, 0, b),
                   (ARM_L, 1, b + sw), (BIJL_V, 1, b + sw)]), c, 5)
        # links-onder: spiegelbeeld, maar de bijlarm zit nu achter het lijf
        zet(frame([(BIJL_V, 1, b + sw), (ARM_L, 1, b + sw), (BENEN_D[c], 0, 0, True),
                   (ROMP_D, 0, b, True), (HOOFD_DR, 0, b, True), (ARM_R, -1, b - sw)]), c, 6)
        # rechts-boven: bijlarm vooraan rechts, verre arm links achter het lijf
        zet(frame([(ARM_L, 1, b + sw), (BENEN_D[c], 0, 0, True), (ROMP_U, 0, b), (HOOFD_UR, 0, b),
                   (ARM_R, -1, b - sw), (BIJL_A, -1, b - sw)]), c, 7)
        # links-boven: spiegelbeeld, bijlarm rechts achter het lijf
        zet(frame([(BIJL_A, -1, b - sw), (ARM_R, -1, b - sw), (BENEN_D[c], 0, 0),
                   (ROMP_U, 0, b, True), (HOOFD_UR, 0, b, True), (ARM_L, 1, b + sw)]), c, 8)
    return sheet


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'assets/speler/speler_spritesheet.png'
    maak().save(out)
    print('opgeslagen:', out)
