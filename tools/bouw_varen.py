"""Bakt de zee-assets als base64 in testveld/varen.src.html en schrijft testveld/varen.html."""
import base64, os
R=os.path.join(os.path.dirname(__file__),'..')
b=lambda p: base64.b64encode(open(os.path.join(R,p),'rb').read()).decode()
s=open(os.path.join(R,'testveld/varen.src.html')).read()
for k,p in [('__SHIP__','assets/zee/schip_spritesheet.png'),('__ISLAND__','assets/zee/eiland.png'),('__ROCK__','assets/zee/rots.png'),
            ('__BARREL__','assets/zee/ton.png'),('__TREES__','assets/wereld/bomen_spritesheet.png'),('__LOGS__','assets/wereld/houtblokken_spritesheet.png')]:
    s=s.replace(k,b(p))
open(os.path.join(R,'testveld/varen.html'),'w').write(s)
print('testveld/varen.html geschreven')
