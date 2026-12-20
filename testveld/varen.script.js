// Testveld varen: de zee uit testveld/zee.js, met een vaste wereld van 768x528 en vijf eilanden.
// Bouwen: python3 tools/bouw_varen.py
const IMG={romp:'data:image/png;base64,__ROMP__',zeil:'data:image/png;base64,__ZEIL__',mini:'data:image/png;base64,__MINI__',row:'data:image/png;base64,__ROW__',enemy:'data:image/png;base64,__ENEMY__',island:'data:image/png;base64,__ISLAND__',rock:'data:image/png;base64,__ROCK__',barrel:'data:image/png;base64,__BARREL__',trees:'data:image/png;base64,__TREES__',logs:'data:image/png;base64,__LOGS__'};
const cv=document.getElementById('game'),ctx=cv.getContext('2d');ctx.imageSmoothingEnabled=false;
const img={};let loaded=0;const nImg=Object.keys(IMG).length;
for(const k in IMG){img[k]=new Image();img[k].onload=()=>{if(++loaded===nImg)requestAnimationFrame(loop)};img[k].src=IMG[k];}

const zee=maakZee({ctx,img,ww:768,wh:528,inhuren:true,vijanden:2,start:[330,320],
 islands:[{x:150,y:120,d:80,t:[[-14,-6,0],[10,-10,2],[2,4,1]]},{x:560,y:90,d:110,t:[[-8,-4,2],[12,0,2]]},{x:640,y:380,d:165,t:[[-12,-8,5],[8,-2,6]]},
  {x:260,y:420,d:20,t:[[0,-6,4]]},{x:420,y:250,d:125,t:[[-10,-6,3],[10,-4,0],[0,6,7]]}],
 rocks:[[330,140],[345,150],[480,420],[700,200],[90,300],[520,330],[220,280],[610,250]],
 res:{hout:30,goud:0},crew:['speervechter','schildmuur','schildmaagd','berserker'],hb:document.getElementById('hitbox')});

// --- invoer
const keys={};const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',KeyR:'repair',KeyC:'crew',Space:'fire',KeyF:'fire'};
function kaartWissel(){zee.kaart.wissel();for(const k in keys)keys[k]=false;document.getElementById('bkaart').classList.toggle('on',zee.kaart.open);}
addEventListener('keydown',e=>{if(e.code==='KeyM'){e.preventDefault();if(!e.repeat)kaartWissel();return;}if(zee.kaart.open)return;const k=map[e.code];if(!k)return;e.preventDefault();if(!keys[k]&&(k==='up'||k==='down'||k==='crew'))zee.press(k);keys[k]=true;});
addEventListener('keyup',e=>{const k=map[e.code];if(k){keys[k]=false;e.preventDefault();}});
document.querySelectorAll('button[data-k]').forEach(b=>{const k=b.dataset.k,tap=b.dataset.tap;
 const on=e=>{e.preventDefault();b.classList.add('on');if(tap)zee.press(k);else keys[k]=true;},off=e=>{e.preventDefault();keys[k]=false;b.classList.remove('on')};
 b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off);});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
document.getElementById('bkaart').addEventListener('click',e=>{e.preventDefault();kaartWissel();});
const slow=document.getElementById('slow');

let last=0;function loop(ts){const dt=Math.min(0.05,(ts-last)/1000||0)*(slow.checked?0.25:1);last=ts;if(!zee.kaart.open)zee.update(dt,keys);zee.ontdek();zee.draw();if(zee.kaart.open)zee.kaartTekenen();requestAnimationFrame(loop);}
