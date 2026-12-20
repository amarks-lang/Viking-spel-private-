// ============================================================ AVONTUUR
// Ruïnes, grotten, vijandige dorpen, alle bosvijanden, dag en nacht, en de opdrachten van de hoofdman.
// Dit script draait NA wereld.script.js (tools/bouw_wereld.py plakt het erachter) en bouwt verder op diens wereld:
// het zet plekken op het eiland, haalt daar bomen weg en voegt vijanden toe aan `vijanden`.
// Alle plaatsing gaat met binnen()/kustAt(), dus het werkt ook als het eiland een andere vorm krijgt.

const PLEK=__PLEK__;   // waar elk stuk in plekken.png staat: [x, y, w, h, voet_x, voet_y] (uit tools/vijanden.py)
const RIJ={zwijn:0,beer:1,rover:2,rivaal:3,boogschutter:4,draugr:5,trol:6,vaettr:7,spin:8,raaf:9,wolvenleider:10};
const BUITVAK={pijl:0,steen:1,web:2,huid:3,vacht:4,vlees:5,bot:6,rune:7};

// --- waarden per vijand. gedrag: (geen) = roedel zoals de wolf, vechter, stormer, schutter, vlieger, geest.
// hp = aantal bijlslagen. terug = seconden tot hij terugkomt (Infinity = nooit, bv. in ruïnes en dorpen).
// voor:1 = kijkt naar voren (mensen en wezens), wordt niet gespiegeld.
Object.assign(VIJAND.wolf,{naam:'WOLF',buit:[['huid',1]]});
Object.assign(VIJAND,{
 wolvenleider:{hp:10,rust:20,jacht:70,sprong:175,schade:12,zicht:120,opgeven:230,terug:Infinity,naam:'WOLVENLEIDER',buit:[['huid',2],['goud',25]]},
 zwijn:{gedrag:'stormer',hp:4,rust:14,storm:125,schade:8,zicht:80,opgeven:150,terug:45,voet:[12,4],schaduw:8,naam:'ZWIJN',buit:[['vlees',1]]},
 beer:{gedrag:'vechter',hp:9,rust:12,jacht:44,schade:14,bereik:20,windup:0.55,cd:1.6,zicht:80,opgeven:150,leiband:220,terug:90,voet:[14,5],breed:22,schaduw:13,zwaar:1,naam:'BEER',buit:[['vacht',1],['vlees',1]]},
 rover:{gedrag:'vechter',dief:1,hp:3,rust:20,jacht:58,schade:0,bereik:14,windup:0.25,cd:1,zicht:90,opgeven:200,leiband:420,terug:60,voet:[10,4],schaduw:7,voor:1,naam:'ROVER',buit:[['goud',5]]},
 rivaal:{gedrag:'vechter',hp:6,rust:18,jacht:46,schade:7,bereik:16,windup:0.45,cd:1.3,zicht:95,opgeven:170,leiband:150,terug:Infinity,voet:[10,4],schaduw:7,voor:1,naam:'VIKING',buit:[['goud',5]]},
 boogschutter:{gedrag:'schutter',hp:3,rust:18,jacht:44,schot:'pijl',schade:5,min:50,max:90,windup:0.6,cd:2.2,zicht:110,opgeven:180,leiband:150,terug:Infinity,voet:[10,4],schaduw:7,voor:1,naam:'SCHUTTER',buit:[['goud',3]]},
 draugr:{gedrag:'vechter',hp:5,rust:12,jacht:36,schade:8,bereik:16,windup:0.6,cd:1.4,zicht:80,opgeven:140,leiband:120,terug:Infinity,voet:[10,4],schaduw:7,voor:1,naam:'DRAUGR',buit:[['goud',4]]},
 trol:{gedrag:'schutter',slag:1,hp:20,rust:12,jacht:30,schot:'steen',schade:10,min:40,max:110,windup:0.8,cd:2.4,bereik:24,zicht:130,opgeven:400,leiband:999,terug:Infinity,voet:[16,5],breed:24,schaduw:13,voor:1,zwaar:1,naam:'TROL',buit:[['goud',40]]},
 spin:{gedrag:'schutter',slag:1,hp:3,rust:16,jacht:52,schot:'web',schade:4,min:30,max:80,windup:0.4,cd:2.6,bereik:14,zicht:90,opgeven:200,leiband:999,terug:Infinity,voet:[16,4],schaduw:10,naam:'SPIN',buit:[]},
 raaf:{gedrag:'vlieger',hp:1,rust:30,jacht:70,schade:2,zicht:90,opgeven:160,terug:40,voet:[10,6],schaduw:4,naam:'RAAF',buit:[]},
 vaettr:{gedrag:'geest',hp:4,schade:6,zicht:100,opgeven:200,terug:Infinity,voet:[10,6],schaduw:6,voor:1,naam:'VAETTR',buit:[['goud',6]]},
});
for(const w of vijanden){w.grot=-1;w.hx=w.x;w.hy=w.y;}

// --- scène: null = het eiland, of een grot (dan loop je in de grot rond)
let scene=null;
const sid=()=>scene?scene.id:-1;
const hier=w=>(w.grot??-1)===sid();

// ============================================================ DAG EN NACHT
// Eén dag duurt DAG seconden: eerst dag, dan schemer, dan nacht (dan komen de bosgeesten), dan dageraad.
const DAG=210;let dagT=20;
function donker(){const t=dagT%DAG;if(t<140)return 0;if(t<155)return (t-140)/15;if(t<195)return 1;return 1-(t-195)/15;}
const isNacht=()=>donker()>0.6;

// ============================================================ PLEKKEN OP HET EILAND
const plekken=[],grotten=[],kisten=[],stukken=[],obstakels=[],webben=[];
const RICHTING=['oosten','zuidoosten','zuiden','zuidwesten','westen','noordwesten','noorden','noordoosten'];
const richting=p=>'in het '+RICHTING[((Math.round(Math.atan2(p.y-DORP.y,p.x-DORP.x)/(Math.PI/4))%8)+8)%8];
function zoekPlek(r,minDorp,voorkeur){
 for(let ronde=0;ronde<2;ronde++)for(let i=0;i<2500;i++){const x=40+rnd()*(WW-80),y=50+rnd()*(WH-90);
  if(!binnen(x,y,r)||dorpAfst(x,y)<minDorp||bijWater(x,y,r*0.7)||opPad(x,y,r*0.6))continue;
  if(Math.hypot(x-STEIGER.x,y-STEIGER.strand)<r+140)continue;
  if(plekken.some(p=>Math.hypot(p.x-x,p.y-y)<p.r+r+70))continue;
  if(holen.some(h=>Math.hypot(h.x-x,h.y-y)<r+90))continue;
  if(ronde===0&&voorkeur&&!voorkeur(x,y))continue;
  return{x:Math.round(x),y:Math.round(y),r};}
 return null;}
function ruimOp(p,f=0.75){   // bomen en rotsen weg op de plek; aan de voorkant (zuid) extra, anders staan de boomkruinen ervoor
 const weg=(o,m)=>{const dy=o.y-p.y;return Math.hypot(o.x-p.x,(dy>0?dy-Math.min(dy,34):dy)/f)<p.r+m;};
 for(let i=trees.length-1;i>=0;i--)if(weg(trees[i],10))trees.splice(i,1);
 for(let i=rocks.length-1;i>=0;i--)if(weg(rocks[i],14))rocks.splice(i,1);}
// een stuk uit plekken.png neerzetten; ob = botsvlak [breedte, diepte] rond de voet
function zetStuk(s,x,y,ob,g=-1){const st={s,x:Math.round(x),y:Math.round(y),g};stukken.push(st);
 if(ob){const o={x:st.x-ob[0]/2,y:st.y-ob[1]+1,w:ob[0],h:ob[1]};if(g<0)obstakels.push(o);else grotten[g].obst.push(o);}return st;}
