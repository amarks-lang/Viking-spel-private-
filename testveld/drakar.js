// De drakar met crew aan boord. Gedeeld door het testveld varen en de eilandwereld; tools/drakar.py maakt de sprites.
// Volgorde: romp -> crew achter de mast -> mast en zeil -> crew voor de mast.
const DRAKAR_CREW=['hoofdman','speervechter','berserker','schildmuur','schildmaagd','runenmeester'];   // rijen in crew_aanboord.png
const DRAKAR_PLEKKEN=[[-2,-2.5],[-2,2.5],[3,-2.5],[3,2.5],[-7,-2.5],[-7,2.5],[8,-2],[8,2]];      // (u langs het schip, v dwars)
// im={romp,zeil,mini}; (x,y) = midden van de romp; i = richting 0..15; zeil 0..2, of -1 voor een afgebroken mast;
// schade 0 heel, 1 beschadigd, 2 kapot; crew = lijst namen; roei = 0 of 1 (de roeiers duiken 1 px bij een haal)
function tekenDrakar(ctx,im,x,y,i,zeil,schade,crew,roei){
 const x0=Math.round(x-24),y0=Math.round(y-32);
 ctx.drawImage(im.romp,i*48,schade*48,48,48,x0,y0,48,48);
 const a=i*Math.PI/8,s=Math.sin(a),d0=Math.cos(a),d1=s*0.6,n0=-s,n1=d0*0.6,rug=s>0.3?1:0;   // vaart hij naar beneden, dan zie je hun rug
 const fig=crew.slice(0,DRAKAR_PLEKKEN.length).map((c,k)=>{const[u,v]=DRAKAR_PLEKKEN[k];
  return{r:Math.max(0,DRAKAR_CREW.indexOf(c)),u,x:x0+24+u*d0+v*n0,y:y0+32+u*d1+v*n1};}).sort((p,q)=>p.y-q.y);
 const zet=p=>ctx.drawImage(im.mini,rug*7,p.r*8,7,8,Math.round(p.x)-3,Math.round(p.y)-7+(roei||0),7,8);
 fig.filter(p=>p.u*s<0).forEach(zet);
 ctx.drawImage(im.zeil,i*48,(zeil<0?9:schade*3+zeil)*48,48,48,x0,y0,48,48);
 fig.filter(p=>p.u*s>=0).forEach(zet);}
const drakarSchade=romp=>romp>60?0:romp>30?1:2;
