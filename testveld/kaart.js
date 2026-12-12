// --- kaart met fog of war (gedeeld door de testvelden; de bouwscripts plakken dit voor het spel)
// maakKaart({ww,wh,w,h,tekenGrond}) geeft een kaart terug:
//   ontdek(x,y,r)        maakt een cirkel rond (x,y) zichtbaar (wereld-px)
//   open / wissel()      kaart open of dicht (M)
//   teken(ctx,o)         tekent de grote kaart over het hele beeld; o = {x,y,dx,dy,extra(g,s,ox,oy)}
//   mist(ctx,x,y,w,h)    legt de mist over een minikaart
//   gezien(x,y)          is dit wereldpunt al ontdekt?
// tekenGrond(g,s) tekent de ondergrond één keer op schaal s (kaart-px per wereld-px).
function maakKaart(o){
 const s=Math.min((o.w-20)/o.ww,(o.h-30)/o.wh),mw=Math.round(o.ww*s),mh=Math.round(o.wh*s);
 const mk=()=>{const c=document.createElement('canvas');c.width=mw;c.height=mh;return c;};
 const grond=mk(),mistC=mk(),mg=mistC.getContext('2d'),seen=new Uint8Array(mw*mh);
 const im=mg.createImageData(mw,mh),d=im.data;
 const miniC=mk(),ng=miniC.getContext('2d'),im2=ng.createImageData(mw,mh),d2=im2.data;  // effen mist voor de minikaart
 for(let i=0;i<d2.length;i+=4){d2[i]=0x14;d2[i+1]=0x1c;d2[i+2]=0x44;d2[i+3]=255;}
 // perkament: licht met vlekjes, en een ruitjespatroon zoals op een oude zeekaart
 const PERK=[0xfc,0xd8,0xa8],VLEK=[0xf8,0xb8,0x58],LIJN=[0xe0,0x90,0x70];
 for(let y=0;y<mh;y++)for(let x=0;x<mw;x++){const i=(y*mw+x)*4;
  const h=((x*73856093)^(y*19349663))>>>0;let c=PERK;
  if(x%16===0||y%16===0)c=(x+y)%2?PERK:LIJN;else if(h%23===0)c=VLEK;
  d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255;}
 let vuil=true,klaar=false,aantal=0;
 function ontdek(x,y,r){
  const x0=Math.max(0,Math.floor((x-r)*s)-2),x1=Math.min(mw-1,Math.ceil((x+r)*s)+2);
  const y0=Math.max(0,Math.floor((y-r)*s)-2),y1=Math.min(mh-1,Math.ceil((y+r)*s)+2);
  for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){const j=py*mw+px;if(seen[j]===2)continue;
   const dd=Math.hypot((px+.5)/s-x,(py+.5)/s-y);let v=0;
   if(dd<r)v=2;else if(dd<r+2.5/s&&((px+py)&1)===0)v=1;   // gerafelde rand: NES-dither
   if(v>seen[j]){if(v===2)aantal++;
    seen[j]=v;d[j*4+3]=v===2?0:255;d2[j*4+3]=v===2?0:150;if(v===1){d[j*4]=0xac;d[j*4+1]=0x7c;d[j*4+2]=0x00;}vuil=true;}}}
 function bijwerken(){if(!klaar){o.tekenGrond(grond.getContext('2d'),s);klaar=true;}if(vuil){mg.putImageData(im,0,0);ng.putImageData(im2,0,0);vuil=false;}}
 function gezien(x,y){const px=Math.floor(x*s),py=Math.floor(y*s);return px>=0&&py>=0&&px<mw&&py<mh&&seen[py*mw+px]===2;}
 function teken(ctx,p){bijwerken();const W=ctx.canvas.width,H=ctx.canvas.height,ox=Math.round((W-mw)/2),oy=Math.round((H-mh)/2)+5;
  ctx.fillStyle='rgba(0,0,0,.75)';ctx.fillRect(0,0,W,H);
  // lijst: zwart, leer, goud
  ctx.fillStyle='#000';ctx.fillRect(ox-5,oy-5,mw+10,mh+10);ctx.fillStyle='#503000';ctx.fillRect(ox-4,oy-4,mw+8,mh+8);
  ctx.fillStyle='#ac7c00';ctx.fillRect(ox-2,oy-2,mw+4,mh+4);ctx.fillStyle='#000';ctx.fillRect(ox-1,oy-1,mw+2,mh+2);
  for(const[cx,cy]of[[ox-5,oy-5],[ox+mw+1,oy-5],[ox-5,oy+mh+1],[ox+mw+1,oy+mh+1]]){ctx.fillStyle='#000';ctx.fillRect(cx,cy,4,4);ctx.fillStyle='#f8b800';ctx.fillRect(cx+1,cy+1,2,2);}
  ctx.drawImage(grond,ox,oy);
  if(p.extra){ctx.save();ctx.beginPath();ctx.rect(ox,oy,mw,mh);ctx.clip();p.extra(ctx,s,ox,oy);ctx.restore();}
  ctx.drawImage(mistC,ox,oy);
  // speler: knipperende pijl in de vaar- of looprichting
  {const x=ox+p.x*s,y=oy+p.y*s,l=Math.hypot(p.dx||0,p.dy||1)||1,ux=(p.dx||0)/l,uy=(p.dy==null?1:p.dy)/l;
   const tri=(k,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x+ux*(4+k),y+uy*(4+k));ctx.lineTo(x-ux*(3+k)-uy*(3+k),y-uy*(3+k)+ux*(3+k));ctx.lineTo(x-ux*(3+k)+uy*(3+k),y-uy*(3+k)-ux*(3+k));ctx.closePath();ctx.fill();};
   tri(1.5,'#000');tri(0,Math.floor(performance.now()/250)%2?'#d82800':'#fcfcfc');}
  // windroos rechtsboven
  const rx=ox+mw-10,ry=oy+11;ctx.fillStyle='#000';ctx.fillRect(rx-1,ry-8,3,17);ctx.fillRect(rx-8,ry-1,17,3);
  ctx.fillStyle='#f8b800';ctx.fillRect(rx,ry-7,1,15);ctx.fillRect(rx-7,ry,15,1);ctx.fillStyle='#d82800';ctx.fillRect(rx,ry-7,1,6);
  ctx.font='8px "Press Start 2P", monospace';ctx.textBaseline='top';ctx.textAlign='center';
  ctx.fillStyle='#000';ctx.fillText('N',rx+1,ry-17);ctx.fillStyle='#fcfcfc';ctx.fillText('N',rx,ry-18);
  const pct=Math.round(100*aantal/(mw*mh));
  ctx.textAlign='left';ctx.fillStyle='#f8b800';ctx.fillText('KAART',ox-4,3);
  ctx.textAlign='right';ctx.fillStyle='#fcfcfc';ctx.fillText(pct+'% ONTDEKT',W-(W-mw)/2+4,3);ctx.textAlign='left';
  ctx.fillStyle='#97a3d0';ctx.textAlign='center';ctx.fillText('M: SLUITEN',W/2,H-9);ctx.textAlign='left';}
 function mist(ctx,x,y,w,h){bijwerken();ctx.drawImage(miniC,x,y,w,h);}
 return{ontdek,teken,mist,gezien,open:false,wissel(){this.open=!this.open;},s,mw,mh};
}