function nieuweVijand(type,x,y,o={}){const V=VIJAND[type];
 const w={type,x,y,hx:x,hy:y,hp:V.hp,st:'rust',t:rnd()*2,face:rnd()<0.5?1:-1,anim:0,cd:0,flash:0,dood:0,weg:0,doel:null,moving:false,z:0,a:rnd()*6.28,zij:1,alpha:1,grot:-1,plek:null,...o};
 // staat hij op een plek waar hij niet weg kan (in een grafheuvel, rots of boom)? Zoek dan vlakbij een vrije plek.
 if(V.gedrag!=='vlieger'&&!vrij(w,w.x,w.y))zoek:for(let r=3;r<=45;r+=3)for(let k=0;k<16;k++){const a=k/16*6.28,nx=x+Math.cos(a)*r,ny=y+Math.sin(a)*r*0.7;
  if(vrij(w,nx,ny)){w.x=w.hx=nx;w.y=w.hy=ny;break zoek;}}
 vijanden.push(w);if(w.plek)w.plek.leden.push(w);return w;}
const grond2=grond.getContext('2d');
function vlekGrond(p,kleuren,f=0.7,n=900){for(let i=0;i<n;i++){const a=rnd()*6.28,d=Math.sqrt(rnd())*p.r;const x=Math.round(p.x+Math.cos(a)*d),y=Math.round(p.y+Math.sin(a)*d*f);
 if(kustAt(x,y)!==LAND)continue;grond2.fillStyle=kleuren[i%kleuren.length];grond2.fillRect(x,y,2+(i%3),1+(i%2));}}

// --- vijandige dorpen: palissade met een poort naar ons dorp, twee hutten, een vaandel en een kist met buit
// ze liggen op een willekeurige plek op het eiland; op het oefeneiland is er één, op een vaste plek naast ons dorp (BARBAREN)
for(let n=0;n<(GEVECHT?1:2);n++){const p=GEVECHT?{...BARBAREN,r:72}:zoekPlek(72,1.6);if(!p)break;
 Object.assign(p,{soort:'dorp',naam:'VIJANDIG DORP',leden:[],vrij:false});plekken.push(p);ruimOp(p,0.62);
 // aangestampte aarde
 grond2.fillStyle='#c48848';grond2.beginPath();grond2.ellipse(p.x,p.y,p.r-6,(p.r-6)*0.62,0,0,7);grond2.fill();
 vlekGrond(p,['#a87850','#e4a868','#8c5018'],0.6,700);
 const poort=Math.atan2((DORP.y-p.y)/0.62,DORP.x-p.x);
 for(let a=0;a<6.28;a+=0.105){let d=Math.abs(((a-poort+Math.PI*3)%(Math.PI*2))-Math.PI);if(d<0.32)continue;
  zetStuk('paal',p.x+Math.cos(a)*p.r,p.y+Math.sin(a)*p.r*0.62,[7,4]);}
 zetStuk('vijandhut',p.x-p.r*0.42,p.y-p.r*0.08,[37,22]);zetStuk('vijandhut',p.x+p.r*0.4,p.y-p.r*0.14,[37,22]);
 zetStuk('vaandel',p.x-2,p.y-10,[4,3]);
 kisten.push({x:p.x+6,y:p.y-6,g:-1,plek:p,open:false,goud:80});obstakels.push({x:p.x,y:p.y-9,w:12,h:4});
 for(let i=0;i<2;i++)nieuweVijand('rivaal',p.x-20+i*40,p.y+12+i*6,{plek:p});
 for(let i=0;i<2;i++)nieuweVijand('boogschutter',p.x-34+i*68,p.y-2,{plek:p});}

// --- ruïnes: zuilen en muren rond een grafheuvel; de draugr laten hem pas los als ze verslagen zijn
const bosRijk=(x,y)=>dicht(x,y)>BOSDREMPEL;
for(let n=0;n<(GEVECHT?0:2);n++){const p=zoekPlek(52,1.5,bosRijk);if(!p)break;
 Object.assign(p,{soort:'ruine',naam:'RUINE',leden:[],vrij:false});plekken.push(p);ruimOp(p);
 vlekGrond(p,['#a8a8a8','#7c7c7c','#bcbcbc','#5c5c5c'],0.7,500);
 zetStuk('grafheuvel',p.x,p.y-4,[34,8]);
 const vormen=['zuil','zuil_kapot','muur','zuil','zuil_kapot','muur','zuil_kapot'];
 for(let i=0;i<7;i++){const a=i/7*6.28+rnd()*0.4,d=p.r*(0.72+rnd()*0.2),s=vormen[i];
  zetStuk(s,p.x+Math.cos(a)*d,p.y+Math.sin(a)*d*0.7,s==='muur'?[30,5]:[12,4]);}
 kisten.push({x:p.x+20,y:p.y+4,g:-1,plek:p,open:false,goud:40});obstakels.push({x:p.x+14,y:p.y+1,w:12,h:4});
 for(let i=0;i<3;i++){const a=[0.5,2.6,1.6][i];nieuweVijand('draugr',p.x+Math.cos(a)*26,p.y+10+Math.sin(a)*12,{plek:p});}}

// --- grotten: een ingang in een rotsheuvel; binnen een eigen kaartje met gangen en zalen
const rotsRijk=(x,y)=>fbm(x/80+90,y/80,ZAAD+5)>0.5;
function maakGrot(id,naam){const w=360,h=270,mask=new Uint8Array(w*h);
 const graaf=(cx,cy,r)=>{const ry=r*0.75;for(let y=Math.max(14,Math.floor(cy-ry));y<=Math.min(h-1,cy+ry);y++)for(let x=Math.max(16,Math.floor(cx-r));x<=Math.min(w-17,cx+r);x++)
  if(((x-cx)/r)**2+((y-cy)/ry)**2<=1)mask[y*w+x]=1;};
 const sx=w/2;for(let y=h-1;y>h-46;y-=2)graaf(sx,y,10);   // de gang naar buiten
 graaf(sx,h-64,28);const zalen=[];
 for(let tak=0;tak<3;tak++){let x=sx,y=h-70,a=-Math.PI/2+(tak-1)*1.0;
  for(let s=0;s<26;s++){a+=(rnd()-0.5)*0.8;a=Math.max(-Math.PI+0.15,Math.min(-0.15,a));
   x=Math.max(40,Math.min(w-40,x+Math.cos(a)*7));y=Math.max(36,Math.min(h-80,y+Math.sin(a)*7));graaf(x,y,10+rnd()*6);}
  graaf(x,y,30);zalen.push({x:Math.round(x),y:Math.round(y)});}
 // tekenen: vloer, rotswand van voren (licht van boven), en het donkere rotsdak
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d'),d=c.createImageData(w,h);
 const M=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&mask[y*w+x]===1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let col;const hh=hash(x,y,7)*100|0;
  if(mask[y*w+x]){col=hh<6?[124,88,40]:hh<10?[44,28,8]:[80,48,0];
   if(!M(x,y-1)||!M(x,y-2))col=[44,28,8];                         // schaduw aan de voet van de wand
   if(y>h-16)col=y>h-8?[88,216,84]:[196,136,72];}                   // daglicht bij de uitgang
  else{let k=0;for(let j=1;j<=9;j++)if(M(x,y+j)){k=j;break;}
   if(k){col=k>=8?[188,188,188]:k>=5?[124,124,124]:[92,92,92];if(hh<12&&k<8)col=[60,60,60];}
   else{col=hh<8?[44,40,52]:[20,18,26];if(M(x-1,y)||M(x+1,y)||M(x,y-1)||M(x,y+10))col=[0,0,0];}}
  d.data.set([...col,255],(y*w+x)*4);}
 c.putImageData(d,0,0);
 const g={id,naam,w,h,mask,cv,zalen,obst:[],uit:{x:sx,y:h-20},leden:[],vrij:false,soort:'grot'};
 return g;}
const vloerPunt=(g,x0,y0,r)=>{for(let i=0;i<200;i++){const x=x0+(rnd()*2-1)*r,y=y0+(rnd()*2-1)*r*0.7;
 if([[0,0],[-10,0],[10,0],[0,-4]].every(([a,b])=>g.mask[Math.round(y+b)*g.w+Math.round(x+a)]===1))return{x:Math.round(x),y:Math.round(y)};}return{x:x0,y:y0};};
