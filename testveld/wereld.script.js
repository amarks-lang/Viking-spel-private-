// Testveld dorp en bos: het vikingdorp in het midden, met willekeurig gegenereerde bossen eromheen.
// Hak hout en steen, bouw de stad stap voor stap op, en pas op voor wolven in het bos.
// Ruïnes, grotten, vijandige dorpen, de andere vijanden en de opdrachten staan in testveld/avontuur.js.
// Bouwen: python3 tools/bouw_wereld.py
const IMG={sheet:'data:image/png;base64,__SPELER__',vechten:'data:image/png;base64,__VECHTEN__',tree:'data:image/png;base64,__BOMEN__',log:'data:image/png;base64,__BLOKKEN__',
 crew:'data:image/png;base64,__CREW__',langhuis:'data:image/png;base64,__LANGHUIS__',hut:'data:image/png;base64,__HUT__',
 smidse:'data:image/png;base64,__SMIDSE__',opslag:'data:image/png;base64,__OPSLAG__',kraam:'data:image/png;base64,__KRAAM__',
 rots:'data:image/png;base64,__STENEN__',steen:'data:image/png;base64,__STEENBLOK__',wolf:'data:image/png;base64,__WOLF__',
 romp:'data:image/png;base64,__ROMP__',zeil:'data:image/png;base64,__ZEIL__',mini:'data:image/png;base64,__MINI__',
 aanbouw:'data:image/png;base64,__AANBOUW__',vijanden:'data:image/png;base64,__VIJANDEN__',
 plekken:'data:image/png;base64,__PLEKKEN__',buit:'data:image/png;base64,__BUIT__',
 zrow:'data:image/png;base64,__ROW__',zvijand:'data:image/png;base64,__ENEMY__',zeiland:'data:image/png;base64,__ISLAND__',zrots:'data:image/png;base64,__ROCK__',zton:'data:image/png;base64,__BARREL__'};
const cv=document.getElementById('game'),ctx=cv.getContext('2d');ctx.imageSmoothingEnabled=false;
const W=cv.width,H=cv.height;            // beeld 256x176
// Dit is het hele spel: dorp, bos, vijanden, werf en zee in één wereld.
// ?gevecht in de URL: een kleiner oefeneiland met alleen het barbarendorp, zonder wolven, ruïnes en grotten.
const GEVECHT=new URLSearchParams(location.search).has('gevecht');
// De wereld is één groot eiland: het land (LW x LH) met een rand zee van ZEE px eromheen.
const LW=GEVECHT?1000:1400,LH=GEVECHT?640:1040,ZEE=120,WW=LW+2*ZEE,WH=LH+2*ZEE;   // wereld, de camera volgt de speler
const DX=(LW-400)/2+ZEE,DY=(LH-288)/2+ZEE;              // het dorp (400x288) ligt in het midden
const DORP={x:LW/2+ZEE,y:LH/2+ZEE,rx:240,ry:175};   // open plek rond het dorp: hier groeit geen bos
const BARBAREN=GEVECHT?{x:DORP.x+330,y:DORP.y-50}:null;   // oefeneiland: hier ligt het barbarendorp. In het spel liggen de vijandige dorpen willekeurig.
const img={};let loaded=0;const NIMG=Object.keys(IMG).length;
for(const k in IMG){img[k]=new Image();img[k].onload=()=>{if(++loaded===NIMG)requestAnimationFrame(loop)};img[k].src=IMG[k];}
const FONT='8px "Press Start 2P", monospace',KLEIN='6px "Press Start 2P", monospace';

// ============================================================ DE STAD OPBOUWEN
// Er is geen vaste volgorde: bij elk gebouw dat nog niet staat, staat een bouwbord en jij kiest wat je bouwt.
// kosten = wat het kost, crew = hoeveel crewleden er extra kunnen slapen (je maximale crew).
// start:true = staat er al vanaf het begin. Je begint met 0 crew en 0 plekken: bouw huizen om crew te kunnen inhuren.
const BOUWLIJST=[
 {id:'langhuis',start:true,crew:0},
 {id:'hut1',  kosten:{hout:6},          crew:2},
 {id:'hut2',  kosten:{hout:6, steen:3}, crew:2},
 {id:'kraam', kosten:{hout:8, steen:2}, crew:0},
 {id:'opslag',kosten:{hout:10,steen:4}, crew:0},
 {id:'smidse',kosten:{hout:8, steen:8}, crew:0},
];
const BOUWTIJD=1.5;   // seconden timmeren

// --- gebouwen: anker = midden van de deurdrempel (zie CLAUDE.md, Dorp)
// voet = botsvlak op de grond, relatief aan het anker: [links, rechts, diepte naar achteren]
const BOUW={langhuis:{a:[43,62],voet:[-36,37,30],naam:'Langhuis'},hut:{a:[23,49],voet:[-18,19,22],naam:'Hut'},
 smidse:{a:[30,47],voet:[-27,27,20],naam:'Smidse'},opslag:{a:[20,52],voet:[-14,14,16],naam:'Opslag'},kraam:{a:[21,36],voet:[-19,20,12],naam:'Kraam'}};
const gebouwen=[
 {id:'langhuis',s:'langhuis',x:200,y:92},{id:'hut1',s:'hut',x:72,y:118},{id:'hut2',s:'hut',x:334,y:124},
 {id:'smidse',s:'smidse',x:322,y:214},{id:'opslag',s:'opslag',x:70,y:232},{id:'kraam',s:'kraam',x:196,y:196}]
 .map(g=>({...g,...BOUWLIJST.find(o=>o.id===g.id),x:g.x+DX,y:g.y+DY,bouw:0})).map(g=>({...g,klaar:!!g.start}));
const gebouw=id=>gebouwen.find(g=>g.id===id);
const voet=g=>{const v=BOUW[g.s].voet;return{x:g.x+v[0],y:g.y-v[2],w:v[1]-v[0],h:v[2]};};
const bouwplaatsen=()=>gebouwen.filter(g=>!g.klaar&&g.bouw<=0);          // hier staat een bouwbord
const maxCrew=()=>gebouwen.reduce((n,g)=>n+(g.klaar?g.crew||0:0),0);
const bordPos=g=>({x:g.x+BOUW[g.s].voet[1]+6,y:g.y+4});
const crewTekst=g=>g.crew?` (+${g.crew} crew)`:'';
const kostTekst=k=>Object.entries(k||{}).map(([m,n])=>n+' '+m).join(', ')||'niets';

// ============================================================ WILLEKEURIGE WERELD
// Een zaadje bepaalt het bos. Met ?seed=123 in de URL krijg je steeds hetzelfde bos.
const qs=new URLSearchParams(location.search);
const ZAAD=(+qs.get('seed'))||((Math.random()*1e6)|0);
document.getElementById('zaadje').textContent='(bos nummer '+ZAAD+')';
document.getElementById('nieuwbos').addEventListener('click',()=>{qs.set('seed',(Math.random()*1e6)|0);location.search=qs.toString();});
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const rnd=mulberry(ZAAD);
const hash=(x,y,s)=>{let h=(x*374761393+y*668265263+s*1442695041)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;};
function ruis(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
 const a=hash(xi,yi,s),b=hash(xi+1,yi,s),c=hash(xi,yi+1,s),d=hash(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
const fbm=(x,y,s)=>ruis(x,y,s)*0.65+ruis(x*2.1,y*2.1,s+7)*0.35;
const dorpAfst=(x,y)=>Math.hypot((x-DORP.x)/DORP.rx,(y-DORP.y)/DORP.ry);   // <1 = in de open plek
const veilig=(x,y)=>dorpAfst(x,y)<0.8;                                      // hier komen wolven niet
// bosdichtheid: hoger = bos; vlak bij het dorp is het altijd open
const BOSDREMPEL=0.5;
const dicht=(x,y)=>fbm(x/95,y/95,ZAAD)+Math.min(0.15,(dorpAfst(x,y)-1)*0.25);

// --- het eiland: een grillige vorm met schiereilanden en baaien, strand, ondiep water (waden kan) en diepe zee
// kust[]: 0 diepe zee, 1 ondiep, 2 schuimrand, 3 strand, 4 land
const ZDIEP=0,ONDIEP=1,SCHUIM=2,STRAND=3,LAND=4;
const kust=new Uint8Array(WW*WH);
{const cx=WW/2,cy=WH/2,rx=WW/2-30,ry=WH/2-30,T=0.22;
 for(let y=0;y<WH;y++)for(let x=0;x<WW;x++){const dx=(x-cx)/rx,dy=(y-cy)/ry,r=Math.hypot(dx,dy);
  // hoogte: aflopend naar de rand, met grote en kleine ruis (schiereilanden, baaien) en altijd land rond het dorp
  const wx=x+170*(ruis(x/260,y/260,ZAAD+21)-0.5),wy=y+170*(ruis(x/260+9,y/260,ZAAD+22)-0.5);   // vervormd: geen ronde vormen
  const v=1.05-r*r*1.25+1.0*(fbm(wx/280,wy/280,ZAAD+11)-0.5)+0.28*(ruis(x/80,y/80,ZAAD+12)-0.5)+0.04*(ruis(x/14,y/14,ZAAD+13)-0.5)
   +0.7*Math.max(0,1-dorpAfst(x,y)/1.7)-(r>0.97?(r-0.97)*8:0)
   +(BARBAREN?0.8*Math.max(0,1-Math.hypot((x-BARBAREN.x)/170,(y-BARBAREN.y)/120)):0);   // oefeneiland: ook land rond het barbarendorp
  kust[y*WW+x]=v>T+0.03?LAND:v>T?STRAND:v>T-0.05?ONDIEP:ZDIEP;}
 // losse stukjes land die niet aan het eiland vastzitten worden ondiepe zandbanken
 const vast=new Uint8Array(WW*WH),st=[Math.round(DORP.y)*WW+Math.round(DORP.x)];vast[st[0]]=1;
 while(st.length){const i=st.pop();for(const j of[i-1,i+1,i-WW,i+WW])if(j>=0&&j<WW*WH&&!vast[j]&&kust[j]>=STRAND){vast[j]=1;st.push(j);}}
 for(let i=0;i<WW*WH;i++)if(kust[i]>=STRAND&&!vast[i])kust[i]=ONDIEP;
 for(let y=1;y<WH-1;y++)for(let x=1;x<WW-1;x++){const i=y*WW+x;
  if(kust[i]===ONDIEP&&(kust[i-1]>=STRAND||kust[i+1]>=STRAND||kust[i-WW]>=STRAND||kust[i+WW]>=STRAND||kust[i-2]>=STRAND||kust[i+2]>=STRAND))kust[i]=SCHUIM;}}
const kustAt=(x,y)=>{x=Math.round(x);y=Math.round(y);return x<0||y<0||x>=WW||y>=WH?ZDIEP:kust[y*WW+x];};
// binnenland: dit punt en de punten eromheen zijn land (geen strand of water)
const binnen=(x,y,m)=>kustAt(x,y)===LAND&&kustAt(x-m,y)===LAND&&kustAt(x+m,y)===LAND&&kustAt(x,y-m*0.7)===LAND&&kustAt(x,y+m*0.7)===LAND;

// --- beek: ontspringt in het noorden van het eiland en stroomt naar zee, links of rechts van het dorp
const beekX0=rnd()<0.5||GEVECHT?ZEE+LW*0.13+rnd()*LW*0.1:WW-ZEE-LW*0.13-rnd()*LW*0.1,beekF=rnd()*6;
const cxAt=y=>beekX0+22*Math.sin(y/46+beekF)+9*Math.sin(y/17+beekF*2);
let BRON=0;while(BRON<WH-1&&!binnen(cxAt(BRON),BRON,30))BRON++;BRON+=30;   // de bron ligt een stuk landinwaarts
const WL=[],WR=[];for(let y=0;y<WH;y++){const c=cxAt(y),b=y<BRON?-1:Math.min(1,(y-BRON)/24);   // bij de bron is de beek nog smal
 WL[y]=b<0?-99:Math.round(c-2-5*b+Math.sin(y*0.3));WR[y]=b<0?-99:Math.round(c+2+5*b+Math.sin(y*0.37+1));}
const inBeek=(x,y)=>{y=Math.round(y);if(y<0||y>=WH)return false;return kustAt(x,y)>=STRAND&&x>=WL[y]+1&&x<=WR[y]-1;};
const inWater=(x,y)=>inBeek(x,y)||kustAt(x,y)<=SCHUIM;            // beek of zee (op zee waad je in het ondiepe)
const bijWater=(x,y,m)=>{y=Math.round(Math.max(0,Math.min(WH-1,y)));return x>=WL[y]-m&&x<=WR[y]+m;};

// --- steiger aan de zuidkust, onder het dorp: daar ligt de drakar
const STEIGER=(()=>{const x=196+DX;let y=444+DY;while(y<WH-1&&kustAt(x,y)>=LAND)y++;const strand=y;while(y<WH-1&&kustAt(x,y)>=STRAND)y++;
 return{x,strand,water:y,eind:y+30};})();
const opSteiger=(x,y)=>Math.abs(x-STEIGER.x)<=6&&y>=STEIGER.water-6&&y<=STEIGER.eind;
const DRAKAR={x:STEIGER.x+22,y:STEIGER.water+30};
// de scheepswerf: op het strand links van de steiger, het schip ligt evenwijdig aan de kust met de boeg naar het oosten
const WERF=(()=>{const x=STEIGER.x-40;let y=STEIGER.strand-40;   // zo ver naar zee als kan, maar met het hele schip nog op het droge
 for(;y<WH-1;y++)if([-22,-11,0,11,22].some(dx=>kustAt(x+dx,y+1)<STRAND))break;return{x,y};})();

// --- paden (in dorp-coördinaten, daarna verschoven)
const PADEN=[[[[200,90],[200,150],[150,156],[90,150],[72,124]],6],[[[200,150],[260,156],[318,146],[334,128]],6],[[[200,150],[200,200]],6],
 [[[226,160],[290,206],[322,218]],5],[[[150,156],[100,206],[72,236]],5],[[[200,200],[204,288],[210,380],[196,444]],6]]
 .map(([pts,r])=>[pts.map(([x,y])=>[x+DX,y+DY]),r]);
PADEN[PADEN.length-1][0].push([STEIGER.x,STEIGER.strand+3]);   // het pad loopt door tot het strand
const padMask=new Uint8Array(WW*WH);
for(const[pts,r]of PADEN)for(let i=0;i<pts.length-1;i++){const[x0,y0]=pts[i],[x1,y1]=pts[i+1];const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))+1;
 for(let k=0;k<=n;k++){const x=x0+(x1-x0)*k/n,y=y0+(y1-y0)*k/n,rr=r+Math.sin(x*0.3+y*0.2)*0.8;
  for(let yy=Math.floor(y-rr);yy<=y+rr;yy++)for(let xx=Math.floor(x-rr);xx<=x+rr;xx++){
   if(xx<0||yy<0||xx>=WW||yy>=WH)continue;if(((xx-x)/rr)**2+((yy-y)/(rr*0.8))**2<=1)padMask[yy*WW+xx]=1;}}}
