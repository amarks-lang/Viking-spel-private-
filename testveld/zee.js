// De zee: varen met de drakar, wind en zeil, vijandige schepen, speren, rammen, tonnen, steigers en de roeiboot.
// Gedeeld door het testveld varen (varen.script.js) en de eilandwereld (wereld.script.js), waar je vanaf de steiger uitvaart.
// De bouwscripts plakken dit voor het spel (na kaart.js en drakar.js).
//
// maakZee(o) met:
//   ctx            het canvas om op te tekenen (256x176)
//   img            {romp,zeil,mini,row,enemy,island,rock,barrel,trees,logs}
//   ww, wh         grootte van de zee
//   islands        [{x,y,d,t:[[dx,dy,soort],...]}]  kleine eilanden; d = hoek (graden) van de steiger langs de oever
//   rocks          [[x,y],...]
//   res            object met hout en goud (wordt rechtstreeks aangepast)
//   crew           lijst namen aan boord (wordt rechtstreeks aangepast als er iemand sneuvelt)
//   thuis          (optioneel) je eigen eiland: {x,y,w,h,c (canvas),vast(x,y),dock,bomen(g,s,ox,oy)} ; aan de steiger kun je aan land
//   aanLand()      (optioneel) wordt aangeroepen als je aan je eigen steiger ACTIE doet
//   inhuren        true: aangemeerd crew inhuren met C (testveld varen)
//   vijanden       aantal vijandige schepen (2)
//   hb             checkbox voor hitboxen
//   jagers         hoeveel vijanden tegelijk op je jagen (2)
//   pantser()      (optioneel) factor op de schade aan de romp (1 = normaal), voor een upgrade uit de smidse
//   speren()       (optioneel) {n,dmg}: hoeveel speren je gooit en hoeveel schade elk doet (standaard 3 en 6)
// Geeft terug: {update(dt,keys), draw(), press(k), kaart, kaartTekenen(), ontdek(), ship, crew, bijThuis(), aanThuis(romp,crew)}
// keys: left, right, fire, repair (vasthouden); press('up'|'down'|'crew') bij indrukken.
function maakZee(o){
const ctx=o.ctx,img=o.img,W=ctx.canvas.width,H=ctx.canvas.height,WW=o.ww,WH=o.wh,YS=0.6,N=16;
const islands=o.islands,thuis=o.thuis||null,res=o.res,crew=o.crew;
const havens=thuis?[...islands,thuis]:islands;   // alles met een steiger
const rocks=o.rocks.map(([x,y])=>({x,y}));
let keys={};
function solidAt(x,y,pad=0){
 for(const s of islands){const dx=(x-s.x)/(34+pad),dy=(y-s.y)/(20+pad*YS);if(dx*dx+dy*dy<1)return 'land';}
 if(thuis&&(thuis.vast(x,y)||pad>0&&(thuis.vast(x-pad,y)||thuis.vast(x+pad,y)||thuis.vast(x,y-pad*YS)||thuis.vast(x,y+pad*YS))))return 'land';
 for(const r of rocks){if(Math.hypot(x-r.x,(y-r.y)/YS)<8+pad)return 'rots';}
 return null;}
const loot=[];  // drijvende tonnen (goud) en planken (hout)
function freeSpot(pad){for(let i=0;i<80;i++){const x=30+Math.random()*(WW-60),y=30+Math.random()*(WH-60);if(!solidAt(x,y,pad))return[x,y];}return[WW/2,WH/2];}
function spawnBarrel(){const[x,y]=freeSpot(14);loot.push({kind:'ton',x,y,ph:Math.random()*6,respawn:true});}
for(let i=0;i<Math.max(6,Math.round(6*WW*WH/(768*528)));i++)spawnBarrel();   // 6 tonnen op een zee van 768x528

const ship={x:o.start?o.start[0]:WW/2,y:o.start?o.start[1]:WH/2,a:-Math.PI/2,speed:0,sail:1,hull:100,hitCd:0,type:'drakar',sink:0,fireCd:0,dock:null,dockT:0,undockCd:0};
const CREW_MAX=8;
let kills=0,t=0,windA=0.4,camX=0,camY=0,shake=0;
const wake=[],parts=[],floats=[],proj=[],enemies=[];let wakeT=0;
// later: dingen die even later gebeuren (tweede pijl, volgende speer, een nieuwe vijand), op speltijd zodat ze stilstaan met de kaart open
const later=[];const straks=(sec,f)=>later.push({t:t+sec,f});

// --- helpers
const dirv=a=>{const x=Math.cos(a),y=Math.sin(a)*YS,l=Math.hypot(x,y);return[x/l,y/l];};
const groundAngle=(dx,dy)=>Math.atan2(dy/YS,dx);
const angDiff=(a,b)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d;};
const ptsOf=(q,len)=>{const dx=Math.cos(q.a)*len,dy=Math.sin(q.a)*len*YS;return[[q.x+dx,q.y+dy],[q.x,q.y],[q.x-dx,q.y-dy]];};
const hullPts=()=>ptsOf(ship,ship.type==='drakar'?15:7);
const nearLand=()=>islands.some(s=>{const dx=(ship.x-s.x)/56,dy=(ship.y-s.y)/38;return dx*dx+dy*dy<1;})||
 !!thuis&&[[0,0],[-16,0],[16,0],[0,-10],[0,10],[-11,-7],[11,-7],[-11,7],[11,7]].some(([dx,dy])=>thuis.vast(ship.x+dx,ship.y+dy));
const knots=()=>Math.max(0,Math.round(ship.speed/3.5));
const sdist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)/YS);

// --- steigers: elk eiland heeft er een. Langzaam aankomen (zeil gestreken) = aanmeren.
const JET=18,DOCK_V=19;
for(const s of islands){const th=s.d*Math.PI/180,nx=Math.cos(th)/34,ny=Math.sin(th)/20;
 const ga=Math.atan2(ny/YS,nx),[ux,uy]=dirv(ga);
 const x0=s.x+Math.cos(th)*31,y0=s.y+Math.sin(th)*18;           // begint net op het strand
 s.dock={a:ga,x0,y0,x1:x0+ux*JET,y1:y0+uy*JET,ux,uy,len:JET};}
