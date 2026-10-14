"""Zes scheepsontwerpen om uit te kiezen. Elk ontwerp is een functie die een schip tekent onder hoek a."""
import math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from pixel import S, render, hx
from PIL import Image, ImageDraw, ImageFont
F=60; YS=0.6
def frame(a):
    s=S(F,F); cx,cy=F/2,F/2+10
    d=(math.cos(a),math.sin(a)*YS); n=(-math.sin(a),math.cos(a)*YS)
    P=lambda u,v,h=0:(cx+u*d[0]+v*n[0], cy+u*d[1]+v*n[1]-h)
    return s,P,d,n
def hull(s,P,L,Wd,depth,side=1,deck=2,inner=3,pts=None):
    pts=pts or [(L,0),(L*.78,Wd*.72),(L*.33,Wd),(-L*.33,Wd),(-L*.78,Wd*.72),(-L,0),(-L*.78,-Wd*.72),(-L*.33,-Wd),(L*.33,-Wd),(L*.78,-Wd*.72)]
    s.poly(side,[(x,y+depth) for x,y in [P(u,v) for u,v in pts]])
    return pts
def deckup(s,P,pts,deck=2,inner=3,k=(.72,.6)):
    s.poly(deck,[P(u,v) for u,v in pts]); s.poly(inner,[P(u*k[0],v*k[1]) for u,v in pts])
def sail(s,P,d,n,mx,my,half,top,hgt,base,stripes=(),stripe_l=None,yard=8):
    a1=(mx-n[0]*half,my-n[1]*half-top); a2=(mx+n[0]*half,my+n[1]*half-top)
    q=lambda t0,t1:[(a1[0]+(a2[0]-a1[0])*t0,a1[1]+(a2[1]-a1[1])*t0),(a1[0]+(a2[0]-a1[0])*t1,a1[1]+(a2[1]-a1[1])*t1),
                    (a1[0]+(a2[0]-a1[0])*t1+d[0]*2,a1[1]+(a2[1]-a1[1])*t1+hgt),(a1[0]+(a2[0]-a1[0])*t0+d[0]*2,a1[1]+(a2[1]-a1[1])*t0+hgt)]
    s.poly(base,q(0,1))
    for t0,t1 in stripes: s.poly(stripe_l,q(t0,t1))
    s.line(yard,[a1,a2],1)
    return q
def head(s,P,d,u,l,rise=7,big=False):
    bx,by=P(u,0)
    s.line(l,[(bx,by),(bx+d[0]*2,by-rise*.55),(bx+d[0]*3.5,by-rise)],3 if big else 2)
    return bx+d[0]*3.5,by-rise

def drakar(a):   # 1. klassiek drakenschip
    s,P,d,n=frame(a); pal={1:'7c4a1c',2:'c88848',3:'a06830',4:'f8b800',5:'d82800',6:'fcfcfc',7:'d82800',8:'503000',9:'bcbcbc',10:'e45c10'}
    pts=hull(s,P,18,5.8,4)
    for i,u in enumerate([-11,-5.5,0,5.5,11]):
        for sd in(1,-1): x,y=P(u,5.8*sd); s.ell(4 if i%2 else 5,(x-1.5,y+.5,x+1.5,y+3.5))
    deckup(s,P,pts)
    for u in(-7,-2,3,8): s.line(1,[P(u,-3),P(u,3)],1)
    hx_,hy=head(s,P,d,18,1); s.px(4,(hx_,hy-1))
    sx,sy=P(-18,0); s.line(1,[(sx,sy),(sx-d[0]*2,sy-4),(sx-d[0],sy-6)],2)
    mx,my=P(0,0); s.line(8,[(mx,my),(mx,my-17)],1)
    sail(s,P,d,n,mx,my,11,16,11,6,((0,.2),(.4,.6),(.8,1)),7)
    return render(s,pal,outline='000000',shade=1,hl=True,flat=(8,))