const opPad=(x,y,m=0)=>{for(let dy=-m;dy<=m;dy+=Math.max(1,m))for(let dx=-m;dx<=m;dx+=Math.max(1,m)){const X=Math.round(x+dx),Y=Math.round(y+dy);
 if(X>=0&&Y>=0&&X<WW&&Y<WH&&padMask[Y*WW+X])return true;}return false;};
const opGebouwplek=(x,y,m)=>gebouwen.some(g=>{const v=voet(g);return x>v.x-m&&x<v.x+v.w+m&&y>v.y-m-30&&y<v.y+v.h+m;});

// --- bomen: soort hangt af van het bostype (naaldbos, loofbos, gemengd)
const KINDS=["eik","berk","spar","den","lijsterbes","esdoorn","appel","jong"];
const LEAF={eik:["#00a800","#005800","#b8f818"],berk:["#88d800","#007800","#d8f878"],spar:["#00783c","#004020","#58c878"],den:["#1a8c3c","#005028","#78d860"],
 lijsterbes:["#3cb030","#005800","#b8f818","#d82800"],esdoorn:["#e45c10","#a81000","#f8b800"],appel:["#00a800","#005800","#58d854","#d82800"],jong:["#20b820","#007800","#c8fc58"]};
const NAALD=[2,3],LOOF=[0,1,4,5,6],ALLE=[0,1,2,3,4,5,6];
const kies=a=>a[(rnd()*a.length)|0];
const trees=[],rocks=[],holen=[];
for(let gy=26;gy<WH;gy+=11)for(let gx=6;gx<WW;gx+=13){
 const x=Math.round(gx+(rnd()-0.5)*9),y=Math.round(gy+(rnd()-0.5)*7);
 if(x<10||x>WW-10||y>WH-4)continue;
 if(!binnen(x,y,10)||bijWater(x,y,10)||opPad(x,y,8)||opGebouwplek(x,y,12))continue;
 if(fbm(x/28,y/28,ZAAD+9)<0.3)continue;          // open plekjes in het bos
 const n=dicht(x,y),da=dorpAfst(x,y);
 let ok=n>BOSDREMPEL&&da>1;
 if(!ok&&da>0.75&&rnd()<0.025)ok=true;          // losse boom in de wei of aan de rand van het dorp
 if(!ok)continue;
 const b=fbm(x/170+40,y/170,ZAAD+3);              // bostype
 let k=b>0.58?kies(NAALD):b<0.42?kies(LOOF):kies(ALLE);
 if(n<BOSDREMPEL+0.04&&rnd()<0.35)k=7;             // jonge boompjes aan de bosrand
 trees.push({x,y,k,hp:4,shake:0,down:0});}
// de scheepswerf blijft vrij (achteraf weggehaald, zodat de rest van het bos per zaadje hetzelfde blijft)
const opWerf=(x,y,m=0)=>Math.abs(x-WERF.x)<48+m&&y>WERF.y-30-m&&y<WERF.y+32+m;
for(let i=trees.length-1;i>=0;i--)if(opWerf(trees[i].x,trees[i].y))trees.splice(i,1);
// rotsblokken: in rotsige stukken, in het bos met mos
for(let i=0;i<6000&&rocks.length<80;i++){
 const x=20+rnd()*(WW-40),y=30+rnd()*(WH-40);
 if(!binnen(x,y,14)||dorpAfst(x,y)<0.9||bijWater(x,y,12)||opPad(x,y,10))continue;
 if(fbm(x/80+90,y/80,ZAAD+5)<0.55&&rnd()>0.08)continue;
 if(trees.some(t=>Math.abs(t.x-x)<16&&Math.abs(t.y-y)<10)||rocks.some(r=>Math.hypot(r.x-x,r.y-y)<22))continue;
 rocks.push({x:Math.round(x),y:Math.round(y),soort:dicht(x,y)>BOSDREMPEL?1:0,hp:4,shake:0,leeg:0});}
for(let i=rocks.length-1;i>=0;i--)if(opWerf(rocks[i].x,rocks[i].y,8))rocks.splice(i,1);
// open plekken voor later: ruïnes en vijandige dorpen. Hier groeit geen bos en ligt geen hol.
const PLEKKEN=[];
for(let i=0;i<4000&&PLEKKEN.length<(GEVECHT?0:4);i++){const x=60+rnd()*(WW-120),y=60+rnd()*(WH-120);
 if(!binnen(x,y,70)||dorpAfst(x,y)<1.9||bijWater(x,y,40)||opPad(x,y,30)||Math.hypot(x-STEIGER.x,y-STEIGER.strand)<220)continue;
 if(PLEKKEN.some(q=>Math.hypot(q.x-x,q.y-y)<340))continue;PLEKKEN.push({x:Math.round(x),y:Math.round(y),r:50});}
for(const q of PLEKKEN){for(let i=trees.length-1;i>=0;i--)if(Math.hypot(trees[i].x-q.x,(trees[i].y-q.y)*1.3)<q.r)trees.splice(i,1);
 for(let i=rocks.length-1;i>=0;i--)if(Math.hypot(rocks[i].x-q.x,rocks[i].y-q.y)<q.r)rocks.splice(i,1);}
// wolvenholen: diep in het bos, ver van het dorp
{const kand=[];for(let i=0;i<900;i++){const x=40+rnd()*(WW-80),y=50+rnd()*(WH-90);
  if(!binnen(x,y,50)||dorpAfst(x,y)<1.5||bijWater(x,y,20)||Math.hypot(x-STEIGER.x,y-STEIGER.strand)<200||PLEKKEN.some(q=>Math.hypot(q.x-x,q.y-y)<q.r+90))continue;kand.push({x,y,n:dicht(x,y)});}
 kand.sort((a,b)=>b.n-a.n);
 for(const k of kand){if(holen.length>=(GEVECHT?0:5))break;if(holen.some(h=>Math.hypot(h.x-k.x,h.y-k.y)<180))continue;holen.push(k);}
 // rond het hol een open plekje, zodat de wolven kunnen bewegen
 for(const h of holen)for(let i=trees.length-1;i>=0;i--)if(Math.hypot(trees[i].x-h.x,(trees[i].y-h.y)*1.3)<30)trees.splice(i,1);}

// --- grond: gras, iets donkerder in het bos, zandpaden en de beek met oevers
const grond=document.createElement('canvas');grond.width=WW;grond.height=WH;
const MS=Math.ceil(WW/64);   // minikaart: ongeveer 64 pixels breed
const mini=document.createElement('canvas');mini.width=WW/MS;mini.height=WH/MS;
(()=>{const g=grond.getContext('2d');const d=g.createImageData(WW,WH);
 for(let y=0;y<WH;y++)for(let x=0;x<WW;x++){const i=(y*WW+x)*4;let c;
  const k=kust[y*WW+x];
  if(k<=SCHUIM)c=k===ZDIEP?[0,88,248]:[60,188,252];                     // zee (wordt elke frame overgetekend)
  else if(k===STRAND){const nat=kust[y*WW+x-1]<=SCHUIM||kust[y*WW+x+1]<=SCHUIM||kust[(y-1)*WW+x]<=SCHUIM||kust[(y+1)*WW+x]<=SCHUIM;
   c=nat?[228,168,104]:(x*7+y*13)%19===0?[228,168,104]:(x*5+y*11)%31===0?[252,252,252]:[252,224,168];}   // zand, nat aan de waterlijn
  else if(padMask[y*WW+x]){const rand=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{const X=x+a,Y=y+b;return X<0||Y<0||X>=WW||Y>=WH||!padMask[Y*WW+X];});
   c=rand||(x*5+y*3)%11===0?[196,136,72]:[228,168,104];if(!rand&&(x*13+y*7)%29===0)c=[252,224,168];}
  else{const bos=((x&3)===0&&(y&3)===0)?dicht(x,y)>BOSDREMPEL:null;
   c=((x>>3)+(y>>3))%2?[88,216,84]:[76,200,76];if((x*7+y*13)%37===0)c=[0,168,0];if((x*11+y*5)%97===0)c=[184,248,24];
   if(bos)c=[0,168,0];}
  d.data.set([...c,255],i);}
 g.putImageData(d,0,0);
 // oevers van de beek
 for(let y=BRON;y<WH;y++){if(kustAt(WL[y],y)<STRAND)continue;g.fillStyle='#ac7c00';g.fillRect(WL[y]-2,y,2,1);g.fillRect(WR[y]+1,y,2,1);
  g.fillStyle='#fce0a8';if(y%5!==0){g.fillRect(WL[y]-1,y,1,1);g.fillRect(WR[y]+1,y,1,1);}}
 for(let i=0;i<80;i++){const y=BRON+6+i*12+(i*7%5),left=i%2===0;if(y>=WH)break;const x=left?WL[y]-4:WR[y]+3;if(kustAt(x,y)!==LAND)continue;
  if(i%3===0){g.fillStyle='#000';g.fillRect(x-1,y-1,4,3);g.fillStyle='#bcbcbc';g.fillRect(x,y-1,2,2);g.fillStyle='#fcfcfc';g.fillRect(x,y-1,1,1);}
  else{g.fillStyle='#005800';g.fillRect(x,y-3,1,4);g.fillRect(x+2,y-4,1,5);g.fillStyle='#ac7c00';g.fillRect(x+2,y-5,1,2);}}
 // bloemetjes en steentjes in de wei
 for(let i=0;i<700;i++){const x=(rnd()*WW)|0,y=(rnd()*WH)|0;if(padMask[y*WW+x]||bijWater(x,y,4)||kust[y*WW+x]!==LAND)continue;
  if(i%5===0){g.fillStyle='#000';g.fillRect(x-1,y-1,4,3);g.fillStyle='#bcbcbc';g.fillRect(x,y-1,2,2);g.fillStyle='#fcfcfc';g.fillRect(x,y-1,1,1);}
  else{g.fillStyle=i%3?'#fcfcfc':'#f8b800';g.fillRect(x,y,1,1);g.fillRect(x+2,y+1,1,1);g.fillStyle='#00a800';g.fillRect(x,y+1,1,1);}}
 // de wolvenholen: aangestampte aarde met botjes
 for(const h of holen){g.fillStyle='#8c5018';g.beginPath();g.ellipse(h.x,h.y,16,8,0,0,7);g.fill();g.fillStyle='#c48848';g.beginPath();g.ellipse(h.x-2,h.y-1,12,5,0,0,7);g.fill();
  g.fillStyle='#fcfcfc';g.fillRect(h.x-6,h.y,4,1);g.fillRect(h.x-7,h.y-1,1,3);g.fillRect(h.x-2,h.y-1,1,3);g.fillRect(h.x+4,h.y-3,3,1);}
 // minikaart
 const m=mini.getContext('2d');m.drawImage(grond,0,0,WW/MS,WH/MS);
 m.fillStyle='#005800';for(const t of trees)m.fillRect((t.x/MS)|0,(t.y/MS-1)|0,1,1);
 m.fillStyle='#bcbcbc';for(const r of rocks)m.fillRect((r.x/MS)|0,(r.y/MS)|0,1,1);
 m.fillStyle='#3cbcfc';for(let y=BRON;y<WH;y+=MS)if(kustAt(WL[y],y)>=STRAND)m.fillRect(Math.round((WL[y]+WR[y])/2/MS),y/MS,1,1);})();

// ============================================================ DORPELINGEN
// rij in crew_lopen.png: 0 hoofdman, 1 speervechter, 2 berserker, 3 schildmuur, 4 schildmaagd, 5 runenmeester
// bij = het gebouw waar ze wonen: ze verschijnen pas als dat gebouw er staat
const npcs=[
 {naam:'Hoofdman',rij:0,x:176,y:104,bij:'langhuis',praat:hoofdman},
 {naam:'Speervechter',rij:1,x:236,y:110,bij:'langhuis',praat:huur,prijs:15},
 {naam:'Schildmuur',rij:3,x:252,y:118,bij:'langhuis',praat:huur,prijs:20},
 {naam:'Schildmaagd',rij:4,x:222,y:200,bij:'kraam',praat:kraam},
 {naam:'Berserker',rij:2,x:296,y:226,bij:'smidse',praat:huur,prijs:30,tip:()=>'Pas op in het bos: de wolven zijn brutaal deze winter.'},
 {naam:'Runenmeester',rij:5,x:358,y:140,bij:'hut2',praat:huur,prijs:25,tip:()=>['De runen zeggen: hak hout, verdien goud, eet goed.','Wolven jagen in roedels. Ren naar het dorp, daar komen ze niet.','Rotsblokken geven steen. Een goede bijl kan alles aan.',
  'Pas op voor de nacht: dan dwalen de bosgeesten rond. Ze verdwijnen en duiken opeens naast je op.','Een everzwijn stormt recht op je af. Stap opzij, dan knalt hij tegen een boom!','Rovers stelen je hout en steen. Versla ze voor ze wegrennen, dan krijg je alles terug.',
  'In de grotten wonen spinnen. Hun web plakt: dan loop je heel langzaam.','Zwijnenvlees maakt je sterk. Raap het op en je health gaat omhoog.','In het dorp kom je weer op krachten: daar groeit je health langzaam terug.','De smid maakt je bijl scherper en je schild sterker, als je goud en steen brengt.'][Math.random()*10|0]},
].map(n=>({...n,x:n.x+DX,y:n.y+DY}));
const npcHier=n=>!n.weg&&gebouw(n.bij).klaar;
const npcVoet=n=>({x:n.x-5,y:n.y-3,w:10,h:4});

// --- speler en spelstand
const START={x:DORP.x,y:DORP.y-30};
const player={x:START.x,y:START.y,dir:'down',face:1,moving:false,t:0,chop:0,hit:false,hurt:0,flauw:0,hakDir:'right',schild:false};
const SPEED=48,SPRINT=1.8;
const stand=GEVECHT?{hout:12,steen:6,goud:30,crew:0,health:100}:{hout:0,steen:0,goud:10,crew:0,health:70};
if(GEVECHT)for(const id of['opslag','kraam'])gebouw(id).klaar=true;   // testveld gevecht: opslag en kraam staan er al

// --- de opslag: wat je bij je draagt ben je kwijt als je flauwvalt. Wat in de opslag ligt, is veilig in het dorp.
// Bouwen, repareren, crew inhuren, eten kopen en opdrachten betalen gaat eerst met wat je bij je hebt en dan uit de opslag.
const opslag={hout:0,steen:0,goud:0,huid:0,vacht:0};
const DRAAG=['hout','steen','goud','huid','vacht'];
const DRAAGNAAM={hout:'hout',steen:'steen',goud:'goud',huid:'wolvenhuid',vacht:'berenvacht'};
const lijstTekst=o=>DRAAG.filter(m=>o[m]>0).map(m=>o[m]+' '+DRAAGNAAM[m]+(o[m]>1&&m==='huid'?'en':o[m]>1&&m==='vacht'?'en':'')).join(', ');
const heb=m=>(stand[m]||0)+(gebouw('opslag').klaar?opslag[m]||0:0);
function neem(m,n){const a=Math.min(stand[m]||0,n);stand[m]-=a;opslag[m]-=n-a;}
function bijOpslag(){const g=gebouw('opslag');return g.klaar&&Math.hypot(g.x-player.x,(g.y+2-player.y)*1.4)<18;}
function opslaan(){const mee={};for(const m of DRAAG){mee[m]=stand[m]||0;opslag[m]+=mee[m];stand[m]=0;}
 const t=lijstTekst(mee),inh=lijstTekst(opslag);
 if(t){zweef('OPGESLAGEN','#b8f818');shake=0.05;}
 return{naam:'Opslag',tekst:(t?`Je legt ${t} in de opslag. `:'Je hebt niets bij je om op te slaan. ')+(inh?`In de opslag ligt nu: ${inh}. Dit ben je niet kwijt als je flauwvalt.`:'De opslag is nog leeg.')};}
