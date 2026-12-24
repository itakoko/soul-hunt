/* Soul Hunt — Nurse hunter, isolated runtime implementation.
 * No global input/movement wrappers, observers, or polling timers.
 */
(function(root){
 'use strict';
 if(root.__SH_NURSE_RUNTIME_V2__)return;
 root.__SH_NURSE_RUNTIME_V2__=true;
 const ID='nurse',runtime=root.SoulHuntCharacterRuntime;
 const CONFIG=Object.freeze({
  id:ID,name:'ナース',price:4508,testServerPrice:0,
  blinkChargeSeconds:2.8,blinkCharges:2,blinkPresence2Charges:3,blinkChainStuns:[1.4,1.9,2.3],
  blinkCooldown:7,blinkChainWindow:1.5,blinkRange:300,
  ampules:3,ampuleRange:456,ampuleInterval:4,ampuleRecharge:12,
  ampuleDamage:.5,blinkDamage:.5,slowSeconds:1.5,
  adrenalineDuration:12,adrenalineCooldown:22,
  mistDuration:8,mistRadius:128,mistCooldown:20,
  silenceDuration:1.8,silenceCooldown:24
 });
 const fresh=()=>({
  blinkCharges:2,blinkCd:0,blinkChainUntil:0,blinkChainCount:0,
  blinkCharge:0,blinkCharging:false,blinkChargeStartedAt:0,blinkSerial:0,blinkMaxApplied:false,blinkDash:null,
  blinkAttackUntil:0,blinkStunUntil:0,
  ampules:3,ampuleCd:0,ampuleRecoveries:[],projectiles:[],
  adrenalineCd:0,adrenalineUntil:0,mistCd:0,mists:[],
  silenceCd:0,aiBlinkCharging:false,aiBlinkCharge:0,aiBlinkDx:1,aiBlinkDy:0,aiBlinkDesiredCharge:1,aiBlinkTargetId:null,aiBlinkSample:null,
  hitMarks:Object.create(null),lastAim:{x:1,y:0},attackRecoveryApplied:false
 });
 const bridge=()=>root.__SH_NURSE_BRIDGE__||null;
 const now=()=>performance.now();
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const state=()=>{
  const b=bridge(),h=b&&b.hunter();if(!h)return null;
  if(!h.nurse||typeof h.nurse!=='object')h.nurse=fresh();
  const n=h.nurse,defaults=fresh();
  Object.keys(defaults).forEach(k=>{if(n[k]===undefined)n[k]=defaults[k];});
  if(!n.hitMarks||typeof n.hitMarks!=='object')n.hitMarks=Object.create(null);
  if(!Array.isArray(n.ampuleRecoveries))n.ampuleRecoveries=[];
  if(!Array.isArray(n.projectiles))n.projectiles=[];
  if(!Array.isArray(n.mists))n.mists=[];
  return n;
 };
 const active=()=>{const b=bridge();return !!b&&b.state()==='play'&&b.hunterId()===ID;};
 const human=()=>active()&&bridge().playerRole()==='hunter';
 const alive=v=>!!v&&v.alive!==false&&!v.escaped&&!v.down&&Number(v.hp)>0;
 const targets=()=>{const b=bridge();return b?b.survivors():[];};
 const facing=()=>{
  const b=bridge(),h=b&&b.hunter();if(!h)return{x:1,y:0};
  let dx=Number(h.dirX)||0,dy=Number(h.dirY)||0,l=Math.hypot(dx,dy);
  if(l<.001){dx=1;dy=0;l=1;}return{x:dx/l,y:dy/l};
 };
 const say=t=>{const b=bridge();if(b&&typeof b.say==='function')b.say(t);};
 function setPresence(){
  const b=bridge();if(!b)return;
  const h=b.hunter();h.hitCount=(Number(h.hitCount)||0)+1;
  b.setPresence(h.hitCount>=5?2:(h.hitCount>=2?1:0));
 }
 function applySlow(v,seconds,marked=false){
  if(!v)return;const until=now()+Math.max(0,seconds)*1000;
  v._shNurseSlowUntil=Math.max(Number(v._shNurseSlowUntil)||0,until);
  if(marked){v._shNurseMarked=true;v._shNurseMarkedUntil=Math.max(Number(v._shNurseMarkedUntil)||0,now()+8000);}
 }
 function damage(v,slowSeconds,marked=false){
  const b=bridge();if(!b||!alive(v))return false;
  const ok=b.damage(v,.5);
  if(ok){applySlow(v,slowSeconds,marked);setPresence();}
  return !!ok;
 }
 function inSegment(p,a,z,r){
  const dx=z.x-a.x,dy=z.y-a.y,l2=dx*dx+dy*dy;
  if(l2<1)return dist(p,a)<=r;
  const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/l2,0,1);
  return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy))<=r;
 }
 function blinkRange(){const b=bridge();return CONFIG.blinkRange*(b&&b.presence()>=2?1.3:1);}
 function finishBlinkChain(h,n){
  const count=Math.min(3,Math.max(0,Number(n.blinkChainCount)||0));
  if(count>0){const stun=CONFIG.blinkChainStuns[count-1];h.stun=Math.max(Number(h.stun)||0,stun);n.blinkStunUntil=now()+stun*1000;}
  n.blinkChainCount=0;n.blinkChainUntil=0;
 }
 function blinkTo(dx,dy,charge=1){
  const b=bridge(),n=state();if(!b||!n||!active()||n.blinkDash)return false;
  const h=b.hunter(),map=b.map();
  if(h.stun>0||n.blinkCharges<=0||n.blinkCd>0||h.soul||h.fourControl)return false;
  let length=Math.hypot(dx,dy);
  if(length<.001){const f=facing();dx=f.x;dy=f.y;length=1;}
  dx/=length;dy/=length;
  const start={x:h.x,y:h.y};
  const travel=blinkRange()*(.35+.65*clamp(charge,0,1));
  const end={x:clamp(start.x+dx*travel,22,map.w-22),y:clamp(start.y+dy*travel,22,map.h-22)};
  const total=Math.hypot(end.x-start.x,end.y-start.y);
  if(total<1)return false;
  const serial=++n.blinkSerial;
  n.blinkDash={start,end,dx,dy,total,travelled:0,serial,hitMarks:Object.create(null),soulHit:false};
  // The one-second follow-up attack window is measured from blink activation.
  n.blinkAttackUntil=now()+1000;
  h.dirX=dx;h.dirY=dy;h._shNurseBlinkDashing=true;
  n.blinkCharges--;n.blinkChainCount++;n.blinkChainUntil=0;
  if(n.blinkCharges<=0){n.blinkCharges=0;n.blinkCd=CONFIG.blinkCooldown;}
  return true;
 }
 function advanceBlinkDash(dt,b,n,h){
  const dash=n.blinkDash;if(!dash)return;
  const distance=Math.min(dash.total-dash.travelled,900*Math.max(0,dt));
  if(distance>0){
   const from={x:h.x,y:h.y},travelled=dash.travelled+distance,ratio=travelled/dash.total;
   const to={x:dash.start.x+(dash.end.x-dash.start.x)*ratio,y:dash.start.y+(dash.end.y-dash.start.y)*ratio};
   // Blink movement intentionally ignores map collision so walls and obstacles are passed through.
   for(const v of targets()){
    if(!alive(v))continue;
    const key=String(v.id||targets().indexOf(v));
    const point=v.soul?{x:v.sx,y:v.sy}:{x:v.x,y:v.y};
    if(!inSegment(point,from,to,22)||dash.hitMarks[key]===dash.serial)continue;
    dash.hitMarks[key]=dash.serial;
    if(v.soul){
     if(!dash.soulHit){b.returnSoul(v);v._shNurseBodyRevealUntil=now()+2500;dash.soulHit=true;}
    }else damage(v,1.2);
   }
   h.x=to.x;h.y=to.y;h.dirX=dash.dx;h.dirY=dash.dy;dash.travelled=travelled;
  }
  if(dash.travelled>=dash.total-.01){
   h.x=dash.end.x;h.y=dash.end.y;h._shNurseBlinkDashing=false;n.blinkDash=null;
   // No stun between chained blinks. Apply one recovery stun only after the
   // chain has ended, based on the number of blinks used in that chain.
   // Keep the chain window open even after the last charge so the
   // post-dash blink attack can be used before end-of-chain stun is applied.
   n.blinkChainUntil=now()+CONFIG.blinkChainWindow*1000;
  }
 }
 function startBlink(){
  const n=state(),b=bridge(),h=b&&b.hunter();
  if(!n||!b||!h||!human()||!active()||n.blinkCharges<=0||n.blinkCd>0||h.stun>0)return false;
  n.blinkCharging=true;
  n.blinkCharge=0;
  n.blinkChargeStartedAt=now();
  return true;
 }
 function cancelBlink(){
  const n=state();if(!n)return false;
  n.blinkCharging=false;n.blinkCharge=0;n.blinkChargeStartedAt=0;return true;
 }
 function releaseBlink(){
  const n=state(),b=bridge(),h=b&&b.hunter();
  if(!n||!b||!h||!n.blinkCharging)return false;
  const elapsed=n.blinkChargeStartedAt?Math.max(0,(now()-n.blinkChargeStartedAt)/1000):0;
  const charged=clamp(Math.max(n.blinkCharge,elapsed)/CONFIG.blinkChargeSeconds,0,1);
  n.blinkCharging=false;n.blinkCharge=0;n.blinkChargeStartedAt=0;
  if(charged<.04)return false;
  const f=facing();
  return blinkTo(f.x,f.y,charged);
 }
 function fireAmpule(dx,dy){
  const n=state(),b=bridge();if(!n||!b||!active()||n.ampules<=0||n.ampuleCd>0)return false;
  const f=facing();dx=Number.isFinite(Number(dx))?Number(dx):f.x;dy=Number.isFinite(Number(dy))?Number(dy):f.y;
  const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
  n.lastAim={x:dx,y:dy};
  const h=b.hunter();
  n.projectiles.push({x:h.x,y:h.y,dx,dy,remaining:CONFIG.ampuleRange,age:0});
  n.ampules--;n.ampuleCd=CONFIG.ampuleInterval;
  n.ampuleRecoveries.push(CONFIG.ampuleRecharge);
  return true;
 }
 function updateProjectile(p,dt,b){
  const step=560*dt,from={x:p.x,y:p.y};
  const travel=Math.min(step,p.remaining);
  const to={x:p.x+p.dx*travel,y:p.y+p.dy*travel};
  const count=Math.max(1,Math.ceil(travel/8));
  for(let k=1;k<=count;k++){
   const t=k/count,q={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};
   if(b.wallBlocked(q.x,q.y))return false;
   for(const v of targets()){
    if(!alive(v))continue;
    const point=v.soul?{x:v.sx,y:v.sy}:{x:v.x,y:v.y};
    if(dist(point,q)>19)continue;
    if(v.soul){
     b.returnSoul(v);v._shNurseBodyRevealUntil=now()+2500;
     applySlow(v,CONFIG.slowSeconds,true);
     say('鎮静剤命中：魂を本体へ引き戻しました');
    }else{
     damage(v,CONFIG.slowSeconds,true);
     v._shNurseBodyRevealUntil=now()+2500;
    }
    return false;
   }
  }
  p.x=to.x;p.y=to.y;p.remaining-=travel;p.age+=dt;
  return p.remaining>0&&p.age<1.2;
 }
 function useAdrenaline(){
  const n=state(),b=bridge();if(!n||!b||!active()||b.presence()<1||n.adrenalineCd>0)return false;
  n.adrenalineCd=CONFIG.adrenalineCooldown;
  n.adrenalineUntil=now()+CONFIG.adrenalineDuration*1000;
  return true;
 }
 function castMist(){
  const n=state(),b=bridge();if(!n||!b||!active()||b.presence()<1||n.mistCd>0)return false;
  const f=facing(),h=b.hunter(),map=b.map();
  const x=clamp(h.x+f.x*192,32,map.w-32),y=clamp(h.y+f.y*192,32,map.h-32);
  n.mists.push({x,y,r:CONFIG.mistRadius,ttl:CONFIG.mistDuration});
  n.mistCd=CONFIG.mistCooldown;return true;
 }
 function silence(){
  const n=state(),b=bridge();if(!n||!b||!active()||b.presence()<2||n.silenceCd>0)return false;
  const h=b.hunter();
  const eligible=targets().filter(v=>alive(v)&&dist(h,v)<=320&&
   (Number(v.hp)<2||(v._shNurseMarked===true&&Number(v._shNurseMarkedUntil)>now())));
  if(!eligible.length)return false;
  eligible.forEach(v=>{v._shNurseSkillSealedUntil=Math.max(Number(v._shNurseSkillSealedUntil)||0,now()+CONFIG.silenceDuration*1000);});
  n.silenceCd=CONFIG.silenceCooldown;return true;
 }
 function insideMist(v,n){return n.mists.some(m=>m.ttl>0&&dist(v,m)<=m.r);}
 function update(dt){
  const n=state(),b=bridge();if(!n||!b)return;
  if(!active()){if(typeof controls==='function')controls();return;}
  const step=Math.max(0,Number(dt)||0),h=b.hunter();
  n.blinkCd=Math.max(0,n.blinkCd-step);
  if(b.presence()>=2&&!n.blinkMaxApplied){
   n.blinkMaxApplied=true;
   if(n.blinkCharges<=0){n.blinkCharges=1;n.blinkCd=0;}
   else n.blinkCharges=Math.min(3,n.blinkCharges+1);
  }
  if(n.blinkCd<=0&&n.blinkCharges<=0)n.blinkCharges=b.presence()>=2?3:2;
  n.ampuleCd=Math.max(0,n.ampuleCd-step);
  n.adrenalineCd=Math.max(0,n.adrenalineCd-step);
  n.mistCd=Math.max(0,n.mistCd-step);
  n.silenceCd=Math.max(0,n.silenceCd-step);
  if(n.blinkAttackUntil&&now()>n.blinkAttackUntil)n.blinkAttackUntil=0;
  if(n.blinkStunUntil&&now()>n.blinkStunUntil)n.blinkStunUntil=0;
  if(n.blinkChainUntil&&now()>n.blinkChainUntil&&!n.blinkCharging&&!n.blinkDash){
   if(n.blinkCharges>0){n.blinkCharges=0;n.blinkCd=CONFIG.blinkCooldown;}
   finishBlinkChain(h,n);
  }
  if(n.blinkCharging){
   const elapsed=n.blinkChargeStartedAt?Math.max(0,(now()-n.blinkChargeStartedAt)/1000):0;
   n.blinkCharge=Math.min(CONFIG.blinkChargeSeconds,Math.max(n.blinkCharge+step,elapsed));
  }
  advanceBlinkDash(step,b,n,h);
  if(n.aiBlinkCharging){
   n.aiBlinkCharge=Math.min(CONFIG.blinkChargeSeconds,n.aiBlinkCharge+step);
   // Keep the fully charged AI blink queued until temporary attack/stun lock clears.
   const desired=CONFIG.blinkChargeSeconds*clamp(Number(n.aiBlinkDesiredCharge)||1,.12,1);
   if(n.aiBlinkCharge>=desired&&!(Number(h.stun)>0)){
    const dx=n.aiBlinkDx,dy=n.aiBlinkDy;
    if(blinkTo(dx,dy,clamp(Number(n.aiBlinkDesiredCharge)||1,.12,1))){n.aiBlinkCharging=false;n.aiBlinkCharge=0;n.aiBlinkDesiredCharge=1;n.aiBlinkTargetId=null;n.aiBlinkSample=null;}
   }
  }
  n.ampuleRecoveries=n.ampuleRecoveries.map(v=>v-step);
  while(n.ampuleRecoveries.length&&n.ampuleRecoveries[0]<=0){
   n.ampuleRecoveries.shift();n.ampules=Math.min(CONFIG.ampules,n.ampules+1);
  }
  n.mists=n.mists.map(m=>({...m,ttl:m.ttl-step})).filter(m=>m.ttl>0);
  n.projectiles=n.projectiles.filter(p=>updateProjectile(p,step,b));
  for(const v of targets()){
   if(!v)continue;
   if(insideMist(v,n))v._shNurseMistSlowUntil=Math.max(Number(v._shNurseMistSlowUntil)||0,now()+250);
   if(Number(v._shNurseSkillSealedUntil)>now())v._shNurseSkillSealed=true;
   else v._shNurseSkillSealed=false;
   if(Number(v._shNurseMarkedUntil)<=now())v._shNurseMarked=false;
  }
  const attack=h.attackState;
  if(attack&&attack.phase==='recovery'&&n.adrenalineUntil>now()&&!n.attackRecoveryApplied){
   attack.recovery=Math.max(0,Number(attack.recovery)||0)*.92;
   n.attackRecoveryApplied=true;
  }
  if(!attack||attack.phase==='idle')n.attackRecoveryApplied=false;
  if(typeof controls==='function')controls();
 }
 function predictAIBlinkAim(h,target,velocity={x:0,y:0},leadSeconds=0){
  const vx=clamp(Number(velocity.x)||0,-600,600),vy=clamp(Number(velocity.y)||0,-600,600);
  const predicted={x:target.x+vx*Math.max(0,leadSeconds),y:target.y+vy*Math.max(0,leadSeconds)};
  const dx=predicted.x-h.x,dy=predicted.y-h.y,length=Math.hypot(dx,dy)||1;
  return {x:dx/length,y:dy/length,predicted,distance:length};
 }
 function updateAIBlinkAim(n,h,target){
  const point=target.soul?{x:target.sx,y:target.sy}:{x:target.x,y:target.y};
  const id=String(target.id??'target'),stamp=now(),previous=n.aiBlinkSample;
  let velocity={x:0,y:0};
  if(previous&&previous.id===id&&stamp>previous.at){
   const elapsed=Math.max(.05,(stamp-previous.at)/1000);
   velocity={x:clamp((point.x-previous.x)/elapsed,-600,600),y:clamp((point.y-previous.y)/elapsed,-600,600)};
  }
  n.aiBlinkSample={id,x:point.x,y:point.y,at:stamp};
  const remaining=Math.max(0,CONFIG.blinkChargeSeconds*(Number(n.aiBlinkDesiredCharge)||1)-(Number(n.aiBlinkCharge)||0));
  const distance=Math.hypot(point.x-h.x,point.y-h.y),dashTime=clamp(distance/900,0,.36);
  const aim=predictAIBlinkAim(h,point,velocity,remaining+dashTime);
  n.aiBlinkDx=aim.x;n.aiBlinkDy=aim.y;n.aiBlinkPredictedTarget=aim.predicted;
  return aim;
 }
 function aiDecision({context}){
  const b=bridge(),n=state();if(!b||!n||!active()||human())return;
  const {target,a,carrying=false}=context;
  if(!target||(!carrying&&!alive(target)))return;
  const h=b.hunter(),point=target.soul?{x:target.sx,y:target.sy}:target;
  const dx=point.x-h.x,dy=point.y-h.y,distance=Math.hypot(dx,dy);
  if(n.aiBlinkCharging){
   updateAIBlinkAim(n,h,target);
   context.handled=true;return;
  }
  if(carrying){
   // While carrying a survivor, use blink as a route accelerator toward the
   // selected empty chair. The core movement controller pauses only during dash.
   if(n.blinkCharges>0&&n.blinkCd<=0&&a.skillCD<=0&&distance>175){
    n.aiBlinkDesiredCharge=clamp((distance-105)/195,.12,1);
    n.aiBlinkCharge=0;n.aiBlinkTargetId=String(target.id??'chair');n.aiBlinkSample=null;
    updateAIBlinkAim(n,h,target);n.aiBlinkCharging=true;a.skillCD=.35;
    context.handled=true;return;
   }
   return;
  }
  const rescueThreat=typeof b.isRescueThreat==='function'&&b.isRescueThreat(target);
  // Convert the short post-dash window into an actual blink attack when the
  // target is in striking distance; never attack while the dash is active.
  if(n.blinkAttackUntil>now()&&!n.blinkDash&&distance<=105&&h.stun<=0){
   const l=Math.hypot(dx,dy)||1;h.dirX=dx/l;h.dirY=dy/l;
   if(b.attack()){n.blinkAttackUntil=0;a.skillCD=1.15;context.handled=true;return;}
  }
  if(b.presence()>=2&&n.silenceCd<=0&&silence()){a.skillCD=2.5;context.handled=true;return;}
  if(b.presence()>=1&&n.adrenalineCd<=0&&distance<360)useAdrenaline();
  if(b.presence()>=1&&n.mistCd<=0&&distance<260)castMist();
  // Use blink at long chase distances without an artificial maximum-range gate.
  // Also allow a shorter-distance intercept when a survivor approaches a chaired ally.
  if(n.blinkCharges>0&&n.blinkCd<=0&&a.skillCD<=0&&
     (distance>175||(rescueThreat&&distance>90))){
   n.aiBlinkDesiredCharge=clamp((distance-105)/195,.12,1);
   n.aiBlinkCharge=0;n.aiBlinkTargetId=String(target.id??'target');n.aiBlinkSample=null;
   updateAIBlinkAim(n,h,target);n.aiBlinkCharging=true;a.skillCD=.35;
   context.handled=true;return;
  }
  if(n.ampules>0&&n.ampuleCd<=0&&distance<=CONFIG.ampuleRange){
   fireAmpule(dx,dy);a.skillCD=1.5;context.handled=true;return;
  }
 }
 function aiCombat({context}){
  const b=bridge(),n=state();if(!b||!n||!active()||human()||context.phase!=='afterAttack')return;
  const v=context.victim,point=v&&v.soul?{x:v.sx,y:v.sy}:v;
  if(v&&alive(v)&&point&&dist(b.hunter(),point)<=CONFIG.ampuleRange&&n.ampules>0&&n.ampuleCd<=0){
   const h=b.hunter();fireAmpule(point.x-h.x,point.y-h.y);context.returnNow=true;
  }
 }
 function drawNurse(ctx,x,y,scale=1,angle=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);ctx.lineJoin='round';ctx.lineCap='round';
  ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(0,17,17,6,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#382f34';ctx.fillRect(-9,10,6,8);ctx.fillRect(3,10,6,8);
  ctx.fillStyle='#b8a5a2';ctx.fillRect(-8,4,5,8);ctx.fillRect(3,4,5,8);
  ctx.fillStyle='#e8e1da';ctx.strokeStyle='#8e5d5a';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(-8,-10);ctx.lineTo(-14,7);ctx.lineTo(-10,14);ctx.lineTo(10,14);ctx.lineTo(14,7);ctx.lineTo(8,-10);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#a94d55';ctx.beginPath();ctx.moveTo(-11,8);ctx.lineTo(11,8);ctx.lineTo(10,13);ctx.lineTo(-10,13);ctx.closePath();ctx.fill();
  ctx.fillStyle='#f5eee8';ctx.beginPath();ctx.moveTo(-6,-8);ctx.lineTo(0,-2);ctx.lineTo(6,-8);ctx.lineTo(5,6);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#ded6d0';ctx.beginPath();ctx.moveTo(-8,-8);ctx.lineTo(-16,-2);ctx.lineTo(-12,4);ctx.lineTo(-5,0);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(8,-8);ctx.lineTo(16,-2);ctx.lineTo(12,4);ctx.lineTo(5,0);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#49343a';ctx.beginPath();ctx.arc(0,-17,10,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#e8d6ce';ctx.beginPath();ctx.arc(0,-17,7,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#5c4144';ctx.beginPath();ctx.moveTo(-8,-18);ctx.quadraticCurveTo(-12,-7,-7,-5);ctx.lineTo(-5,-13);ctx.moveTo(8,-18);ctx.quadraticCurveTo(12,-7,7,-5);ctx.lineTo(5,-13);ctx.fill();
  ctx.fillStyle='#f5eee8';ctx.strokeStyle='#9b7773';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(-9,-23);ctx.lineTo(-7,-31);ctx.lineTo(7,-31);ctx.lineTo(9,-23);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#b94f5d';ctx.fillRect(-1.5,-29,3,7);ctx.fillRect(-5,-26,10,2.5);
  ctx.strokeStyle='#a77b3e';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(10,-5);ctx.lineTo(24,-18);ctx.stroke();
  ctx.strokeStyle='#ead19a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(13,-8);ctx.lineTo(21,-16);ctx.stroke();
  ctx.strokeStyle='#d7dce0';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(27,-22);ctx.lineTo(31,-26);ctx.stroke();
  ctx.fillStyle='rgba(91,190,239,.85)';ctx.strokeStyle='#d5f2ff';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(-15,1);ctx.lineTo(-18,-4);ctx.lineTo(-18,-10);ctx.lineTo(-14,-10);ctx.lineTo(-14,-4);ctx.lineTo(-12,1);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.restore();
 }
 let overlay=null,overlayCtx=null;
 function render(){
  const b=bridge(),n=state();
  if(!b||!n||!active()){
   if(overlay){overlay.style.display='none';if(overlayCtx)overlayCtx.clearRect(0,0,overlay.width,overlay.height);}
   return;
  }
  if(!overlay){
   if(!root.document||!root.document.body)return;
   overlay=root.document.createElement('canvas');overlay.id='sh-nurse-world-overlay';
   Object.assign(overlay.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',zIndex:'4',pointerEvents:'none'});
   root.document.body.appendChild(overlay);overlayCtx=overlay.getContext('2d');
  }
  overlay.style.display='block';
  const rect=overlay.getBoundingClientRect(),dpr=Math.max(1,root.devicePixelRatio||1);
  if(overlay.width!==Math.round(rect.width*dpr)||overlay.height!==Math.round(rect.height*dpr)){
   overlay.width=Math.round(rect.width*dpr);overlay.height=Math.round(rect.height*dpr);
  }
  overlayCtx.setTransform(dpr,0,0,dpr,0,0);overlayCtx.clearRect(0,0,rect.width,rect.height);
  const cam=root.soulHuntCameraState;if(!cam)return;
  const project=p=>({x:(p.x-cam.cx)*cam.zoom,y:(p.y-cam.cy)*cam.zoom});
  const h=b.hunter(),hp=project(h);
  drawNurse(overlayCtx,hp.x,hp.y,cam.zoom,0);
  const effectTime=now(),pulse=.5+.5*Math.sin(effectTime/145);
  if(n.blinkStunUntil>effectTime){
   overlayCtx.save();overlayCtx.shadowColor='rgba(255,174,82,.95)';overlayCtx.shadowBlur=18;
   overlayCtx.strokeStyle='rgba(255,190,105,'+(.72+.25*pulse)+')';overlayCtx.lineWidth=3;
   overlayCtx.beginPath();overlayCtx.arc(hp.x,hp.y,27*cam.zoom+pulse*4,0,Math.PI*2);overlayCtx.stroke();
   overlayCtx.strokeStyle='rgba(255,225,165,.8)';overlayCtx.lineWidth=1.5;overlayCtx.beginPath();overlayCtx.arc(hp.x,hp.y,34*cam.zoom+pulse*5,0,Math.PI*2);overlayCtx.stroke();
   overlayCtx.fillStyle='#ffe0a6';overlayCtx.font='bold 12px sans-serif';overlayCtx.textAlign='center';overlayCtx.fillText('硬直',hp.x,hp.y-47*cam.zoom);overlayCtx.restore();
  }
  if(n.adrenalineUntil>effectTime){
   overlayCtx.save();overlayCtx.shadowColor='rgba(91,210,255,.95)';overlayCtx.shadowBlur=20;
   overlayCtx.strokeStyle='rgba(111,221,255,'+(.68+.3*pulse)+')';overlayCtx.lineWidth=2.5;
   overlayCtx.beginPath();overlayCtx.arc(hp.x,hp.y,23*cam.zoom+pulse*7,0,Math.PI*2);overlayCtx.stroke();
   overlayCtx.strokeStyle='rgba(255,220,130,.85)';overlayCtx.lineWidth=1.5;overlayCtx.beginPath();overlayCtx.arc(hp.x,hp.y,39*cam.zoom+pulse*5,0,Math.PI*2);overlayCtx.stroke();
   overlayCtx.fillStyle='#b9efff';overlayCtx.font='bold 11px sans-serif';overlayCtx.textAlign='center';overlayCtx.fillText('強心剤 '+Math.max(0,(n.adrenalineUntil-effectTime)/1000).toFixed(1)+'秒',hp.x,hp.y-54*cam.zoom);overlayCtx.restore();
  }
  overlayCtx.fillStyle='#fff';overlayCtx.font='bold 13px sans-serif';overlayCtx.textAlign='center';overlayCtx.fillText(h.aiAccountName||'ナース',hp.x,hp.y-39);
  if(human()&&n.blinkCharging){
   const f=facing(),length=blinkRange()*clamp(n.blinkCharge/CONFIG.blinkChargeSeconds,0,1);
   const end=project({x:h.x+f.x*length,y:h.y+f.y*length});
   overlayCtx.strokeStyle='rgba(119,210,238,.9)';overlayCtx.lineWidth=3;
   overlayCtx.beginPath();overlayCtx.moveTo(hp.x,hp.y);overlayCtx.lineTo(end.x,end.y);overlayCtx.stroke();
  }
  n.mists.forEach(m=>{const p=project(m);overlayCtx.fillStyle='rgba(75,165,220,.14)';overlayCtx.strokeStyle='rgba(115,205,255,.65)';overlayCtx.lineWidth=2;overlayCtx.beginPath();overlayCtx.arc(p.x,p.y,m.r*cam.zoom,0,Math.PI*2);overlayCtx.fill();overlayCtx.stroke();});
  n.projectiles.forEach(q=>{const p=project(q);overlayCtx.fillStyle='#7dd7ff';overlayCtx.beginPath();overlayCtx.arc(p.x,p.y,5,0,Math.PI*2);overlayCtx.fill();});
  targets().forEach(v=>{if(!alive(v))return;const reveal=Number(v._shNurseBodyRevealUntil)>now(),sealed=Number(v._shNurseSkillSealedUntil)>now();if(!reveal&&!sealed)return;const p=project(v);overlayCtx.strokeStyle=sealed?'rgba(190,130,255,.95)':'rgba(120,220,255,.9)';overlayCtx.lineWidth=2;overlayCtx.beginPath();overlayCtx.arc(p.x,p.y,(sealed?22:16)*cam.zoom,0,Math.PI*2);overlayCtx.stroke();});
 }
 function ensureButton(id,label){
  const panel=root.document&&root.document.getElementById('hunterSkills');if(!panel)return null;
  let btn=root.document.getElementById(id);
  if(!btn){
   btn=root.document.createElement('button');btn.id=id;btn.type='button';
   btn.style.cssText='position:relative;inset:auto;width:100%;min-width:0;min-height:42px;box-sizing:border-box;padding:5px 6px;border-radius:10px;background:linear-gradient(145deg,#304f67,#172d42);border:1px solid #8fc7e4;color:#fff;font-weight:800;font-size:10px;line-height:1.15;touch-action:none;pointer-events:auto;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;white-space:normal;';
   btn.textContent=label;panel.appendChild(btn);
  }
  return btn;
 }
 function controls(){
  if(!root.document)return;
  const b=bridge(),n=state(),panel=root.document.getElementById('hunterSkills');
  if(!panel)return;
  const visible=!!b&&human()&&active();
  if(visible){['hSoul','hSoulReturn'].forEach(id=>{const soulButton=root.document.getElementById(id);if(soulButton){soulButton.style.setProperty('display','none','important');soulButton.style.setProperty('visibility','hidden','important');soulButton.hidden=true;}});}
  const defs=[
   ['nurseBlink','緊急ブリンク'],['nurseAmpule','鎮静剤'],
   ['nurseAdrenaline','強心剤'],['nurseMist','麻酔の霧'],['nurseSilence','静脈の鎖']
  ];
  defs.forEach(([id,label])=>{
   const btn=ensureButton(id,label);if(!btn)return;
   const presenceNow=b?b.presence():0;
   const unlocked=(id==='nurseAdrenaline'||id==='nurseMist')?presenceNow>=1:id==='nurseSilence'?presenceNow>=2:true;
   const buttonVisible=visible&&unlocked;
   btn.hidden=!buttonVisible;btn.style.setProperty('display',buttonVisible?'block':'none','important');
   if(!btn.dataset.shNurseBound){
    btn.dataset.shNurseBound='1';
    if(id==='nurseBlink'){
     let activePointer=null,keyboardActive=false;
     const prevent=e=>{if(e&&e.cancelable)e.preventDefault();};
     const begin=(e,kind)=>{
      prevent(e);
      if(activePointer!==null)return;
      if(e&&e.isPrimary===false)return;
      if(e&&e.button!==undefined&&e.button!==0)return;
      if(!startBlink())return;
      activePointer={kind,id:e&&e.pointerId!==undefined?e.pointerId:'active'};
      btn.setAttribute('aria-pressed','true');
     };
     const finish=(e,kind)=>{
      if(activePointer===null)return;
      prevent(e);
      if(kind&&activePointer.kind!==kind)return;
      if(e&&e.pointerId!==undefined&&activePointer.id!==e.pointerId)return;
      activePointer=null;btn.setAttribute('aria-pressed','false');releaseBlink();
     };
     const cancel=(e,kind)=>{
      if(activePointer===null)return;
      prevent(e);
      if(kind&&activePointer.kind!==kind)return;
      if(e&&e.pointerId!==undefined&&activePointer.id!==e.pointerId)return;
      activePointer=null;btn.setAttribute('aria-pressed','false');cancelBlink();
     };
     // Support pointer, touch, and mouse input independently. The active-input
     // guard prevents duplicate starts when a browser emits compatibility events.
     const isBlinkTarget=e=>!!(e&&e.target&&typeof e.target.closest==='function'&&e.target.closest('#nurseBlink'));
     // Delegate press events from document capture so UI re-renders or ancestor
     // handlers cannot detach/stop the blink button's input listener.
     root.document.addEventListener('pointerdown',e=>{if(isBlinkTarget(e))begin(e,'pointer');},{capture:true,passive:false});
     root.document.addEventListener('pointerup',e=>finish(e,'pointer'),{capture:true,passive:false});
     root.document.addEventListener('pointercancel',e=>cancel(e,'pointer'),{capture:true,passive:false});
     root.document.addEventListener('touchstart',e=>{if(isBlinkTarget(e))begin(e,'touch');},{capture:true,passive:false});
     root.document.addEventListener('touchend',e=>finish(e,'touch'),{capture:true,passive:false});
     root.document.addEventListener('touchcancel',e=>cancel(e,'touch'),{capture:true,passive:false});
     root.document.addEventListener('mousedown',e=>{if(isBlinkTarget(e))begin(e,'mouse');},{capture:true,passive:false});
     root.document.addEventListener('mouseup',e=>finish(e,'mouse'),{capture:true,passive:false});
     btn.addEventListener('keydown',e=>{
      if(e.key!==' '&&e.key!=='Enter')return;
      prevent(e);if(keyboardActive)return;
      if(startBlink()){keyboardActive=true;btn.setAttribute('aria-pressed','true');}
     });
     btn.addEventListener('keyup',e=>{
      if(e.key!==' '&&e.key!=='Enter')return;
      prevent(e);if(!keyboardActive)return;
      keyboardActive=false;btn.setAttribute('aria-pressed','false');releaseBlink();
     });
     // A synthetic click must never trigger an instant/full-distance blink.
     btn.addEventListener('click',e=>e.preventDefault());
     btn.addEventListener('contextmenu',e=>e.preventDefault());
    }else btn.addEventListener('click',()=>{
     if(id==='nurseAmpule')fireAmpule();
     else if(id==='nurseAdrenaline')useAdrenaline();
     else if(id==='nurseMist')castMist();
     else if(id==='nurseSilence')silence();
    });
   }
   if(!n)return;
   const cd=id==='nurseAmpule'?n.ampuleCd:id==='nurseAdrenaline'?n.adrenalineCd:id==='nurseMist'?n.mistCd:id==='nurseSilence'?n.silenceCd:n.blinkCd;
   const text=id==='nurseBlink'?(n.blinkCharging?'ブリンクを放つ '+Math.round(n.blinkCharge/CONFIG.blinkChargeSeconds*100)+'%':'緊急ブリンク（長押し） '+n.blinkCharges+'/'+(b.presence()>=2?3:2)):
    id==='nurseAmpule'?'鎮静剤 '+n.ampules+'/3'+(n.ampuleRecoveries.length?'｜次の補充 '+Math.max(0,n.ampuleRecoveries[0]).toFixed(1)+'秒':''):label;
   btn.textContent=cd>0?text+' ['+cd.toFixed(1)+'s]':text;
   btn.disabled=!buttonVisible||(id==='nurseBlink'&&(n.blinkCharges<=0||n.blinkCd>0))||
    (id==='nurseAmpule'&&(n.ampules<=0||n.ampuleCd>0))||
    (id==='nurseAdrenaline'&&n.adrenalineCd>0)||
    (id==='nurseMist'&&n.mistCd>0)||(id==='nurseSilence'&&n.silenceCd>0);
  });
  let gauge=root.document.getElementById('nurseBlinkGauge');
  if(!gauge){
   gauge=root.document.createElement('div');gauge.id='nurseBlinkGauge';
   gauge.style.cssText='display:none;grid-column:1/-1;width:100%;box-sizing:border-box;padding:7px 9px;border:1px solid #8fc7e4;border-radius:9px;background:#071522;color:#fff;font-size:11px;font-weight:800;text-align:center;';
   gauge.innerHTML='<div id="nurseBlinkGaugeLabel">ブリンク チャージ 0%</div><div style="height:9px;margin-top:5px;background:#ffffff33;border-radius:99px;overflow:hidden"><div id="nurseBlinkGaugeFill" style="height:100%;width:0%;background:#62d5ff"></div></div>';
   panel.appendChild(gauge);
  }
  const ratio=n?clamp(n.blinkCharge/CONFIG.blinkChargeSeconds,0,1):0;
  const labelNode=root.document.getElementById('nurseBlinkGaugeLabel'),fill=root.document.getElementById('nurseBlinkGaugeFill');
  if(labelNode)labelNode.textContent='ブリンク チャージ '+Math.round(ratio*100)+'%';
  if(fill)fill.style.width=(ratio*100)+'%';
  gauge.style.display=visible&&n&&n.blinkCharging?'block':'none';
 }
 function installRosterCard(){
  if(!root.document)return;
  const select=root.document.querySelector('.hunterChoices');if(!select||root.document.getElementById('pickNurse'))return;
  const btn=root.document.createElement('button');btn.className='hunterChoice';btn.id='pickNurse';
  btn.dataset.hunterId=ID;btn.type='button';
  btn.innerHTML='<div class="mini" style="color:#a8d9f1">✚</div><strong>ナース</strong><span>緊急ブリンク・鎮静剤・麻酔の霧・静脈の鎖</span>';
  select.appendChild(btn);
 }
 function register(){
  if(!runtime)return;
  runtime.register('hunter',ID,'enter',()=>{
   const b=bridge(),h=b&&b.hunter();if(h){h.nurse=fresh();h._shNurseBlinkDashing=false;}
  });
  runtime.register('hunter',ID,'update',({dt})=>update(dt));
  runtime.register('hunter',ID,'render',()=>render());
  runtime.register('hunter',ID,'aiDecision',aiDecision);
  runtime.register('hunter',ID,'aiCombat',aiCombat);
  runtime.registerControl('hunter',ID,'hAttack',()=>{const b=bridge();return !!(b&&b.attack());});
  runtime.registerControl('hunter',ID,'nurseBlinkStart',startBlink);
  runtime.registerControl('hunter',ID,'nurseBlinkRelease',releaseBlink);
  runtime.registerControl('hunter',ID,'nurseAmpule',fireAmpule);
  runtime.registerControl('hunter',ID,'nurseAdrenaline',useAdrenaline);
  runtime.registerControl('hunter',ID,'nurseMist',castMist);
  runtime.registerControl('hunter',ID,'nurseSilence',silence);
 }
 function boot(){
  register();
  if(root.document){installRosterCard();controls();}
  if(root.SoulHuntStory&&typeof root.SoulHuntStory.registerCharacter==='function'){
   root.SoulHuntStory.registerCharacter('nurse',{
    name:'ナース',side:'hunter',
    profile:'閉鎖された療養棟に残された看護師。霧の研究施設で目覚め、失われた患者の記録を追い続けている。緊急ブリンクと鎮静剤を使い、魂と肉体の境界に干渉する。',
    secret:'最後の患者記録には、退院時刻より後にナース自身の署名が残されている。',
    links:['doctor','ivy','idora'],
    records:[
     ['未返却の記録簿','療養棟の記録簿には、退院したはずの患者が翌朝も同じ病室で呼吸を続けていたと記されている。'],
     ['霧の処置室','処置室の窓には、外側からではなく内側から開けた跡が残っている。ナースはその部屋の鍵を持っていないはずだった。']
    ]
   });
  }
 }
 if(root.document){
  if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',boot,{once:true});
  else boot();
 }else register();
 root.SoulHuntNurse=Object.freeze({CONFIG,getState:state,blinkTo,startBlink,cancelBlink,releaseBlink,fireAmpule,useAdrenaline,castMist,silence,update,aiDecision,aiCombat,predictAIBlinkAim});
})(window);