let trolRef=null;
for(const[n,naam]of(GEVECHT?[]:[[0,'TROLLENGROT'],[1,'SPINNENGROT']])){
 const p=zoekPlek(40,1.4,rotsRijk);if(!p)break;
 const g=maakGrot(grotten.length,naam);Object.assign(g,{x:p.x,y:p.y+14,r:p.r});grotten.push(g);
 Object.assign(p,{soort:'grot',naam,leden:g.leden,grot:g});Object.defineProperty(p,'vrij',{get:()=>g.vrij});plekken.push(p);ruimOp(p);
 vlekGrond(p,['#a8a8a8','#7c7c7c','#c48848'],0.6,250);
 zetStuk('grot',g.x,g.y,null);
 obstakels.push({x:g.x-31,y:g.y-14,w:20,h:15},{x:g.x+11,y:g.y-14,w:20,h:15},{x:g.x-28,y:g.y-34,w:56,h:22});
 // binnen: buit in de verste zaal, vijanden in de zalen, webben in de gangen
 const zalen=g.zalen.slice().sort((a,b)=>a.y-b.y);
 kisten.push({x:zalen[0].x,y:zalen[0].y,g:g.id,plek:g,open:false,goud:n===0?100:60});g.obst.push({x:zalen[0].x-6,y:zalen[0].y-3,w:12,h:4});
 if(n===0){const q=vloerPunt(g,zalen[0].x,zalen[0].y+24,10);trolRef=nieuweVijand('trol',q.x,q.y,{grot:g.id,plek:g});}
 const aantal=n===0?2:5;
 for(let i=0;i<aantal;i++){const z=zalen[i%zalen.length],q=vloerPunt(g,z.x,z.y,24);nieuweVijand('spin',q.x,q.y,{grot:g.id,plek:g});}
 for(let i=0;i<(n===0?6:14);i++){const z=i%2?zalen[i%zalen.length]:{x:g.w/2,y:g.h-80};const q=vloerPunt(g,z.x,z.y,40);webben.push({x:q.x,y:q.y,g:g.id});}}

// --- de wolvenleider: in het hol het verst van het dorp neemt hij de plaats in van de zwarte leider
let leider=null;
{let ver=-1,best=-1;holen.forEach((h,i)=>{const d=Math.hypot((h.x-DORP.x)/DORP.rx,(h.y-DORP.y)/DORP.ry);if(d>ver){ver=d;best=i;}});
 const w=vijanden.find(v=>v.hol===best&&v.rij===1);if(w){w.type='wolvenleider';w.hp=VIJAND.wolvenleider.hp;leider=w;}}

// --- losse vijanden in het bos en de wei
function zoekVrij(test,minDorp=1.3){for(let i=0;i<3000;i++){const x=40+rnd()*(WW-80),y=50+rnd()*(WH-90);
 if(!binnen(x,y,24)||dorpAfst(x,y)<minDorp||bijWater(x,y,14)||!test(x,y))continue;
 if(plekken.some(p=>Math.hypot(p.x-x,p.y-y)<p.r+50))continue;
 if(trees.some(t=>Math.abs(t.x-x)<14&&Math.abs(t.y-y)<8))continue;return{x:Math.round(x),y:Math.round(y)};}return null;}
const loof=(x,y)=>fbm(x/170+40,y/170,ZAAD+3)<0.5&&dicht(x,y)>BOSDREMPEL-0.05;
if(!GEVECHT){   // geen losse vijanden in het testveld gevecht
for(let i=0;i<4;i++){const q=zoekVrij(loof)||zoekVrij(bosRijk);if(q)nieuweVijand('zwijn',q.x,q.y);}
for(let i=0;i<2;i++){const nietBijBoot=(x,y)=>Math.hypot(x-WERF.x,y-WERF.y)>150&&Math.hypot(x-STEIGER.x,y-STEIGER.strand)>150&&!opPad(x,y,24);   // beren niet op de werf of het pad naar het strand
 const q=zoekVrij((x,y)=>dicht(x,y)>BOSDREMPEL+0.08&&nietBijBoot(x,y),1.8)||zoekVrij((x,y)=>bosRijk(x,y)&&nietBijBoot(x,y),1.6);if(q)nieuweVijand('beer',q.x,q.y);}
for(let i=0;i<3;i++){const q=zoekVrij((x,y)=>Math.abs(dicht(x,y)-BOSDREMPEL)<0.06,1.15);if(q)nieuweVijand('rover',q.x,q.y);}
for(let i=0;i<2;i++){const q=zoekVrij((x,y)=>dicht(x,y)<BOSDREMPEL-0.1,1.3);if(q)for(let k=0;k<4;k++)nieuweVijand('raaf',q.x+k*6,q.y+(k%2)*5,{a:k*1.57});}
for(let i=0;i<3;i++){const q=zoekVrij((x,y)=>dicht(x,y)>BOSDREMPEL+0.1,1.7)||zoekVrij(bosRijk,1.5);if(q)nieuweVijand('vaettr',q.x,q.y,{st:'slaap',alpha:0});}
}

// --- minikaart opnieuw (er zijn bomen weggehaald) met de plekken erop
{const m=mini.getContext('2d');m.drawImage(grond,0,0,WW/MS,WH/MS);
 m.fillStyle='#005800';for(const t of trees)m.fillRect((t.x/MS)|0,(t.y/MS-1)|0,1,1);
 m.fillStyle='#bcbcbc';for(const r of rocks)m.fillRect((r.x/MS)|0,(r.y/MS)|0,1,1);
 m.fillStyle='#3cbcfc';for(let y=BRON;y<WH;y+=MS)if(kustAt(WL[y],y)>=STRAND)m.fillRect(Math.round((WL[y]+WR[y])/2/MS),y/MS,1,1);
 for(const p of plekken){m.fillStyle=p.soort==='dorp'?'#d82800':p.soort==='grot'?'#000':'#fcfcfc';m.fillRect(Math.round(p.x/MS)-1,Math.round(p.y/MS)-1,3,2);}}