// flauwvallen: alles wat je bij je draagt ben je kwijt
function verliesAlles(){const weg={};for(const m of DRAAG){weg[m]=stand[m]||0;stand[m]=0;}return lijstTekst(weg);}
const logs=[],parts=[],floats=[],leaves=[],steps=[],rook=[],ripples=[],splash=[];
let stepDist=0,stepSide=1,rookT=0,tijd=0,flowT=0,rippleT=0,wetT=0,shake=0;
let bericht=null;   // {naam, tekst, t, x, y}

// de hoofdman geeft opdrachten (wolvenhuiden, ruïne vrijmaken, ...): zie OPDRACHTEN in testveld/avontuur.js
function hoofdman(){return opdrachtHoofdman();}
function huur(n){const tip=n.tip?n.tip()+' ':'';
 if(stand.crew>=maxCrew())return tip+`Ik wil wel mee, maar waar moet ik slapen? Bouw eerst een hut, dan is er plek voor crew.`;
 if(heb('goud')>=n.prijs){neem('goud',n.prijs);stand.crew++;n.weg=true;zweef('+1 crew','#3cbcfc');return `Ik vaar met je mee! (-${n.prijs} goud)`;}
 return tip+`Huur mij in voor ${n.prijs} goud. Dan vaar ik met je mee.`;}
function kraam(){
 if(stand.health>=100)return 'Je zit vol! Kom terug als je honger hebt.';
 if(heb('goud')>=5){neem('goud',5);stand.health=Math.min(100,stand.health+25);zweef('+25 health','#f87858');return 'Hier, verse vis en brood. Eet smakelijk! (-5 goud)';}
 return 'Eten kost 5 goud. Doe een opdracht voor de hoofdman, of zoek buit in ruines en grotten.';}
// ============================================================ DE SMIDSE: UPGRADES
// Bij de deur van de smidse koop je upgrades voor goud, hout, steen en huiden. ACTIE = aanbod zien, nog eens ACTIE = kopen
// (of het volgende aanbod als je te weinig hebt). Pas ze hier aan.
const SMID=[
 {id:'bijl',  naam:'Scherpe bijl',   kosten:{goud:60,steen:6},         tekst:'Je bijl doet 2 schade per slag aan vijanden, en een boom valt na 3 hakken.'},
 {id:'schild',naam:'IJzeren schild', kosten:{goud:50,hout:8,steen:6},  tekst:'Je schild houdt een bredere hoek tegen en je loopt er sneller mee.'},
 {id:'mantel',naam:'Bontmantel',     kosten:{goud:40,huid:3,vacht:1},  tekst:'Je krijgt een kwart minder schade op land.'},
 {id:'speren',naam:'Meer speren',    kosten:{goud:70,hout:12},         tekst:'Op zee gooi je 5 speren in plaats van 3, en elke speer doet 7 schade.'},
 {id:'romp',  naam:'IJzerbeslag',    kosten:{goud:80,hout:20,steen:8}, tekst:'De romp van je drakar krijgt een derde minder schade.'}];
const smid={};let smidKeus=0;
const bijlSchade=()=>smid.bijl?2:1;
const smidKost=k=>Object.entries(k).map(([m,n])=>n+' '+(m==='huid'?(n>1?'wolvenhuiden':'wolvenhuid'):m==='vacht'?(n>1?'berenvachten':'berenvacht'):m)).join(', ');
function bijSmidse(){const g=gebouw('smidse');return g.klaar&&Math.hypot(g.x-player.x,(g.y+2-player.y)*1.4)<18;}
function smidActie(){const open=SMID.filter(u=>!smid[u.id]);
 if(!open.length)return{naam:'Smidse',tekst:'Ik heb alles voor je gesmeed wat ik kan. Breng me later loot uit verre landen!'};
 const toont=bericht&&bericht.smid&&open.includes(bericht.smid)?bericht.smid:null;
 const mist=u=>Object.entries(u.kosten).filter(([m,n])=>heb(m)<n);
 if(toont&&!mist(toont).length){for(const[m,n]of Object.entries(toont.kosten))neem(m,n);smid[toont.id]=true;shake=0.15;zweef(toont.naam.toUpperCase()+'!','#f8b800');
  for(let i=0;i<14;i++)parts.push({x:player.x+(Math.random()*20-10),y:player.y-14,vx:(Math.random()*2-1)*50,vy:-30-Math.random()*40,life:0.5,c:i%2?'#f8b800':'#fcfcfc'});
  return{naam:'Smidse',tekst:`Klaar: ${toont.naam}! ${toont.tekst}`};}
 const i=toont?(open.indexOf(toont)+1)%open.length:smidKeus%open.length;smidKeus=i+1;const u=open[i],m=mist(u);
 return{naam:'Smidse',smid:u,tekst:`${u.naam}: ${u.tekst} Kost ${smidKost(u.kosten)}.`+(m.length?` Je mist nog ${smidKost(Object.fromEntries(m.map(([k,n])=>[k,n-heb(k)])))}. ACTIE: iets anders.`:' Druk nog eens op ACTIE om te kopen.')};}
function zweef(t,c,x=player.x,y=player.y-26){floats.push({x,y,t:1.2,tekst:t,c});}
function bouwen(g){const v={g,kosten:g.kosten};
 const gratis=document.getElementById('gratis').checked,k=v.kosten||{};
 const tekort=Object.entries(k).filter(([m,n])=>heb(m)<n);
 if(!gratis&&tekort.length)return {naam:'Bouwbord',tekst:`Hier kan een ${BOUW[v.g.s].naam.toLowerCase()} komen${crewTekst(g)}. Nodig: ${kostTekst(k)}. Je mist nog ${tekort.map(([m,n])=>(n-heb(m))+' '+m).join(' en ')}.`};
 if(!gratis)for(const[m,n]of Object.entries(k))neem(m,n);
 v.g.bouw=BOUWTIJD;return {naam:'Bouwbord',tekst:`Je bouwt een ${BOUW[v.g.s].naam.toLowerCase()}!${g.crew?` Er is straks plek voor ${g.crew} crew meer.`:''}`};}

// ============================================================ VIJANDEN
// Elk vijandtype krijgt hier zijn eigen waarden. Nu alleen de wolf; meer types volgen later.
const VIJAND={
 wolf:{hp:3,rust:18,jacht:62,sprong:150,schade:6,zicht:100,opgeven:170,terug:30},
};   // de andere vijanden staan in testveld/avontuur.js
const vijanden=[];
function maakRoedel(h,hi){const n=2+(rnd()<0.5?1:0);
 for(let i=0;i<n;i++)vijanden.push({type:'wolf',hol:hi,x:h.x+(i-1)*12,y:h.y+4+(i%2)*6,rij:i===0?1:0,hp:VIJAND.wolf.hp,
  st:'rust',t:rnd()*2,face:rnd()<0.5?1:-1,anim:0,cd:0,flash:0,dood:0,weg:0,doel:null,hoek:i*2.1+rnd(),moving:false});}
holen.forEach(maakRoedel);
const wolfVoet=(x,y)=>({x:x-6,y:y-3,w:12,h:4});
function wolfVrij(w,x,y){return vrij(w,x,y);}   // vrij() staat in testveld/avontuur.js
function wolfStap(w,dx,dy,sp,dt){const n=Math.hypot(dx,dy);if(n<0.01){w.moving=false;return;}
 dx/=n;dy/=n;const nx=w.x+dx*sp*dt,ny=w.y+dy*sp*dt;let ok=false;
 if(wolfVrij(w,nx,ny)){w.x=nx;w.y=ny;ok=true;}
 else if(wolfVrij(w,nx,w.y)){w.x=nx;ok=true;}else if(wolfVrij(w,w.x,ny)){w.y=ny;ok=true;}
 else{const zx=-dy*w.face,zy=dx*w.face;if(wolfVrij(w,w.x+zx*sp*dt,w.y+zy*sp*dt)){w.x+=zx*sp*dt;w.y+=zy*sp*dt;ok=true;}else w.face*=-1;} // om een boom heen
 w.moving=ok;if(Math.abs(dx)>0.2)w.face=Math.sign(dx);if(ok)w.anim+=dt*(sp/30);}
function updateWolf(w,dt){const V=VIJAND[w.type],p=player;
 if(w.weg>0){w.weg-=dt;if(w.weg<=0){const h=holen[w.hol];if(Math.hypot(p.x-h.x,p.y-h.y)>150){w.x=h.x;w.y=h.y+4;w.hp=V.hp;w.st='rust';w.dood=0;}else w.weg=3;}return;}
 if(w.dood>0){w.dood+=dt;if(w.dood>1.2){w.dood=0;w.weg=V.terug;}return;}
 w.flash=Math.max(0,w.flash-dt);w.t-=dt;w.cd-=dt;
 const dx=p.x-w.x,dy=p.y-w.y,dp=Math.hypot(dx,dy),h=holen[w.hol];
 const kanJagen=p.flauw===0&&!veilig(p.x,p.y)&&!scene;
 switch(w.st){
  case 'rust':
   if(kanJagen&&dp<V.zicht){for(const o of vijanden)if(o.hol===w.hol&&o.st==='rust'&&o.dood===0&&o.weg<=0){o.st='alarm';o.t=0.5+Math.random()*0.3;}break;}
   if(w.huil>0){w.huil-=dt;w.moving=false;break;}
   if(!w.doel||w.t<=0||Math.hypot(w.doel[0]-w.x,w.doel[1]-w.y)<4){const a=Math.random()*6.28;w.doel=[h.x+Math.cos(a)*36,h.y+Math.sin(a)*22];w.t=2+Math.random()*3;
    if(Math.random()<0.15)w.huil=1.6;}
   wolfStap(w,w.doel[0]-w.x,w.doel[1]-w.y,V.rust,dt);break;
  case 'alarm':   // even huilen: de roedel heeft je gezien
   w.moving=false;w.face=Math.sign(dx)||w.face;if(w.t<=0){w.st='jacht';w.cd=0.6+Math.random()*0.8;}break;
  case 'jacht':{
   if(!kanJagen||dp>V.opgeven){w.st='terug';w.t=0;break;}
   // de roedel omsingelt je: ieder komt van een eigen kant, dichtbij gaat er één tegelijk in de aanval
   const tx=dp>34?p.x+Math.cos(w.hoek+tijd*0.4)*24:p.x,ty=dp>34?p.y+Math.sin(w.hoek+tijd*0.4)*14:p.y;
   if(dp<30&&w.cd<=0&&!vijanden.some(o=>o!==w&&(o.st==='aanloop'||o.st==='sprong'))){w.st='aanloop';w.t=0.35;w.face=Math.sign(dx)||w.face;w.sprong=[dx/dp,dy/dp];break;}
   if(dp<16){w.moving=false;w.face=Math.sign(dx)||w.face;break;}
   wolfStap(w,tx-w.x,ty-w.y,V.jacht,dt);break;}
  case 'aanloop':   // ineengedoken, klaar om te springen
   w.moving=false;if(w.t<=0){w.st='sprong';w.t=0.26;}break;
  case 'sprong':{
   const[sx,sy]=w.sprong;const nx=w.x+sx*V.sprong*dt,ny=w.y+sy*V.sprong*dt;if(wolfVrij(w,nx,ny)){w.x=nx;w.y=ny;}
   if(p.hurt<=0&&Math.hypot(p.x-w.x,(p.y-w.y)*1.4)<11){raakSpeler(V.schade,w);w.st='afstand';w.t=0.5;break;}
   if(w.t<=0){w.st='afstand';w.t=0.4;}break;}
  case 'afstand':   // na een sprong even terug, dan opnieuw
   wolfStap(w,-dx,-dy,40,dt);if(w.t<=0){w.st='jacht';w.cd=1+Math.random()*1.2;}break;
  case 'terug':
   if(kanJagen&&dp<V.zicht*0.7){w.st='jacht';break;}
   wolfStap(w,h.x-w.x,h.y-w.y,40,dt);if(Math.hypot(h.x-w.x,h.y-w.y)<14||w.t<-12){w.st='rust';w.t=0;}break;}}
function raakWolf(w){if(w.dood>0||w.weg>0)return;w.hp-=bijlSchade();w.flash=0.3;shake=0.1;
 const a=Math.atan2(w.y-player.y,w.x-player.x);for(let i=0;i<8;i++)if(wolfVrij(w,w.x+Math.cos(a)*1.5,w.y+Math.sin(a)*1.5)){w.x+=Math.cos(a)*1.5;w.y+=Math.sin(a)*1.5;}
 for(let i=0;i<6;i++)parts.push({x:w.x+(Math.random()*8-4),y:w.y-8,vx:(Math.random()*2-1)*40,vy:-Math.random()*40,life:0.4,c:i%2?'#bcbcbc':'#7c7c7c'});
 if(w.hp<=0){sterf(w);
  for(const o of vijanden)if(o!==w&&o.hol===w.hol&&o.dood===0&&o.weg<=0&&(o.st==='jacht'||o.st==='alarm')&&Math.random()<0.5){o.st='terug';o.t=0;} // soms schrikt de roedel
 } else {w.st='afstand';w.t=0.45;}}
// het schild houdt alles tegen wat van voren komt (binnen zo'n 70 graden van de kant waar je schild naar wijst)
function schildBlokt(bx,by){const p=player;if(!p.schild)return false;const[ux,uy]=KDIR[p.dir]||[0,1],n=Math.hypot(ux,uy),
 vx=bx-p.x,vy=by-p.y,m=Math.hypot(vx,vy)||1;return (ux*vx+uy*vy)/(n*m)>(smid.schild?0:0.33);}   // ijzeren schild: zo'n 90 graden
function blok(bx,by){const p=player;p.hurt=0.25;zweef('BLOK!','#fcfcfc');shake=0.08;
 const[ux,uy]=KDIR[p.dir]||[0,1],n=Math.hypot(ux,uy);
 for(let i=0;i<6;i++)parts.push({x:p.x+ux/n*8,y:p.y-8+uy/n*5,vx:(Math.random()*2-1)*50,vy:-Math.random()*50,life:0.3,c:i%2?'#f8b800':'#fcfcfc'});
 const a=Math.atan2(p.y-by,p.x-bx);for(let i=0;i<4;i++){const nx=p.x+Math.cos(a)*1,ny=p.y+Math.sin(a)*1;if(!blocked(nx,ny)){p.x=nx;p.y=ny;}}}
