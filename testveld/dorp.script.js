// Testveld dorp: de speler loopt door het vikingdorp, praat met de dorpelingen, hakt hout
// voor de hoofdman, huurt crew in en koopt eten. Bouwen: python3 tools/bouw_dorp.py
const IMG={sheet:'data:image/png;base64,__SPELER__',tree:'data:image/png;base64,__BOMEN__',log:'data:image/png;base64,__BLOKKEN__',
 crew:'data:image/png;base64,__CREW__',langhuis:'data:image/png;base64,__LANGHUIS__',hut:'data:image/png;base64,__HUT__',
 smidse:'data:image/png;base64,__SMIDSE__',opslag:'data:image/png;base64,__OPSLAG__',kraam:'data:image/png;base64,__KRAAM__'};
const cv=document.getElementById('game'),ctx=cv.getContext('2d');ctx.imageSmoothingEnabled=false;
const W=cv.width,H=cv.height;          // beeld 256x176
const WW=400,WH=288;                    // wereld, de camera volgt de speler
const img={};let loaded=0;const NIMG=Object.keys(IMG).length;
for(const k in IMG){img[k]=new Image();img[k].onload=()=>{if(++loaded===NIMG)requestAnimationFrame(loop)};img[k].src=IMG[k];}
const FONT='8px "Press Start 2P", monospace';

// --- gebouwen: anker = midden van de deurdrempel (zie CLAUDE.md, Dorp)
// voet = botsvlak op de grond, relatief aan het anker: [links, rechts, diepte naar achteren]
const BOUW={langhuis:{a:[43,62],voet:[-36,37,30]},hut:{a:[23,49],voet:[-18,19,22]},smidse:{a:[30,47],voet:[-27,27,20]},
 opslag:{a:[20,52],voet:[-14,14,16]},kraam:{a:[21,36],voet:[-19,20,12]}};
const gebouwen=[
 {s:'langhuis',x:200,y:92},{s:'hut',x:72,y:118},{s:'hut',x:334,y:124},
 {s:'smidse',x:322,y:214},{s:'opslag',x:70,y:232},{s:'kraam',x:196,y:196}];
const voet=g=>{const v=BOUW[g.s].voet;return{x:g.x+v[0],y:g.y-v[2],w:v[1]-v[0],h:v[2]};};

// --- grond: gras met zandpaden ertussen
const grond=document.createElement('canvas');grond.width=WW;grond.height=WH;
(()=>{const g=grond.getContext('2d');const d=g.createImageData(WW,WH);
 const pad=new Uint8Array(WW*WH);
 const lijn=(pts,r)=>{for(let i=0;i<pts.length-1;i++){const[x0,y0]=pts[i],[x1,y1]=pts[i+1];const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))+1;
  for(let k=0;k<=n;k++){const x=x0+(x1-x0)*k/n,y=y0+(y1-y0)*k/n,rr=r+Math.sin(x*0.3+y*0.2)*0.8;
   for(let yy=Math.floor(y-rr);yy<=y+rr;yy++)for(let xx=Math.floor(x-rr);xx<=x+rr;xx++){
    if(xx<0||yy<0||xx>=WW||yy>=WH)continue;if(((xx-x)/rr)**2+((yy-y)/(rr*0.8))**2<=1)pad[yy*WW+xx]=1;}}}};
 lijn([[200,90],[200,150],[150,156],[90,150],[72,124]],6);       // langhuis -> plein -> hut links
 lijn([[200,150],[260,156],[318,146],[334,128]],6);               // plein -> hut rechts
 lijn([[200,150],[200,200]],6);                                   // plein -> kraam
 lijn([[226,160],[290,206],[322,218]],5);                         // -> smidse
 lijn([[150,156],[100,206],[72,236]],5);                          // -> opslag
 lijn([[200,200],[204,288]],6);                                   // pad het dorp uit
 for(let y=0;y<WH;y++)for(let x=0;x<WW;x++){const i=(y*WW+x)*4;let c;
  if(pad[y*WW+x]){const rand=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{const X=x+a,Y=y+b;return X<0||Y<0||X>=WW||Y>=WH||!pad[Y*WW+X];});
   c=rand||(x*5+y*3)%11===0?[196,136,72]:[228,168,104];if(!rand&&(x*13+y*7)%29===0)c=[252,224,168];}
  else{c=((x>>3)+(y>>3))%2?[88,216,84]:[76,200,76];if((x*7+y*13)%37===0)c=[0,168,0];if((x*11+y*5)%97===0)c=[184,248,24];}
  d.data.set([...c,255],i);}
 g.putImageData(d,0,0);
 // bloemetjes en steentjes
 for(let i=0;i<40;i++){const x=(i*97+31)%WW,y=(i*61+17)%WH;if(pad[y*WW+x])continue;
  if(i%4===0){g.fillStyle='#000';g.fillRect(x-1,y-1,4,3);g.fillStyle='#bcbcbc';g.fillRect(x,y-1,2,2);g.fillStyle='#fcfcfc';g.fillRect(x,y-1,1,1);}
  else{g.fillStyle=i%3?'#fcfcfc':'#f8b800';g.fillRect(x,y,1,1);g.fillRect(x+2,y+1,1,1);g.fillStyle='#00a800';g.fillRect(x,y+1,1,1);}}})();

