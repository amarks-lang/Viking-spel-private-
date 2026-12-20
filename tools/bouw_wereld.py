"""Bouwt testveld/wereld.html uit wereld.src.html (opmaak) + kaart.js, drakar.js, zee.js, wereld.script.js en avontuur.js (spel) en bakt de assets erin als base64."""
import base64, os
R=os.path.join(os.path.dirname(__file__),'..')
b=lambda p: base64.b64encode(open(os.path.join(R,p),'rb').read()).decode()
html=open(os.path.join(R,'testveld/wereld.src.html')).read()
js='\n'.join(open(os.path.join(R,'testveld',f)).read() for f in ('kaart.js','drakar.js','zee.js','wereld.script.js','avontuur.js'))
js=js.replace('__PLEK__',open(os.path.join(R,'assets/bos/plekken.json')).read().strip())
for k,p in [('__SPELER__','assets/speler/speler_spritesheet.png'),('__VECHTEN__','assets/speler/speler_vechten.png'),('__BOMEN__','assets/wereld/bomen_spritesheet.png'),
            ('__BLOKKEN__','assets/wereld/houtblokken_spritesheet.png'),('__CREW__','assets/crew/crew_lopen.png'),
            ('__LANGHUIS__','assets/dorp/langhuis.png'),('__HUT__','assets/dorp/hut.png'),('__SMIDSE__','assets/dorp/smidse.png'),
            ('__OPSLAG__','assets/dorp/opslag.png'),('__KRAAM__','assets/dorp/kraam.png'),
            ('__STENEN__','assets/wereld/stenen_spritesheet.png'),('__STEENBLOK__','assets/wereld/steenblokken_spritesheet.png'),
            ('__WOLF__','assets/bos/wolf_spritesheet.png'),('__ROMP__','assets/zee/drakar_romp.png'),('__ZEIL__','assets/zee/drakar_zeil.png'),('__MINI__','assets/zee/crew_aanboord.png'),
            ('__AANBOUW__','assets/zee/drakar_aanbouw.png'),('__VIJANDEN__','assets/bos/vijanden_spritesheet.png'),
            ('__PLEKKEN__','assets/bos/plekken.png'),('__BUIT__','assets/bos/buit.png'),
            ('__ROW__','assets/zee/roeiboot_spritesheet.png'),('__ENEMY__','assets/zee/vijand_spritesheet.png'),('__ISLAND__','assets/zee/eiland.png'),
            ('__ROCK__','assets/zee/rots.png'),('__BARREL__','assets/zee/ton.png')]:
    js=js.replace(k,b(p))
open(os.path.join(R,'testveld/wereld.html'),'w').write(html.replace('__SCRIPT__','<script>\n'+js+'\n</script>\n'))
print('testveld/wereld.html geschreven')