function raakSpeler(dmg,bron){const p=player;if(schildBlokt(bron.x,bron.y)){blok(bron.x,bron.y);return;}if(onkwetsbaar())dmg=0;else if(smid.mantel)dmg=Math.max(1,Math.round(dmg*0.75));stand.health=Math.max(0,stand.health-dmg);p.hurt=0.9;shake=0.25;zweef('-'+dmg,'#f83800');
 const a=Math.atan2(p.y-bron.y,p.x-bron.x);for(let i=0;i<10;i++){const nx=p.x+Math.cos(a)*1.4,ny=p.y+Math.sin(a)*1.4;if(!blocked(nx,ny)){p.x=nx;p.y=ny;}}}

// ============================================================ INVOER (zelfde als het testveld lopen)
const keys={};const map={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'chop',KeyJ:'chop',KeyE:'chop',ShiftLeft:'run',ShiftRight:'run',KeyQ:'schild',KeyK:'schild',KeyR:'repair'};
let actieDruk=false;
addEventListener('keydown',e=>{if(e.code==='KeyM'){e.preventDefault();if(!e.repeat)kaartWissel();return;}if(kaart.open||aanZee&&zee.kaart.open)return;const k=map[e.code];if(k){if(k==='chop'&&!e.repeat)actieDruk=true;if(!e.repeat&&(k==='up'||k==='down'))zeeTik[k]=true;keys[k]=true;e.preventDefault();}});
addEventListener('keyup',e=>{const k=map[e.code];if(k){keys[k]=false;e.preventDefault();}});
document.querySelectorAll('.acts button[data-k]').forEach(b=>{const k=b.dataset.k;
 const on=e=>{e.preventDefault();if(k==='chop')actieDruk=true;keys[k]=true;b.classList.add('on')},off=e=>{e.preventDefault();keys[k]=false;b.classList.remove('on')};
 b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off);});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
// de muis: linkerknop = slaan (vasthouden blijft slaan), rechterknop = schild (vasthouden). Je richt op de muis.
const doek=document.getElementById('game'),muis={x:0,y:0,op:false};
function muisPlek(e){const r=doek.getBoundingClientRect();muis.x=(e.clientX-r.left)*W/r.width;muis.y=(e.clientY-r.top)*H/r.height;}
doek.addEventListener('mousedown',e=>{if(kaart.open)return;muisPlek(e);muis.op=true;e.preventDefault();
 if(e.button===0){keys.slaan=true;slaDruk=true;}else if(e.button===2)keys.muisSchild=true;});
doek.addEventListener('mousemove',muisPlek);
addEventListener('mouseup',e=>{if(e.button===0)keys.slaan=false;else if(e.button===2)keys.muisSchild=false;});
doek.addEventListener('contextmenu',e=>e.preventDefault());
let slaDruk=false;
// de richting (een van de acht) van de speler naar de muis
function muisRichting(){const p=player,dx=camX+muis.x-p.x,dy=camY+muis.y-(p.y-8);return richting8(dx,dy);}
function richting8(dx,dy){const a=Math.round(Math.atan2(dy,dx)/(Math.PI/4));return['right','downright','down','downleft','left','upleft','up','upright'][(a+8)%8];}

// ============================================================ KAART (M) MET FOG OF WAR
// Je ziet op de kaart alleen wat je al hebt gezien. Code in testveld/kaart.js.
const ZICHT=80;
const kaart=maakKaart({ww:WW,wh:WH,w:W,h:H,tekenGrond(g,s){
 const mw=Math.round(WW*s),mh=Math.round(WH*s),d=g.createImageData(mw,mh);
 for(let py=0;py<mh;py++)for(let px=0;px<mw;px++){const x=(px+.5)/s,y=(py+.5)/s,X=Math.min(WW-1,x|0),Y=Math.min(WH-1,y|0);let c;
  const k=kustAt(x,y);
  if(k===ZDIEP)c=(px*5+py*3)%11?[0,88,248]:[60,188,252];
  else if(k<=SCHUIM)c=[60,188,252];
  else if(k===STRAND)c=[252,224,168];
  else if(inWater(x,y))c=(px+py*3)%7?[0,88,248]:[60,188,252];
  else if(bijWater(x,y,2))c=[252,224,168];
  else if(padMask[Y*WW+X])c=[228,168,104];
  else if(dicht(x,y)>BOSDREMPEL)c=[0,168,0];
  else c=(px*7+py*13)%23===0?[184,248,24]:[88,216,84];
  d.data.set([...c,255],(py*mw+px)*4);}
 g.putImageData(d,0,0);
 const R=Math.round;
 for(const t of trees){const x=R(t.x*s),y=R(t.y*s);g.fillStyle='#005800';g.fillRect(x-1,y-2,2,2);g.fillStyle='#4cc44c';g.fillRect(x-1,y-2,1,1);}
 for(const r of rocks){const x=R(r.x*s),y=R(r.y*s);g.fillStyle='#000';g.fillRect(x-1,y-1,3,3);g.fillStyle='#bcbcbc';g.fillRect(x-1,y-1,2,1);g.fillStyle='#7c7c7c';g.fillRect(x,y,1,1);}
 for(const h of holen){const x=R(h.x*s),y=R(h.y*s);g.fillStyle='#000';g.fillRect(x-3,y-2,7,4);g.fillStyle='#8c5018';g.fillRect(x-2,y-1,5,2);g.fillStyle='#fcfcfc';g.fillRect(x-1,y-1,1,1);g.fillRect(x+1,y,1,1);}}});
function kaartWissel(){if(aanZee){zee.kaart.wissel();for(const k in keys)keys[k]=false;document.getElementById('bkaart').classList.toggle('on',zee.kaart.open);return;}kaart.wissel();for(const k in keys)keys[k]=false;document.getElementById('bkaart').classList.toggle('on',kaart.open);}
document.getElementById('bkaart').addEventListener('click',e=>{e.preventDefault();kaartWissel();});
const KDIR={down:[0,1],up:[0,-1],left:[-1,0],right:[1,0],downright:[1,1],downleft:[-1,1],upright:[1,-1],upleft:[-1,-1]};
function kaartTekenen(){const[dx,dy]=KDIR[player.dir]||[0,1];kaart.teken(ctx,{x:scene?scene.x:player.x,y:scene?scene.y:player.y,dx,dy,extra(g,s,ox,oy){const R=Math.round;plekKaart(g,s,ox,oy);
 for(const b of gebouwen)if(b.klaar){const x=R(ox+b.x*s),y=R(oy+b.y*s);   // huisje: dak en muur
  g.fillStyle='#000';g.fillRect(x-4,y-6,9,7);g.fillStyle='#d82800';g.fillRect(x-3,y-5,7,2);g.fillStyle='#f8b800';g.fillRect(x-3,y-3,7,3);g.fillStyle='#503000';g.fillRect(x,y-2,1,2);}
 if(Math.floor(performance.now()/400)%2)for(const b of bouwplaatsen()){const x=R(ox+b.x*s),y=R(oy+b.y*s);g.fillStyle='#000';g.fillRect(x-3,y-4,7,5);g.fillStyle='#fcfcfc';g.fillRect(x-2,y-3,5,3);}
 for(const w of vijanden)if(!scene&&w.grot<0&&w.dood===0&&zichtbaar(w)&&w.weg<=0&&Math.hypot(w.x-player.x,w.y-player.y)<ZICHT){const x=R(ox+w.x*s),y=R(oy+w.y*s);g.fillStyle='#000';g.fillRect(x-2,y-2,5,4);g.fillStyle='#7c7c7c';g.fillRect(x-1,y-1,3,2);}}});}
const pad=document.querySelector('.dpad'),$=id=>document.getElementById(id),padB={up:$('bu'),down:$('bd'),left:$('bl'),right:$('br')};let padId=null;
function padSet(e){const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
 const st={up:false,down:false,left:false,right:false};
 if(Math.hypot(x,y)>10){const s=Math.round(Math.atan2(y,x)/(Math.PI/4));const a=(s+8)%8;
  st.right=a===0||a===1||a===7;st.down=a>=1&&a<=3;st.left=a>=3&&a<=5;st.up=a>=5&&a<=7;}
 for(const k in st){keys[k]=st[k];padB[k].classList.toggle('on',st[k]);}}
function padOff(e){if(e.pointerId!==padId)return;padId=null;for(const k in padB){keys[k]=false;padB[k].classList.remove('on');}}
pad.style.touchAction='none';
pad.addEventListener('pointerdown',e=>{e.preventDefault();padId=e.pointerId;pad.setPointerCapture(e.pointerId);padSet(e);});
pad.addEventListener('pointermove',e=>{if(e.pointerId===padId)padSet(e);});
pad.addEventListener('pointerup',padOff);pad.addEventListener('pointercancel',padOff);
const hb=document.getElementById('hitbox'),slow=document.getElementById('slow');
let runToggle=false;const brun=document.getElementById('brun');brun.addEventListener('click',()=>{runToggle=!runToggle;brun.setAttribute('aria-pressed',runToggle)});

// ============================================================ BOTSING
const trunk=t=>({x:t.x-4,y:t.y-3,w:8,h:4});
const rotsVoet=r=>({x:r.x-9,y:r.y-5,w:18,h:6});
const feet=(x,y)=>({x:x-5,y:y-3,w:10,h:4});
const hits=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const bordVoet=g=>{const b=bordPos(g);return{x:b.x-2,y:b.y-2,w:4,h:3};};
const drakarVoet={x:DRAKAR.x-8,y:DRAKAR.y-22,w:16,h:30};
const werfVoet={x:WERF.x-20,y:WERF.y-7,w:40,h:7};
function blocked(x,y){if(scene)return !grotVrij(scene,feet(x,y));if(x<8||x>WW-8||y<20||y>WH-2)return true;const f=feet(x,y);
 if(!opSteiger(x,y)&&(kustAt(x,y)===ZDIEP||kustAt(x-4,y)===ZDIEP||kustAt(x+4,y)===ZDIEP)||boot.opWater&&hits(f,drakarVoet)||boot.fase>=0&&!boot.opWater&&hits(f,werfVoet))return true;
 return trees.some(t=>t.down===0&&Math.abs(t.x-x)<12&&hits(f,trunk(t)))||rocks.some(r=>r.hp>0&&hits(f,rotsVoet(r)))||
  gebouwen.some(g=>g.klaar&&hits(f,voet(g)))||obstakels.some(o=>hits(f,o))||npcs.some(n=>npcHier(n)&&hits(f,npcVoet(n)))||bouwplaatsen().some(g=>hits(f,bordVoet(g)));}

// wat ligt er voor de bijl? bomen, rotsen en wolven
function doelVoorBijl(){const p=player;let best=null,bd=1e9;
 if(scene){for(const w of vijanden)if(w.dood===0&&w.weg<=0&&hier(w)){const vw=VIJAND[w.type].breed||(VIJAND[w.type].voet||[12])[0];const dx=w.x-p.x,dy=w.y-p.y;if(Math.abs(dy)<14&&Math.abs(dx)<16+vw/2){const d=Math.abs(dx)+Math.abs(dy);if(d<bd){bd=d;best={o:w,soort:'wolf'};}}}return best;}
 const kijk=(o,soort,mx,my)=>{const dx=o.x-p.x,dy=o.y-p.y;if(Math.abs(dy)<my&&Math.abs(dx)<mx){const d=Math.abs(dx)+Math.abs(dy);if(d<bd){bd=d;best={o,soort};}}};
 for(const t of trees)if(t.down===0)kijk(t,'boom',20,10);
 for(const r of rocks)if(r.hp>0)kijk(r,'rots',22,11);
 for(const w of vijanden)if(w.dood===0&&w.weg<=0&&hier(w))kijk(w,'wolf',16+(VIJAND[w.type].breed||(VIJAND[w.type].voet||[12])[0])/2,14);
 return best;}
// wat raakt de bijl als je in richting dir slaat? Alles in een strook voor je, het dichtstbij eerst.
function doelInRichting(dir){const p=player,[ux0,uy0]=KDIR[dir]||[1,0],n=Math.hypot(ux0,uy0),ux=ux0/n,uy=uy0/n;let best=null,bd=1e9;
 const kijk=(o,soort,bereik,breed)=>{const vx=o.x-p.x,vy=(o.y-p.y)*1.3,langs=vx*ux+vy*uy,dwars=Math.abs(vx*uy-vy*ux);
  if(langs>-3&&langs<bereik&&dwars<breed){const d=langs+dwars*0.5;if(d<bd){bd=d;best={o,soort};}}};
 const vw=w=>VIJAND[w.type].breed||(VIJAND[w.type].voet||[12])[0];
 if(!scene){for(const t of trees)if(t.down===0)kijk(t,'boom',22,12);for(const r of rocks)if(r.hp>0)kijk(r,'rots',24,14);}
 for(const w of vijanden)if(w.dood===0&&w.weg<=0&&hier(w))kijk(w,'wolf',18+vw(w)/2,10+vw(w)/2);
 return best;}
function zetRichting(dir){const p=player;p.hakDir=dir;p.dir=dir;if(dir.includes('right'))p.face=1;else if(dir.includes('left'))p.face=-1;}
function begin_hak(dir){const p=player;p.chop=0.0001;p.schild=false;
 if(!dir){const d=doelInRichting(p.dir)?null:doelVoorBijl();dir=d?richting8(d.o.x-p.x,(d.o.y-p.y)*1.3):p.dir;}zetRichting(dir);}   // toetsenbord: eerst waar je heen kijkt, anders het dichtstbij
function nearestNpc(){let best=null,bd=22;
 for(const n of npcs){if(!npcHier(n))continue;const d=Math.hypot(n.x-player.x,(n.y-player.y)*1.4);if(d<bd){bd=d;best=n;}}return best;}
function bijDrakar(){return boot.opWater&&Math.hypot(DRAKAR.x-player.x,(DRAKAR.y-12-player.y)*1.2)<26;}
function bijWerf(){return !boot.opWater&&Math.hypot(WERF.x-player.x,(WERF.y-3-player.y)*1.4)<30;}
function bijBord(){let best=null,bd=20;for(const g of bouwplaatsen()){const b=bordPos(g),d=Math.hypot(b.x-player.x,(b.y-player.y)*1.4);if(d<bd){bd=d;best=g;}}return best;}