// waar het schip ligt als het vastligt: achtersteven tegen de kop van de steiger, boeg naar zee
function berth(s,type){const k=s.dock,len=(type==='drakar'?15:7)+2;return{x:k.x1+Math.cos(k.a)*len,y:k.y1+Math.sin(k.a)*len*YS,a:k.a};}
function burst(x,y,n,cols,sp=40,g=160){for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()*2-1)*sp,vy:-15-Math.random()*sp,life:0.4+Math.random()*0.3,c:cols[i%cols.length],g});}
function say(x,y,txt,c,tt=1){floats.push({x,y,txt,c,t:tt});}
const aangemeerd=()=>ship.dock&&ship.dockT>=1;
const bijThuis=()=>!!thuis&&aangemeerd()&&ship.dock===thuis;

// --- kaart (M) met fog of war: je ziet alleen wat je al bezeild hebt
const ZICHT=100;
const kaart=maakKaart({ww:WW,wh:WH,w:W,h:H,tekenGrond(g,s){
 g.fillStyle='#0058f8';g.fillRect(0,0,WW*s,WH*s);g.fillStyle='#3cbcfc';
 for(let y=2;y<WH*s;y+=5)for(let x=(y*7)%9;x<WW*s;x+=9)g.fillRect(x,y,2,1);
 const ell=(x,y,rx,ry,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x*s,y*s,rx,ry,0,0,7);g.fill();};
 for(const q of islands){ell(q.x,q.y,36*s+3,22*s+3,'#a4e4fc');ell(q.x,q.y,36*s+1,22*s+1,'#000');ell(q.x,q.y,36*s,22*s,'#fcd8a8');ell(q.x,q.y,30*s,17*s,'#58d854');
  ell(q.x+3,q.y+3,22*s,11*s,'#4cc44c');
  for(const[dx,dy]of q.t){g.fillStyle='#000';g.fillRect(Math.round((q.x+dx)*s)-1,Math.round((q.y+dy)*s)-2,3,3);g.fillStyle='#00a800';g.fillRect(Math.round((q.x+dx)*s),Math.round((q.y+dy)*s)-1,1,1);}}
 if(thuis){g.imageSmoothingEnabled=false;g.drawImage(thuis.c,Math.round(thuis.x*s),Math.round(thuis.y*s),Math.round(thuis.w*s),Math.round(thuis.h*s));}
 for(const q of havens){const k=q.dock;g.fillStyle='#000';g.fillRect(Math.round(k.x1*s)-1,Math.round(k.y1*s)-1,3,3);g.fillStyle='#c88848';g.fillRect(Math.round(k.x1*s),Math.round(k.y1*s),1,1);}
 for(const r of rocks){g.fillStyle='#000';g.fillRect(Math.round(r.x*s)-1,Math.round(r.y*s)-1,3,3);g.fillStyle='#bcbcbc';g.fillRect(Math.round(r.x*s)-1,Math.round(r.y*s)-1,2,1);g.fillStyle='#7c7c7c';g.fillRect(Math.round(r.x*s),Math.round(r.y*s),1,1);}}});
function kaartTekenen(){const[dx,dy]=dirv(ship.a);kaart.teken(ctx,{x:ship.x,y:ship.y,dx,dy,extra(g,s,ox,oy){
 if(thuis){const x=Math.round(ox+(thuis.x+thuis.w/2)*s),y=Math.round(oy+(thuis.y+thuis.h/2)*s);   // je dorp: een gouden huisje
  if(kaart.gezien(thuis.x+thuis.w/2,thuis.y+thuis.h/2)){g.fillStyle='#000';g.fillRect(x-4,y-4,9,8);g.fillStyle='#f8b800';g.fillRect(x-3,y-1,7,4);g.fillStyle='#a81000';g.fillRect(x-3,y-3,7,2);}}
 for(const b of loot)if(kaart.gezien(b.x,b.y)){g.fillStyle='#000';g.fillRect(Math.round(ox+b.x*s)-1,Math.round(oy+b.y*s)-1,3,3);g.fillStyle='#f8b800';g.fillRect(Math.round(ox+b.x*s),Math.round(oy+b.y*s),1,1);}
 for(const e of enemies)if(e.sink===0&&Math.hypot(e.x-ship.x,e.y-ship.y)<ZICHT){g.fillStyle='#000';g.fillRect(Math.round(ox+e.x*s)-2,Math.round(oy+e.y*s)-2,5,4);g.fillStyle='#d82800';g.fillRect(Math.round(ox+e.x*s)-1,Math.round(oy+e.y*s)-1,3,2);}}});}

// --- invoer (de pagina vangt de toetsen op en geeft ze door)
function press(k){if(k==='crew'){inhuren();return;}
 if(k==='up'&&aangemeerd()){ship.dock=null;ship.undockCd=2;say(ship.x,ship.y-28,'LOS!','#fcfcfc',0.9);}
 if(ship.type!=='drakar')return;if(k==='up')ship.sail=Math.min(2,ship.sail+1);if(k==='down')ship.sail=Math.max(0,ship.sail-1);}
// aangemeerd kun je crew inhuren met goud uit de tonnen (alleen in het testveld varen; op het eiland huur je crew in het dorp)
const CREW_PRIJS=10;
function inhuren(){const s=ship;if(!o.inhuren)return;if(!aangemeerd()){say(s.x,s.y-30,'MEER EERST AAN','#97a3d0',0.9);return;}
 if(s.type!=='drakar'){say(s.x,s.y-30,'GEEN PLEK','#97a3d0',0.9);return;}
 if(crew.length>=CREW_MAX){say(s.x,s.y-30,'SCHIP VOL','#97a3d0',0.9);return;}
 if(res.goud<CREW_PRIJS){say(s.x,s.y-30,CREW_PRIJS+' GOUD NODIG','#f8b800',0.9);return;}
 res.goud-=CREW_PRIJS;const wie=DRAKAR_CREW[1+Math.floor(Math.random()*5)];crew.push(wie);say(s.x,s.y-34,'+1 '+wie.toUpperCase(),'#3cbcfc',1.2);}

