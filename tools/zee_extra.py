"""Extra zee-sprites: roeiboot (16 richtingen) en vijandelijke snekkja (16 richtingen). Frame 60x60, midden romp op (30,40)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from boten import roeiboot, snekkja, F
from PIL import Image
OUT=os.path.join(os.path.dirname(__file__),'..','assets','zee')
VIJAND={1:'2a1c18',2:'5a4038',3:'3e2c26',4:'d82800',5:'1a1418',6:'d82800',7:'1a1418',8:'503000',9:'a06830'}
for name,fn in [('roeiboot_spritesheet.png',roeiboot),('vijand_spritesheet.png',lambda a: snekkja(a,VIJAND))]:
    sh=Image.new('RGBA',(F*16,F),(0,0,0,0))
    for i in range(16): sh.alpha_composite(fn(i*2*math.pi/16),(i*F,0))
    sh.save(os.path.join(OUT,name))
print('ok')
