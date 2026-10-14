"""Kleine helper om NES-achtige sprites te tekenen: vormen per label, daarna kleur, schaduw en omlijning."""
from PIL import Image, ImageDraw
def hx(h): return tuple(int(h[i:i+2],16) for i in (0,2,4))+(255,)
def dk(c,f=.65): return tuple(int(v*f) for v in c[:3])+(255,)
def lt(c,f=.35): return tuple(int(v+(255-v)*f) for v in c[:3])+(255,)
class S:
    def __init__(s,w,h): s.w,s.h=w,h; s.m=Image.new('L',(w,h),0); s.d=ImageDraw.Draw(s.m)
    def poly(s,l,p,o=None): s.d.polygon([(round(x),round(y)) for x,y in p],fill=l,outline=o)
    def ell(s,l,b,o=None): s.d.ellipse([round(v) for v in b],fill=l,outline=o)
    def rect(s,l,b,o=None): s.d.rectangle(b,fill=l,outline=o)
    def line(s,l,p,w=1): s.d.line([(round(x),round(y)) for x,y in p],fill=l,width=w)
    def px(s,l,*pts):
        for x,y in pts:
            if 0<=x<s.w and 0<=y<s.h: s.m.putpixel((round(x),round(y)),l)
def render(s,pal,outline=None,shade=0,hl=False,flat=()):
    W,H=s.w,s.h; L=s.m.load(); im=Image.new('RGBA',(W,H),(0,0,0,0)); P=im.load()
    g=lambda x,y: L[x,y] if 0<=x<W and 0<=y<H else 0
    for y in range(H):
        for x in range(W):
            l=L[x,y]
            if not l: continue
            c=hx(pal[l])
            if shade and l not in flat:
                if g(x+1,y)!=l or g(x,y+1)!=l: c=dk(c)
                elif hl and (g(x-1,y)!=l or g(x,y-1)!=l): c=lt(c,.25)
            P[x,y]=c
    if outline:
        out=im.copy(); O=out.load()
        for y in range(H):
            for x in range(W):
                if L[x,y]: continue
                if any(g(x+dx,y+dy) for dx,dy in((1,0),(-1,0),(0,1),(0,-1))): O[x,y]=hx(outline)
        im=out
    return im