// --- vijanden
function spawnEnemy(){let x,y;for(let i=0;i<60;i++){[x,y]=freeSpot(30);if(sdist({x,y},ship)>200)break;}
 enemies.push({x,y,a:Math.random()*6.28,speed:0,hp:60,cd:2,way:freeSpot(30),flash:0,sink:0,hitCd:0});}
for(let i=0;i<(o.vijanden||2);i++)spawnEnemy();

// vijandige pijlen: schade per pijl; hooguit JAGERS schepen tegelijk jagen op je (de rest patrouilleert)
const PIJL=4,JAGERS=o.jagers||2;let jagend=new Set();
function fire(from,tx,ty,dmg,speed){const dx=tx-from.x,dy=ty-from.y,d=Math.hypot(dx,dy)||1,dur=d/speed;
 proj.push({x:from.x,y:from.y-6,sx:from.x,sy:from.y-6,tx,ty,t:0,dur,dmg,owner:from===ship?'p':'e'});}

function updateEnemy(e,dt){
 if(e.sink>0){e.sink+=dt;if(Math.random()<dt*12)parts.push({x:e.x+(Math.random()*16-8),y:e.y,vx:0,vy:-8,life:0.7,c:'#a4e4fc',g:0});return;}
 e.flash=Math.max(0,e.flash-dt);e.cd-=dt;e.hitCd=Math.max(0,e.hitCd-dt);
 const pd=sdist(e,ship),hunt=ship.type==='drakar'&&ship.sink===0&&!ship.dock&&pd<130&&jagend.has(e);
 let tx,ty,want;
 if(hunt){const ga=groundAngle(ship.x-e.x,ship.y-e.y)+Math.PI/2;tx=ship.x-Math.cos(ga)*45;ty=ship.y-Math.sin(ga)*45*YS;want=27;}
 else{[tx,ty]=e.way;want=16;if(Math.hypot(tx-e.x,ty-e.y)<20)e.way=freeSpot(30);}
 let da=angDiff(e.a,groundAngle(tx-e.x,ty-e.y));
 const[lx,ly]=dirv(e.a);if(solidAt(e.x+lx*26,e.y+ly*26,4))da=1.5; // ontwijk land en rotsen
 e.a+=Math.max(-1,Math.min(1,da))*1.3*dt;
 e.speed+=(want-e.speed)*dt*0.6;
 const ox=e.x,oy=e.y;const[vx,vy]=dirv(e.a);e.x+=vx*e.speed*dt;e.y+=vy*e.speed*dt;
 e.x=Math.max(20,Math.min(WW-20,e.x));e.y=Math.max(24,Math.min(WH-10,e.y));
 if(ptsOf(e,16).some(([x,y])=>solidAt(x,y))){e.x=ox;e.y=oy;e.speed*=-0.3;e.a+=0.8;}
 if(hunt&&pd<95&&e.cd<=0){e.cd=2.2;const[svx,svy]=dirv(ship.a);
  for(let i=0;i<2;i++)straks(i*0.15,()=>{if(e.sink===0)fire(e,ship.x+svx*ship.speed*0.6+(Math.random()*8-4),ship.y+svy*ship.speed*0.6+(Math.random()*4-2),PIJL,110)});}
 if(e.hp<30&&Math.random()<dt*6)parts.push({x:e.x+(Math.random()*8-4),y:e.y-8,vx:(Math.random()*2-1)*4,vy:-14,life:0.9,c:e.hp<15?'#3c3c3c':'#7c7c7c',g:0});
}
function hurtEnemy(e,dmg,x,y){if(e.sink>0)return;e.hp-=dmg;e.flash=0.25;say(e.x,e.y-24,'-'+dmg,'#f8b800',0.8);burst(x,y,6,['#c88848','#fcfcfc']);
 if(e.hp<=0){e.sink=0.001;kills++;shake=0.2;burst(e.x,e.y,16,['#c88848','#a4e4fc','#fcfcfc'],50);
  for(let i=0;i<2;i++)loot.push({kind:'ton',x:e.x+(Math.random()*24-12),y:e.y+(Math.random()*10-5),ph:Math.random()*6});
  for(let i=0;i<3;i++)loot.push({kind:'plank',x:e.x+(Math.random()*30-15),y:e.y+(Math.random()*14-7),ph:Math.random()*6});
  straks(15,spawnEnemy);}}
// de crew roeit: 6 + 2 per roeier, tot 4 roeiers (4 crew = 14, zoals voorheen)
const roeiKracht=()=>6+2*Math.min(4,crew.length);
// een pijl kan een crewlid raken: die valt overboord
function crewGeraakt(){if(!crew.length||ship.type!=='drakar'||Math.random()>0.1)return;
 const wie=crew.splice(Math.floor(Math.random()*crew.length),1)[0];
 say(ship.x,ship.y-36,wie.toUpperCase()+' GESNEUVELD','#fcfcfc',1.6);burst(ship.x+(Math.random()*10-5),ship.y+4,10,['#a4e4fc','#fcfcfc'],40);}
function hurtShip(dmg,x,y){if(ship.type!=='drakar'||ship.sink>0)return;if(o.pantser)dmg=Math.max(1,Math.round(dmg*o.pantser()));ship.hull=Math.max(0,ship.hull-dmg);ship.hitCd=Math.max(ship.hitCd,0.6);shake=0.25;say(ship.x,ship.y-26,'-'+dmg,'#f83800');burst(x,y,8,['#c88848','#fcfcfc']);
 if(ship.hull<=0){ship.sink=0.001;ship.speed=0;burst(ship.x,ship.y,20,['#c88848','#a4e4fc','#fcfcfc'],55);say(ship.x,ship.y-30,'GEZONKEN!','#fcfcfc',1.6);}}