// --- dorpelingen (rij in crew_lopen.png: 0 hoofdman, 1 speervechter, 2 berserker, 3 schildmuur, 4 schildmaagd, 5 runenmeester)
const npcs=[
 {naam:'Hoofdman',rij:0,x:176,y:104,praat:hoofdman},
 {naam:'Speervechter',rij:1,x:236,y:110,praat:huur,prijs:15},
 {naam:'Schildmuur',rij:3,x:252,y:118,praat:huur,prijs:20},
 {naam:'Schildmaagd',rij:4,x:222,y:200,praat:kraam},
 {naam:'Berserker',rij:2,x:296,y:226,praat:()=>'Ik smeed speren voor de drakar. Kom terug als je een boot hebt!'},
 {naam:'Runenmeester',rij:5,x:96,y:132,praat:()=>['De runen zeggen: hak hout, verdien goud, eet goed.','Mijn opslag op palen? Daar kunnen de ratten niet bij.'][Math.random()*2|0]},
];
const npcVoet=n=>({x:n.x-5,y:n.y-3,w:10,h:4});

// --- bomen rond het dorp
const KINDS=["eik","berk","spar","den","lijsterbes","esdoorn","appel","jong"];
const LEAF={eik:["#00a800","#005800","#b8f818"],berk:["#88d800","#007800","#d8f878"],spar:["#00783c","#004020","#58c878"],den:["#1a8c3c","#005028","#78d860"],
 lijsterbes:["#3cb030","#005800","#b8f818","#d82800"],esdoorn:["#e45c10","#a81000","#f8b800"],appel:["#00a800","#005800","#58d854","#d82800"],jong:["#20b820","#007800","#c8fc58"]};
const trees=[[24,44],[60,30],[118,40],[290,36],[340,56],[380,90],[24,180],[130,250],[260,270],[372,260],[384,180],[140,100],[30,272],[280,100]]
 .map(([x,y],i)=>({x,y,k:i%8,hp:4,shake:0,down:0}));

// --- speler en spelstand
const player={x:200,y:118,dir:'down',face:1,moving:false,t:0,chop:0,hit:false};
const SPEED=48,SPRINT=1.8;
const stand={hout:0,goud:10,crew:0,health:70};
const logs=[],parts=[],floats=[],leaves=[],steps=[],rook=[];let stepDist=0,stepSide=1,rookT=0,tijd=0;
let bericht=null;   // {naam, tekst, t, x, y}

function hoofdman(){
 if(stand.hout>=5){stand.hout-=5;stand.goud+=20;zweef('+20 goud','#f8b800');return 'Goed werk! Hier is 20 goud. Breng me straks nog eens 5 hout.';}
 return `Ik heb hout nodig voor het langhuis. Breng me 5 blokken, dan krijg je 20 goud. (Je hebt ${stand.hout})`;}
function huur(n){
 if(stand.goud>=n.prijs){stand.goud-=n.prijs;stand.crew++;n.weg=true;zweef('+1 crew','#3cbcfc');return `Ik vaar met je mee! (-${n.prijs} goud)`;}
 return `Huur mij in voor ${n.prijs} goud. Dan vaar ik met je mee.`;}
function kraam(){
 if(stand.health>=100)return 'Je zit vol! Kom terug als je honger hebt.';
 if(stand.goud>=5){stand.goud-=5;stand.health=Math.min(100,stand.health+25);zweef('+25 health','#f87858');return 'Hier, verse vis en brood. Eet smakelijk! (-5 goud)';}
 return 'Eten kost 5 goud. Hak hout voor de hoofdman, dan verdien je goud.';}
