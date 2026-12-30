/* Marie Antoinette — isolated character runtime.
 * No global startMatch/update/draw/collision wrappers. All gameplay is scoped
 * to the active Marie hunter runtime and its own HN.marie state.
 */
(function(root){
 'use strict';
 if(root.__SH_MARIE_ANTOINETTE_RUNTIME_V2__)return;
 root.__SH_MARIE_ANTOINETTE_RUNTIME_V2__=true;
 const ID='marie',MAX_SOLDIERS=5,RANGE=80,ATTACK_HALF_ANGLE=140*Math.PI/180,MARCH_STOP_DISTANCE=38,PRICE=4508;
 const runtime=root.SoulHuntCharacterRuntime;
 const $=id=>document.getElementById(id);
 const fresh=()=>({soldiers:[],placeStock:2,placeCd:0,marchCd:0,rookCd:0,haste:0,nextId:1,rookSelecting:false});
 const active=()=>state==='play'&&hunterVisual===ID;
 const human=()=>active()&&playerRole==='hunter';
 const data=()=>{if(!HN.marie||!Array.isArray(HN.marie.soldiers))HN.marie=fresh();return HN.marie;};
 const saySafe=t=>{try{if(typeof say==='function')say(t);}catch(_){}};
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const pos=v=>({x:Number(v.x)||0,y:Number(v.y)||0});
 const alive=v=>!!v&&v.alive!==false&&!v.escaped&&!v.down&&Number(v.hp)>0;
 const pointBlocked=(x,y,r=15,actor=null)=>{try{return typeof circleBlocked==='function'&&circleBlocked(x,y,r,actor);}catch(_){return false;}};
 function facing(){
  let dx=Number(HN.dirX)||0,dy=Number(HN.dirY)||0,l=Math.hypot(dx,dy);
  if(l<.05){const a=Number(HN.dir)||0;dx=Math.cos(a);dy=Math.sin(a);l=1;}
  return{x:dx/l,y:dy/l};
 }
 function inFront(s,v){
  const dx=v.x-s.x,dy=v.y-s.y,forward=dx*s.dx+dy*s.dy,length=Math.hypot(dx,dy);
  return length>0&&length<=RANGE&&forward/length>=Math.cos(ATTACK_HALF_ANGLE);
 }
 function targetFor(s){
  let best=null,bd=Infinity;
  for(const v of SURVIVORS()){
   if(!alive(v)||v.soul)continue;
   const p=pos(v),d0=dist(s,p);
   // Target survivors inside the soldier's fixed 280-degree fan.
   // Never rotate the soldier toward a nearby survivor automatically.
   if(d0<=RANGE&&d0<bd&&inFront(s,p)){best=v;bd=d0;}
  }
  return best;
 }
 function findSoldierSpawn(origin,direction){
  const base=Math.atan2(direction.y,direction.x);
  const survivors=SURVIVORS().filter(v=>v&&v.alive!==false&&!v.escaped);
  const offsets=[0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI*.75,-Math.PI*.75,Math.PI];
  // Spawn well outside the Queen's immediate reach. A 64-unit ring still leaves
  // the soldier in her "lap" in live play, so both player and AI use a 120-unit
  // minimum separation. Expand outward when terrain or survivors block a point.
  for(const radius of [120,140,160,180,200,220,240]){
   for(const offset of offsets){
    const angle=base+offset,x=origin.x+Math.cos(angle)*radius,y=origin.y+Math.sin(angle)*radius;
    if(Math.hypot(x-origin.x,y-origin.y)<112)continue;
    if(pointBlocked(x,y,14,HN))continue;
    if(survivors.some(v=>Math.hypot(x-v.x,y-v.y)<54))continue;
    if(data().soldiers.some(q=>Math.hypot(x-q.x,y-q.y)<38))continue;
    return{x,y,dx:Math.cos(angle),dy:Math.sin(angle)};
   }
  }
  return null;
 }
 function makeSoldier(m,p){
  if(!p)return false;
  // Keep at most five active soldiers; the oldest deployed soldier is retired first.
  while(m.soldiers.length>=MAX_SOLDIERS)m.soldiers.shift();
  m.soldiers.push({_shMarieSoldier:true,id:m.nextId++,x:p.x,y:p.y,dx:p.dx,dy:p.dy,windup:0,cooldown:0,charge:0,chargeLeft:0,chargeHit:false,removeProgress:0,age:0});
  return true;
 }
 function place(){
  if(!human())return false;
  const m=data();if(m.placeCd>0||m.placeStock<=0)return false;
  const p=findSoldierSpawn(pos(HN),facing());
  if(!makeSoldier(m,p)){saySafe('兵隊を安全に配置できる場所がありません');return false;}
  m.placeStock--;m.placeCd=14;saySafe('王妃：兵隊を配置しました');return true;
 }
 function march(){
  if(!human())return false;
  const m=data();if(m.marchCd>0||presence<1||!m.soldiers.length)return false;
  m.soldiers.forEach(s=>{
   const target=SURVIVORS().filter(alive).filter(v=>!v.soul).sort((a,b)=>dist(s,a)-dist(s,b))[0];
   if(!target)return;
   const dx=target.x-s.x,dy=target.y-s.y,l=Math.hypot(dx,dy)||1;
   s.dx=dx/l;s.dy=dy/l;s.charge=1;s.chargeLeft=180;s.chargeHit=false;s.windup=0;
  });
  m.marchCd=18;saySafe('王妃：一斉行進！');return true;
 }
 function swapWith(s){
  if(!human()||!s)return false;
  const m=data();if(m.rookCd>0||presence<2)return false;
  const hx=HN.x,hy=HN.y;
  HN.x=s.x;HN.y=s.y;s.x=hx;s.y=hy;
  m.haste=2;m.rookCd=22;m.rookSelecting=false;
  const brain=typeof hunterAIState==='function'?hunterAIState():null;
  if(brain){brain.waypoint=null;brain.nav=null;brain.stuck=0;brain.lastX=HN.x;brain.lastY=HN.y;}
  saySafe('王妃：王妃と人形の位置を交換しました');return true;
 }
 function rook(){
  if(!human())return false;
  const m=data();if(m.rookCd>0||presence<2||!m.soldiers.length)return false;
  m.rookSelecting=!m.rookSelecting;
  saySafe(m.rookSelecting?'位置交換：交換する人形をタップしてください':'位置交換をキャンセルしました');
  return m.rookSelecting;
 }
 function chooseRook(ev){
  if(!human())return;
  const m=data();if(!m.rookSelecting)return;
  const canvas=$('c'),cam=root.soulHuntCameraState;if(!canvas||!cam)return;
  const rect=canvas.getBoundingClientRect(),z=Number(cam.zoom)||1;
  const wx=cam.cx+(ev.clientX-rect.left)/z,wy=cam.cy+(ev.clientY-rect.top)/z;
  let best=null,bd=58;
  for(const s of m.soldiers){const dd=Math.hypot(wx-s.x,wy-s.y);if(dd<bd){best=s;bd=dd;}}
  if(best)swapWith(best);else saySafe('人形の近くをタップしてください');
 }
 function ensureDismantleButton(){
  let b=$('maDismantle');
  if(!b){
   b=document.createElement('button');b.id='maDismantle';b.type='button';
   b.innerHTML='<span id="maDismantleLabel">人形のゼンマイを外す</span><span style="display:block;width:100%;height:8px;margin-top:6px;border-radius:99px;background:#3a2b1b;overflow:hidden"><span id="maDismantleFill" style="display:block;width:0%;height:100%;background:#ffe09a;border-radius:99px"></span></span>';
   b.style.cssText='display:none;position:fixed;right:18px;bottom:280px;z-index:92;width:158px;height:62px;padding:8px 10px;box-sizing:border-box;flex-direction:column;align-items:stretch;justify-content:center;border-radius:12px;background:#936b36;color:#fff;font-weight:900;touch-action:none;user-select:none';
   document.body.appendChild(b);
  }
  if(!b.__shMarieDismantleBound){
   b.addEventListener('pointerdown',e=>{e.preventDefault();dismantleHeld=true;try{b.setPointerCapture(e.pointerId);}catch{}});
   ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>{dismantleHeld=false;}));
   b.__shMarieDismantleBound=true;
  }
  return b;
 }
 function dismantleTarget(v){
  let best=null,bd=58;
  for(const s of data().soldiers){const dd=dist(s,pos(v));if(dd<bd){best=s;bd=dd;}}
  return best;
 }
 function hit(v,s){
  if(!alive(v)||v.soul)return false;
  if(typeof applyHunterDamage==='function')applyHunterDamage(v,.5);
  else v.hp=Math.max(0,(Number(v.hp)||1)-.5);
  s.cooldown=3;s.windup=0;return true;
 }
 function updateDismantle(dt){
  if(playerRole!=='survivor')return;
  const m=data(),v=S,near=dismantleTarget(v),button=ensureDismantleButton();
  if(button)button.style.display=near?'flex':'none';
  if(dismantleHeld&&near){
   near.removeProgress=(near.removeProgress||0)+dt;
   if(near.removeProgress>=1.2){
    m.soldiers=m.soldiers.filter(s=>s!==near);dismantleHeld=false;
    near.removeProgress=0;saySafe('人形のゼンマイを外しました');
   }
  }else{
   m.soldiers.forEach(s=>s.removeProgress=0);
   if(!near)dismantleHeld=false;
  }
  const progress=near?Math.min(1,(Number(near.removeProgress)||0)/1.2):0;
  const fill=$('maDismantleFill'),label=$('maDismantleLabel');
  if(fill)fill.style.width=(progress*100).toFixed(1)+'%';
  if(label)label.textContent=dismantleHeld&&near?'ゼンマイ解除中 '+Math.floor(progress*100)+'%':'人形のゼンマイを外す';
 }
 function updatePlayer(dt){
  const m=data();
  for(const s of m.soldiers){
   s.cooldown=Math.max(0,(s.cooldown||0)-dt);
   if(s.charge){
    const victim=SURVIVORS().filter(v0=>alive(v0)&&!v0.soul).sort((a,b)=>dist(s,a)-dist(s,b))[0];
    const move=Math.min(s.chargeLeft,620*dt);
    const safeMove=victim?Math.min(move,Math.max(0,dist(s,pos(victim))-MARCH_STOP_DISTANCE)):move;
    if(safeMove<=0){s.charge=0;s.chargeLeft=0;continue;}
    const nx=s.x+s.dx*safeMove,ny=s.y+s.dy*safeMove;
    if(pointBlocked(nx,ny,13,s)){s.charge=0;s.chargeLeft=0;continue;}
    s.x=nx;s.y=ny;s.chargeLeft-=safeMove;
    if(s.chargeLeft<=0)s.charge=0;
    continue;
   }
   const victim=targetFor(s);
   if(victim&&s.cooldown<=0){s.windup=(s.windup||0)+dt;if(s.windup>=.4)hit(victim,s);}
   else s.windup=0;
  }
 }
 function updateAI(dt){
  const m=data();
  if(m.placeCd<=0){
   const target=typeof nearestSurvivorToHunter==='function'?nearestSurvivorToHunter():null;
   if(target){const dx=target.x-HN.x,dy=target.y-HN.y,l=Math.hypot(dx,dy)||1;const p=findSoldierSpawn(pos(HN),{x:dx/l,y:dy/l});if(makeSoldier(m,p))m.placeCd=14;}
  }
  if(presence>=1&&m.marchCd<=0&&m.soldiers.length){
   m.soldiers.forEach(s=>{const t=SURVIVORS().filter(v=>alive(v)&&!v.soul).sort((a,b)=>dist(s,a)-dist(s,b))[0];if(!t)return;const dx=t.x-s.x,dy=t.y-s.y,l=Math.hypot(dx,dy)||1;s.dx=dx/l;s.dy=dy/l;s.charge=1;s.chargeLeft=180;s.chargeHit=false;});
   m.marchCd=18;
  }
  for(const s of m.soldiers){
   s.cooldown=Math.max(0,(s.cooldown||0)-dt);s.age=(s.age||0)+dt;
   if(s.charge){
    const victim=SURVIVORS().filter(v=>alive(v)&&!v.soul).sort((a,b)=>dist(s,a)-dist(s,b))[0];
    const move=Math.min(s.chargeLeft,620*dt);
    const safeMove=victim?Math.min(move,Math.max(0,dist(s,pos(victim))-MARCH_STOP_DISTANCE)):move;
    if(safeMove<=0){s.charge=0;s.chargeLeft=0;continue;}
    const nx=s.x+s.dx*safeMove,ny=s.y+s.dy*safeMove;
    if(pointBlocked(nx,ny,13)){s.charge=0;s.chargeLeft=0;continue;}
    s.x=nx;s.y=ny;s.chargeLeft-=safeMove;
    if(s.chargeLeft<=0)s.charge=0;
   }else{
    const victim=targetFor(s);
    if(victim&&s.cooldown<=0){s.windup=(s.windup||0)+dt;if(s.windup>=.4)hit(victim,s);}
    else s.windup=0;
   }
  }
 }
 function update({dt}){
  if(!active())return;
  const step=Math.min(.1,Math.max(0,Number(dt)||0)),m=data();
  m.placeCd=Math.max(0,(m.placeCd||0)-step);m.marchCd=Math.max(0,(m.marchCd||0)-step);m.rookCd=Math.max(0,(m.rookCd||0)-step);m.haste=Math.max(0,(m.haste||0)-step);
  if(m.placeStock<2&&m.placeCd<=0){m.placeStock=Math.min(2,m.placeStock+1);if(m.placeStock<2)m.placeCd=14;}
  if(playerRole==='hunter')updatePlayer(step);else updateAI(step);
  refreshControls();
 }
 function collision({context}){
  if(!active())return false;
  const {x,y,actor}=context||{};
  if(!Number.isFinite(x)||!Number.isFinite(y))return false;
  // AI survivors need a wider clearance than the physical collision radius. The
  // path grid is 40 units wide, so this expanded keep-out zone makes placed
  // soldiers visible to route planning before an AI reaches the collision edge.
  // The player-controlled Queen must be able to move through her own soldiers.
  // Their keep-out zone is for survivors (especially AI pathfinding), not their owner.
  // The hunter owns every soldier, whether controlled by the player or AI.
  // Never let the owner's own units block its movement.
  if(actor===HN||actor?._shHunterMovementProxy===true)return false;
  const aiControlled=!!actor&&actor!==S;
  const keepOut=aiControlled?42:28;
  return data().soldiers.some(s=>s!==actor&&Math.hypot(x-s.x,y-s.y)<keepOut);
 }
 function drawSoldier(s){
  x.save();x.translate(s.x,s.y);
  // Ornate clockwork guard: lacquered uniform, gilt trim and porcelain face.
  x.fillStyle='rgba(0,0,0,.32)';x.beginPath();x.ellipse(0,22,17,5,0,0,Math.PI*2);x.fill();
  x.fillStyle='#30283a';x.strokeStyle='#d7b46d';x.lineWidth=2;
  x.beginPath();x.moveTo(-10,-8);x.lineTo(-13,13);x.quadraticCurveTo(0,20,13,13);x.lineTo(10,-8);x.closePath();x.fill();x.stroke();
  x.fillStyle='#8d293d';x.beginPath();x.moveTo(-9,-8);x.lineTo(0,2);x.lineTo(9,-8);x.lineTo(7,12);x.lineTo(-7,12);x.closePath();x.fill();
  x.strokeStyle='#e7c77d';x.lineWidth=1.5;x.beginPath();x.moveTo(-9,-3);x.lineTo(-5,11);x.moveTo(9,-3);x.lineTo(5,11);x.stroke();
  x.fillStyle='#e5c37b';for(let yy=-2;yy<=8;yy+=5){x.beginPath();x.arc(0,yy,1.4,0,Math.PI*2);x.fill();}
  x.fillStyle='#e9cdb0';x.strokeStyle='#6b4a3d';x.lineWidth=1.2;x.beginPath();x.arc(0,-14,7.5,0,Math.PI*2);x.fill();x.stroke();
  x.fillStyle='#332735';x.beginPath();x.arc(0,-17,8,Math.PI,Math.PI*2);x.lineTo(7,-13);x.quadraticCurveTo(0,-19,-7,-13);x.closePath();x.fill();
  x.fillStyle='#30202b';x.beginPath();x.arc(-2,-14,1,0,Math.PI*2);x.arc(2,-14,1,0,Math.PI*2);x.fill();
  x.strokeStyle='#8e4650';x.lineWidth=1;x.beginPath();x.moveTo(-1,-10);x.lineTo(1,-10);x.stroke();
  // Tall bicorne-style toy-guard hat with a small feather.
  x.fillStyle='#211e2b';x.strokeStyle='#d9b66f';x.lineWidth=1.5;x.beginPath();x.ellipse(0,-22,11,3,0,0,Math.PI*2);x.fill();x.stroke();
  x.fillRect(-6,-29,12,7);x.strokeRect(-6,-29,12,7);
  x.strokeStyle='#f0d18b';x.lineWidth=1.6;x.beginPath();x.moveTo(5,-28);x.quadraticCurveTo(13,-38,8,-41);x.stroke();
  x.fillStyle='#c64a5b';x.beginPath();x.ellipse(8,-37,2.5,5,-.5,0,Math.PI*2);x.fill();
  x.fillStyle='#2a2530';x.fillRect(-10,15,8,5);x.fillRect(2,15,8,5);
  x.fillStyle='#f5dfaa';x.font='bold 9px sans-serif';x.textAlign='center';x.fillText(s.windup>0?'！':'兵',0,32);
  if(s.charge){x.strokeStyle='#ffe5a0';x.lineWidth=3;x.beginPath();x.moveTo(0,0);x.lineTo(s.dx*42,s.dy*42);x.stroke();}
  x.restore();
 }
 function drawQueen(){
  x.save();x.translate(HN.x,HN.y);
  // Soft shadow and layered Rococo silhouette.
  x.fillStyle='rgba(0,0,0,.34)';x.beginPath();x.ellipse(0,25,28,8,0,0,Math.PI*2);x.fill();
  x.fillStyle='#3b263e';x.strokeStyle='#d8b56d';x.lineWidth=2;
  x.beginPath();x.moveTo(-8,-8);x.bezierCurveTo(-15,2,-23,16,-29,25);x.quadraticCurveTo(0,34,29,25);x.bezierCurveTo(23,16,15,2,8,-8);x.closePath();x.fill();x.stroke();
  // Broad ivory overskirt and wine-red center panel.
  x.fillStyle='#e8d7cb';x.beginPath();x.moveTo(-8,-5);x.bezierCurveTo(-12,7,-20,18,-24,24);x.quadraticCurveTo(0,31,24,24);x.bezierCurveTo(20,18,12,7,8,-5);x.closePath();x.fill();
  x.strokeStyle='#b48a52';x.lineWidth=1.4;x.beginPath();x.moveTo(-20,23);x.quadraticCurveTo(0,28,20,23);x.stroke();
  x.fillStyle='#873344';x.beginPath();x.moveTo(-5,-6);x.lineTo(-11,23);x.quadraticCurveTo(0,28,11,23);x.lineTo(5,-6);x.closePath();x.fill();
  // Lace panels and gold embroidery on the skirt.
  x.strokeStyle='#c5a36b';x.lineWidth=1;
  for(let side of [-1,1]){x.beginPath();x.moveTo(side*8,0);x.quadraticCurveTo(side*13,11,side*18,22);x.stroke();for(let i=0;i<3;i++){x.beginPath();x.arc(side*(11+i*3),8+i*4,1.2,0,Math.PI*2);x.stroke();}}
  // Shoulders, lace cuffs and fitted bodice.
  x.fillStyle='#f0d9d0';x.strokeStyle='#b98b59';x.lineWidth=1.4;
  x.beginPath();x.ellipse(-10,-5,8,6,-.25,0,Math.PI*2);x.fill();x.stroke();
  x.beginPath();x.ellipse(10,-5,8,6,.25,0,Math.PI*2);x.fill();x.stroke();
  x.fillStyle='#9a3948';x.beginPath();x.moveTo(-7,-9);x.lineTo(7,-9);x.lineTo(6,5);x.quadraticCurveTo(0,9,-6,5);x.closePath();x.fill();
  x.strokeStyle='#e5c57f';x.lineWidth=1.4;x.beginPath();x.moveTo(0,-8);x.lineTo(0,6);x.moveTo(-5,-4);x.lineTo(5,-4);x.stroke();
  x.fillStyle='#e5c57f';x.beginPath();x.arc(0,0,2,0,Math.PI*2);x.fill();
  // Faceless queen: a featureless shadow beneath the powdered wig.
  // No eyes, nose, mouth, or skin details are drawn.
  x.fillStyle='#17131f';x.fillRect(-3,-15,6,8);
  x.fillStyle='#17131f';x.beginPath();x.ellipse(0,-21,8,10,0,0,Math.PI*2);x.fill();
  x.strokeStyle='#3a2b42';x.lineWidth=1;x.beginPath();x.ellipse(0,-21,8,10,0,0,Math.PI*2);x.stroke();
  // Elaborate powdered coiffure with curls and ribbon.
  x.fillStyle='#e6d9c6';x.strokeStyle='#9e8b7c';x.lineWidth=1;
  x.beginPath();x.arc(0,-29,10,Math.PI,Math.PI*2);x.quadraticCurveTo(13,-35,9,-24);x.quadraticCurveTo(0,-31,-9,-24);x.closePath();x.fill();x.stroke();
  for(const p of [[-9,-28],[-11,-23],[9,-28],[11,-23],[0,-35]]){x.beginPath();x.arc(p[0],p[1],3.2,0,Math.PI*2);x.fill();x.stroke();}
  // Jeweled crown, pearl necklace and rose accent.
  x.fillStyle='#d9b35f';x.strokeStyle='#fff0bb';x.lineWidth=1.2;
  x.beginPath();x.moveTo(-7,-34);x.lineTo(-6,-42);x.lineTo(-2,-38);x.lineTo(0,-45);x.lineTo(3,-38);x.lineTo(7,-42);x.lineTo(7,-34);x.closePath();x.fill();x.stroke();
  x.fillStyle='#a83c51';x.beginPath();x.arc(0,-39,2,0,Math.PI*2);x.fill();
  x.strokeStyle='#f3e4c6';x.lineWidth=1.5;x.beginPath();x.arc(0,-12,5,.2,Math.PI-.2);x.stroke();
  x.fillStyle='#e9d8b4';x.beginPath();x.arc(0,-7,1.5,0,Math.PI*2);x.fill();
  x.fillStyle='#b33b50';x.beginPath();x.arc(12,-2,3,0,Math.PI*2);x.arc(15,-4,2,0,Math.PI*2);x.fill();
  // Fan-shaped lace train behind one arm.
  x.fillStyle='#e9d6cf';x.strokeStyle='#c2a06b';x.lineWidth=1;
  x.beginPath();x.moveTo(12,-7);x.lineTo(24,-18);x.quadraticCurveTo(29,-7,20,1);x.closePath();x.fill();x.stroke();
  for(let i=0;i<3;i++){x.beginPath();x.moveTo(14,-6);x.lineTo(22+i*2,-15+i*4);x.stroke();}
  x.restore();
 }
 function render(){
  if(!active())return;
  const m=data(),cam=root.soulHuntCameraState;if(!cam)return;
  const z=Number(cam.zoom)||1,vw=(Number(W)||root.innerWidth)/z,vh=(Number(H)||root.innerHeight)/z;
  x.save();x.translate((Number(W)||root.innerWidth)/2,(Number(H)||root.innerHeight)/2);x.scale(z,z);x.translate(-(cam.cx+vw/2),-(cam.cy+vh/2));
  drawQueen();
  // Keep the forward-facing fan-shaped attack area visible at all times.
  m.soldiers.forEach(s=>{
   const angle=Math.atan2(s.dy,s.dx),half=ATTACK_HALF_ANGLE;
   x.save();x.fillStyle='rgba(255,190,80,.10)';x.strokeStyle='rgba(255,210,112,.88)';x.lineWidth=2;
   x.beginPath();x.moveTo(s.x,s.y);
   x.arc(s.x,s.y,RANGE,angle-half,angle+half);
   x.closePath();x.fill();x.stroke();x.restore();
  });
  m.soldiers.forEach(drawSoldier);
  if(m.rookSelecting){x.save();x.strokeStyle='#ffe2a0';x.lineWidth=3;x.beginPath();x.arc(HN.x,HN.y,38,0,Math.PI*2);x.stroke();x.restore();}
  x.restore();
 }
 function refreshControls(){
  const isMarie=active(),isMarieHunter=human();
  ['maPlace','maMarch','maRook'].forEach(id=>{const b=$(id);if(b){b.style.display=isMarieHunter?'block':'none';b.disabled=!isMarieHunter;}});
  const dismantle=$('maDismantle');if(dismantle&&(!isMarie||playerRole!=='survivor'))dismantle.style.display='none';
  if(!isMarieHunter)return;
  const m=data(),p=$('maPlace'),a=$('maMarch'),r=$('maRook');
  if(p){p.textContent='兵隊配置 '+m.placeStock+'/2'+(m.placeCd>0?' ['+m.placeCd.toFixed(1)+'s]':'');p.disabled=m.placeStock<=0||m.placeCd>0;}
  if(a){a.textContent='一斉行進'+(presence<1?' [存在感1]':m.marchCd>0?' ['+m.marchCd.toFixed(1)+'s]':'');a.disabled=presence<1||m.marchCd>0;}
  if(r){r.textContent=m.rookSelecting?'人形を選択…':'王妃の位置交換'+(presence<2?' [存在感2]':m.rookCd>0?' ['+m.rookCd.toFixed(1)+'s]':'');r.disabled=presence<2||m.rookCd>0||!m.soldiers.length;}
 }
 function installUI(){
  const holder=document.querySelector('.hunterChoices');
  if(holder&&!$('pickMarie')){
   const choice=document.createElement('button');choice.className='hunterChoice';choice.id='pickMarie';
   choice.innerHTML='<div class="mini" style="color:#dca7a5">♛</div><strong>王妃 マリー・アントワネット</strong><span>兵隊配置・一斉行進・位置交換</span>';
   holder.appendChild(choice);choice.addEventListener('click',()=>startMatch(ID));
  }
  const panel=$('hunterSkills');
  if(panel&&!$('maPlace')){
   const base='position:static;width:auto;height:42px;border-radius:10px;background:#8b3c42;color:#fff;font-weight:800';
   [['maPlace','兵隊配置',place],['maMarch','一斉行進',march],['maRook','王妃の位置交換',rook]].forEach(([id,label,fn])=>{
    const b=document.createElement('button');b.id=id;b.type='button';b.textContent=label;b.style.cssText=base+';display:none';
    panel.appendChild(b);b.addEventListener('click',fn);
   });
  }
  if(!$('maDismantle')){
   const b=document.createElement('button');b.id='maDismantle';b.type='button';
   b.innerHTML='<span id="maDismantleLabel">人形のゼンマイを外す</span><span style="display:block;width:100%;height:8px;margin-top:6px;border-radius:99px;background:#3a2b1b;overflow:hidden"><span id="maDismantleFill" style="display:block;width:0%;height:100%;background:#ffe09a;border-radius:99px"></span></span>';
   b.style.cssText='display:none;position:fixed;right:18px;bottom:280px;z-index:92;width:158px;height:62px;padding:8px 10px;box-sizing:border-box;flex-direction:column;align-items:stretch;justify-content:center;border-radius:12px;background:#936b36;color:#fff;font-weight:900;touch-action:none;user-select:none';
   document.body.appendChild(b);
   if(!document.__shMarieDismantlePointer){
    document.addEventListener('pointerdown',e=>{
     if(!e.target?.closest?.('#maDismantle'))return;
     e.preventDefault();dismantleHeld=true;
    },true);
    ['pointerup','pointercancel'].forEach(ev=>document.addEventListener(ev,()=>{dismantleHeld=false;},true));
    document.__shMarieDismantlePointer=true;
   }
  }
  const canvas=$('c');if(canvas&&!canvas.__shMarieRookTap){canvas.addEventListener('pointerdown',chooseRook);canvas.__shMarieRookTap=true;}
 }
 let dismantleHeld=false;
 if(runtime){
  runtime.registerControl('hunter',ID,'hAttack',()=>human()&&typeof hunterAttack==='function'?hunterAttack():false);
  runtime.registerControl('hunter',ID,'maPlace',place);
  runtime.registerControl('hunter',ID,'maMarch',march);
  runtime.registerControl('hunter',ID,'maRook',rook);
  runtime.register('hunter',ID,'update',update);
  runtime.register('hunter',ID,'render',render);
  runtime.register('hunter',ID,'collision',collision);
 }
 installUI();refreshControls();
 const ready=()=>{installUI();refreshControls();};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});
 const poll=setInterval(()=>{ready();if($('maPlace')&&$('maDismantle'))clearInterval(poll);},300);
 // Keep the survivor dismantle control responsive even when the character runtime
 // is not receiving a simulation tick (e.g. spectator/replica browser states).
 setInterval(()=>{const b=ensureDismantleButton();if(hunterVisual===ID&&playerRole==='survivor'){updateDismantle(.05);}else if(b){b.style.display='none';}},50);
 root.__SH_MARIE_ANTOINETTE__={price:PRICE,refreshControls,place,march,swapWith,inFront,targetFor,attackSector:{halfAngleDegrees:140,totalAngleDegrees:280}};
})(window);