def knarr(a):    # 2. dik vrachtschip met lading
    s,P,d,n=frame(a); pal={1:'8a5a2c',2:'e0b070',3:'c89048',4:'7c4a1c',5:'ac7c00',6:'fce0a8',7:'c8a060',8:'503000',9:'503000'}
    pts=hull(s,P,15,8,6)
    deckup(s,P,pts,k=(.8,.7))
    for u,v in((6,-2.5),(6,2.5),(9,0)):                         # tonnen voorin
        x,y=P(u,v); s.ell(5,(x-2,y-3,x+2,y+1))
    for u,v in((-6,-2.5),(-6,2.5),(-9,0)):                      # kisten achterin
        x,y=P(u,v); s.rect(4,(round(x)-2,round(y)-4,round(x)+2,round(y)))
    bx,by=P(15,0); s.line(1,[(bx,by),(bx+d[0],by-6),(bx-d[0]*.5,by-8)],2)
    sx,sy=P(-15,0); s.line(1,[(sx,sy),(sx-d[0],sy-6),(sx+d[0]*.5,sy-8)],2)
    mx,my=P(0,0); s.line(8,[(mx,my),(mx,my-18)],1)
    q=sail(s,P,d,n,mx,my,10,17,12,6,((.1,.3),),7)
    return render(s,pal,outline='000000',shade=1,hl=True,flat=(8,))

def snekkja(a,pal=None):  # 3. slank oorlogsschip met veel riemen
    s,P,d,n=frame(a); pal=pal or {1:'5a3414',2:'a06830',3:'7c4a1c',4:'0058f8',5:'fcfcfc',6:'0000bc',7:'fcfcfc',8:'503000',9:'e0b070'}
    for u in range(-15,17,4):                                   # riemen
        for sd in(1,-1): s.line(9,[P(u,4.4*sd),P(u-2,11*sd)],1)
    pts=hull(s,P,23,4.4,3)
    for i,u in enumerate(range(-15,17,3)):
        for sd in(1,-1): x,y=P(u,4.4*sd); s.ell(4 if i%2 else 5,(x-1,y,x+1,y+2.5))
    deckup(s,P,pts,k=(.8,.5))
    hx_,hy=head(s,P,d,23,1,rise=6)
    sx,sy=P(-23,0); s.line(1,[(sx,sy),(sx-d[0]*2,sy-5)],2)
    mx,my=P(2,0); s.line(8,[(mx,my),(mx,my-14)],1)
    sail(s,P,d,n,mx,my,7,13,8,6,((.4,.6),),7)
    return render(s,pal,outline='000000',shade=1,hl=True,flat=(8,9))

def roeiboot(a): # 4. klein startbootje, geen zeil
    s,P,d,n=frame(a); pal={1:'7c4a1c',2:'c88848',3:'a06830',8:'e0b070',9:'bcbcbc',10:'e45c10',11:'0058f8',12:'fcfcfc'}
    for sd in(1,-1): s.line(8,[P(0,3.5*sd),P(-2,10*sd)],1); x,y=P(-2,10*sd); s.px(8,(x,y),(x+1,y))
    pts=hull(s,P,9,4,3); deckup(s,P,pts,k=(.7,.55))
    bx,by=P(9,0); s.line(1,[(bx,by),(bx+d[0],by-3)],1)
    mx,my=P(0,0); mx,my=round(mx),round(my)                     # viking die roeit
    s.rect(11,(mx-2,my-3,mx+1,my)); s.rect(10,(mx-2,my-6,mx+1,my-4)); s.rect(9,(mx-2,my-9,mx+1,my-7)); s.px(12,(mx-3,my-9),(mx+2,my-9),(mx-4,my-10),(mx+3,my-10))
    s.rect(1,(round(P(-6,0)[0])-1,round(P(-6,0)[1])-2,round(P(-6,0)[0])+1,round(P(-6,0)[1])))
    return render(s,pal,outline='000000',shade=1,hl=True,flat=(8,9,10,11,12))

def raaf(a):     # 5. groot zwart ravenschip met gouden rand
    s,P,d,n=frame(a); pal={1:'2a1c18',2:'5a4038',3:'3e2c26',4:'f8b800',5:'1a1418',6:'202020',7:'fcfcfc',8:'503000',9:'d82800'}
    pts=hull(s,P,21,6.8,5)
    for i,u in enumerate(range(-14,16,4)):
        for sd in(1,-1): x,y=P(u,6.8*sd); s.ell(4 if i%2 else 5,(x-1.5,y+.5,x+1.5,y+3.5))
    deckup(s,P,pts)
    s.line(4,[P(u,v) for u,v in pts]+[P(*pts[0])],1)              # gouden reling
    hx_,hy=head(s,P,d,21,4,rise=11,big=True); s.px(9,(hx_,hy+1))
    sx,sy=P(-21,0); s.line(4,[(sx,sy),(sx-d[0]*2,sy-6),(sx-d[0]*.5,sy-9),(sx+d[0],sy-8)],2)
    mx,my=P(0,0); s.line(8,[(mx,my),(mx,my-22)],1)
    q=sail(s,P,d,n,mx,my,13,21,15,6)(0,1)
    c=[sum(p[0] for p in q)/4, sum(p[1] for p in q)/4]           # raven-embleem: witte cirkel met rode kern
    w=abs(q[1][0]-q[0][0])
    if w>5: s.ell(7,(c[0]-3,c[1]-3,c[0]+3,c[1]+3)); s.ell(9,(c[0]-1,c[1]-1,c[0]+1,c[1]+1))
    return render(s,pal,outline='000000',shade=1,hl=True,flat=(8,9))