function zweef(t,c){floats.push({x:player.x,y:player.y-26,t:1.2,tekst:t,c});}

// --- invoer (zelfde als het testveld lopen)
const keys={};const map={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'chop',KeyJ:'chop',KeyE:'chop',ShiftLeft:'run',ShiftRight:'run'};
let actieDruk=false;   // een druk op actie onthouden, ook als de toets binnen één frame weer los is
addEventListener('keydown',e=>{const k=map[e.code];if(k){if(k==='chop'&&!e.repeat)actieDruk=true;keys[k]=true;e.preventDefault();}});
addEventListener('keyup',e=>{const k=map[e.code];if(k){keys[k]=false;e.preventDefault();}});
document.querySelectorAll('.acts button[data-k]').forEach(b=>{const k=b.dataset.k;
 const on=e=>{e.preventDefault();if(k==='chop')actieDruk=true;keys[k]=true;b.classList.add('on')},off=e=>{e.preventDefault();keys[k]=false;b.classList.remove('on')};
 b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off);});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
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

// --- botsing
const trunk=t=>({x:t.x-4,y:t.y-3,w:8,h:4});
const feet=(x,y)=>({x:x-5,y:y-3,w:10,h:4});
const hits=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
function blocked(x,y){if(x<8||x>WW-8||y<20||y>WH-2)return true;const f=feet(x,y);
 return trees.some(t=>t.down===0&&hits(f,trunk(t)))||gebouwen.some(g=>hits(f,voet(g)))||npcs.some(n=>!n.weg&&hits(f,npcVoet(n)));}

function nearestTree(){let best=null,bd=1e9;
 for(const t of trees){if(t.down>0)continue;const dx=t.x-player.x,dy=t.y-player.y;
  if(Math.abs(dy)<10&&Math.abs(dx)<20){const d=Math.abs(dx)+Math.abs(dy);if(d<bd){bd=d;best=t;}}}return best;}
function nearestNpc(){let best=null,bd=22;
 for(const n of npcs){if(n.weg)continue;const d=Math.hypot(n.x-player.x,(n.y-player.y)*1.4);if(d<bd){bd=d;best=n;}}return best;}