// ============================================================ OPDRACHTEN VAN DE HOOFDMAN
// Eén opdracht tegelijk; na de laatste kun je huiden blijven brengen. Pas ze hier aan (volgorde, beloning).
const eerste=s=>plekken.find(p=>p.soort===s&&!p.vrij)||plekken.find(p=>p.soort===s);
const OPDRACHTEN=[
 {tekst:()=>'Ons dorp heeft warme kleren nodig. Breng me 3 wolvenhuiden. De wolven huizen diep in het bos.',goud:40,klaar:()=>heb('huid')>=3,betaal:()=>neem('huid',3),hud:()=>`WOLVENHUIDEN ${Math.min(3,heb('huid'))}/3`},
 {wat:'ruine',tekst:p=>`In de oude ruine ${richting(p)} spoken draugr rond. Versla ze allemaal en maak de ruine vrij!`,goud:60,hud:p=>`RUINE VRIJMAKEN (${richting(p).split(' ')[2].toUpperCase()})`},
 {tekst:()=>'De winter wordt streng. Breng me 2 berenvachten. Beren zijn sterk: blijf niet stilstaan als ze opstaan!',goud:70,klaar:()=>heb('vacht')>=2,betaal:()=>neem('vacht',2),hud:()=>`BERENVACHTEN ${Math.min(2,heb('vacht'))}/2`},
 {wat:'dorp',tekst:p=>`Het vijandige dorp ${richting(p)} plundert onze boten. Versla hun krijgers en boogschutters!`,goud:100,hud:p=>`VIJANDIG DORP (${richting(p).split(' ')[2].toUpperCase()})`},
 {wat:'trol',tekst:()=>`In de trollengrot ${trolRef?richting(grotten[trolRef.grot]):''} woont een trol die stenen gooit. Versla hem!`,goud:120,klaar:()=>!trolRef||trolRef.dood>0||trolRef.weg>0,hud:()=>'VERSLA DE TROL'},
 {wat:'leider',tekst:()=>`Diep in het bos ${leider?richting(holen[leider.hol]):''} jaagt de wolvenleider, groot en zilverwit. Versla hem en je bent een echte held!`,goud:150,klaar:()=>!leider||leider.dood>0||leider.weg>0,hud:()=>'VERSLA DE WOLVENLEIDER'},
].filter(o=>GEVECHT?o.wat==='dorp':!o.wat||o.wat==='trol'||o.wat==='leider'||eerste(o.wat));
let opdracht=0,opdrachtActief=false,opdrachtDoel=null;   // het doel ligt vast zodra je de opdracht krijgt
const doelVan=o=>o.wat==='ruine'||o.wat==='dorp'?(opdrachtDoel||eerste(o.wat)):null;
const opdrachtKlaar=o=>o.klaar?o.klaar():doelVan(o).vrij;
function opdrachtHoofdman(){
 const o=OPDRACHTEN[opdracht];
 if(!o){if(heb('huid')>=3){neem('huid',3);stand.goud+=30;zweef('+30 goud','#f8b800');return 'Nog meer huiden! Hier is 30 goud.';}
  return 'Je hebt al mijn opdrachten gedaan, held! Breng me nog eens 3 wolvenhuiden, dan krijg je 30 goud.';}
 const doel=doelVan(o);
 if(!opdrachtActief){opdrachtActief=true;opdrachtDoel=doel;return o.tekst(doel)+` Beloning: ${o.goud} goud.`;}
 if(opdrachtKlaar(o)){if(o.betaal)o.betaal();stand.goud+=o.goud;zweef('+'+o.goud+' goud','#f8b800');opdracht++;opdrachtActief=false;opdrachtDoel=null;
  return `Goed gedaan! Hier is ${o.goud} goud.`+(OPDRACHTEN[opdracht]?' Praat nog eens met me voor een nieuwe opdracht.':' Je bent een echte held!');}
 return 'Nog niet klaar? '+o.tekst(doel);}

// ============================================================ VIJANDEN BEWEGEN
function vrij(w,x,y){const V=VIJAND[w.type],[vw,vh]=V.voet||[12,4],f={x:x-vw/2,y:y-vh+1,w:vw,h:vh};
 if(w.grot>=0)return grotVrij(grotten[w.grot],f);
 if(x<10||x>WW-10||y<24||y>WH-4||veilig(x,y)||inWater(x,y))return false;
 return !trees.some(t=>t.down===0&&Math.abs(t.x-x)<24&&hits(f,trunk(t)))&&!rocks.some(r=>r.hp>0&&hits(f,rotsVoet(r)))&&!obstakels.some(o=>hits(f,o));}
function grotVrij(g,f){const ok=(x,y)=>{x=Math.round(x);y=Math.round(y);return x>=0&&y>=0&&x<g.w&&y<g.h&&g.mask[y*g.w+x]===1;};
 return ok(f.x,f.y)&&ok(f.x+f.w,f.y)&&ok(f.x,f.y+f.h)&&ok(f.x+f.w,f.y+f.h)&&!g.obst.some(o=>hits(f,o));}
function stap(w,dx,dy,sp,dt){const n=Math.hypot(dx,dy);if(n<0.01){w.moving=false;return;}
 dx/=n;dy/=n;const nx=w.x+dx*sp*dt,ny=w.y+dy*sp*dt;let ok=false;
 if(vrij(w,nx,ny)){w.x=nx;w.y=ny;ok=true;}else if(vrij(w,nx,w.y)){w.x=nx;ok=true;}else if(vrij(w,w.x,ny)){w.y=ny;ok=true;}
 else{const zx=-dy*w.face,zy=dx*w.face;if(vrij(w,w.x+zx*sp*dt,w.y+zy*sp*dt)){w.x+=zx*sp*dt;w.y+=zy*sp*dt;ok=true;}else w.face*=-1;}
 w.moving=ok;if(Math.abs(dx)>0.2)w.face=Math.sign(dx);if(ok)w.anim+=dt*(sp/30);}
function zwerf(w,V,dt,r=40){if(!w.doel||w.t<=0||Math.hypot(w.doel[0]-w.x,w.doel[1]-w.y)<4){const a=Math.random()*6.28;w.doel=[w.hx+Math.cos(a)*r,w.hy+Math.sin(a)*r*0.6];w.t=2+Math.random()*3;}
 if(w.t>2.5){w.moving=false;return;}stap(w,w.doel[0]-w.x,w.doel[1]-w.y,V.rust,dt);}
const vanHuis=w=>Math.hypot(w.x-w.hx,w.y-w.hy);
function terug(w,V,dt,kan,dp){if(kan&&dp<V.zicht*0.6&&vanHuis(w)<V.leiband*0.8){w.st='jacht';return;}
 stap(w,w.hx-w.x,w.hy-w.y,(V.rust||20)*1.6,dt);if(vanHuis(w)<10||w.t<-15){w.st='rust';w.t=0;}}
function steel(w){const h=Math.min(stand.hout,5),s=Math.min(stand.steen,3),g=h+s?0:Math.min(stand.goud,5);
 stand.hout-=h;stand.steen-=s;stand.goud-=g;w.buitHout=h;w.buitSteen=s;w.buitGoud=g;
 zweef(h||s||g?'GESTOLEN!':'NIETS TE HALEN','#f83800');player.hurt=0.6;}

function updVechter(w,V,dt,dp,dx,dy,kan){
 switch(w.st){
  case 'rust':if(kan&&dp<V.zicht){w.st='jacht';break;}zwerf(w,V,dt);break;
  case 'jacht':if(!kan||dp>V.opgeven||vanHuis(w)>V.leiband){w.st='terug';w.t=0;break;}
   if(dp<V.bereik&&w.cd<=0){w.st='aanval';w.t=V.windup;w.moving=false;w.face=Math.sign(dx)||w.face;break;}
   if(dp<V.bereik*0.7){w.moving=false;break;}stap(w,dx,dy,V.jacht,dt);break;
  case 'aanval':w.moving=false;if(w.t<=0){
    if(dp<V.bereik+6&&player.hurt<=0&&kan){if(V.dief)steel(w);else raakSpeler(V.schade,w);}
    w.cd=V.cd;w.st=V.dief&&(w.buitHout||w.buitSteen||w.buitGoud)?'vlucht':'jacht';w.t=7;}break;
  case 'vlucht':stap(w,-dx,-dy,V.jacht*1.1,dt);if(w.t<=0&&dp>110){w.weg=V.terug;w.buitHout=w.buitSteen=w.buitGoud=0;}break;   // weg met de buit
  case 'terug':terug(w,V,dt,kan,dp);break;
  default:w.st='rust';}}
function updStormer(w,V,dt,dp,dx,dy,kan){const p=player;
 switch(w.st){
  case 'rust':if(kan&&dp<V.zicht){w.st='snuif';w.t=0.8;w.face=Math.sign(dx)||w.face;break;}zwerf(w,V,dt);break;
  case 'snuif':w.moving=false;w.face=Math.sign(dx)||w.face;if(Math.random()<dt*12)parts.push({x:w.x-w.face*8,y:w.y-1,vx:-w.face*20,vy:-10,life:0.3,c:'#c48848'});
   if(w.t<=0){w.st='storm';w.t=1.3;w.dir=[dx/dp,dy/dp];}break;
  case 'storm':{const nx=w.x+w.dir[0]*V.storm*dt,ny=w.y+w.dir[1]*V.storm*dt;
   if(vrij(w,nx,ny)){w.x=nx;w.y=ny;w.anim+=dt*6;w.moving=true;}else{w.st='moe';w.t=1.8;shake=0.08;
    for(let i=0;i<6;i++)parts.push({x:w.x+w.face*8,y:w.y-6,vx:(Math.random()*2-1)*40,vy:-Math.random()*40,life:0.4,c:'#fce0a8'});break;}
   if(p.hurt<=0&&Math.hypot(p.x-w.x,(p.y-w.y)*1.4)<12){raakSpeler(V.schade,w);w.st='moe';w.t=1.2;break;}
   if(w.t<=0){w.st='moe';w.t=0.9;}break;}
  case 'moe':w.moving=false;if(w.t<=0){if(kan&&dp<V.opgeven){w.st='snuif';w.t=0.7;}else{w.st='rust';w.t=0;}}break;
  default:w.st='rust';}}