function update(dt,k){
 keys=k||{};t+=dt;windA=0.4+Math.sin(t/25)*0.9;
 for(let i=later.length-1;i>=0;i--)if(later[i].t<=t){const f=later[i].f;later.splice(i,1);f();}
 jagend=new Set(enemies.filter(e=>e.sink===0).sort((a,b)=>sdist(a,ship)-sdist(b,ship)).slice(0,JAGERS));
 const s=ship;
 // zinken -> roeiboot
 if(s.sink>0){s.sink+=dt;if(Math.random()<dt*14)parts.push({x:s.x+(Math.random()*20-10),y:s.y,vx:0,vy:-8,life:0.7,c:'#a4e4fc',g:0});
  if(s.sink>1.8){s.sink=0;s.type='roeiboot';s.hull=0;s.sail=0;s.speed=0;say(s.x,s.y-20,'ROEIBOOT','#f8b800',1.4);}}
 const drakar=s.type==='drakar',alive=s.sink===0;
 // sturen
 const turn=(drakar?1.5:2.2)*(0.4+0.6*Math.min(1,Math.abs(s.speed)/18));
 if(alive){if(keys.left)s.a-=turn*dt;if(keys.right)s.a+=turn*dt;}
 // snelheid: crew roeit altijd, het zeil helpt ook bij zijwind; tegen de wind in blijft er genoeg vaart over
 let target;
 if(drakar){const eff=0.35+0.65*(0.5+0.5*Math.cos(s.a-windA));target=(roeiKracht()+[0,0.55,1][s.sail]*44*eff)*(0.5+0.5*s.hull/100);}
 else target=18;
 const repairing=keys.repair&&(s.dock||nearLand())&&Math.abs(s.speed)<4&&res.hout>0&&(drakar?s.hull<100:true);
 if(repairing||!alive)target=0;
 // aanmeren: langzaam bij een steiger komen
 s.undockCd=Math.max(0,s.undockCd-dt);
 if(!s.dock&&alive&&s.undockCd<=0)for(const isl of havens){const b=berth(isl,s.type);
  if(sdist(b,s)<22&&Math.abs(s.speed)<=DOCK_V){s.dock=isl;s.dockT=0;s.from={x:s.x,y:s.y,a:s.a};s.sail=0;s.speed=0;say(b.x,b.y-28,isl===thuis?'THUIS!':'AANGEMEERD','#b8f818',1.2);break;}}
 const[vx,vy]=dirv(s.a);const ox=s.x,oy=s.y;
 if(s.dock){const b=berth(s.dock,s.type),f=s.from;s.dockT=Math.min(1,s.dockT+dt/0.9);const kk=1-(1-s.dockT)*(1-s.dockT);
  s.x=f.x+(b.x-f.x)*kk;s.y=f.y+(b.y-f.y)*kk;s.a=f.a+angDiff(f.a,b.a)*kk;s.speed=0;target=0;}
 else{s.speed+=(target-s.speed)*dt*(target<s.speed?0.9:0.5);
 s.x+=vx*s.speed*dt;s.y+=vy*s.speed*dt;s.x=Math.max(20,Math.min(WW-20,s.x));s.y=Math.max(24,Math.min(WH-10,s.y));}
 if(s.hitCd>0)s.hitCd-=dt;
 const hit=s.dock?null:hullPts().map(([x,y])=>solidAt(x,y)).find(Boolean);
 // rotsen doen altijd schade; een eiland alleen als je er met (bijna) volle vaart op knalt
 if(hit){s.x=ox;s.y=oy;if(s.hitCd<=0){s.hitCd=0.6;const[bx,by]=hullPts()[0],v=Math.abs(s.speed);
   if(drakar&&hit==='rots')hurtShip(Math.round(10+v*0.35),bx,by);
   else if(drakar&&v>30)hurtShip(Math.round((v-30)*0.4)+2,bx,by);
   else{burst(bx,by,6,['#a4e4fc','#fcfcfc']);if(hit==='land')say(bx,by-14,'STRAND','#fce0a8',0.7);}}
  s.speed=-s.speed*(hit==='land'?0.15:0.3);}
 // rammen: boeg tegen een vijand
 if(drakar&&alive)for(const e of enemies){if(e.sink>0)continue;const[bx,by]=hullPts()[0];
  if(ptsOf(e,16).some(([x,y])=>Math.hypot(x-bx,(y-by)/YS)<9)&&e.hitCd<=0){e.hitCd=0.8;s.hitCd=0.8;
   const dmg=Math.round(4+Math.abs(s.speed)*0.7);hurtEnemy(e,dmg,bx,by);hurtShip(Math.round(dmg*0.25),bx,by);s.speed=-s.speed*0.4;e.speed=-6;}}
 // repareren of herbouwen aan land
 if(repairing){s.repT=(s.repT||0)+dt;if(s.repT>(s.dock?0.25:0.4)){s.repT=0;res.hout--;
   if(drakar){s.hull=Math.min(100,s.hull+5);say(s.x,s.y-26,'+5','#b8f818',0.8);}
   else{s.hull+=5;say(s.x,s.y-20,'BOUW '+s.hull+'/40','#b8f818',0.8);if(s.hull>=40){s.type='drakar';s.sail=1;say(s.x,s.y-34,'DRAKAR HERBOUWD!','#f8b800',1.6);burst(s.x,s.y-8,14,['#f8b800','#fcfcfc'],40);}}}}
 // speren gooien
 s.fireCd=Math.max(0,s.fireCd-dt);
 if(keys.fire&&drakar&&alive&&s.fireCd<=0){s.fireCd=1;let best=null,bd=95;
  for(const e of enemies){if(e.sink>0)continue;const d=sdist(e,s);if(d<bd){bd=d;best=e;}}
  if(best){const[evx,evy]=dirv(best.a);const lead=bd/130,sp=o.speren?o.speren():{n:3,dmg:6};
   for(let i=0;i<sp.n;i++)straks(i*0.09,()=>{if(best.sink===0)fire(s,best.x+evx*best.speed*lead+(Math.random()*8-4),best.y+evy*best.speed*lead+(Math.random()*4-2),sp.dmg,130)});}
  else say(s.x,s.y-30,'GEEN DOEL','#97a3d0',0.7);}
 // projectielen
 for(let i=proj.length-1;i>=0;i--){const p=proj[i];p.t+=dt;const kk=Math.min(1,p.t/p.dur);p.x=p.sx+(p.tx-p.sx)*kk;p.y=p.sy+(p.ty-p.sy)*kk+6*kk;
  if(kk>=1){let hitSomething=false;
   if(p.owner==='p'){for(const e of enemies){if(e.sink===0&&ptsOf(e,16).some(([x,y])=>Math.hypot(x-p.x,(y-p.y)/YS)<9)){hurtEnemy(e,p.dmg,p.x,p.y);hitSomething=true;break;}}}
   else if(hullPts().some(([x,y])=>Math.hypot(x-p.x,(y-p.y)/YS)<9)){hurtShip(p.dmg,p.x,p.y);crewGeraakt();hitSomething=true;}
   if(!hitSomething)burst(p.x,p.y,4,['#a4e4fc','#fcfcfc'],20,140);
   proj.splice(i,1);}}
 for(const e of enemies)updateEnemy(e,dt);
 for(let i=enemies.length-1;i>=0;i--)if(enemies[i].sink>2)enemies.splice(i,1);
 // buit oppikken
 for(let i=loot.length-1;i>=0;i--){const b=loot[i];b.ph+=dt*2;
  if(alive&&hullPts().some(([x,y])=>Math.hypot(x-b.x,(y-b.y)/YS)<10)){
   if(b.kind==='ton'){const g=5+Math.floor(Math.random()*11);res.goud+=g;say(b.x,b.y-10,'+'+g,'#f8b800');}
   else{res.hout+=2;say(b.x,b.y-10,'+2 HOUT','#c88848');}
   if(b.respawn)straks(8,spawnBarrel);loot.splice(i,1);burst(b.x,b.y,6,['#a4e4fc']);}}
 // kielzog, boegspray, lekken
 wakeT-=dt;if(Math.abs(s.speed)>3&&wakeT<=0){wakeT=0.05;const[sx,sy]=hullPts()[2];const px=-vy,py=vx;
  for(const side of[-1,1])wake.push({x:sx+px*side*2,y:sy+py*side*2,vx:px*side*(4+s.speed*0.12),vy:py*side*(4+s.speed*0.12),life:1.8});}
 for(const e of enemies)if(e.sink===0&&e.speed>5&&Math.random()<dt*20){const[sx,sy]=ptsOf(e,16)[2];wake.push({x:sx,y:sy,vx:0,vy:0,life:1.2});}
 if(s.speed>30&&Math.random()<dt*25){const[bx,by]=hullPts()[0];parts.push({x:bx+(Math.random()*4-2),y:by,vx:(Math.random()*2-1)*20,vy:-25-Math.random()*20,life:0.4,c:'#fcfcfc',g:120});}
 if(drakar&&s.hull<40&&alive&&Math.random()<dt*3)parts.push({x:s.x+(Math.random()*10-5),y:s.y+2,vx:0,vy:-6,life:0.8,c:'#a4e4fc',g:0});
 for(let i=wake.length-1;i>=0;i--){const w=wake[i];w.x+=w.vx*dt;w.y+=w.vy*dt;w.vx*=0.97;w.vy*=0.97;w.life-=dt;if(w.life<=0)wake.splice(i,1);}
 for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.vy+=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt;if(q.life<=0)parts.splice(i,1);}
 for(let i=floats.length-1;i>=0;i--){floats[i].t-=dt;floats[i].y-=12*dt;if(floats[i].t<=0)floats.splice(i,1);}
 if(shake>0)shake-=dt;
 camX=Math.round(Math.max(0,Math.min(WW-W,s.x-W/2)));camY=Math.round(Math.max(0,Math.min(WH-H,s.y-H/2-8)));
}