function hak(){const p=player,d=doelInRichting(p.hakDir);if(!d)return;const o=d.o;
 if(d.soort==='wolf'){raakVijand(o);return;}
 if(d.soort==='rots'){o.hp--;o.shake=0.2;
  for(let i=0;i<6;i++)parts.push({x:o.x+(Math.random()*10-5),y:o.y-6-Math.random()*6,vx:(Math.random()*2-1)*50,vy:-Math.random()*60,life:0.4,c:i%3?'#bcbcbc':'#fcfcfc'});
  parts.push({x:o.x-(o.x-p.x)*0.3,y:o.y-8,vx:0,vy:-10,life:0.15,c:'#f8b800'});   // vonk
  if(o.hp===2||o.hp===0)for(let i=0;i<(o.hp?1:2);i++)logs.push({steen:o.soort,x:o.x+(Math.random()*16-8),y:o.y+4+Math.random()*5,z:6,vz:35,bob:0});
  if(o.hp<=0)o.leeg=40;return;}
 o.hp-=smid.bijl&&o.hp===4?2:1;o.shake=0.2;   // scherpe bijl: de eerste hak telt dubbel
 for(let i=0;i<4;i++)parts.push({x:o.x+(Math.random()*6-3),y:o.y-4-Math.random()*8,vx:(Math.random()*2-1)*40,vy:-Math.random()*50,life:0.5,c:'#fce0a8'});
 const nLeaves=o.hp>=1?[0,14,12,10][4-o.hp]||10:4;
 for(let i=0;i<nLeaves;i++)leaves.push({x:o.x+(Math.random()*26-13),y:o.y-36+Math.random()*20,gy:o.y-2+Math.random()*10,vx:(Math.random()*2-1)*6,vy:6+Math.random()*8,ph:Math.random()*6,life:4+Math.random()*2,c:LEAF[KINDS[o.k]][Math.random()*LEAF[KINDS[o.k]].length|0]});
 if(o.hp<=0){o.down=Infinity;o.hp=4;   // een omgehakte boom komt niet terug: de stronk blijft
 for(let i=0;i<2;i++)logs.push({k:o.k,x:o.x+(i?10:-10)+Math.random()*4,y:o.y+4+Math.random()*6,z:8,vz:40,bob:Math.random()*6});}}

// ============================================================ DE DRAKAR: BOUWEN, TE WATER LATEN EN REPAREREN
// Op de werf bouw je de drakar in vijf fasen (sprites: tools/drakar.py, drakar_aanbouw.png). Daarna laat je hem te water;
// hij ligt dan aan de steiger met je crew aan boord. Raakt hij kapot, dan repareer je hem daar met hout (1 hout per +5).
const DRAKAR_BOUW=[
 {naam:'de kiel',kosten:{hout:8},tekst:'Je legt de kiel op de bokken en zet de voor- en achtersteven erop.'},
 {naam:'de spanten',kosten:{hout:8},tekst:'Je timmert de spanten op de kiel: het geraamte van je schip.'},
 {naam:'de onderste planken',kosten:{hout:12},tekst:'Je spijkert de onderste planken tegen de spanten.'},
 {naam:'de romp',kosten:{hout:12},tekst:'De romp is dicht, met roeibanken en een drakenkop op de boeg.'},
 {naam:'de schilden en de mast',kosten:{hout:6,steen:4},tekst:'Je zet de mast en hangt de schilden langs de reling. De steen gaat als ballast in het ruim.'}];
const BOOT_BOUWTIJD=1.5;
const boot={fase:-1,bouw:0,romp:100,opWater:false,repT:0,druk:-1};   // druk: hoe lang ACTIE al wordt ingehouden bij de drakar (kort = uitvaren, lang = repareren)   // fase -1: lege werf; 0..4: zo ver is het schip; 4 = klaar om te water te laten
// wie zit er aan boord? de crew die je hebt ingehuurd, aangevuld tot stand.crew
function crewNamen(){const l=npcs.filter(n=>n.weg).map(n=>n.naam.toLowerCase()).filter(n=>DRAKAR_CREW.includes(n)),extra=['speervechter','schildmuur','schildmaagd','berserker','runenmeester'];
 for(let i=0;l.length<stand.crew;i++)l.push(extra[i%extra.length]);return l.slice(0,stand.crew);}
function werfActie(){if(boot.bouw>0)return{tekst:'Er wordt hard getimmerd...'};
 if(boot.fase>=DRAKAR_BOUW.length-1){boot.opWater=true;boot.romp=100;shake=0.2;
  for(let i=0;i<24;i++)splash.push({x:DRAKAR.x+(Math.random()*30-15),y:DRAKAR.y-2,vx:(Math.random()*2-1)*50,vy:-40-Math.random()*60,life:0.7});
  ripples.push({x:DRAKAR.x,y:DRAKAR.y,r:4,life:1},{x:DRAKAR.x-10,y:DRAKAR.y-4,r:2,life:1});zweef('TE WATER!','#3cbcfc');
  return{tekst:'Hij drijft! Je drakar ligt nu aan de steiger. Huur crew in bij het langhuis, dan gaan ze mee aan boord.'};}
 const f=DRAKAR_BOUW[boot.fase+1],gratis=document.getElementById('gratis').checked,tekort=Object.entries(f.kosten).filter(([m,n])=>heb(m)<n);
 if(!gratis&&tekort.length)return{tekst:`Hier bouw je je drakar. Nu nodig voor ${f.naam}: ${kostTekst(f.kosten)}. Je mist nog ${tekort.map(([m,n])=>(n-heb(m))+' '+m).join(' en ')}.`};
 if(!gratis)for(const[m,n]of Object.entries(f.kosten))neem(m,n);
 boot.bouw=BOOT_BOUWTIJD;return{tekst:f.tekst+(boot.fase+2===DRAKAR_BOUW.length?' Nu kan hij te water!':` (fase ${boot.fase+2} van ${DRAKAR_BOUW.length})`)};}
function updateBoot(dt){
 if(boot.bouw>0){boot.bouw-=dt;
  if(Math.random()<dt*10)parts.push({x:WERF.x+(Math.random()*36-18),y:WERF.y-6-Math.random()*10,vx:(Math.random()*2-1)*30,vy:-20-Math.random()*30,life:0.5,c:Math.random()<0.5?'#c48848':'#fce0a8'});
  if(Math.random()<dt*3)floats.push({x:WERF.x+(Math.random()*30-15),y:WERF.y-16,t:0.5,tekst:'tok',c:'#fce0a8'});
  if(boot.bouw<=0){boot.bouw=0;boot.fase++;zweef(boot.fase===DRAKAR_BOUW.length-1?'KLAAR!':'FASE '+(boot.fase+1),'#f8b800',WERF.x,WERF.y-30);}}
 const kapotKnop=document.getElementById('kapot');
 if(kapotKnop&&kapotKnop.checked){kapotKnop.checked=false;boot.fase=DRAKAR_BOUW.length-1;boot.bouw=0;boot.opWater=true;boot.romp=20;}
 // bij de drakar: kort op ACTIE = uitvaren, ACTIE ingedrukt houden = repareren
 if(boot.druk>=0){if(keys.chop&&bijDrakar())boot.druk+=dt;
  else{if(boot.druk<0.35&&bijDrakar()){const b=uitvaren();if(b)bericht={naam:'Drakar',...b,t:6,x:player.x,y:player.y};}boot.druk=-1;}}
 if(keys.chop&&bijDrakar()&&boot.romp<100&&player.flauw===0&&boot.druk>=0.35){boot.repT+=dt;
  if(boot.repT>0.3){boot.repT=0;const gratis=document.getElementById('gratis').checked;
   if(!gratis&&heb('hout')<=0){if(!bericht)bericht={naam:'Drakar',tekst:'Je hebt geen hout meer. Hak eerst een paar bomen om.',t:3,x:player.x,y:player.y};}
   else{if(!gratis)neem('hout',1);boot.romp=Math.min(100,boot.romp+5);
    floats.push({x:DRAKAR.x,y:DRAKAR.y-30,t:0.7,tekst:'+5',c:'#b8f818'});
    for(let i=0;i<4;i++)parts.push({x:DRAKAR.x+(Math.random()*20-10),y:DRAKAR.y-8-Math.random()*6,vx:(Math.random()*2-1)*30,vy:-30,life:0.4,c:'#c48848'});
    if(boot.romp>=100)zweef('ROMP HEEL!','#b8f818');}}}
 else boot.repT=0;}
function bootHint(){if(bijWerf()){const y=WERF.y-46;
  if(boot.bouw>0)return null;if(boot.fase>=DRAKAR_BOUW.length-1)return{x:WERF.x,y,t:'ACTIE: TE WATER LATEN'};
  return{x:WERF.x,y,t:kostTekst(DRAKAR_BOUW[boot.fase+1].kosten).toUpperCase()};}
 if(bijDrakar())return{x:DRAKAR.x,y:DRAKAR.y-46,t:boot.romp<ZEE_MIN?'HOUD ACTIE: REPAREER '+boot.romp+'/100':boot.romp<100?'ACTIE: UITVAREN  HOUD: REPAREER':'ACTIE: UITVAREN'};return null;}
// de werf: aangestampt zand met bokken, een stapel hout, een bord en het schip in aanbouw
function drawWerfGrond(){const x=WERF.x,y=WERF.y;
 ctx.fillStyle='rgba(120,72,16,.18)';ctx.beginPath();ctx.ellipse(x,y-2,30,8,0,0,7);ctx.fill();   // aangestampt zand
 if(boot.fase<0||boot.opWater)for(const dx of[-10,0,10]){ctx.fillStyle='#000';ctx.fillRect(x+dx-3,y-5,6,5);ctx.fillStyle='#8c5018';ctx.fillRect(x+dx-2,y-4,4,3);ctx.fillStyle='#c48848';ctx.fillRect(x+dx-2,y-4,4,1);}}   // lege bokken
function drawWerf(){const x=WERF.x,y=WERF.y;
 if(!boot.opWater&&boot.fase>=0){ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(x,y-1,21,3.5,0,0,7);ctx.fill();
  const sh=boot.bouw>0&&Math.floor(tijd*16)%2?1:0;ctx.drawImage(img.aanbouw,boot.fase*48,0,48,40,x-24+sh,y-36,48,40);}
 if(!boot.opWater&&boot.fase<DRAKAR_BOUW.length-1)for(let i=0;i<3;i++)ctx.drawImage(img.log,0,(i%2)*8,12,8,x-38+i*3,y-4-i*4,12,8);   // stapel hout
 if(!boot.opWater){const bx=x+26,by=y-2;   // bord
  ctx.fillStyle='#000';ctx.fillRect(bx-1,by-8,3,9);ctx.fillStyle='#503000';ctx.fillRect(bx,by-8,1,8);
  ctx.fillStyle='#000';ctx.fillRect(bx-7,by-16,15,10);ctx.fillStyle='#c48848';ctx.fillRect(bx-6,by-15,13,8);ctx.fillStyle='#e0b070';ctx.fillRect(bx-6,by-15,13,1);
  ctx.fillStyle='#503000';ctx.fillRect(bx-4,by-12,8,1);ctx.fillRect(bx-4,by-13,1,2);ctx.fillRect(bx+3,by-13,1,2);   // een bootje
  if(boot.bouw<=0&&Math.floor(tijd*2)%2){ctx.fillStyle='#f8b800';ctx.fillRect(bx-1,by-22,2,4);ctx.fillRect(bx-1,by-17,2,1);}}}

// ============================================================ UITVAREN
// Bij de drakar aan de steiger: kort op ACTIE en je vaart uit (de zee staat in testveld/zee.js). Op zee ligt je eigen eiland
// in het midden, ZS keer verkleind, met de steiger op dezelfde plek. Meer je daar weer aan, dan stap je met ACTIE aan land.
// Wat je op zee verdient (goud uit tonnen, hout van planken) gaat bij wat je draagt; gesneuvelde crew staat weer in het dorp om opnieuw in te huren.
const ZS=8,ZEE_MIN=40;   // verkleining van het eiland op zee; zo heel moet de romp zijn om uit te varen
const ZW=GEVECHT?900:1120,ZH=GEVECHT?660:820;   // grootte van de zee
let zee=null,aanZee=false,zeeOp=false,zeeNeer=false;const zeeTik={};   // zeeTik: toetsen die kort zijn ingedrukt (sneller dan één beeld)
const thuis=(()=>{const w=Math.ceil(WW/ZS),h=Math.ceil(WH/ZS),x=Math.round(ZW/2-w/2),y=Math.round(ZH/2-h/2);
 const c=document.createElement('canvas');c.width=w;c.height=h;const x0=x+STEIGER.x/ZS,y0=y+STEIGER.water/ZS-1;
 return{x,y,w,h,c,vast:(sx,sy)=>kustAt((sx-x)*ZS,(sy-y)*ZS)>=STRAND,dock:{a:Math.PI/2,x0,y0,x1:x0,y1:y0+6,ux:0,uy:1,len:6}};})();
// het eiland zoals het er nu bij ligt: strand, wei, bos (alleen bomen die nog staan), paden, de beek en de gebouwen die al staan
function tekenThuis(){const g=thuis.c.getContext('2d'),w=thuis.w,h=thuis.h,im=g.createImageData(w,h),d=im.data;
 const soort=new Uint8Array(w*h),boom=new Uint8Array(w*h);
 for(let py=0;py<h;py++)for(let px=0;px<w;px++)soort[py*w+px]=kustAt(px*ZS+ZS/2,py*ZS+ZS/2);
 for(const t of trees)if(t.down===0){const X=Math.floor(t.x/ZS),Y=Math.floor(t.y/ZS);if(X>=0&&Y>=0&&X<w&&Y<h)boom[Y*w+X]=1;}
 const zet=(i,c)=>{d[i*4]=c>>16;d[i*4+1]=c>>8&255;d[i*4+2]=c&255;d[i*4+3]=255;};
 const isLand=(X,Y)=>X>=0&&Y>=0&&X<w&&Y<h&&soort[Y*w+X]>=STRAND;
 for(let py=0;py<h;py++)for(let px=0;px<w;px++){const i=py*w+px,k=soort[i],wx=px*ZS+ZS/2,wy=py*ZS+ZS/2;
  if(k<=SCHUIM){if(isLand(px+1,py)||isLand(px-1,py)||isLand(px,py+1)||isLand(px,py-1))zet(i,0x000000);   // zwarte omlijning
   else if(k===SCHUIM)zet(i,(px+py)%3?0xa4e4fc:0xfcfcfc);else if(k===ONDIEP&&(px+py)%2===0)zet(i,0x3cbcfc);
   continue;}
  if(k===STRAND)zet(i,(px*7+py*3)%11?0xfcd8a8:0xf8b858);
  else if(inBeek(wx,wy))zet(i,(px+py)%3?0x3cbcfc:0xa4e4fc);
  else if(boom[i])zet(i,boom[i-w-1]?0x00a800:0xb8f818);                         // licht van linksboven
  else if(boom[i-w-1])zet(i,0x005800);                                            // schaduw van het bos rechtsonder
  else if(padMask[Math.round(wy)*WW+Math.round(wx)])zet(i,0xc88848);
  else zet(i,(px+py)%2?0x58d854:0x4cc44c);}
 g.putImageData(im,0,0);
 for(const r of rocks){const X=Math.round(r.x/ZS),Y=Math.round(r.y/ZS);g.fillStyle='#000';g.fillRect(X-1,Y-1,3,2);g.fillStyle='#bcbcbc';g.fillRect(X-1,Y-1,2,1);}
 for(const gb of gebouwen)if(gb.klaar){const X=Math.round(gb.x/ZS),Y=Math.round(gb.y/ZS);   // huisjes: rood dak, houten wand
  g.fillStyle='#000';g.fillRect(X-3,Y-4,7,5);g.fillStyle='#a81000';g.fillRect(X-2,Y-3,5,2);g.fillStyle='#e45c10';g.fillRect(X-2,Y-3,5,1);g.fillStyle='#c88848';g.fillRect(X-2,Y-1,5,1);}
}
function maakZeeNu(){
 const R=(a,b)=>[Math.round(a*ZW),Math.round(b*ZH)];
 const eil=[[.13,.17,80,[[-14,-6,0],[10,-10,2],[2,4,1]]],[.5,.1,110,[[-8,-4,2],[12,0,2]]],[.86,.2,160,[[-12,-8,5],[8,-2,6]]],[.88,.74,200,[[0,-6,4]]],
  [.6,.9,250,[[-10,-6,3],[10,-4,0],[0,6,7]]],[.14,.8,20,[[-6,-4,6],[8,-6,1]]],[.24,.48,340,[[0,-6,3],[-12,-2,7]]]]
  .map(([a,b,d,t])=>{const[x,y]=R(a,b);return{x,y,d,t};});
 const rocks=[[.3,.2],[.32,.22],[.7,.12],[.95,.45],[.06,.4],[.4,.8],[.78,.86],[.2,.64],[.72,.62],[.38,.34],[.9,.92],[.05,.95],[.62,.3]]
  .map(([a,b])=>R(a,b)).filter(([x,y])=>!(x>thuis.x-20&&x<thuis.x+thuis.w+20&&y>thuis.y-20&&y<thuis.y+thuis.h+40));
 return maakZee({ctx,img:{romp:img.romp,zeil:img.zeil,mini:img.mini,row:img.zrow,enemy:img.zvijand,island:img.zeiland,rock:img.zrots,barrel:img.zton,trees:img.tree,logs:img.log},
  ww:ZW,wh:ZH,islands:eil,rocks,res:stand,crew:[],thuis,vijanden:GEVECHT?2:3,jagers:2,hb,
  pantser:()=>smid.romp?0.67:1,speren:()=>smid.speren?{n:5,dmg:7}:{n:3,dmg:6}});}