function updSchutter(w,V,dt,dp,dx,dy,kan){
 switch(w.st){
  case 'rust':if(kan&&dp<V.zicht){w.st='jacht';w.cd=0.8;break;}zwerf(w,V,dt,30);break;
  case 'jacht':{if(!kan||dp>V.opgeven||vanHuis(w)>V.leiband){w.st='terug';w.t=0;break;}
   if(V.slag&&dp<V.bereik&&w.cd<=0){w.st='slag';w.t=V.windup*0.8;w.moving=false;break;}
   if(w.cd<=0&&dp<V.max+10&&dp>(V.slag?V.bereik:0)){w.st='mik';w.t=V.windup;w.moving=false;w.face=Math.sign(dx)||w.face;break;}
   let mx,my;if(dp<V.min&&!V.slag){mx=-dx;my=-dy;}else if(dp>V.max){mx=dx;my=dy;}else{mx=-dy*w.zij;my=dx*w.zij;}
   if(Math.random()<dt*0.4)w.zij=-w.zij;stap(w,mx,my,V.jacht,dt);break;}
  case 'mik':w.moving=false;if(w.t<=0){schiet(w,V);w.cd=V.cd*(0.8+Math.random()*0.4);w.st='jacht';}break;
  case 'slag':w.moving=false;if(w.t<=0){if(dp<V.bereik+6&&player.hurt<=0&&kan)raakSpeler(V.schade,w);w.cd=V.cd*0.6;w.st='jacht';}break;
  case 'terug':terug(w,V,dt,kan,dp);break;
  default:w.st='rust';}}
function updVlieger(w,V,dt,dp,dx,dy,kan){const p=player,naar=(tx,ty,sp)=>{const ex=tx-w.x,ey=ty-w.y,n=Math.hypot(ex,ey);if(n>1){w.x+=ex/n*Math.min(n,sp*dt);w.y+=ey/n*Math.min(n,sp*dt);if(Math.abs(ex)>2)w.face=Math.sign(ex);}};
 const zweef=h=>{w.z+=(h-w.z)*Math.min(1,dt*4);};
 if(w.st!=='rust'&&(!kan||dp>V.opgeven)){w.st='rust';}
 switch(w.st){
  case 'rust':w.a+=dt*1.1;naar(w.hx+Math.cos(w.a)*30,w.hy+Math.sin(w.a)*16,V.rust);zweef(16);if(kan&&dp<V.zicht){w.st='zwerm';w.cd=1+Math.random()*2;}break;
  case 'zwerm':w.a+=dt*2.2;naar(p.x+Math.cos(w.a)*30,p.y+Math.sin(w.a)*16,V.jacht);zweef(16);
   if(w.cd<=0&&!vijanden.some(o=>o!==w&&o.type==='raaf'&&o.st==='duik')){w.st='duik';w.t=0.7;}break;
  case 'duik':naar(p.x,p.y,115);zweef(3);if(p.hurt<=0&&Math.hypot(p.x-w.x,(p.y-w.y)*1.4)<9){raakSpeler(V.schade,w);w.st='op';w.t=0.6;}if(w.t<=0){w.st='op';w.t=0.4;}break;
  case 'op':naar(w.x-dx,w.y-dy,70);zweef(16);if(w.t<=0){w.st='zwerm';w.cd=1.5+Math.random()*2;}break;
  default:w.st='rust';}
 w.anim+=dt*8;}
function updGeest(w,V,dt,dp,dx,dy,kan){const p=player;
 if(!isNacht()&&w.st!=='slaap'){w.alpha=Math.max(0,w.alpha-dt*1.5);if(w.alpha<=0){w.st='slaap';w.hp=V.hp;w.x=w.hx;w.y=w.hy;}return;}
 switch(w.st){
  case 'slaap':if(isNacht()){w.st='rust';w.alpha=0;}break;
  case 'rust':w.alpha=Math.min(0.85,w.alpha+dt);w.a+=dt;w.x=w.hx+Math.cos(w.a)*14;w.y=w.hy+Math.sin(w.a*1.3)*6;if(kan&&dp<V.zicht){w.st='tele';w.t=0.4;}break;
  case 'tele':w.alpha=Math.max(0,w.alpha-dt*2.5);if(w.t<=0){for(let i=0;i<12;i++){const a=Math.random()*6.28,x=p.x+Math.cos(a)*36,y=p.y+Math.sin(a)*22;if(!veilig(x,y)&&!inWater(x,y)&&binnen(x,y,4)){w.x=x;w.y=y;break;}}
    w.st='verschijn';w.t=0.4;for(let i=0;i<8;i++)parts.push({x:w.x+(Math.random()*10-5),y:w.y-10-Math.random()*10,vx:(Math.random()*2-1)*20,vy:-20,life:0.5,c:'#b8f8b8'});}
   if(!kan||dp>V.opgeven){w.st='rust';w.x=w.hx;w.y=w.hy;}break;
  case 'verschijn':w.alpha=Math.min(0.85,w.alpha+dt*2.5);if(w.t<=0){w.st='loer';w.t=0.5+Math.random()*0.6;}break;
  case 'loer':w.face=Math.sign(dx)||1;if(w.t<=0){w.st='aanval';w.t=0.45;w.dir=[dx/dp,dy/dp];}break;
  case 'aanval':w.x+=w.dir[0]*120*dt;w.y+=w.dir[1]*120*dt;if(p.hurt<=0&&Math.hypot(p.x-w.x,(p.y-w.y)*1.4)<10){raakSpeler(V.schade,w);w.st='tele';w.t=0.3;}
   if(w.t<=0){w.st='tele';w.t=0.3;}break;
  default:w.st='rust';}}
const zichtbaar=w=>VIJAND[w.type].gedrag!=='geest'||(w.alpha>0.6&&w.st!=='tele');

// --- schoten: pijlen, stenen van de trol, en spinnenweb
const schoten=[];
function schiet(w,V){const p=player,sx=w.x,sy=w.y-(V.schot==='steen'?24:10),d=Math.hypot(p.x-sx,p.y-sy)||1,sp=V.schot==='pijl'?140:V.schot==='steen'?95:85;
 schoten.push({x:sx,y:sy+ (V.schot==='steen'?14:0),vx:(p.x-sx)/d*sp,vy:(p.y-sy)/d*sp,soort:V.schot,schade:V.schade,life:1.6,g:w.grot,t:0,bron:w});}
function updSchoten(dt){const p=player;
 for(let i=schoten.length-1;i>=0;i--){const s=schoten[i];s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;s.t+=dt;let weg=s.life<=0||s.g!==sid();
  if(!weg&&s.g<0&&(trees.some(t=>t.down===0&&Math.abs(t.x-s.x)<5&&Math.abs(t.y-2-s.y)<4)||obstakels.some(o=>s.x>o.x&&s.x<o.x+o.w&&s.y>o.y-6&&s.y<o.y+o.h)))weg=true;
  if(!weg&&s.g>=0&&grotten[s.g].mask[Math.round(s.y)*grotten[s.g].w+Math.round(s.x)]!==1)weg=true;
  if(!weg&&p.flauw===0&&Math.hypot(p.x-s.x,(p.y-4-s.y)*1.3)<8){weg=true;
   const bx=s.x-s.vx*0.3,by=s.y-s.vy*0.3;
   if(schildBlokt(bx,by)){if(p.hurt<=0||s.soort==='web')blok(bx,by);}else if(s.soort==='web'){p.web=3;zweef('VAST!','#fcfcfc');}else if(p.hurt<=0)raakSpeler(s.schade,{x:bx,y:by});}
  if(weg){if(s.soort==='steen')for(let k=0;k<5;k++)parts.push({x:s.x,y:s.y,vx:(Math.random()*2-1)*40,vy:-Math.random()*40,life:0.4,c:'#8c8c8c'});schoten.splice(i,1);}}}