// --- zee
const seaImg=ctx.createImageData(W,H);
const hash=(a,b)=>{let h=(a*374761393+b*668265263)|0;h=(h^(h>>>13))*1274126177|0;return(h^(h>>>16))>>>0;};
function drawSea(){const d=seaImg.data,wx0=camX,wy0=camY;const ox=t*Math.cos(windA)*10,oy=t*Math.sin(windA)*6;const fl=Math.floor(t*3);
 for(let sy=0;sy<H;sy++){const wy=wy0+sy;for(let sx=0;sx<W;sx++){const wx=wx0+sx,i=(sy*W+sx)*4;
  let c0=0,c1=88,c2=248;
  const gx=Math.floor(wx-ox),gy=Math.floor(wy-oy),cx=Math.floor(gx/16),cy=Math.floor(gy/10),lx=((gx%16)+16)%16,ly=((gy%10)+10)%10,h=hash(cx,cy);
  const dxp=h%11,dyp=(h>>4)%8;
  if(ly===dyp&&lx>=dxp&&lx<dxp+3){c0=60;c1=188;c2=252;if(((h>>8)+fl)%5===0&&lx===dxp+1){c0=164;c1=228;c2=252;}}
  else if(ly===dyp+1&&lx>=dxp-1&&lx<dxp+4){c0=0;c1=0;c2=188;}
  for(const s of islands){const ex=(wx-s.x)/34,ey=(wy-s.y)/20,e=ex*ex+ey*ey;if(e>=1&&e<1.28){const f=(Math.floor(e*20)+fl)%3;if(f===0){c0=252;c1=252;c2=252;}else{c0=164;c1=228;c2=252;}}}
  for(const r of rocks){const e=Math.hypot(wx-r.x,(wy-r.y)/YS);if(e>=7&&e<9.5&&(Math.floor(e*3)+fl)%2===0){c0=164;c1=228;c2=252;}}
  d[i]=c0;d[i+1]=c1;d[i+2]=c2;d[i+3]=255;}}
 ctx.putImageData(seaImg,0,0);}