function knoppen(){$('bc').textContent=aanZee?'GOOI':'ACTIE';$('bs').textContent=aanZee?'REPAREER':'SCHILD';$('brun').hidden=aanZee;
 document.querySelector('h1').textContent=aanZee?'VIKING OP ZEE':'VIKING DORP EN BOS';}
function uitvaren(){const gratis=$('gratis').checked;
 if(boot.romp<ZEE_MIN)return{tekst:`Zo kun je niet uitvaren: de romp is te kapot (${boot.romp}/100, minstens ${ZEE_MIN} nodig). Houd ACTIE ingedrukt om hem te repareren: 1 hout per +5.`};
 if(!stand.crew&&!gratis)return{tekst:'Zonder crew kun je niet varen: er moet iemand roeien. Bouw een hut en huur crew in bij het langhuis.'};
 if(!zee)zee=maakZeeNu();
 tekenThuis();zee.aanThuis(boot.romp,crewNamen());zeeTik.up=zeeTik.down=false;
 aanZee=true;bericht=null;player.chop=0;player.schild=false;for(const k in keys)keys[k]=false;zeeOp=zeeNeer=false;actieDruk=false;knoppen();return null;}
function aanLand(){const s=zee.ship,p=player,roei=s.type!=='drakar';aanZee=false;
 boot.opWater=true;boot.romp=roei?Math.min(ZEE_MIN-5,s.hull):s.hull;
 // wie niet meer aan boord is, is gesneuveld: er staat een nieuwe rekruut van dat soort in het dorp
 const nog=[...zee.crew];for(const n of npcs)if(n.weg){const i=nog.indexOf(n.naam.toLowerCase());if(i>=0)nog.splice(i,1);else n.weg=false;}
 const weg=stand.crew-zee.crew.length;stand.crew=zee.crew.length;
 p.x=STEIGER.x;p.y=STEIGER.water+12;p.dir='up';p.chop=0;p.t=0;for(const k in keys)keys[k]=false;actieDruk=false;knoppen();
 bericht={naam:'Drakar',tekst:roei?`Je bent thuis, maar in de roeiboot. Je drakar ligt als wrak aan de steiger (romp ${boot.romp}/100): houd ACTIE ingedrukt om hem met hout te herstellen.`:
  `Thuis! Je drakar ligt weer aan de steiger (romp ${boot.romp}/100).`+(weg>0?` ${weg} crew ${weg>1?'zijn':'is'} gesneuveld; in het langhuis kun je nieuwe crew inhuren.`:''),t:7,x:p.x,y:p.y};}
// op zee: dezelfde toetsen en knoppen. Pijltjes sturen en hijsen/strijken het zeil, ACTIE of linkermuis gooit speren, R of SCHILD repareert.
function zeeFrame(dt){
 const tik=actieDruk||slaDruk;actieDruk=slaDruk=false;
 if(tik&&zee.bijThuis()&&!zee.kaart.open){aanLand();return;}
 if((keys.up||zeeTik.up)&&!zeeOp)zee.press('up');if((keys.down||zeeTik.down)&&!zeeNeer)zee.press('down');zeeOp=!!keys.up;zeeNeer=!!keys.down;zeeTik.up=zeeTik.down=false;
 const zk={left:keys.left,right:keys.right,fire:(tik||keys.chop||keys.slaan)&&!zee.bijThuis(),repair:keys.repair||keys.schild||keys.muisSchild};
 if(!zee.kaart.open)zee.update(dt,zk);zee.ontdek();zee.draw();if(zee.kaart.open)zee.kaartTekenen();}

// ============================================================ UPDATE
function update(dt){
 const p=player;tijd+=dt;flowT+=dt;
 if(p.hurt>0)p.hurt-=dt;if(shake>0)shake-=dt;
 // flauwgevallen: je wordt wakker in het dorp
 if(stand.health<=0&&p.flauw===0){p.flauw=2.2;p.chop=0;bericht=null;p.kwijt=verliesAlles();}
 if(p.flauw>0){p.flauw-=dt;if(p.flauw<=0){p.flauw=0;scene=null;schoten.length=0;p.x=START.x;p.y=START.y;p.dir='down';stand.health=50;
   bericht={naam:'Runenmeester',tekst:'Je bent flauwgevallen en we hebben je naar het dorp gedragen.'+(p.kwijt?` Alles wat je bij je had ben je kwijt: ${p.kwijt}.`:'')+
    (gebouw('opslag').klaar?' Leg je spullen in de opslag, dan zijn ze veilig.':' Bouw een opslag, dan kun je je spullen veilig in het dorp bewaren.'),t:8,x:p.x,y:p.y};}}
 // in het dorp kom je langzaam weer op krachten: elke 1,5 s +1 health
 if(p.flauw===0&&!scene&&veilig(p.x,p.y)&&stand.health<100){p.rust=(p.rust||0)+dt;if(p.rust>=1.5){p.rust=0;stand.health++;}}else p.rust=0;
 const actie=actieDruk&&p.flauw===0;actieDruk=false;
 if(actie&&p.chop===0){const n=nearestNpc(),v=bijBord();
  if(n){bericht={naam:n.naam,tekst:n.praat(n),t:5,x:n.x,y:n.y};if(n.x!==p.x)p.face=n.x>p.x?1:-1;}
  else if(v){bericht={...bouwen(v),t:5,x:p.x,y:p.y};}
  else if(bijKist()){bericht={...openKist(bijKist()),t:5,x:p.x,y:p.y};}
  else if(bijSmidse()){bericht={...smidActie(),t:8,x:p.x,y:p.y};}
  else if(bijOpslag()){bericht={...opslaan(),t:6,x:p.x,y:p.y};}
  else if(bijWerf()){bericht={naam:'Scheepswerf',...werfActie(),t:5,x:p.x,y:p.y};}
  else if(bijDrakar()){boot.druk=0;}
  else begin_hak();}
 else if(keys.chop&&p.chop===0&&p.flauw===0&&!nearestNpc()&&!bijBord()&&!bijDrakar()&&!bijWerf()&&!bijKist()&&!bijOpslag()&&!bijSmidse())begin_hak();
 // muis: linkerknop slaat naar de muis toe
 const sla=(slaDruk||keys.slaan)&&p.flauw===0&&!kaart.open;slaDruk=false;
 if(sla&&p.chop===0)begin_hak(muisRichting());
 // schild: rechtermuisknop (naar de muis gericht) of Q
 p.schild=p.chop===0&&p.flauw===0&&!!(keys.muisSchild||keys.schild);
 if(p.schild&&keys.muisSchild)zetRichting(muisRichting());
 if(p.chop>0){p.chop+=dt;if(p.chop>0.15&&!p.hit){p.hit=true;hak();}if(p.chop>0.38){p.chop=0;p.hit=false;}}
 let dx=0,dy=0;
 if(p.chop===0&&p.flauw===0){if(keys.left)dx--;if(keys.right)dx++;if(keys.up)dy--;if(keys.down)dy++;}
 p.moving=!!(dx||dy);
 if(p.moving){const n=Math.hypot(dx,dy);dx/=n;dy/=n;
  if(!(p.schild&&keys.muisSchild)){if(dx)p.face=Math.sign(dx);p.dir=(dy?(dy>0?'down':'up'):'')+(dx?(dx>0?'right':'left'):'');}
  const sp=SPEED*(p.schild?(smid.schild?0.75:0.5):keys.run||runToggle?SPRINT:1)*(p.inWater?0.55:1)*(p.web>0?0.45:1);p.run=sp>SPEED;const nx=p.x+dx*sp*dt,ny=p.y+dy*sp*dt;
  const ox=p.x,oy=p.y;
  if(!blocked(nx,p.y))p.x=nx;if(!blocked(p.x,ny))p.y=ny;p.t+=dt*(p.run?1.6:1);
  stepDist+=Math.hypot(p.x-ox,p.y-oy);
  if(stepDist>=(p.run?7:5)){stepDist=0;stepSide*=-1;const vert=p.dir==='up'||p.dir==='down';
   if(!p.inWater)steps.push({x:Math.round(p.x+(vert?stepSide*3:-p.face*2)),y:Math.round(p.y-1+(vert?0:stepSide)),v:vert,life:wetT>0?7:5,wet:wetT>0});
   if(steps.length>80)steps.shift();}
 } else p.t=0;
 // water van de beek
 const was=p.inWater;p.inWater=!scene&&inWater(p.x,p.y-1)&&!opSteiger(p.x,p.y);
 if(p.inWater&&!was){for(let i=0;i<10;i++)splash.push({x:p.x+(Math.random()*10-5),y:p.y-2,vx:(Math.random()*2-1)*40,vy:-30-Math.random()*50,life:0.5});ripples.push({x:p.x,y:p.y,r:2,life:1});}
 if(p.inWater){wetT=3;rippleT-=dt;if(rippleT<=0){rippleT=p.moving?(p.run?0.12:0.22):0.6;ripples.push({x:p.x,y:p.y,r:2,life:1});
   if(p.moving)for(let i=0;i<(p.run?4:2);i++)splash.push({x:p.x+(Math.random()*12-6),y:p.y-1,vx:(Math.random()*2-1)*25,vy:-20-Math.random()*(p.run?50:25),life:0.4});}}
 else if(wetT>0)wetT-=dt;
 for(let i=ripples.length-1;i>=0;i--){const r=ripples[i];r.r+=dt*12;r.life-=dt*0.9;r.y+=dt*10;if(r.life<=0)ripples.splice(i,1);}
 for(let i=splash.length-1;i>=0;i--){const q=splash[i];q.vy+=200*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt;if(q.life<=0)splash.splice(i,1);}
 if(bericht){bericht.t-=dt;if(bericht.t<=0||Math.hypot(bericht.x-p.x,bericht.y-p.y)>40)bericht=null;}
 for(let i=steps.length-1;i>=0;i--){steps[i].life-=dt;if(steps[i].life<=0)steps.splice(i,1);}
 // bomen en rotsen groeien terug, maar niet bovenop de speler
 const f=feet(p.x,p.y);
 for(const t of trees){if(t.shake>0)t.shake-=dt;if(t.down>0){t.down-=dt;if(t.down<=0)t.down=hits(f,trunk(t))?1:0;}}
 for(const r of rocks){if(r.shake>0)r.shake-=dt;if(r.leeg>0){r.leeg-=dt;if(r.leeg<=0){if(hits(f,rotsVoet(r)))r.leeg=1;else r.hp=4;}}}
 updateBoot(dt);
 // gebouwen in aanbouw
 for(const g of gebouwen)if(g.bouw>0){g.bouw-=dt;if(Math.random()<dt*14)parts.push({x:g.x+(Math.random()*40-20),y:g.y-Math.random()*20,vx:(Math.random()*2-1)*30,vy:-20-Math.random()*30,life:0.5,c:Math.random()<0.5?'#c48848':'#fce0a8'});
  if(g.bouw<=0){g.bouw=0;g.klaar=true;shake=0.15;zweef(BOUW[g.s].naam.toUpperCase()+' KLAAR!','#f8b800',g.x,g.y-40);
   for(let i=0;i<24;i++)parts.push({x:g.x+(Math.random()*50-25),y:g.y-Math.random()*30,vx:(Math.random()*2-1)*50,vy:-30-Math.random()*40,life:0.7,c:['#f8b800','#fcfcfc','#c48848'][i%3]});
   // staat de speler nu in het gebouw? Zet hem voor de deur.
   if(blocked(p.x,p.y)){p.x=g.x;p.y=g.y+6;}}}
 // opgeraapte spullen: hout en steen
 for(let i=logs.length-1;i>=0;i--){const l=logs[i];if((l.g??-1)!==sid())continue;if(l.z>0||l.vz>0){l.vz-=200*dt;l.z=Math.max(0,l.z+l.vz*dt);if(l.z===0&&l.vz<0)l.vz=0;}
  l.bob+=dt*4;
  if(l.z===0&&l.steen===undefined&&!l.buit&&!scene&&inBeek(l.x,l.y)){l.y+=10*dt;l.x+=(cxAt(l.y)-l.x)*dt*0.8;}   // hout drijft mee, steen zinkt
  if(l.y>WH+10){logs.splice(i,1);continue;}
  if(l.z===0&&p.flauw===0&&Math.abs(l.x-p.x)<9&&Math.abs(l.y-p.y)<7){logs.splice(i,1);
   if(l.buit)pakBuit(l);
   else if(l.steen!==undefined){stand.steen++;floats.push({x:l.x,y:l.y-10,t:0.8,tekst:'+1',c:'#bcbcbc'});}
   else{stand.hout++;floats.push({x:l.x,y:l.y-10,t:0.8,tekst:'+1',c:'#fff'});}}}
 for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.vy+=160*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt;if(q.life<=0)parts.splice(i,1);}
 for(const l of leaves){if(l.y>=l.gy&&inBeek(l.x,l.y)){l.y+=10*dt;l.gy=l.y;}}
 for(let i=leaves.length-1;i>=0;i--){const l=leaves[i];l.ph+=dt*3;
  if(l.y<l.gy){l.y+=l.vy*dt;l.x+=l.vx*dt+Math.sin(l.ph)*14*dt;}l.life-=dt;if(l.life<=0)leaves.splice(i,1);}
 for(let i=floats.length-1;i>=0;i--){floats[i].t-=dt;floats[i].y-=14*dt;if(floats[i].t<=0)floats.splice(i,1);}
 updateAvontuur(dt);   // alle vijanden, schoten, grotten, dag en nacht (testveld/avontuur.js)
 // rook uit de schoorsteen van de smidse en het rookgat van het langhuis
 rookT-=dt;if(rookT<=0){rookT=0.35;const s=gebouw('smidse'),l=gebouw('langhuis');
  if(s.klaar)rook.push({x:s.x-15+Math.random()*2,y:s.y-48,r:1.5,life:2.6,vx:6});
  if(l.klaar&&Math.random()<0.5)rook.push({x:l.x+0.5+Math.random()*2,y:l.y-54,r:1.2,life:2,vx:5});}
 for(let i=rook.length-1;i>=0;i--){const q=rook[i];q.y-=9*dt;q.x+=q.vx*dt*(0.5+Math.sin(tijd*2+i)*0.5);q.r+=dt*1.3;q.life-=dt;if(q.life<=0)rook.splice(i,1);}
}