function update(dt){
 const p=player;tijd+=dt;
 // health zakt langzaam: eten regelen!
 stand.health=Math.max(0,stand.health-dt/3);
 const actie=actieDruk;actieDruk=false;
 if(actie&&p.chop===0){const n=nearestNpc();
  if(n){bericht={naam:n.naam,tekst:n.praat(n),t:5,x:n.x,y:n.y};if(n.x!==p.x)p.face=n.x>p.x?1:-1;}
  else{p.chop=0.0001;const t=nearestTree();if(t)p.face=t.x>=p.x?1:-1;}}
 else if(keys.chop&&p.chop===0&&!nearestNpc()){p.chop=0.0001;const t=nearestTree();if(t)p.face=t.x>=p.x?1:-1;}
 if(p.chop>0){p.chop+=dt;
  if(p.chop>0.15&&!p.hit){p.hit=true;const t=nearestTree();
   if(t&&Math.sign(t.x-p.x||p.face)===p.face){t.hp--;t.shake=0.2;
    for(let i=0;i<4;i++)parts.push({x:t.x+(Math.random()*6-3),y:t.y-4-Math.random()*8,vx:(Math.random()*2-1)*40,vy:-Math.random()*50,life:0.5,c:'#fce0a8'});
    const nLeaves=t.hp>=1?[0,14,12,10][4-t.hp]||10:4;
    for(let i=0;i<nLeaves;i++)leaves.push({x:t.x+(Math.random()*26-13),y:t.y-36+Math.random()*20,gy:t.y-2+Math.random()*10,vx:(Math.random()*2-1)*6,vy:6+Math.random()*8,ph:Math.random()*6,life:4+Math.random()*2,c:LEAF[KINDS[t.k]][Math.random()*LEAF[KINDS[t.k]].length|0]});
    if(t.hp<=0){t.down=15;t.hp=4;for(let i=0;i<2;i++)logs.push({k:t.k,x:t.x+(i?10:-10)+Math.random()*4,y:t.y+4+Math.random()*6,z:8,vz:40,bob:Math.random()*6});}}}
  if(p.chop>0.38){p.chop=0;p.hit=false;}}
 let dx=0,dy=0;
 if(p.chop===0){if(keys.left)dx--;if(keys.right)dx++;if(keys.up)dy--;if(keys.down)dy++;}
 p.moving=!!(dx||dy);
 if(p.moving){const n=Math.hypot(dx,dy);dx/=n;dy/=n;
  if(dx)p.face=Math.sign(dx);p.dir=(dy?(dy>0?'down':'up'):'')+(dx?(dx>0?'right':'left'):'');
  const sp=SPEED*(keys.run||runToggle?SPRINT:1);p.run=sp>SPEED;const nx=p.x+dx*sp*dt,ny=p.y+dy*sp*dt;
  const ox=p.x,oy=p.y;
  if(!blocked(nx,p.y))p.x=nx;if(!blocked(p.x,ny))p.y=ny;p.t+=dt*(p.run?1.6:1);
  stepDist+=Math.hypot(p.x-ox,p.y-oy);
  if(stepDist>=(p.run?7:5)){stepDist=0;stepSide*=-1;const vert=p.dir==='up'||p.dir==='down';
   steps.push({x:Math.round(p.x+(vert?stepSide*3:-p.face*2)),y:Math.round(p.y-1+(vert?0:stepSide)),v:vert,life:5});
   if(steps.length>80)steps.shift();}
 } else p.t=0;
 if(bericht){bericht.t-=dt;if(bericht.t<=0||Math.hypot(bericht.x-p.x,bericht.y-p.y)>40)bericht=null;}
 for(let i=steps.length-1;i>=0;i--){steps[i].life-=dt;if(steps[i].life<=0)steps.splice(i,1);}
 for(const t of trees){if(t.shake>0)t.shake-=dt;if(t.down>0){t.down-=dt;if(t.down<=0)t.down=0;}}
 for(let i=logs.length-1;i>=0;i--){const l=logs[i];if(l.z>0||l.vz>0){l.vz-=200*dt;l.z=Math.max(0,l.z+l.vz*dt);if(l.z===0&&l.vz<0)l.vz=0;}
  l.bob+=dt*4;if(l.z===0&&Math.abs(l.x-p.x)<9&&Math.abs(l.y-p.y)<7){logs.splice(i,1);stand.hout++;floats.push({x:l.x,y:l.y-10,t:0.8,tekst:'+1',c:'#fff'});}}
 for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.vy+=160*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt;if(q.life<=0)parts.splice(i,1);}
 for(let i=leaves.length-1;i>=0;i--){const f=leaves[i];f.ph+=dt*3;
  if(f.y<f.gy){f.y+=f.vy*dt;f.x+=f.vx*dt+Math.sin(f.ph)*14*dt;}f.life-=dt;if(f.life<=0)leaves.splice(i,1);}
 for(let i=floats.length-1;i>=0;i--){floats[i].t-=dt;floats[i].y-=14*dt;if(floats[i].t<=0)floats.splice(i,1);}
 // rook uit de schoorsteen van de smidse en het rookgat van het langhuis
 rookT-=dt;if(rookT<=0){rookT=0.35;const s=gebouwen[3],l=gebouwen[0];
  rook.push({x:s.x-15+Math.random()*2,y:s.y-48,r:1.5,life:2.6,vx:6});
  if(Math.random()<0.5)rook.push({x:l.x+0.5+Math.random()*2,y:l.y-54,r:1.2,life:2,vx:5});}
 for(let i=rook.length-1;i>=0;i--){const q=rook[i];q.y-=9*dt;q.x+=q.vx*dt*(0.5+Math.sin(tijd*2+i)*0.5);q.r+=dt*1.3;q.life-=dt;if(q.life<=0)rook.splice(i,1);}
}

// --- tekenen
function drawPlayer(){const p=player;let row,col,flip=false;
 if(p.chop>0){row=3;col=p.chop<0.15?0:1;flip=p.face<0;}
 else{row={down:0,up:1,right:2,left:4,downright:5,downleft:6,upright:7,upleft:8}[p.dir];col=p.moving?[1,0,2,0][Math.floor(p.t/0.15)%4]:0;}
 const x=Math.round(p.x-10),y=Math.round(p.y-21);
 ctx.save();if(flip){ctx.translate(x+20,y);ctx.scale(-1,1);ctx.drawImage(img.sheet,col*20,row*24,20,24,0,0,20,24);}
 else ctx.drawImage(img.sheet,col*20,row*24,20,24,x,y,20,24);ctx.restore();}
