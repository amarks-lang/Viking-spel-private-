"""Bouwt testveld/varen.html uit varen.src.html (opmaak) + kaart.js, drakar.js, zee.js en varen.script.js (spel) en bakt de assets erin als base64."""
import base64, os
R=os.path.join(os.path.dirname(__file__),'..')
b=lambda p: base64.b64encode(open(os.path.join(R,p),'rb').read()).decode()
html=open(os.path.join(R,'testveld/varen.src.html')).read()
js=open(os.path.join(R,'testveld/kaart.js')).read()+'\n'+open(os.path.join(R,'testveld/drakar.js')).read()+'\n'+open(os.path.join(R,'testveld/zee.js')).read()+'\n'+open(os.path.join(R,'testveld/varen.script.js')).read()
for k,p in [('__ROMP__','assets/zee/drakar_romp.png'),('__ZEIL__','assets/zee/drakar_zeil.png'),('__MINI__','assets/zee/crew_aanboord.png'),('__ROW__','assets/zee/roeiboot_spritesheet.png'),('__ENEMY__','assets/zee/vijand_spritesheet.png'),
            ('__ISLAND__','assets/zee/eiland.png'),('__ROCK__','assets/zee/rots.png'),('__BARREL__','assets/zee/ton.png'),
            ('__TREES__','assets/wereld/bomen_spritesheet.png'),('__LOGS__','assets/wereld/houtblokken_spritesheet.png')]:
    js=js.replace(k,b(p))
open(os.path.join(R,'testveld/varen.html'),'w').write(html.replace('__SCRIPT__','<script>\n'+js+'\n</script>\n'))
print('testveld/varen.html geschreven')