// --- de grote update van alle vijanden in deze scène
function updateVijanden(dt){const p=player;
 for(const w of vijanden){const V=VIJAND[w.type];
  if(!hier(w)){continue;}
  if(!V.gedrag){updateWolf(w,dt);continue;}
  if(w.weg>0){w.weg-=dt;if(w.weg<=0){if(Math.hypot(p.x-w.hx,p.y-w.hy)>150){w.x=w.hx;w.y=w.hy;w.hp=V.hp;w.st='rust';w.dood=0;w.z=0;}else w.weg=3;}continue;}
  if(w.dood>0){w.dood+=dt;if(w.dood>1.2){w.dood=0;w.weg=V.terug;}continue;}
  const dx=p.x-w.x,dy=p.y-w.y,dp=Math.hypot(dx,dy)||0.01;
  if(dp>380&&w.st==='rust'&&V.gedrag!=='geest')continue;   // ver weg: even niets doen
  w.flash=Math.max(0,w.flash-dt);w.t-=dt;w.cd-=dt;
  const kan=p.flauw===0&&(w.grot>=0||!veilig(p.x,p.y));
  ({vechter:updVechter,stormer:updStormer,schutter:updSchutter,vlieger:updVlieger,geest:updGeest})[V.gedrag](w,V,dt,dp,dx,dy,kan);}}

// --- raken en buit
function laatVallen(x,y,soort,n){const g=sid();
 if(soort==='goud'){for(let i=0;i<Math.max(1,Math.ceil(n/5));i++)logs.push({buit:'goud',n:Math.min(5,n-i*5),x:x+(Math.random()*14-7),y:y+3+Math.random()*5,z:6,vz:40,bob:0,g});return;}
 if(soort==='hout'||soort==='steen'){for(let i=0;i<n;i++)logs.push(soort==='hout'?{k:0,x:x+(Math.random()*16-8),y:y+3+Math.random()*6,z:6,vz:40,bob:0,g}:{steen:0,x:x+(Math.random()*16-8),y:y+3+Math.random()*6,z:6,vz:40,bob:0,g});return;}
 for(let i=0;i<n;i++)logs.push({buit:soort,n:1,x:x+(Math.random()*12-6),y:y+3+Math.random()*5,z:6,vz:40,bob:0,g});}
function sterf(w){const V=VIJAND[w.type];w.dood=0.001;w.st='dood';zweef(V.naam+'!','#fcfcfc',w.x,w.y-22);
 for(const[s,n]of V.buit||[])laatVallen(w.x,w.y,s,n);
 if(w.buitHout)laatVallen(w.x,w.y,'hout',w.buitHout);if(w.buitSteen)laatVallen(w.x,w.y,'steen',w.buitSteen);if(w.buitGoud)laatVallen(w.x,w.y,'goud',w.buitGoud);
 w.buitHout=w.buitSteen=w.buitGoud=0;}
function raakVijand(w){const V=VIJAND[w.type];if(w.dood>0||w.weg>0||!zichtbaar(w))return;
 if(!V.gedrag){raakWolf(w);return;}
 w.hp-=bijlSchade();w.flash=0.3;shake=0.1;
 const a=Math.atan2(w.y-player.y,w.x-player.x),duw=V.zwaar?0.5:1.5;
 for(let i=0;i<8;i++)if(V.gedrag==='vlieger'||vrij(w,w.x+Math.cos(a)*duw,w.y+Math.sin(a)*duw)){w.x+=Math.cos(a)*duw;w.y+=Math.sin(a)*duw;}
 const kl=w.type==='draugr'?['#94acbc','#5c7088']:w.type==='vaettr'?['#b8f8b8','#58d854']:w.type==='spin'?['#505050','#202020']:['#bcbcbc','#7c7c7c'];
 for(let i=0;i<6;i++)parts.push({x:w.x+(Math.random()*8-4),y:w.y-10-w.z,vx:(Math.random()*2-1)*40,vy:-Math.random()*40,life:0.4,c:kl[i%2]});
 if(w.hp<=0){sterf(w);return;}
 if(!V.zwaar&&(w.st==='aanval'||w.st==='mik'||w.st==='slag')){w.st='jacht';w.cd=0.6;}   // een klap onderbreekt de aanval
 if(w.st==='rust'||w.st==='slaap')w.st=V.gedrag==='stormer'?'snuif':'jacht',w.t=0.5;}
// buit oprapen (goud, huid, vacht, vlees)
function pakBuit(l){const NAAM={huid:'wolvenhuid',vacht:'berenvacht'};
 if(l.buit==='goud'){stand.goud+=l.n;floats.push({x:l.x,y:l.y-10,t:0.8,tekst:'+'+l.n,c:'#f8b800'});}
 else if(l.buit==='vlees'){stand.health=Math.min(100,stand.health+20);floats.push({x:l.x,y:l.y-10,t:0.9,tekst:'+20 HP',c:'#f87858'});}
 else{stand[l.buit]=(stand[l.buit]||0)+1;floats.push({x:l.x,y:l.y-10,t:0.9,tekst:'+1 '+(NAAM[l.buit]||l.buit),c:'#fcfcfc'});}}
stand.huid=0;stand.vacht=0;

// ============================================================ KISTEN
function bijKist(){for(const k of kisten)if(!k.open&&k.g===sid()&&Math.hypot(k.x-player.x,(k.y-player.y)*1.4)<18)return k;return null;}
function openKist(k){if(!k.plek.vrij)return{naam:'Kist',tekst:k.plek.soort==='ruine'?'De kist zit vast onder een vloek. Versla eerst de draugr van deze ruine.':k.plek.soort==='dorp'?'Dit is de buit van het vijandige dorp. Versla eerst hun krijgers en boogschutters.':'Er bewaken nog wezens deze grot. Versla ze eerst!'};
 k.open=true;laatVallen(k.x,k.y+6,'goud',k.goud);shake=0.1;
 for(let i=0;i<14;i++)parts.push({x:k.x+(Math.random()*10-5),y:k.y-8,vx:(Math.random()*2-1)*40,vy:-30-Math.random()*40,life:0.6,c:i%2?'#f8b800':'#fcfcfc'});
 return{naam:'Kist',tekst:`De kist is open! Er zit ${k.goud} goud in.`};}

// ============================================================ GROTTEN IN EN UIT
function gaGrotIn(g){scene=g;player.x=g.uit.x;player.y=g.uit.y-6;player.dir='up';
 parts.length=0;steps.length=0;ripples.length=0;splash.length=0;leaves.length=0;schoten.length=0;player.inWater=false;
 bericht={naam:g.naam,tekst:g.vrij?'Hier is het stil geworden.':'Het is donker en koud. Er kruipt iets in de schaduw... Loop naar beneden om weer naar buiten te gaan.',t:4,x:player.x,y:player.y};}
function gaGrotUit(){const g=scene;scene=null;player.x=g.x;player.y=g.y+10;player.dir='down';parts.length=0;steps.length=0;schoten.length=0;}
function grotCheck(){const p=player;if(p.flauw>0)return;
 if(scene){if(p.y>scene.h-12)gaGrotUit();return;}
 for(const g of grotten)if(Math.abs(p.x-g.x)<9&&p.y<g.y+1&&p.y>g.y-10){gaGrotIn(g);return;}}

// ============================================================ UPDATE (vanuit update() in wereld.script.js)
function updateAvontuur(dt){const p=player;
 dagT+=dt;updateVijanden(dt);updSchoten(dt);grotCheck();
 if(p.web>0)p.web-=dt;
 if(scene)for(const w of webben)if(w.g===scene.id&&Math.abs(w.x-p.x)<6&&Math.abs(w.y-p.y)<4)p.web=Math.max(p.web||0,0.6);
 for(const pl of plekken)if(pl.soort!=='grot'&&!pl.vrij&&pl.leden.every(w=>w.dood>0||w.weg>0)){pl.vrij=true;zweef(pl.naam+' VRIJ!','#f8b800');}
 for(const g of grotten)if(!g.vrij&&g.leden.every(w=>w.dood>0||w.weg>0)){g.vrij=true;zweef(g.naam+' VRIJ!','#f8b800');}}

