"""Bouwt testveld/dorp.html uit dorp.src.html (opmaak) + dorp.script.js (spel) en bakt de assets erin als base64."""
import base64, os
R=os.path.join(os.path.dirname(__file__),'..')
b=lambda p: base64.b64encode(open(os.path.join(R,p),'rb').read()).decode()
html=open(os.path.join(R,'testveld/dorp.src.html')).read()
js=open(os.path.join(R,'testveld/dorp.script.js')).read()
for k,p in [('__SPELER__','assets/speler/speler_spritesheet.png'),('__BOMEN__','assets/wereld/bomen_spritesheet.png'),
            ('__BLOKKEN__','assets/wereld/houtblokken_spritesheet.png'),('__CREW__','assets/crew/crew_lopen.png'),
            ('__LANGHUIS__','assets/dorp/langhuis.png'),('__HUT__','assets/dorp/hut.png'),('__SMIDSE__','assets/dorp/smidse.png'),
            ('__OPSLAG__','assets/dorp/opslag.png'),('__KRAAM__','assets/dorp/kraam.png')]:
    js=js.replace(k,b(p))
open(os.path.join(R,'testveld/dorp.html'),'w').write(html.replace('__SCRIPT__','<script>\n'+js+'\n</script>\n'))
print('testveld/dorp.html geschreven')