function drawTree(t){const x=Math.round(t.x-16),y=Math.round(t.y-38);
 if(t.down>0){ctx.drawImage(img.tree,128,t.k*40,32,40,x,y,32,40);return;}
 const s=t.shake>0?Math.round(Math.sin(t.shake*80)*1.5):0;
 ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(t.x,t.y+1,11,3,0,0,7);ctx.fill();
 ctx.drawImage(img.tree,(4-t.hp)*32,t.k*40,32,40,x+s,y,32,40);}
function drawNpc(n){
 // ze trappelen af en toe even op hun plek, ieder op een eigen moment
 const f=Math.floor(tijd*2+n.rij*1.7)%7<2?[1,2][Math.floor(tijd*6.7)%2]:0;
 ctx.drawImage(img.crew,f*20,n.rij*24,20,24,Math.round(n.x-10),Math.round(n.y-21),20,24);}
function drawGebouw(g){const b=BOUW[g.s],im=img[g.s];const x=g.x-b.a[0],y=g.y-b.a[1];
 ctx.drawImage(im,x,y);
 if(g.s==='smidse'){ // de kolen gloeien
  const k=['#fcfc80','#f8d800','#f87800'][Math.floor(tijd*5+Math.sin(tijd*13)*2)%3+0|0]||'#f8d800';
  ctx.fillStyle=k;ctx.fillRect(x+13,y+31,4,1);ctx.fillRect(x+12+(Math.floor(tijd*7)%5),y+32,1,1);}}
function drawRook(){for(const q of rook){const a=Math.min(1,q.life)*0.85;ctx.globalAlpha=a;
 ctx.fillStyle='#7c7c7c';ctx.beginPath();ctx.arc(Math.round(q.x),Math.round(q.y),q.r+0.8,0,7);ctx.fill();
 ctx.fillStyle=q.life>1.4?'#fcfcfc':'#bcbcbc';ctx.beginPath();ctx.arc(Math.round(q.x),Math.round(q.y),q.r,0,7);ctx.fill();}ctx.globalAlpha=1;}

function balk(x,y,label,waarde,max,kleur){
 ctx.fillStyle='#fff';ctx.fillText(label,x,y);
 ctx.fillStyle='#000';ctx.fillRect(x+18,y,32,7);ctx.fillStyle='#383838';ctx.fillRect(x+19,y+1,30,5);
 ctx.fillStyle=kleur;ctx.fillRect(x+19,y+1,Math.round(30*Math.min(1,waarde/max)),5);
 ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(x+19,y+1,Math.round(30*Math.min(1,waarde/max)),1);}
function hud(){ctx.font=FONT;ctx.textBaseline='top';
 ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(3,3,W-6,13);
 ctx.drawImage(img.log,0,0,12,8,6,5,12,8);ctx.fillStyle='#fff';ctx.fillText(''+stand.hout,20,6);
 // goudmuntje
 ctx.fillStyle='#000';ctx.fillRect(48,5,9,9);ctx.fillStyle='#ac7c00';ctx.fillRect(49,6,7,7);ctx.fillStyle='#f8b800';ctx.fillRect(49,6,6,6);ctx.fillStyle='#fce0a8';ctx.fillRect(50,7,2,2);
 ctx.fillStyle='#f8b800';ctx.fillText(''+stand.goud,60,6);
 ctx.font='6px "Press Start 2P", monospace';
 balk(94,6,'CR',stand.crew,4,'#3cbcfc');
 balk(150,6,'HP',stand.health,100,stand.health<25&&Math.floor(tijd*4)%2?'#fcfcfc':'#d82800');
 ctx.font=FONT;}
function tekstvak(){if(!bericht)return;
 const woorden=bericht.tekst.split(' '),regels=[];let r='';ctx.font='6px "Press Start 2P", monospace';
 for(const w of woorden){const t=r?r+' '+w:w;if(ctx.measureText(t).width>W-24){regels.push(r);r=w;}else r=t;}regels.push(r);
 const h=14+regels.length*9,y=H-h-4;
 ctx.fillStyle='#000';ctx.fillRect(4,y,W-8,h);ctx.strokeStyle='#fcfcfc';ctx.lineWidth=1;ctx.strokeRect(6.5,y+2.5,W-13,h-5);
 ctx.fillStyle='#f8b800';ctx.fillText(bericht.naam.toUpperCase(),11,y+5);
 ctx.fillStyle='#fcfcfc';regels.forEach((t,i)=>ctx.fillText(t,11,y+14+i*9));ctx.font=FONT;}
