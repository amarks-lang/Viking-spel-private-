"""Genereert de zee-assets: vikingschip (16 richtingen x 3 zeilstanden), eiland, rots, ton."""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from pixel import S, render, hx
from PIL import Image
OUT=os.path.join(os.path.dirname(__file__),'..','assets','zee')
F=48; N=16; YS=0.6
pal={1:'7c4a1c',2:'c88848',3:'a06830',4:'f8b800',5:'d82800',6:'fcfcfc',7:'d82800',8:'503000',9:'bcbcbc',10:'e45c10',11:'fcbcb0',12:'0058f8'}
def ship(a,sail):
    s=S(F,F); cx,cy=F/2,F/2+8
    d=(math.cos(a),math.sin(a)*YS); n=(-math.sin(a),math.cos(a)*YS)
    P=lambda u,v,h=0:(cx+u*d[0]+v*n[0], cy+u*d[1]+v*n[1]-h)
    hull=[(18,0),(14,4),(6,5.8),(-6,5.8),(-14,4),(-18,0),(-14,-4),(-6,-5.8),(6,-5.8),(14,-4)]
    s.poly(1,[(x,y+4) for x,y in [P(u,v) for u,v in hull]])          # romp-zijkant (donker)
    for i,u in enumerate([-11,-5.5,0,5.5,11]):                          # schilden langs de reling
        for side in (1,-1):
            x,y=P(u,5.8*side); s.ell(4 if i%2 else 5,(x-1.5,y+0.5,x+1.5,y+3.5))
    s.poly(2,[P(u,v) for u,v in hull])                                # dek
    s.poly(3,[P(u*.72,v*.6) for u,v in hull])
    for u in (-7,-2,3,8): s.line(1,[P(u,-3),P(u,3)],1)   # roeibanken                         # binnenkant
    bx,by=P(18,0); sx,sy=P(-18,0)                                     # drakenkop en staart
    s.line(1,[(bx,by),(bx+d[0]*2,by-4),(bx+d[0]*3,by-7)],2); s.px(4,(bx+d[0]*3,by-8))
    s.line(1,[(sx,sy),(sx-d[0]*2,sy-4),(sx-d[0],sy-6)],2)
    hx_,hy=P(-12,0); hx_,hy=round(hx_),round(hy)                      # viking aan het roer
    s.rect(10,(hx_-2,hy-3,hx_+1,hy-1)); s.rect(9,(hx_-2,hy-6,hx_+1,hy-4)); s.px(6,(hx_-3,hy-6),(hx_+2,hy-6))
    mx,my=P(0,0)
    s.line(8,[(mx,my),(mx,my-17)],1)                                  # mast
    if sail>0:
        hgt=[0,6,11][sail]; top=16
        a1=(mx-n[0]*11,my-n[1]*11-top); a2=(mx+n[0]*11,my+n[1]*11-top)
        bulge=2 if sail==2 else 1
        q=lambda t0,t1:[(a1[0]+(a2[0]-a1[0])*t0,a1[1]+(a2[1]-a1[1])*t0),(a1[0]+(a2[0]-a1[0])*t1,a1[1]+(a2[1]-a1[1])*t1),
                        (a1[0]+(a2[0]-a1[0])*t1+d[0]*bulge,a1[1]+(a2[1]-a1[1])*t1+hgt),(a1[0]+(a2[0]-a1[0])*t0+d[0]*bulge,a1[1]+(a2[1]-a1[1])*t0+hgt)]
        s.poly(6,q(0,1))
        for t0,t1 in((0,.2),(.4,.6),(.8,1)): s.poly(7,q(t0,t1))
        s.line(8,[a1,a2],1)
    else:
        a1=(mx-n[0]*11,my-n[1]*11-16); a2=(mx+n[0]*11,my+n[1]*11-16)
        s.line(8,[a1,a2],1); s.line(6,[(a1[0],a1[1]+1),(a2[0],a2[1]+1)],1)
    return render(s,pal,outline='000000',shade=1,hl=True,flat=(8,9,10,11))
sheet=Image.new('RGBA',(F*N,F*3),(0,0,0,0))
for sail in range(3):
    for i in range(N):
        sheet.alpha_composite(ship(i*2*math.pi/N,sail),(i*F,sail*F))
sheet.save(os.path.join(OUT,'schip_spritesheet.png'))
# eiland 72x52 (zonder bomen; bomen komen uit de bomen-spritesheet)
s=S(72,52); s.ell(1,(2,10,70,50)); s.ell(2,(8,8,64,42))
isl=render(s,{1:'fce0a8',2:'58d854'},outline='000000',shade=1,hl=True); P=isl.load()
import random; random.seed(5)
for _ in range(140):
    x,y=random.randint(8,64),random.randint(8,42)
    if P[x,y][:3]==(88,216,84): P[x,y]=random.choice([(76,200,76,255),(76,200,76,255),(0,168,0,255),(184,248,24,255)])
for _ in range(40):
    x,y=random.randint(4,68),random.randint(30,49)
    if P[x,y][:3]==(252,224,168): P[x,y]=(200,152,56,255)
isl.save(os.path.join(OUT,'eiland.png'))
# rots 18x14
s=S(18,14); s.poly(1,[(2,13),(1,8),(5,2),(10,1),(15,4),(17,12)]); s.poly(2,[(5,5),(9,2),(12,4),(9,8)])
render(s,{1:'7c7c7c',2:'bcbcbc'},outline='000000',shade=1,hl=True).save(os.path.join(OUT,'rots.png'))
# drijvende ton 10x10
s=S(10,10); s.ell(1,(1,1,8,8)); s.line(2,[(1,3),(8,3)]); s.line(2,[(1,6),(8,6)])
render(s,{1:'ac7c00',2:'503000'},outline='000000',shade=1,hl=True).save(os.path.join(OUT,'ton.png'))
print('ok')