// ============================================================ TEKENEN
function tekenStuk(st){const[sx,sy,sw,sh,ax,ay]=PLEK[st.s];ctx.drawImage(img.plekken,sx,sy,sw,sh,st.x-ax,st.y-ay,sw,sh);}
function tekenKist(k){const[sx,sy,sw,sh,ax,ay]=PLEK[k.open?'kist_open':'kist'];
 ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(k.x,k.y,7,2,0,0,7);ctx.fill();ctx.drawImage(img.plekken,sx,sy,sw,sh,k.x-ax,k.y-ay,sw,sh);
 if(!k.open&&k.plek.vrij&&Math.floor(tijd*3)%2){ctx.fillStyle='#fcfcfc';ctx.fillRect(k.x+3,k.y-14,1,3);ctx.fillRect(k.x+2,k.y-13,3,1);}}
function tekenWeb(w){ctx.globalAlpha=0.8;ctx.drawImage(img.buit,BUITVAK.web*12,0,12,10,w.x-6,w.y-7,12,10);ctx.globalAlpha=1;}
function tekenBuit(l){ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(l.x,l.y,5,2,0,0,7);ctx.fill();
 const yy=Math.round(l.y-7-l.z-(l.z===0?Math.round(Math.sin(l.bob)):0)),x=Math.round(l.x);
 if(l.buit==='goud'){for(let i=0;i<Math.min(3,l.n);i++){const cx=x-3+i*3,cy=yy+4-(i%2)*2;ctx.fillStyle='#000';ctx.fillRect(cx-1,cy-1,6,5);ctx.fillStyle='#ac7c00';ctx.fillRect(cx,cy,4,3);ctx.fillStyle='#f8b800';ctx.fillRect(cx,cy,3,2);ctx.fillStyle='#fce0a8';ctx.fillRect(cx,cy,1,1);}return;}
 ctx.drawImage(img.buit,BUITVAK[l.buit]*12,0,12,10,x-6,yy-1,12,10);}
function tekenSchoten(){for(const s of schoten){const x=Math.round(s.x),y=Math.round(s.y);
 if(s.soort==='pijl'){ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(s.vy,s.vx));ctx.drawImage(img.buit,0,0,12,10,-6,-5,12,10);ctx.restore();}
 else if(s.soort==='steen'){const h=Math.round(Math.sin(Math.min(1,s.t/1.0)*Math.PI)*14);ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(x,y+3,4,1.5,0,0,7);ctx.fill();ctx.drawImage(img.buit,12,0,12,10,x-6,y-8-h,12,10);}
 else{ctx.globalAlpha=0.9;ctx.drawImage(img.buit,24,0,12,10,x-6,y-5,12,10);ctx.globalAlpha=1;}}}
// alle vijanden: wolven via drawWolf, de rest uit vijanden_spritesheet.png
function tekenVijand(w){if(w.weg>0)return;if(w.type==='wolf'){drawWolf(w);return;}
 const V=VIJAND[w.type];let kol=0;
 if(w.dood===0){
  if(w.type==='wolvenleider')kol=w.st==='sprong'||w.st==='aanloop'?3:w.moving?[1,0,2,0][Math.floor(w.anim*4)%4]:0;
  else if(w.type==='raaf')kol=w.st==='duik'?3:Math.floor(w.anim)%2;
  else if(w.st==='aanval'||w.st==='mik'||w.st==='slag'||w.st==='storm'||(w.type==='vaettr'&&w.st==='loer'))kol=w.type==='zwijn'&&w.st==='storm'?[3,1][Math.floor(w.anim*3)%2]:3;
  else if(w.moving)kol=[1,0,2,0][Math.floor(w.anim*4)%4];}
 if(w.flash>0&&Math.floor(tijd*24)%2)return;
 const sch=V.schaduw||8;ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(w.x,w.y,w.type==='raaf'?Math.max(2,sch-w.z/6):sch,sch/3.2,0,0,7);ctx.fill();
 let x=Math.round(w.x-16),y=Math.round(w.y-30-w.z);
 if(w.type==='vaettr')y+=Math.round(Math.sin(tijd*3+w.hx)*1.5)-2;
 if(w.type==='zwijn'&&w.st==='snuif')x+=Math.floor(tijd*30)%2;
 if(w.type==='wolvenleider'){if(w.st==='aanloop')y+=1;if(w.st==='sprong')y-=2;}
 const rij=RIJ[w.type];
 ctx.save();ctx.globalAlpha=w.type==='vaettr'?w.alpha:1;
 if(w.dood>0){ctx.globalAlpha*=Math.max(0,1-w.dood/1.2);
  if(!V.voor){ctx.translate(x+16,y+30);ctx.rotate(w.face*Math.min(1.4,w.dood*5));ctx.translate(-16,-30);if(w.face<0){ctx.translate(32,0);ctx.scale(-1,1);}ctx.drawImage(img.vijanden,0,rij*32,32,32,0,0,32,32);}
  else ctx.drawImage(img.vijanden,0,rij*32,32,32,x,y+Math.round(w.dood*6),32,32);}
 else if(!V.voor&&w.face<0){ctx.translate(x+32,y);ctx.scale(-1,1);ctx.drawImage(img.vijanden,kol*32,rij*32,32,32,0,0,32,32);}
 else ctx.drawImage(img.vijanden,kol*32,rij*32,32,32,x,y,32,32);
 ctx.restore();
 if(w.st==='vlucht'&&Math.floor(tijd*4)%2){ctx.drawImage(img.log,0,0,12,8,Math.round(w.x-6),Math.round(w.y-34),12,8);}}   // de rover rent weg met je spullen
// voor draw() in de wereld: de plekken, kisten en (in de wereld) het spinnenweb op de speler
function plekEnts(ents){
 for(const st of stukken)if(st.g<0&&inBeeld(st.x,st.y,70))ents.push({y:st.y,d:()=>tekenStuk(st)});
 for(const k of kisten)if(k.g<0&&inBeeld(k.x,k.y))ents.push({y:k.y,d:()=>tekenKist(k)});}
function tekenWebOpSpeler(){const p=player;if(p.web>0&&p.flauw===0){ctx.globalAlpha=Math.min(1,p.web);ctx.drawImage(img.buit,24,0,12,10,Math.round(p.x-6),Math.round(p.y-12),12,10);ctx.globalAlpha=1;}}
// nacht: het beeld wordt donkerblauw
function nachtLaag(){const d=donker();if(d<=0||scene)return;ctx.fillStyle=`rgba(8,16,72,${0.5*d})`;ctx.fillRect(0,0,W,H);}

// --- de grot: vloer, alles wat er is, en het licht van je fakkel
const duisterC=document.createElement('canvas');duisterC.width=W/4;duisterC.height=H/4;const duisterCtx=duisterC.getContext('2d'),duisterImg=duisterCtx.createImageData(W/4,H/4);
const BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
function duister(){const d=duisterImg.data,cw=W/4,ch=H/4,px=(player.x-camX)/4,py=(player.y-10-camY)/4,ux=(scene.uit.x-camX)/4,uy=(scene.h-camY)/4;
 for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const dd=Math.min(Math.hypot(x+.5-px,(y+.5-py)*1.25),Math.hypot(x+.5-ux,(y+.5-uy)*1.6)+4);
  const a=Math.min(1,Math.max(0,(dd-11)/12)),q=a+(BAYER[y&3][x&3]/16-0.5)*0.35,v=q<0.33?0:q<0.7?0.55:0.93;d[(y*cw+x)*4+3]=Math.round(255*v);}
 duisterCtx.putImageData(duisterImg,0,0);ctx.drawImage(duisterC,0,0,W,H);}