function hint(){if(bericht)return;const n=nearestNpc();if(!n)return;
 const x=Math.round(n.x),y=Math.round(n.y-28+Math.sin(tijd*6));
 ctx.fillStyle='#000';ctx.fillRect(x-4,y-3,9,9);ctx.fillStyle='#fcfcfc';ctx.fillRect(x-3,y-2,7,7);
 ctx.fillStyle='#000';ctx.fillRect(x-2,y,1,1);ctx.fillRect(x,y,1,1);ctx.fillRect(x+2,y,1,1);
 ctx.fillStyle='#fcfcfc';ctx.fillRect(x-1,y+5,2,2);ctx.fillStyle='#000';ctx.fillRect(x-2,y+6,1,1);}

let camX=0,camY=0;
function draw(){
 camX=Math.round(Math.max(0,Math.min(WW-W,player.x-W/2)));camY=Math.round(Math.max(0,Math.min(WH-H,player.y-12-H/2)));
 ctx.save();ctx.translate(-camX,-camY);
 ctx.drawImage(grond,0,0);
 for(const st of steps){ctx.globalAlpha=Math.min(1,st.life/2)*0.55;ctx.fillStyle='#005800';if(st.v)ctx.fillRect(st.x-1,st.y,2,2);else ctx.fillRect(st.x-1,st.y,3,1);}ctx.globalAlpha=1;
 for(const f of leaves){if(f.y<f.gy)continue;ctx.globalAlpha=Math.min(1,f.life);ctx.fillStyle=f.c;ctx.fillRect(Math.round(f.x),Math.round(f.y),2,1);}ctx.globalAlpha=1;
 const ents=[...trees.map(t=>({y:t.y,d:()=>drawTree(t)})),...gebouwen.map(g=>({y:g.y,d:()=>drawGebouw(g)})),
  ...npcs.filter(n=>!n.weg).map(n=>({y:n.y,d:()=>drawNpc(n)})),{y:player.y,d:drawPlayer},
  ...logs.map(l=>({y:l.y,d:()=>{ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(l.x,l.y,6,2,0,0,7);ctx.fill();
   ctx.drawImage(img.log,0,l.k*8,12,8,Math.round(l.x-6),Math.round(l.y-7-l.z-(l.z===0?Math.round(Math.sin(l.bob)):0)),12,8);}}))];
 ents.sort((a,b)=>a.y-b.y).forEach(e=>e.d());
 drawRook();
 for(const f of leaves){if(f.y>=f.gy)continue;ctx.globalAlpha=Math.min(1,f.life);ctx.fillStyle=f.c;ctx.fillRect(Math.round(f.x),Math.round(f.y),2,1);}ctx.globalAlpha=1;
 for(const q of parts){ctx.fillStyle=q.c;ctx.fillRect(Math.round(q.x),Math.round(q.y),2,2);}
 hint();
 ctx.font=FONT;ctx.textAlign='center';ctx.textBaseline='alphabetic';
 for(const f of floats){ctx.fillStyle='#000';ctx.fillText(f.tekst,Math.round(f.x)+1,Math.round(f.y)+1);ctx.fillStyle=f.c;ctx.fillText(f.tekst,Math.round(f.x),Math.round(f.y));}ctx.textAlign='left';
 if(hb.checked){ctx.lineWidth=1;ctx.strokeStyle='#ff0';for(const t of trees){if(t.down)continue;const r=trunk(t);ctx.strokeRect(r.x+.5,r.y+.5,r.w,r.h);}
  ctx.strokeStyle='#f80';for(const g of gebouwen){const r=voet(g);ctx.strokeRect(r.x+.5,r.y+.5,r.w,r.h);}
  ctx.strokeStyle='#f0f';for(const n of npcs){if(n.weg)continue;const r=npcVoet(n);ctx.strokeRect(r.x+.5,r.y+.5,r.w,r.h);}
  const f=feet(player.x,player.y);ctx.strokeStyle='#0ff';ctx.strokeRect(f.x+.5,f.y+.5,f.w,f.h);}
 ctx.restore();
 hud();tekstvak();}

let last=0;function loop(ts){const dt=Math.min(0.05,(ts-last)/1000||0)*(slow.checked?0.25:1);last=ts;update(dt);draw();requestAnimationFrame(loop);}