// ============================================================ TEKENEN
function drawPlayer(){const p=player;let row,col,flip=false;
 if(p.hurt>0.3&&Math.floor(tijd*20)%2)return;   // knipperen na een beet
 const sink0=p.inWater?2:0;
 if(p.chop>0||p.schild){   // hakken en schild: eigen sheet met 32x32-vakken (tools/speler_vechten.py), voeten op (16, 29)
  const R=RICHTING_RIJ[p.chop>0?p.hakDir:p.dir];let rij,kol;
  if(p.chop>0){rij=R;kol=p.chop<0.15?0:1;}else{rij=8+R;kol=p.moving?[1,0,2,0][Math.floor(p.t/0.15)%4]:0;}
  const x=Math.round(p.x-16),y=Math.round(p.y-29)+sink0,h=p.inWater?27:32;
  ctx.drawImage(img.vechten,kol*32,rij*32,32,h,x,y,32,h);
  if(p.chop>=0.15&&p.chop<0.3)tekenZwiep(p);
  if(p.inWater)waterRand(x+6,y+8+19);return;}
 if(p.chop>0){row=3;col=p.chop<0.15?0:1;flip=p.face<0;}
 else{row={down:0,up:1,right:2,left:4,downright:5,downleft:6,upright:7,upleft:8}[p.dir];col=p.moving?[1,0,2,0][Math.floor(p.t/0.15)%4]:0;}
 const sink=p.inWater?2:0,sh=p.inWater?19:24;const x=Math.round(p.x-10),y=Math.round(p.y-21)+sink;
 ctx.save();if(flip){ctx.translate(x+20,y);ctx.scale(-1,1);ctx.drawImage(img.sheet,col*20,row*24,20,sh,0,0,20,sh);}
 else ctx.drawImage(img.sheet,col*20,row*24,20,sh,x,y,20,sh);ctx.restore();
 if(p.inWater)waterRand(x,y+sh);}
function waterRand(x,wy){ctx.fillStyle='#a4e4fc';ctx.fillRect(x+2,wy-1,16,1);ctx.fillStyle='#fcfcfc';
 const o=Math.floor(flowT*8)%4;ctx.fillRect(x+1+o,wy-1,2,1);ctx.fillRect(x+10+o,wy-1,2,1);}
const RICHTING_RIJ={down:0,up:1,right:2,left:3,downright:4,downleft:5,upright:6,upleft:7};
// de zwiep van de bijl: een boogje witte pixels in de slagrichting
function tekenZwiep(p){const[ux,uy]=KDIR[p.hakDir],a0=Math.atan2(uy,ux),k=(p.chop-0.15)/0.15;
 for(let i=0;i<9;i++){const a=a0-0.9+i*0.225;if(i/8>k+0.3)break;const r=13;
  ctx.fillStyle=i/8<k-0.4?'#a4e4fc':'#fcfcfc';ctx.fillRect(Math.round(p.x+Math.cos(a)*r),Math.round(p.y-9+Math.sin(a)*r*0.75),1,1);}}
function drawTree(t){const x=Math.round(t.x-16),y=Math.round(t.y-38);
 if(t.down>0){ctx.drawImage(img.tree,128,t.k*40,32,40,x,y,32,40);return;}
 const s=t.shake>0?Math.round(Math.sin(t.shake*80)*1.5):0;
 ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(t.x,t.y+1,11,3,0,0,7);ctx.fill();
 ctx.drawImage(img.tree,(4-t.hp)*32,t.k*40,32,40,x+s,y,32,40);}
function drawRots(r){const kol=r.hp<=0?3:r.hp>=4?0:r.hp>=2?1:2,s=r.shake>0?Math.round(Math.sin(r.shake*90)):0;
 ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(r.x,r.y,r.hp>0?10:7,3,0,0,7);ctx.fill();
 ctx.drawImage(img.rots,kol*24,r.soort*20,24,20,Math.round(r.x-12)+s,Math.round(r.y-17),24,20);}
function drawWolf(w){if(w.weg>0)return;
 let kol=0;if(w.dood>0)kol=0;else if(w.st==='sprong')kol=3;else if(w.st==='alarm'||(w.st==='rust'&&w.huil>0))kol=4;else if(w.moving)kol=[1,0,2,0][Math.floor(w.anim*4)%4];
 if(w.flash>0&&Math.floor(tijd*24)%2)return;
 ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(w.x,w.y,8,2.5,0,0,7);ctx.fill();
 const x=Math.round(w.x-12),y=Math.round(w.y-17)+(w.st==='aanloop'?1:0)-(w.st==='sprong'?2:0);
 ctx.save();if(w.dood>0)ctx.globalAlpha=Math.max(0,1-w.dood/1.2);
 if(w.dood>0){ctx.translate(x+12,y+17);ctx.rotate(w.face*Math.min(1.4,w.dood*5));ctx.translate(-12,-17);   // valt om
  if(w.face<0){ctx.translate(24,0);ctx.scale(-1,1);}ctx.drawImage(img.wolf,0,w.rij*20,24,20,0,0,24,20);}
 else if(w.face<0){ctx.translate(x+24,y);ctx.scale(-1,1);ctx.drawImage(img.wolf,kol*24,w.rij*20,24,20,0,0,24,20);}
 else ctx.drawImage(img.wolf,kol*24,w.rij*20,24,20,x,y,24,20);
 ctx.restore();}
function drawNpc(n){
 const f=Math.floor(tijd*2+n.rij*1.7)%7<2?[1,2][Math.floor(tijd*6.7)%2]:0;
 ctx.drawImage(img.crew,f*20,n.rij*24,20,24,Math.round(n.x-10),Math.round(n.y-21),20,24);}
function drawGebouw(g){const b=BOUW[g.s],im=img[g.s];const x=g.x-b.a[0],y=g.y-b.a[1];
 if(!g.klaar){drawBouwplaats(g);return;}
 ctx.drawImage(im,x,y);
 if(g.s==='smidse'){const k=['#fcfc80','#f8d800','#f87800'][Math.floor(tijd*5+Math.sin(tijd*13)*2)%3+0|0]||'#f8d800';
  ctx.fillStyle=k;ctx.fillRect(x+13,y+31,4,1);ctx.fillRect(x+12+(Math.floor(tijd*7)%5),y+32,1,1);}}
// een gebouw dat nog niet staat: paaltjes en een bord; in aanbouw groeit het van onder naar boven
function drawBouwplaats(g){const r=voet(g);
 if(g.bouw>0){const b=BOUW[g.s],im=img[g.s],k=1-g.bouw/BOUWTIJD,h=Math.round(im.height*k);
  ctx.drawImage(im,0,im.height-h,im.width,h,g.x-b.a[0],g.y-b.a[1]+im.height-h,im.width,h);return;}
 ctx.fillStyle='rgba(80,48,0,.35)';ctx.fillRect(r.x,r.y,r.w,r.h);
 for(const[px,py]of[[r.x,r.y],[r.x+r.w-2,r.y],[r.x,r.y+r.h-2],[r.x+r.w-2,r.y+r.h-2]]){ctx.fillStyle='#000';ctx.fillRect(px-1,py-6,4,8);ctx.fillStyle='#c48848';ctx.fillRect(px,py-5,2,6);ctx.fillStyle='#fcfcfc';ctx.fillRect(px,py-5,2,1);}
 ctx.strokeStyle='#fcfcfc';ctx.lineWidth=1;ctx.setLineDash([2,2]);ctx.strokeRect(r.x+1.5,r.y-2.5,r.w-3,r.h);ctx.setLineDash([]);}
function drawBord(g){const b=bordPos(g),x=Math.round(b.x),y=Math.round(b.y);
 ctx.fillStyle='#000';ctx.fillRect(x-1,y-8,3,9);ctx.fillStyle='#503000';ctx.fillRect(x,y-8,1,8);
 ctx.fillStyle='#000';ctx.fillRect(x-7,y-16,15,10);ctx.fillStyle='#c48848';ctx.fillRect(x-6,y-15,13,8);ctx.fillStyle='#e0b070';ctx.fillRect(x-6,y-15,13,1);
 ctx.fillStyle='#503000';ctx.fillRect(x-4,y-13,3,1);ctx.fillRect(x,y-13,4,1);ctx.fillRect(x-4,y-11,8,1);   // krabbels
 if(Math.floor(tijd*2)%2){ctx.fillStyle='#f8b800';ctx.fillRect(x-1,y-22,2,4);ctx.fillRect(x-1,y-17,2,1);}}   // !
// de steiger: planken op palen, van het strand de zee in
function drawSteiger(){const x=STEIGER.x,y0=STEIGER.water-8,y1=STEIGER.eind;
 ctx.fillStyle='#000';ctx.fillRect(x-8,y0-1,17,y1-y0+3);
 for(let y=y0;y<=y1;y+=3){ctx.fillStyle=(y/3)%2?'#c48848':'#a87850';ctx.fillRect(x-7,y,15,2);ctx.fillStyle='#e0b070';ctx.fillRect(x-7,y,15,1);ctx.fillStyle='#5c3008';ctx.fillRect(x-7,y+2,15,1);}
 for(const py of[y0+6,y1-2])for(const px of[x-9,x+8]){ctx.fillStyle='#000';ctx.fillRect(px-1,py-4,4,8);ctx.fillStyle='#8c5018';ctx.fillRect(px,py-3,2,6);ctx.fillStyle='#c48848';ctx.fillRect(px,py-3,2,1);}}
// de drakar ligt aangemeerd naast de steiger (gestreken zeil, boeg naar zee), met de crew aan boord
function drawDrakar(){const bob=Math.sin(tijd*2.2)>0.6?1:0,sch=drakarSchade(boot.romp);
 tekenDrakar(ctx,img,DRAKAR.x,DRAKAR.y+bob,4,sch===2?-1:0,sch,crewNamen(),0);
 ctx.strokeStyle='#503000';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(DRAKAR.x-6.5,DRAKAR.y-18.5+bob);ctx.lineTo(STEIGER.x+9.5,STEIGER.water-1.5);ctx.stroke();
 if(sch===2&&Math.random()<0.04)ripples.push({x:DRAKAR.x+(Math.random()*8-4),y:DRAKAR.y-2,r:1,life:0.7});}   // het lekt
function drawRook(){for(const q of rook){const a=Math.min(1,q.life)*0.85;ctx.globalAlpha=a;
 ctx.fillStyle='#7c7c7c';ctx.beginPath();ctx.arc(Math.round(q.x),Math.round(q.y),q.r+0.8,0,7);ctx.fill();
 ctx.fillStyle=q.life>1.4?'#fcfcfc':'#bcbcbc';ctx.beginPath();ctx.arc(Math.round(q.x),Math.round(q.y),q.r,0,7);ctx.fill();}ctx.globalAlpha=1;}

// water: alleen het stuk dat in beeld is
const water=document.createElement('canvas');water.width=W;water.height=H;const wctx=water.getContext('2d');const wimg=wctx.createImageData(W,H);
const whash=(a,b)=>{let h=(a*374761393+b*668265263)|0;h=(h^(h>>>13))*1274126177|0;return(h^(h>>>16))>>>0;};
function drawWater(){const d=wimg.data;d.fill(0);
 // zee: golfjes zoals op het testveld varen, schuim dat tegen het strand klotst
 const fl=Math.floor(flowT*3),ox=flowT*6,oy=flowT*2;
 for(let sy=0;sy<H;sy++){const y=camY+sy;if(y<0||y>=WH)continue;const rij=y*WW;
  for(let sx=0;sx<W;sx++){const x=camX+sx,k=kust[rij+x];if(k>SCHUIM)continue;const i=(sy*W+sx)*4;let c0,c1,c2;
   if(k===SCHUIM){const g=(Math.floor(flowT*2.5)+((x*3+y*5)>>3))%3;if(g===0){c0=252;c1=252;c2=252;}else{c0=164;c1=228;c2=252;}}
   else{if(k===ONDIEP){c0=60;c1=188;c2=252;}else{c0=0;c1=88;c2=248;}
    const gx=Math.floor(x-ox),gy=Math.floor(y-oy),cx=Math.floor(gx/16),cy=Math.floor(gy/10),lx=((gx%16)+16)%16,ly=((gy%10)+10)%10,h=whash(cx,cy),dxp=h%11,dyp=(h>>4)%8;
    if(ly===dyp&&lx>=dxp&&lx<dxp+3){if(k===ZDIEP){c0=60;c1=188;c2=252;}else{c0=164;c1=228;c2=252;}if(((h>>8)+fl)%5===0&&lx===dxp+1){c0=164;c1=228;c2=252;}}
    else if(ly===dyp+1&&lx>=dxp-1&&lx<dxp+4&&k===ZDIEP){c0=0;c1=0;c2=188;}}
   d[i]=c0;d[i+1]=c1;d[i+2]=c2;d[i+3]=255;}}
 for(let sy=0;sy<H;sy++){const y=camY+sy;if(y<BRON||y>=WH)continue;const l=WL[y],r=WR[y];if(r<camX||l>camX+W-1)continue;
  for(let x=Math.max(l,camX);x<=Math.min(r,camX+W-1);x++){if(kust[y*WW+x]<STRAND)continue;const i=(sy*W+(x-camX))*4,edge=x===l||x===r,dist=Math.abs(x-(l+r)/2)/((r-l)/2);let c;
   if(edge)c=((x+y+Math.floor(flowT*6))%4<2)?[164,228,252]:[60,188,252];
   else{c=dist>0.7?[60,188,252]:[0,88,248];const v=Math.floor(y-flowT*22+((x*37)%11)*3);
    if(((v%14)+14)%14===0)c=[164,228,252];else if(((v%14)+14)%14===1&&dist<0.5)c=[60,188,252];}
   d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255;}}
 wctx.putImageData(wimg,0,0);ctx.drawImage(water,camX,camY);}