def zeeslang(a): # 6. schip in de vorm van een zeeslang met vinnen
    s,P,d,n=frame(a); pal={1:'005800',2:'00a800',3:'008800',4:'b8f818',5:'e45c10',6:'f8b800',8:'503000',9:'d82800',10:'fcfcfc',11:'58d854'}
    pts=[(20,0),(15,3.5),(7,5.2),(-4,5.2),(-13,3.8),(-20,1),(-22,0),(-20,-1),(-13,-3.8),(-4,-5.2),(7,-5.2),(15,-3.5)]
    hull(s,P,20,5,4,pts=pts); deckup(s,P,pts,k=(.75,.55))
    for u in range(-14,16,4):                                    # schubben
        for sd in(1,-1): x,y=P(u,4.5*sd); s.px(4,(x,y+1))
    bx,by=P(20,0)                                                 # grote slangenkop
    s.line(1,[(bx,by),(bx+d[0]*2,by-6),(bx+d[0]*4,by-12)],3); hx_,hy=bx+d[0]*4,by-12
    s.ell(11,(hx_-3,hy-3,hx_+3,hy+2)); s.px(9,(hx_+d[0]*1.5-1,hy-1),(hx_+d[0]*1.5+1,hy-1)); s.px(10,(hx_+d[0]*3,hy+1))
    sx,sy=P(-22,0); s.line(1,[(sx,sy),(sx-d[0]*2,sy-3),(sx-d[0]*1,sy-6),(sx+d[0]*1,sy-7)],2)
    for u,h in((8,9),(0,13),(-8,9)):                              # vinnen als zeilen
        x0,y0=P(u-4,0); x1,y1=P(u+3,0); xa,ya=P(u-1,0)
        if abs(x1-x0)<3: x0-=1.5; x1+=1.5
        s.poly(5,[(x0,y0),(x1,y1),(xa,ya-h)]); s.line(6,[((x0+x1)/2,(y0+y1)/2),(xa,ya-h+2)],1)
    return render(s,pal,outline='000000',shade=1,hl=True,flat=(8,9,10))

DESIGNS=[('1 · Drakar','klassiek drakenschip',drakar),('2 · Knarr','dik vrachtschip met lading',knarr),('3 · Snekkja','slank, veel riemen',snekkja),
         ('4 · Roeiboot','klein startbootje',roeiboot),('5 · Ravenschip','groot, zwart en goud',raaf),('6 · Zeeslang','slangenkop en vinnen',zeeslang)]
if __name__=='__main__':
    angles=[0, math.pi/4, math.pi/2]
    S_=3; cw=F*3*S_+24; ch=F*S_+56
    sheet=Image.new('RGBA',(cw*2,ch*3),(10,18,48,255)); dr=ImageDraw.Draw(sheet)
    try: f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',18); f2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
    except: f=f2=ImageFont.load_default()
    for i,(name,sub,fn) in enumerate(DESIGNS):
        cx,cy=(i%2)*cw,(i//2)*ch
        sea=Image.new('RGBA',(F*3,F),(0,88,248,255)); P_=sea.load()
        for y in range(F):
            for x in range(F*3):
                if (x*7+y*13)%23==0 and y%6==0: P_[x,y]=(60,188,252,255)
        for j,a in enumerate(angles): sea.alpha_composite(fn(a),(j*F,0))
        sheet.alpha_composite(sea.resize((F*3*S_,F*S_),Image.NEAREST),(cx+12,cy+44))
        dr.text((cx+14,cy+10),name,fill=(248,184,0),font=f); dr.text((cx+14+dr.textlength(name,font=f)+10,cy+14),sub,fill=(200,206,230),font=f2)
    out='/tmp/claude-0/boten_keuze.png'; sheet.save(out); print(out)