const idxOf=a=>{let i=Math.round(a/(2*Math.PI/N));return((i%N)+N)%N;};
function drawSinking(im,sx,sy,fw,fh,x,y,p){const cut=Math.round(fh*(0.25+0.6*p));ctx.globalAlpha=1-p*0.6;ctx.drawImage(im,sx,sy,fw,fh-cut,x,y+Math.round(cut*0.6),fw,fh-cut);ctx.globalAlpha=1;}
function drawShip(){const s=ship,i=idxOf(s.a),bob=Math.sin(t*2.2)>0.6?1:0;
 if(s.type==='roeiboot'){ctx.drawImage(img.row,i*60,0,60,60,Math.round(s.x-30),Math.round(s.y-40)+bob,60,60);return;}
 const x=Math.round(s.x-24),y=Math.round(s.y-32)+bob,sch=drakarSchade(s.hull);
 if(s.sink>0){const p=Math.min(1,s.sink/1.8);drawSinking(img.romp,i*48,96,48,48,x,y,p);drawSinking(img.zeil,i*48,(6+s.sail)*48,48,48,x,y,p);return;}
 if(s.hitCd>0.4&&Math.floor(t*20)%2)return; // knipperen bij een treffer
 const roei=Math.abs(s.speed)>2&&!s.dock&&Math.floor(t*2.5)%2?1:0;   // de roeiers halen samen op
 tekenDrakar(ctx,img,s.x,s.y+bob,i,s.sail,sch,crew,roei);}
function drawEnemy(e){const i=idxOf(e.a),x=Math.round(e.x-30),y=Math.round(e.y-40);
 if(e.sink>0){drawSinking(img.enemy,i*60,0,60,60,x,y,Math.min(1,e.sink/2));return;}
 if(e.flash>0&&Math.floor(t*24)%2)return;
 ctx.drawImage(img.enemy,i*60,0,60,60,x,y,60,60);}
function drawProj(p){const k=Math.min(1,p.t/p.dur),z=Math.sin(Math.PI*k)*(p.owner==='p'?10:7);
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(Math.round(p.x),Math.round(p.y),2,1);
 const ang=Math.atan2(p.ty-p.sy,p.tx-p.sx),ex=Math.cos(ang)*3,ey=Math.sin(ang)*3,px=Math.round(p.x),py=Math.round(p.y-z);
 ctx.strokeStyle=p.owner==='p'?'#ac7c00':'#503000';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(px-ex+.5,py-ey+.5);ctx.lineTo(px+ex+.5,py+ey+.5);ctx.stroke();
 ctx.fillStyle=p.owner==='p'?'#fcfcfc':'#f83800';ctx.fillRect(Math.round(px+ex),Math.round(py+ey),1,1);}

// steiger als pixel-sprite: planken met zwarte rand, palen aan de kop, schaduw rechtsonder
function jettyCanvas(s){if(s.jc)return s.jc;const k=s.dock,L=k.len||JET,[px,py]=dirv(k.a+Math.PI/2);
 const xs=[k.x0,k.x1].flatMap(x=>[x-5,x+5]),ys=[k.y0,k.y1].flatMap(y=>[y-5,y+8]);
 const bx=Math.floor(Math.min(...xs))-2,by=Math.floor(Math.min(...ys))-2,w=Math.ceil(Math.max(...xs))-bx+3,h=Math.ceil(Math.max(...ys))-by+3;
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
 const det=k.ux*py-k.uy*px,loc=(x,y)=>{const dx=x-k.x0,dy=y-k.y0;return[(dx*py-dy*px)/det,(k.ux*dy-k.uy*dx)/det];};
 const inside=(x,y)=>{const[a,q]=loc(x+.5,y+.5);return a>=0&&a<=L&&Math.abs(q)<=3.2;};
 const post=(x,y)=>{for(const sd of[-1,1]){const cx=k.x1+px*sd*3-0.5,cy=k.y1+py*sd*3;if(x>=Math.round(cx)-1&&x<=Math.round(cx)&&y>=Math.round(cy)-2&&y<=Math.round(cy)+3)return y<=Math.round(cy)-2?2:1;}return 0;};
 const P=(x,y,col)=>{g.fillStyle=col;g.fillRect(x-bx,y-by,1,1);};
 for(let y=by;y<by+h;y++)for(let x=bx;x<bx+w;x++){if(inside(x,y)||post(x,y))continue;   // schaduw
  if(inside(x-1,y-2)||post(x-1,y-1))P(x,y,'rgba(0,0,60,.45)');}
 for(let y=by;y<by+h;y++)for(let x=bx;x<bx+w;x++){if(inside(x,y)||post(x,y))continue;   // omlijning
  if(inside(x-1,y)||inside(x+1,y)||inside(x,y-1)||inside(x,y+1)||post(x-1,y)||post(x+1,y)||post(x,y-1)||post(x,y+1))P(x,y,'#000');}
 for(let y=by;y<by+h;y++)for(let x=bx;x<bx+w;x++){
  const pt=post(x,y);if(pt){P(x,y,pt===2?'#c88848':'#503000');continue;}
  if(!inside(x,y))continue;const[a,q]=loc(x+.5,y+.5),plank=Math.floor(a/2.4);
  let col=plank%2?'#c88848':'#ac7c00';if(a%2.4<0.7)col='#503000';else if(q>2.2)col='#7c4c10';else if(q<-2.2)col='#f8b858';
  P(x,y,col);}
 s.jc={c,x:bx,y:by};return s.jc;}