function tekenGrot(){const g=scene;
 camX=Math.round(Math.max(0,Math.min(g.w-W,player.x-W/2)));camY=Math.round(Math.max(0,Math.min(g.h-H,player.y-12-H/2)));
 ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
 ctx.save();if(shake>0)ctx.translate(Math.round((Math.random()*2-1)*2),Math.round((Math.random()*2-1)*2));ctx.translate(-camX,-camY);
 ctx.drawImage(g.cv,0,0);
 for(const w of webben)if(w.g===g.id)tekenWeb(w);
 const ents=[];
 for(const k of kisten)if(k.g===g.id)ents.push({y:k.y,d:()=>tekenKist(k)});
 for(const w of vijanden)if(w.grot===g.id)ents.push({y:w.y,d:()=>tekenVijand(w)});
 for(const l of logs)if(l.g===g.id)ents.push({y:l.y,d:()=>tekenLog(l)});
 if(player.flauw===0)ents.push({y:player.y,d:()=>{drawPlayer();tekenWebOpSpeler();}});
 ents.sort((a,b)=>a.y-b.y).forEach(e=>e.d());
 tekenSchoten();
 for(const q of parts){ctx.fillStyle=q.c;ctx.fillRect(Math.round(q.x),Math.round(q.y),2,2);}
 ctx.restore();
 duister();
 ctx.save();ctx.translate(-camX,-camY);ctx.font=FONT;ctx.textAlign='center';ctx.textBaseline='alphabetic';
 for(const f of floats){ctx.fillStyle='#000';ctx.fillText(f.tekst,Math.round(f.x)+1,Math.round(f.y)+1);ctx.fillStyle=f.c;ctx.fillText(f.tekst,Math.round(f.x),Math.round(f.y));}
 ctx.restore();ctx.textAlign='left';
 if(bijKist()&&!bericht)hintTekst('ACTIE: KIST OPENEN');
 if(player.flauw>0){ctx.fillStyle=`rgba(0,0,0,${Math.min(1,(2.2-player.flauw)*1.5)})`;ctx.fillRect(0,0,W,H);ctx.font=FONT;ctx.textAlign='center';ctx.fillStyle='#fcfcfc';ctx.fillText('FLAUWGEVALLEN...',W/2,H/2);ctx.textAlign='left';}
 hud();tekstvak();}
function hintTekst(t){ctx.font=KLEIN;ctx.textAlign='center';ctx.textBaseline='top';const w=ctx.measureText(t).width+6;
 ctx.fillStyle='rgba(0,0,0,.75)';ctx.fillRect(Math.round(W/2-w/2),H-24,w,10);ctx.fillStyle='#fcfcfc';ctx.fillText(t,W/2,H-22);ctx.textAlign='left';ctx.font=FONT;}

// --- HUD: huiden, vachten en de huidige opdracht
function hudAvontuur(){ctx.font=KLEIN;ctx.textBaseline='top';let x=110;
 for(const[s,n]of[['huid',stand.huid],['vacht',stand.vacht]])if(n>0){ctx.drawImage(img.buit,BUITVAK[s]*12,0,12,10,x,4,12,10);ctx.fillStyle='#fcfcfc';ctx.fillText(''+n,x+12,8);x+=20;}
 const o=OPDRACHTEN[opdracht];
 if(opdrachtActief&&o){const klaar=opdrachtKlaar(o),t=(klaar?'TERUG NAAR DE HOOFDMAN!':o.hud(doelVan(o)));const w=ctx.measureText(t).width+8;
  ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(3,18,w,10);ctx.fillStyle=klaar&&Math.floor(tijd*3)%2?'#fcfcfc':'#f8b800';ctx.fillText(t,7,20);}
 // zon of maan
 const d=donker(),mx=W-12,my=20;
 const vorm=d>0.5?['..WWW..','.WW....','WW.....','WW.....','WW.....','.WW....','..WWW..']:['..YYY..','.YLYYY.','YLYYYYY','YYYYYYY','YYYYYYg','.YYYYg.','..ggg..'];
 const KL={W:'#fcfcfc',Y:'#f8b800',L:'#fce0a8',g:'#ac7c00'};
 ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(mx-1,my-1,9,9);
 vorm.forEach((r,j)=>[...r].forEach((c,i)=>{if(c!=='.'){ctx.fillStyle=KL[c];ctx.fillRect(mx+i,my+j,1,1);}}));   // zon of maan
 ctx.font=FONT;}

// --- kaart: plekken (alleen waar je al bent geweest; de mist ligt eroverheen)
function plekKaart(g,s,ox,oy){const R=Math.round;
 for(const p of plekken){const x=R(ox+p.x*s),y=R(oy+p.y*s);g.fillStyle='#000';
  if(p.soort==='dorp'){g.fillRect(x-1,y-6,2,8);g.fillRect(x,y-6,6,5);g.fillStyle='#d82800';g.fillRect(x+1,y-5,4,3);}
  else if(p.soort==='ruine'){g.fillRect(x-4,y-5,3,7);g.fillRect(x+2,y-3,3,5);g.fillStyle='#bcbcbc';g.fillRect(x-3,y-4,1,5);g.fillRect(x+3,y-2,1,3);}
  else{g.fillRect(x-4,y-4,9,6);g.fillStyle='#7c7c7c';g.fillRect(x-3,y-3,7,4);g.fillStyle='#000';g.fillRect(x-1,y-1,3,3);}
  if(p.vrij){g.fillStyle='#f8b800';g.fillRect(x-1,y+3,3,1);}}
 if(leider&&leider.dood===0&&leider.weg<=0){const h=holen[leider.hol],x=R(ox+h.x*s),y=R(oy+h.y*s);g.fillStyle='#fcfcfc';g.fillRect(x-1,y-5,3,1);}}

// ============================================================ TEST-OPTIES EN OEFENEILAND (?gevecht)
// Knoppen om snel te testen: barbaren terug, health vol en onkwetsbaar. Die staan in het hele spel.
function onkwetsbaar(){const c=document.getElementById('onkwetsbaar');return!!c&&c.checked;}
function barbarenTerug(){for(const p of plekken)if(p.soort==='dorp'){p.vrij=false;
 for(const w of p.leden){Object.assign(w,{x:w.hx,y:w.hy,hp:VIJAND[w.type].hp,st:'rust',t:0,dood:0,weg:0,flash:0,cd:0,moving:false});}}
 for(const k of kisten)if(k.plek.soort==='dorp')k.open=false;schoten.length=0;zweef('DE BARBAREN ZIJN TERUG!','#f83800');}
document.getElementById('barbaren').addEventListener('click',e=>{e.preventDefault();barbarenTerug();});
document.getElementById('heel').addEventListener('click',e=>{e.preventDefault();stand.health=100;zweef('HEALTH VOL','#f87858');});
if(GEVECHT){document.title='Vikingspel · Oefeneiland';
 const h=document.querySelector('h1');if(h)h.textContent='VIKING OEFENEILAND';
 const help=document.querySelector('p.help');
 if(help)help.innerHTML='Een klein eiland om te vechten. Rechts van ons dorp ligt een <b>barbarendorp</b> met 2 krijgers en 2 boogschutters. Hak met <kbd>SPATIE</kbd>: een krijger kan 6 klappen hebben, een boogschutter 3. Een klap onderbreekt hun aanval. In ons dorp ben je veilig. Versla ze allemaal, dan gaat de kist met 80 goud open. De <b>opslag</b> en de <b>kraam</b> staan er al: leg je spullen in de opslag (ACTIE voor de deur), want als je <b>flauwvalt</b> ben je alles kwijt wat je bij je hebt. Bij de kraam koop je eten voor health. BARBAREN TERUG zet het dorp opnieuw neer. <span id="zaadje"></span>';
 document.getElementById('zaadje').textContent='(eiland nummer '+ZAAD+')';
 bericht={naam:'Hoofdman',tekst:'De barbaren rechts van ons dorp plunderen onze boten. Laat ze zien wie hier de baas is! Leg eerst je spullen in de opslag: wie flauwvalt, verliest alles wat hij bij zich heeft.',t:9,x:player.x,y:player.y};}
