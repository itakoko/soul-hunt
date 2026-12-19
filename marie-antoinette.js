/* Marie Antoinette — isolated character runtime.
 * No global startMatch/update/draw/collision wrappers. All gameplay is scoped
 * to the active Marie hunter runtime and its own HN.marie state.
 */
(function(root){
 'use strict';
 if(root.__SH_MARIE_ANTOINETTE_RUNTIME_V2__)return;
 root.__SH_MARIE_ANTOINETTE_RUNTIME_V2__=true;
 const ID='marie',MAX_SOLDIERS=5,RANGE=80,PRICE=4508;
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
  const dx=v.x-s.x,dy=v.y-s.y,forward=dx*s.dx+dy*s.dy,side=Math.abs(dx*s.dy-dy*s.dx);
  return forward>0&&forward<=RANGE&&side<=Math.max(12,forward*.55);
 }
 function targetFor(s){
  let best=null,bd=Infinity;
  for(const v of SURVIVORS()){
   if(!alive(v)||v.soul)continue;
   const p=pos(v),d0=dist(s,p);
   if(d0<=RANGE&&d0<bd){best=v;bd=d0;}
  }
  // Soldiers automatically turn toward the closest valid survivor in range.
  // The hit still resolves only through the soldier's forward-facing attack.
  if(best){const dx=best.x-s.x,dy=best.y-s.y,l=Math.hypot(dx,dy)||1;s.dx=dx/l;s.dy=dy/l;}
  return best&&inFront(s,pos(best))?best:null;
 }
 function place(){
  if(!human())return false;
  const m=data();if(m.placeCd>0||m.placeStock<=0)return false;
  const f=facing();let p={x:HN.x+f.x*30,y:HN.y+f.y*30};
  if(pointBlocked(p.x,p.y,14))p=pos(HN);
  if(m.soldiers.length>=MAX_SOLDIERS)return false;
  m.soldiers.push({_shMarieSoldier:true,id:m.nextId++,x:p.x,y:p.y,dx:f.x,dy:f.y,windup:0,cooldown:0,charge:0,chargeLeft:0,chargeHit:false,removeProgress:0,age:0});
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
 function dismantleTarget(v){
  let best=null,bd=48;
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
  const m=data(),v=S,near=dismantleTarget(v),button=$('maDismantle');
  if(button)button.style.display=near?'block':'none';
  if(dismantleHeld&&near){
   near.removeProgress=(near.removeProgress||0)+dt;
   if(near.removeProgress>=1.2){m.soldiers=m.soldiers.filter(s=>s!==near);dismantleHeld=false;saySafe('人形のゼンマイを外しました');}
  }else m.soldiers.forEach(s=>s.removeProgress=0);
 }
 function updatePlayer(dt){
  const m=data();
  for(const s of m.soldiers){
   s.cooldown=Math.max(0,(s.cooldown||0)-dt);
   if(s.charge){
    const move=Math.min(s.chargeLeft,620*dt),nx=s.x+s.dx*move,ny=s.y+s.dy*move;
    if(pointBlocked(nx,ny,13,s)){s.charge=0;s.chargeLeft=0;continue;}
    s.x=nx;s.y=ny;s.chargeLeft-=move;
    const victim=SURVIVORS().find(v0=>alive(v0)&&!v0.soul&&dist(s,pos(v0))<=24);
    if(victim&&!s.chargeHit){hit(victim,s);s.chargeHit=true;s.charge=0;s.chargeLeft=0;}
    else if(s.chargeLeft<=0)s.charge=0;
    continue;
   }
   const victim=targetFor(s);
   if(victim&&s.cooldown<=0){s.windup=(s.windup||0)+dt;if(s.windup>=.4)hit(victim,s);}
   else s.windup=0;
  }
 }
 function updateAI(dt){
  const m=data();
  if(m.placeCd<=0&&m.soldiers.length<MAX_SOLDIERS){
   const target=typeof nearestSurvivorToHunter==='function'?nearestSurvivorToHunter():null;
   if(target){const dx=target.x-HN.x,dy=target.y-HN.y,l=Math.hypot(dx,dy)||1;m.soldiers.push({_shMarieSoldier:true,id:m.nextId++,x:HN.x+dx/l*30,y:HN.y+dy/l*30,dx:dx/l,dy:dy/l,windup:0,cooldown:0,charge:0,chargeLeft:0,chargeHit:false,removeProgress:0,age:0});m.placeCd=14;}
  }
  if(presence>=1&&m.marchCd<=0&&m.soldiers.length){
   m.soldiers.forEach(s=>{const t=SURVIVORS().filter(v=>alive(v)&&!v.soul).sort((a,b)=>dist(s,a)-dist(s,b))[0];if(!t)return;const dx=t.x-s.x,dy=t.y-s.y,l=Math.hypot(dx,dy)||1;s.dx=dx/l;s.dy=dy/l;s.charge=1;s.chargeLeft=180;s.chargeHit=false;});
   m.marchCd=18;
  }
  for(const s of m.soldiers){
   s.cooldown=Math.max(0,(s.cooldown||0)-dt);s.age=(s.age||0)+dt;
   if(s.charge){
    const move=Math.min(s.chargeLeft,620*dt),nx=s.x+s.dx*move,ny=s.y+s.dy*move;
    if(pointBlocked(nx,ny,13)){s.charge=0;s.chargeLeft=0;continue;}
    s.x=nx;s.y=ny;s.chargeLeft-=move;
    const victim=SURVIVORS().find(v=>alive(v)&&!v.soul&&dist(s,pos(v))<=24);
    if(victim&&!s.chargeHit){hit(victim,s);if(!pointBlocked(victim.x+s.dx*22,victim.y+s.dy*22,16)){victim.x+=s.dx*22;victim.y+=s.dy*22;}s.chargeHit=true;s.charge=0;s.chargeLeft=0;}
    else if(s.chargeLeft<=0)s.charge=0;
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
  if(playerRole==='hunter')updatePlayer(step);else{updateDismantle(step);updateAI(step);}
  refreshControls();
 }
 function collision({context}){
  if(!active())return false;
  const {x,y,actor}=context||{};
  if(!Number.isFinite(x)||!Number.isFinite(y))return false;
  return data().soldiers.some(s=>s!==actor&&Math.hypot(x-s.x,y-s.y)<28);
 }
 function drawSoldier(s){
  x.save();x.translate(s.x,s.y);
  x.fillStyle='rgba(0,0,0,.28)';x.beginPath();x.ellipse(0,20,16,5,0,0,Math.PI*2);x.fill();
  x.fillStyle='#8b342f';x.strokeStyle='#e8c98b';x.lineWidth=2;x.beginPath();x.roundRect(-11,-15,22,29,5);x.fill();x.stroke();
  x.fillStyle='#171b24';x.beginPath();x.ellipse(0,-16,11,6,0,Math.PI,Math.PI*2);x.fill();
  x.fillStyle='#f1d7a1';x.beginPath();x.arc(0,-5,6,0,Math.PI*2);x.fill();
  x.fillStyle='#fff';x.font='10px sans-serif';x.textAlign='center';x.fillText(s.windup>0?'！':'兵',0,27);
  if(s.charge){x.strokeStyle='#ffdf78';x.lineWidth=4;x.beginPath();x.moveTo(0,0);x.lineTo(s.dx*42,s.dy*42);x.stroke();}
  x.restore();
 }
 function drawQueen(){
  x.save();x.translate(HN.x,HN.y);
  x.fillStyle='rgba(0,0,0,.28)';x.beginPath();x.ellipse(0,22,24,8,0,0,Math.PI*2);x.fill();
  x.fillStyle='#b8a0a1';x.strokeStyle='#ead9c6';x.lineWidth=2;x.beginPath();x.moveTo(-10,-8);x.lineTo(-25,22);x.quadraticCurveTo(0,35,25,22);x.lineTo(10,-8);x.closePath();x.fill();x.stroke();
  x.fillStyle='#e6c8c0';x.beginPath();x.arc(0,-16,9,0,Math.PI*2);x.fill();
  x.fillStyle='#e8d6b7';x.beginPath();x.arc(0,-22,12,Math.PI,Math.PI*2);x.fill();
  x.fillStyle='#a92f3c';x.fillRect(-7,-10,14,4);
  x.strokeStyle='#b78a42';x.lineWidth=3;x.beginPath();x.moveTo(13,-5);x.lineTo(25,-28);x.stroke();
  x.fillStyle='#d8b66e';x.beginPath();x.arc(25,-28,3,0,Math.PI*2);x.fill();x.restore();
 }
 function render(){
  if(!active())return;
  const m=data(),cam=root.soulHuntCameraState;if(!cam)return;
  const z=Number(cam.zoom)||1,vw=(Number(W)||root.innerWidth)/z,vh=(Number(H)||root.innerHeight)/z;
  x.save();x.translate((Number(W)||root.innerWidth)/2,(Number(H)||root.innerHeight)/2);x.scale(z,z);x.translate(-(cam.cx+vw/2),-(cam.cy+vh/2));
  drawQueen();
  // Keep the forward-facing fan-shaped attack area visible at all times.
  m.soldiers.forEach(s=>{
   const angle=Math.atan2(s.dy,s.dx),half=Math.atan(.55);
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
   const b=document.createElement('button');b.id='maDismantle';b.type='button';b.textContent='人形のゼンマイを外す';
   b.style.cssText='display:none;position:fixed;right:18px;bottom:280px;z-index:92;width:138px;height:48px;border-radius:12px;background:#936b36;color:#fff;font-weight:900';
   document.body.appendChild(b);
   b.addEventListener('pointerdown',e=>{e.preventDefault();dismantleHeld=true;});
   ['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>{dismantleHeld=false;}));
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
 root.__SH_MARIE_ANTOINETTE__={price:PRICE,refreshControls,place,march,swapWith};
})(window);