function draw(){ctx.save();if(shake>0)ctx.translate(Math.round((Math.random()*2-1)*2),Math.round((Math.random()*2-1)*2));
 drawSea();ctx.translate(-camX,-camY);
 if(thuis&&thuis.x<camX+W&&thuis.x+thuis.w>camX&&thuis.y<camY+H&&thuis.y+thuis.h>camY)ctx.drawImage(thuis.c,thuis.x,thuis.y);
 for(const s of islands)ctx.drawImage(img.island,s.x-36,s.y-30);
 for(const s of havens){const j=jettyCanvas(s);ctx.drawImage(j.c,j.x,j.y);}
 for(const w of wake){ctx.globalAlpha=Math.min(1,w.life);ctx.fillStyle=w.life>1?'#fcfcfc':'#a4e4fc';ctx.fillRect(Math.round(w.x),Math.round(w.y),1,1);}ctx.globalAlpha=1;
 const ents=[];
 for(const s of islands)for(const[dx,dy,k]of s.t)ents.push({y:s.y+dy,d:()=>ctx.drawImage(img.trees,0,k*40,32,40,s.x+dx-16,s.y+dy-38,32,40)});
 if(thuis&&thuis.ents)for(const e of thuis.ents)if(e.x>camX-40&&e.x<camX+W+40&&e.y>camY-10&&e.y<camY+H+50)ents.push({y:e.y,d:()=>e.d(ctx)});
 for(const r of rocks)ents.push({y:r.y,d:()=>ctx.drawImage(img.rock,r.x-9,r.y-10)});
 for(const b of loot)ents.push({y:b.y,d:()=>{const bob=Math.sin(b.ph)>0?0:1;
  if(b.kind==='ton')ctx.drawImage(img.barrel,Math.round(b.x-5),Math.round(b.y-7+bob));else ctx.drawImage(img.logs,0,0,12,8,Math.round(b.x-6),Math.round(b.y-6+bob),12,8);}});
 for(const e of enemies)ents.push({y:e.y,d:()=>drawEnemy(e)});
 ents.push({y:ship.y,d:drawShip});
 if(aangemeerd()){const k=ship.dock.dock,[sx,sy]=hullPts()[2];ents.push({y:ship.y+1,d:()=>{ctx.strokeStyle='#e0b070';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(Math.round(k.x1)+.5,Math.round(k.y1)-1.5);ctx.quadraticCurveTo((k.x1+sx)/2,(k.y1+sy)/2+3,Math.round(sx)+.5,Math.round(sy)-2.5);ctx.stroke();}});}
 ents.sort((a,b)=>a.y-b.y).forEach(e=>e.d());
 for(const p of proj)drawProj(p);
 for(const q of parts){ctx.globalAlpha=Math.min(1,q.life*2);ctx.fillStyle=q.c;ctx.fillRect(Math.round(q.x),Math.round(q.y),1,1);}ctx.globalAlpha=1;
 ctx.font='8px "Press Start 2P", monospace';ctx.textAlign='center';ctx.textBaseline='top';
 for(const f of floats){ctx.fillStyle='#000';ctx.fillText(f.txt,Math.round(f.x)+1,Math.round(f.y)+1);ctx.fillStyle=f.c;ctx.fillText(f.txt,Math.round(f.x),Math.round(f.y));}
 ctx.textAlign='left';
 if(o.hb&&o.hb.checked){ctx.strokeStyle='#ff0';ctx.lineWidth=1;
  for(const s of islands){ctx.beginPath();ctx.ellipse(s.x,s.y,34,20,0,0,7);ctx.stroke();ctx.strokeStyle='#0f0';ctx.beginPath();ctx.ellipse(s.x,s.y,56,38,0,0,7);ctx.stroke();ctx.strokeStyle='#ff0';}
  if(thuis)ctx.strokeRect(thuis.x+.5,thuis.y+.5,thuis.w,thuis.h);
  for(const r of rocks){ctx.beginPath();ctx.ellipse(r.x,r.y,8,8*YS,0,0,7);ctx.stroke();}
  ctx.strokeStyle='#c88848';for(const s of havens){const b=berth(s,ship.type);ctx.beginPath();ctx.ellipse(b.x,b.y,22,22*YS,0,0,7);ctx.stroke();}
  ctx.strokeStyle='#f0f';ctx.beginPath();ctx.ellipse(ship.x,ship.y,95,95*YS,0,0,7);ctx.stroke();
  ctx.strokeStyle='#f83800';for(const e of enemies){ctx.beginPath();ctx.ellipse(e.x,e.y,130,130*YS,0,0,7);ctx.stroke();}
  ctx.fillStyle='#f0f';for(const[x,y]of hullPts())ctx.fillRect(Math.round(x)-1,Math.round(y)-1,2,2);
  ctx.fillStyle='#f83800';for(const e of enemies)for(const[x,y]of ptsOf(e,16))ctx.fillRect(Math.round(x)-1,Math.round(y)-1,2,2);}
 ctx.restore();hud();}