function balk(x,y,label,waarde,max,kleur){
 ctx.fillStyle='#fff';ctx.fillText(label,x,y);
 ctx.fillStyle='#000';ctx.fillRect(x+14,y,30,7);ctx.fillStyle='#383838';ctx.fillRect(x+15,y+1,28,5);
 ctx.fillStyle=kleur;ctx.fillRect(x+15,y+1,Math.round(28*Math.min(1,waarde/max)),5);
 ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(x+15,y+1,Math.round(28*Math.min(1,waarde/max)),1);}
function hud(){ctx.font=FONT;ctx.textBaseline='top';
 ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(3,3,W-6,13);
 ctx.drawImage(img.log,0,0,12,8,5,5,12,8);ctx.fillStyle='#fff';ctx.fillText(''+stand.hout,18,6);
 ctx.drawImage(img.steen,0,0,10,8,42,5,10,8);ctx.fillStyle='#bcbcbc';ctx.fillText(''+stand.steen,53,6);
 ctx.fillStyle='#000';ctx.fillRect(77,5,9,9);ctx.fillStyle='#ac7c00';ctx.fillRect(78,6,7,7);ctx.fillStyle='#f8b800';ctx.fillRect(78,6,6,6);ctx.fillStyle='#fce0a8';ctx.fillRect(79,7,2,2);
 ctx.fillStyle='#f8b800';ctx.fillText(''+stand.goud,88,6);
 ctx.font=KLEIN;
 // crew: één vakje per slaapplek, gevuld als er iemand is ingehuurd
 ctx.fillStyle='#fff';ctx.fillText('CR',150,6);const mc=maxCrew();
 if(mc===0){ctx.fillStyle='#7c7c7c';ctx.fillText('0',166,6);}
 for(let i=0;i<mc;i++){const x=164+i*7;ctx.fillStyle='#000';ctx.fillRect(x,5,6,9);ctx.fillStyle=i<stand.crew?'#3cbcfc':'#383838';ctx.fillRect(x+1,6,4,7);if(i<stand.crew){ctx.fillStyle='#fcfcfc';ctx.fillRect(x+1,6,4,1);}}
 balk(200,6,'HP',stand.health,100,stand.health<25&&Math.floor(tijd*4)%2?'#fcfcfc':'#d82800');
 hudAvontuur();
 ctx.font=FONT;
 // minikaart rechtsonder
 const mw=mini.width,mh=mini.height,mx=W-mw-3,my=H-mh-3;
 if(!bericht&&!scene){ctx.fillStyle='#000';ctx.fillRect(mx-1,my-1,mw+2,mh+2);ctx.drawImage(mini,mx,my);
  ctx.fillStyle='#f8b800';for(const g of gebouwen)if(g.klaar)ctx.fillRect(mx+Math.round(g.x/MS)-1,my+Math.round(g.y/MS)-2,2,2);
  kaart.mist(ctx,mx,my,mw,mh);
  ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=1;ctx.strokeRect(mx+Math.round(camX/MS)+.5,my+Math.round(camY/MS)+.5,Math.round(W/MS),Math.round(H/MS));
  ctx.fillStyle='#d82800';ctx.fillRect(mx+Math.round(player.x/MS)-1,my+Math.round(player.y/MS)-1,2,2);}}
function tekstvak(){if(!bericht)return;
 const woorden=bericht.tekst.split(' '),regels=[];let r='';ctx.font=KLEIN;
 for(const w of woorden){const t=r?r+' '+w:w;if(ctx.measureText(t).width>W-24){regels.push(r);r=w;}else r=t;}regels.push(r);
 const h=14+regels.length*9,y=H-h-4;
 ctx.fillStyle='#000';ctx.fillRect(4,y,W-8,h);ctx.strokeStyle='#fcfcfc';ctx.lineWidth=1;ctx.strokeRect(6.5,y+2.5,W-13,h-5);
 ctx.fillStyle='#f8b800';ctx.fillText(bericht.naam.toUpperCase(),11,y+5);
 ctx.fillStyle='#fcfcfc';regels.forEach((t,i)=>ctx.fillText(t,11,y+14+i*9));ctx.font=FONT;}
function wolkje(x,y){x=Math.round(x);y=Math.round(y+Math.sin(tijd*6));
 ctx.fillStyle='#000';ctx.fillRect(x-4,y-3,9,9);ctx.fillStyle='#fcfcfc';ctx.fillRect(x-3,y-2,7,7);
 ctx.fillStyle='#000';ctx.fillRect(x-2,y,1,1);ctx.fillRect(x,y,1,1);ctx.fillRect(x+2,y,1,1);
 ctx.fillStyle='#fcfcfc';ctx.fillRect(x-1,y+5,2,2);ctx.fillStyle='#000';ctx.fillRect(x-2,y+6,1,1);}
function hint(){if(bericht)return;const n=nearestNpc();if(n){wolkje(n.x,n.y-28);return;}
 const k=bijKist();if(k){wolkje(k.x,k.y-20);return;}
 if(bijOpslag()){const g=gebouw('opslag'),t=DRAAG.some(m=>stand[m]>0)?'ACTIE: SPULLEN OPSLAAN':'OPSLAG: '+(lijstTekst(opslag)||'LEEG').toUpperCase();
  ctx.font=KLEIN;ctx.textAlign='center';const w=ctx.measureText(t).width+6;ctx.fillStyle='rgba(0,0,0,.75)';ctx.fillRect(Math.round(g.x-w/2),g.y-66,w,10);
  ctx.fillStyle='#fcfcfc';ctx.textBaseline='top';ctx.fillText(t,g.x,g.y-64);ctx.textAlign='left';return;}
 if(bijSmidse()){const g=gebouw('smidse'),n=SMID.filter(u=>!smid[u.id]).length,t=n?'ACTIE: SMIDSE ('+n+' UPGRADES)':'SMIDSE: ALLES GEKOCHT';
  ctx.font=KLEIN;ctx.textAlign='center';const w=ctx.measureText(t).width+6;ctx.fillStyle='rgba(0,0,0,.75)';ctx.fillRect(Math.round(g.x-w/2),g.y-60,w,10);
  ctx.fillStyle='#fcfcfc';ctx.textBaseline='top';ctx.fillText(t,g.x,g.y-58);ctx.textAlign='left';return;}
 const bh=bootHint();if(bh){ctx.font=KLEIN;ctx.textAlign='center';const w=ctx.measureText(bh.t).width+6;
  ctx.fillStyle='rgba(0,0,0,.75)';ctx.fillRect(Math.round(bh.x-w/2),bh.y,w,10);ctx.fillStyle='#fcfcfc';ctx.textBaseline='top';ctx.fillText(bh.t,bh.x,bh.y+2);ctx.textAlign='left';return;}
 const v=bijBord();if(v){const b=bordPos(v);ctx.font=KLEIN;ctx.textAlign='center';const t=(BOUW[v.s].naam+': '+kostTekst(v.kosten)+(v.crew?' +'+v.crew+' CREW':'')).toUpperCase();
  const w=ctx.measureText(t).width+6;ctx.fillStyle='rgba(0,0,0,.75)';ctx.fillRect(Math.round(b.x-w/2),b.y-34,w,10);ctx.fillStyle='#fcfcfc';ctx.textBaseline='top';ctx.fillText(t,b.x,b.y-32);ctx.textAlign='left';}}

let camX=0,camY=0;
const inBeeld=(x,y,m=40)=>x>camX-m&&x<camX+W+m&&y>camY-m&&y<camY+H+m+30;
function tekenLog(l){if(l.buit){tekenBuit(l);return;}ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(l.x,l.y,l.steen!==undefined?5:6,2,0,0,7);ctx.fill();
 const yy=Math.round(l.y-7-l.z-(l.z===0&&l.steen===undefined?Math.round(Math.sin(l.bob)):0));
 if(l.steen!==undefined)ctx.drawImage(img.steen,0,l.steen*8,10,8,Math.round(l.x-5),yy,10,8);else ctx.drawImage(img.log,0,l.k*8,12,8,Math.round(l.x-6),yy,12,8);}
function draw(){
 if(scene){tekenGrot();return;}   // in een grot: testveld/avontuur.js
 camX=Math.round(Math.max(0,Math.min(WW-W,player.x-W/2)));camY=Math.round(Math.max(0,Math.min(WH-H,player.y-12-H/2)));
 ctx.save();if(shake>0)ctx.translate(Math.round((Math.random()*2-1)*2),Math.round((Math.random()*2-1)*2));
 ctx.translate(-camX,-camY);
 ctx.drawImage(grond,camX,camY,W,H,camX,camY,W,H);drawWater();
 ctx.lineWidth=1;for(const r of ripples){ctx.globalAlpha=Math.max(0,r.life);ctx.strokeStyle='#fcfcfc';ctx.beginPath();ctx.ellipse(Math.round(r.x)+.5,Math.round(r.y)+.5,r.r,r.r*0.45,0,0,7);ctx.stroke();}ctx.globalAlpha=1;
 for(const st of steps){ctx.globalAlpha=Math.min(1,st.life/2)*(st.wet?0.8:0.55);ctx.fillStyle=st.wet?'#00583c':'#005800';if(st.v)ctx.fillRect(st.x-1,st.y,2,2);else ctx.fillRect(st.x-1,st.y,3,1);}ctx.globalAlpha=1;
 for(const f of leaves){if(f.y<f.gy)continue;ctx.globalAlpha=Math.min(1,f.life);ctx.fillStyle=f.c;ctx.fillRect(Math.round(f.x),Math.round(f.y),2,1);}ctx.globalAlpha=1;
 const ents=[];
 if(inBeeld(STEIGER.x,STEIGER.eind,60)){drawSteiger();if(boot.opWater)ents.push({y:DRAKAR.y,d:drawDrakar});}
 if(inBeeld(WERF.x,WERF.y,60)){drawWerfGrond();ents.push({y:WERF.y-4,d:drawWerf});}
 for(const t of trees)if(inBeeld(t.x,t.y))ents.push({y:t.y,d:()=>drawTree(t)});
 for(const r of rocks)if(inBeeld(r.x,r.y))ents.push({y:r.y,d:()=>drawRots(r)});
 for(const g of gebouwen)if(inBeeld(g.x,g.y,80))ents.push({y:g.klaar||g.bouw>0?g.y:g.y-40,d:()=>drawGebouw(g)});
 for(const g of bouwplaatsen())if(inBeeld(g.x,g.y,80))ents.push({y:bordPos(g).y,d:()=>drawBord(g)});
 for(const n of npcs)if(npcHier(n)&&inBeeld(n.x,n.y))ents.push({y:n.y,d:()=>drawNpc(n)});
 for(const w of vijanden)if(hier(w)&&inBeeld(w.x,w.y))ents.push({y:w.y,d:()=>tekenVijand(w)});
 plekEnts(ents);
 if(player.flauw===0)ents.push({y:player.y,d:()=>{drawPlayer();tekenWebOpSpeler();}});
 for(const l of logs)if((l.g??-1)<0&&inBeeld(l.x,l.y))ents.push({y:l.y,d:()=>tekenLog(l)});
 ents.sort((a,b)=>a.y-b.y).forEach(e=>e.d());
 drawRook();
 for(const f of leaves){if(f.y>=f.gy)continue;ctx.globalAlpha=Math.min(1,f.life);ctx.fillStyle=f.c;ctx.fillRect(Math.round(f.x),Math.round(f.y),2,1);}ctx.globalAlpha=1;
 for(const q of splash){ctx.fillStyle=q.life>0.25?'#fcfcfc':'#a4e4fc';ctx.fillRect(Math.round(q.x),Math.round(q.y),1,1);}
 for(const q of parts){ctx.fillStyle=q.c;ctx.fillRect(Math.round(q.x),Math.round(q.y),2,2);}
 tekenSchoten();
 hint();
 ctx.font=FONT;ctx.textAlign='center';ctx.textBaseline='alphabetic';
 for(const f of floats){ctx.fillStyle='#000';ctx.fillText(f.tekst,Math.round(f.x)+1,Math.round(f.y)+1);ctx.fillStyle=f.c;ctx.fillText(f.tekst,Math.round(f.x),Math.round(f.y));}ctx.textAlign='left';
 if(hb.checked){ctx.lineWidth=1;ctx.strokeStyle='#ff0';for(const t of trees){if(t.down||!inBeeld(t.x,t.y))continue;const r=trunk(t);ctx.strokeRect(r.x+.5,r.y+.5,r.w,r.h);}
  ctx.strokeStyle='#bcbcbc';for(const r of rocks){if(r.hp<=0)continue;const b=rotsVoet(r);ctx.strokeRect(b.x+.5,b.y+.5,b.w,b.h);}
  ctx.strokeStyle='#f80';for(const g of gebouwen){if(!g.klaar)continue;const r=voet(g);ctx.strokeRect(r.x+.5,r.y+.5,r.w,r.h);}
  ctx.strokeStyle='#f0f';for(const n of npcs){if(!npcHier(n))continue;const r=npcVoet(n);ctx.strokeRect(r.x+.5,r.y+.5,r.w,r.h);}
  ctx.strokeStyle='#fff';ctx.beginPath();ctx.ellipse(DORP.x,DORP.y,DORP.rx*0.8,DORP.ry*0.8,0,0,7);ctx.stroke();   // veilige zone
  ctx.strokeStyle='#f83800';for(const w of vijanden){if(w.weg>0||w.dood>0||!hier(w))continue;const r=wolfVoet(w.x,w.y);ctx.strokeRect(r.x+.5,r.y+.5,r.w,r.h);
   ctx.font=KLEIN;ctx.fillStyle='#fff';ctx.fillText(w.st,w.x-10,w.y-20);}
  for(const h of holen){ctx.beginPath();ctx.ellipse(h.x,h.y,VIJAND.wolf.zicht,VIJAND.wolf.zicht,0,0,7);ctx.stroke();}
  ctx.strokeStyle='#f8b800';ctx.setLineDash([3,3]);for(const q of PLEKKEN){ctx.beginPath();ctx.ellipse(q.x,q.y,q.r,q.r*0.7,0,0,7);ctx.stroke();}ctx.setLineDash([]);
  const f=feet(player.x,player.y);ctx.strokeStyle='#0ff';ctx.strokeRect(f.x+.5,f.y+.5,f.w,f.h);}
 ctx.restore();
 nachtLaag();
 if(player.flauw>0){ctx.fillStyle=`rgba(0,0,0,${Math.min(1,(2.2-player.flauw)*1.5)})`;ctx.fillRect(0,0,W,H);
  ctx.font=FONT;ctx.textAlign='center';ctx.fillStyle='#fcfcfc';ctx.fillText('FLAUWGEVALLEN...',W/2,H/2);ctx.textAlign='left';}
 hud();tekstvak();}

let last=0;function loop(ts){const dt=Math.min(0.05,(ts-last)/1000||0)*(slow.checked?0.25:1);last=ts;if(aanZee){zeeFrame(dt);requestAnimationFrame(loop);return;}if(!kaart.open)update(dt);if(!scene)kaart.ontdek(player.x,player.y,ZICHT);draw();if(kaart.open)kaartTekenen();requestAnimationFrame(loop);}