function bar(x,y,w,v,col){ctx.fillStyle='#000';ctx.fillRect(x,y,w+2,6);ctx.fillStyle='#503000';ctx.fillRect(x+1,y+1,w,4);ctx.fillStyle=col;ctx.fillRect(x+1,y+1,Math.round(w*Math.max(0,Math.min(1,v))),4);}
function hud(){ctx.font='8px "Press Start 2P", monospace';ctx.textBaseline='top';
 ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(3,3,92,42);ctx.fillStyle='#fff';
 if(ship.type==='drakar'){ctx.fillText('ROMP',6,6);bar(42,6,50,ship.hull/100,ship.hull>50?'#00a800':ship.hull>25?'#f8b800':'#d82800');}
 else{ctx.fillText('BOUW',6,6);bar(42,6,50,ship.hull/40,'#ac7c00');}
 ctx.drawImage(img.logs,0,0,12,8,6,19,12,8);ctx.fillStyle='#fff';ctx.fillText(''+res.hout,20,19);
 ctx.fillStyle='#000';ctx.beginPath();ctx.arc(55,23,5,0,7);ctx.fill();ctx.fillStyle='#f8b800';ctx.beginPath();ctx.arc(55,23,4,0,7);ctx.fill();ctx.fillStyle='#fce0a8';ctx.fillRect(53,21,1,2);
 ctx.fillStyle='#fff';ctx.fillText(''+res.goud,63,19);
 ctx.drawImage(img.mini,0,8,7,8,7,32,7,8);ctx.fillStyle=crew.length?'#3cbcfc':'#d82800';ctx.fillText('CREW '+crew.length,20,32);
 const wx=W-46;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(wx,3,43,30);ctx.fillStyle='#fff';ctx.fillText('WIND',wx+3,6);
 ctx.save();ctx.translate(wx+33,22);ctx.rotate(windA);ctx.fillStyle='#a4e4fc';ctx.fillRect(-6,-1,9,2);ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(1,-4);ctx.lineTo(1,4);ctx.fill();ctx.restore();
 for(let i=0;i<3;i++){ctx.fillStyle=i<ship.sail?'#d82800':'#283a7a';ctx.fillRect(wx+4+i*6,18,4,10);}
 ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(3,H-14,112,11);ctx.fillStyle='#fce0a8';ctx.fillText(knots()+' KN',6,H-12);ctx.fillStyle='#f83800';ctx.fillText('X'+kills,62,H-12);
 // speer-cooldown
 if(ship.type==='drakar'){ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(100,3,56,11);ctx.fillStyle='#fff';ctx.fillText('SPEER',103,5);bar(100,15,54,1-ship.fireCd,'#f8b800');}
 let msg='';const nearDock=!ship.dock&&havens.some(s=>sdist(berth(s,ship.type),ship)<60);
 if(bijThuis())msg=ship.type==='drakar'&&ship.hull<100?'ACTIE: AAN LAND  R: REPAREER':'ACTIE: AAN LAND  W: UITVAREN';
 else if(aangemeerd())msg=ship.type==='roeiboot'?'R: BOUWEN  W: LOS':(ship.hull<100?'R: REPAREER  W: LOS':o.inhuren&&crew.length<CREW_MAX?'C: CREW '+CREW_PRIJS+'G  W: UIT':'AANGEMEERD  W: UITVAREN');
 else if(nearDock&&Math.abs(ship.speed)>DOCK_V)msg='STRIJK ZEIL: AANMEREN';
 else if(keys.repair&&!nearLand())msg='VAAR NAAR EEN EILAND';else if(ship.type==='roeiboot'&&nearLand())msg='HOUD R: DRAKAR BOUWEN';else if(keys.repair&&res.hout<=0)msg='GEEN HOUT MEER';
 const mw=thuis?64:56,mh=Math.round(mw*WH/WW),mx=W-mw-3,my=H-mh-3,my0=Math.min(H-56,my-15);   // de melding staat boven de minikaart
 if(msg){ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillRect(20,my0,216,12);ctx.fillStyle="#f8b800";ctx.textAlign="center";ctx.fillText(msg,128,my0+2);ctx.textAlign='left';}
 const sx=mw/WW,sy=mh/WH;ctx.fillStyle='#000';ctx.fillRect(mx-1,my-1,mw+2,mh+2);ctx.fillStyle='#0000bc';ctx.fillRect(mx,my,mw,mh);
 if(thuis){ctx.imageSmoothingEnabled=false;ctx.drawImage(thuis.c,Math.round(mx+thuis.x*sx),Math.round(my+thuis.y*sy),Math.max(1,Math.round(thuis.w*sx)),Math.max(1,Math.round(thuis.h*sy)));}
 ctx.fillStyle='#58d854';for(const s of islands)ctx.fillRect(Math.round(mx+(s.x-30)*sx),Math.round(my+(s.y-16)*sy),Math.ceil(60*sx),Math.ceil(32*sy));
 ctx.fillStyle='#c88848';for(const s of havens)ctx.fillRect(Math.round(mx+s.dock.x1*sx),Math.round(my+s.dock.y1*sy),1,1);
 ctx.fillStyle='#7c7c7c';for(const r of rocks)ctx.fillRect(Math.round(mx+r.x*sx),Math.round(my+r.y*sy),1,1);
 ctx.fillStyle='#f8b800';for(const b of loot)ctx.fillRect(Math.round(mx+b.x*sx),Math.round(my+b.y*sy),1,1);
 ctx.fillStyle='#000';for(const e of enemies)if(e.sink===0)ctx.fillRect(Math.round(mx+e.x*sx)-1,Math.round(my+e.y*sy)-1,3,2);
 kaart.mist(ctx,mx,my,mw,mh);
 ctx.strokeStyle='#fff';ctx.strokeRect(Math.round(mx+camX*sx)+.5,Math.round(my+camY*sy)+.5,Math.round(W*sx),Math.round(H*sy));
 ctx.fillStyle='#d82800';ctx.fillRect(Math.round(mx+ship.x*sx)-1,Math.round(my+ship.y*sy)-1,2,2);}

// vanaf het eiland: het schip ligt aan je eigen steiger, met de romp en crew van de drakar in het dorp
function aanThuis(romp,namen){const s=ship;s.type='drakar';s.hull=romp;s.sink=0;s.sail=0;s.speed=0;s.fireCd=0;s.hitCd=0;
 crew.length=0;crew.push(...namen);const b=berth(thuis,'drakar');s.x=b.x;s.y=b.y;s.a=b.a;s.dock=thuis;s.dockT=1;s.from={x:b.x,y:b.y,a:b.a};
 proj.length=0;
 // geen vijand vlak bij de haven
 for(const e of enemies)if(sdist(e,s)<180){const[x,y]=freeSpot(30);e.x=x;e.y=y;}
 camX=Math.round(Math.max(0,Math.min(WW-W,s.x-W/2)));camY=Math.round(Math.max(0,Math.min(WH-H,s.y-H/2-8)));}

return{update,draw,press,kaart,kaartTekenen,ontdek(){kaart.ontdek(ship.x,ship.y,ZICHT);},ship,crew,bijThuis,aanThuis,aangemeerd};
}
