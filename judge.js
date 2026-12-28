/* Soul Hunt — 審判者（ジャッジ） */
(function(root){
'use strict';
if(root.__SH_JUDGE_V2__)return;root.__SH_JUDGE_V2__=true;
const C=Object.freeze({
 speed:156,normalDamage:1.5,normalRecovery:2.1,normalRange:78,normalAngle:62,
 charge:4,beamRange:1500,beamDuration:5.5,beamHitInterval:2.5,beamRotation:.3,beamHitGaugeCost:10,beamSpeedBoost:1.15,beamSpeedBoostDuration:1.2,beamHighDamage:1,beamLowDamage:.5,
 beamHighWidth:44,beamLowWidth:26,chargeSpeed:115,beamSpeed:128,beamNaturalRecovery:3.5,
 beamCancelCd:6,beamEmptyCd:14,scaleCd:18,stakeCd:22,overloadCd:28,
 resonanceDuration:30,stakeRange:300,stakeRadius:95,stakeDuration:6.5
});
const now=()=>Date.now(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const bridge=()=>root.__SH_JUDGE_BRIDGE__||null;
const fresh=()=>({gauge:100,mode:'idle',charge:0,beamTime:0,beamCd:0,scaleCd:0,stakeCd:0,overloadCd:0,stake:null,stakeArmed:false,lastHits:Object.create(null),resonance:Object.create(null),aim:{x:1,y:0},overloadUntil:0,chairSeen:Object.create(null)});
function state(){const h=bridge()?.hunter();if(!h)return null;if(!h.judge)h.judge=fresh();const s=h.judge,defaults=fresh();for(const k of Object.keys(defaults))if(s[k]===undefined)s[k]=defaults[k];return s;}
const active=()=>bridge()?.state()==='play'&&bridge()?.hunterId()==='judge';
const alive=v=>v&&v.alive!==false&&!v.escaped&&!v.down&&Number(v.hp)>0;
function facing(){const h=bridge()?.hunter();let x=Number(h?.dirX)||1,y=Number(h?.dirY)||0,l=Math.hypot(x,y)||1;return{x:x/l,y:y/l};}
function setAim(x,y){const h=bridge()?.hunter();if(!h)return;const l=Math.hypot(x,y)||1;h.dirX=x/l;h.dirY=y/l;const s=state();if(s)s.aim={x:x/l,y:y/l};}
function startBeam(){const s=state();if(!active()||!s||s.mode!=='idle'||s.beamCd>0||s.gauge<1)return false;s.mode='charge';s.charge=0;s.stakeArmed=false;return true;}
function fire(){const s=state();if(!s||s.mode!=='charge'||s.charge<3.999)return false;s.mode='beam';s.beamTime=0;s.lastHits=Object.create(null);return true;}
function cancelBeam(){const s=state();if(!s||s.mode!=='charge')return false;s.mode='idle';s.charge=0;s.beamCd=C.beamCancelCd;return true;}
function placeStakeAt(x,y){
 const s=state(),h=bridge()?.hunter();if(!active()||!s||!h||bridge().presence()<1||s.stakeCd>0)return false;
 const dx=x-h.x,dy=y-h.y,len=Math.hypot(dx,dy);if(!Number.isFinite(len)||len<1)return false;
 const k=Math.min(1,C.stakeRange/len),px=h.x+dx*k,py=h.y+dy*k;
 if(bridge().wallBlocked?.(px,py))return false;
 s.stake={x:px,y:py,ttl:C.stakeDuration};s.stakeCd=C.stakeCd;s.stakeArmed=false;return true;
}
function armStake(){const s=state();if(!active()||!s||bridge().presence()<1||s.stakeCd>0)return false;s.stakeArmed=true;bridge().say('杭の設置位置を選択してください（最大300 units）');return true;}
function stake(){const s=state(),h=bridge()?.hunter();if(!active()||!s||!h)return false;const f=facing();return placeStakeAt(h.x+f.x*C.stakeRange,h.y+f.y*C.stakeRange);}
function scale(){
 const s=state(),h=bridge()?.hunter();if(!active()||!s||!h||s.scaleCd>0)return false;
 const v=bridge().survivors().filter(v=>alive(v)&&Number(s.resonance[String(v.id)])>now()&&Math.hypot(v.x-h.x,v.y-h.y)<=360)
 .sort((a,z)=>Math.hypot(a.x-h.x,a.y-h.y)-Math.hypot(z.x-h.x,z.y-h.y))[0];
 if(!v)return false;s.resonance[String(v.id)]=Math.max(now(),s.resonance[String(v.id)]-10000);s.scaleCd=C.scaleCd;s.gauge=Math.min(100,s.gauge+12);bridge().say('光の秤：共鳴を10秒短縮、ビームゲージ+12%');return true;
}
function overload(){const s=state();if(!active()||!s||bridge().presence()<2||s.overloadCd>0)return false;s.overloadUntil=now()+5000;s.overloadCd=C.overloadCd;return true;}
function update(dt){
 const s=state(),api=bridge();if(!s||!api)return;const step=clamp(Number(dt)||0,0,.25);
 if(!active()){s.mode='idle';s.stakeArmed=false;return;}
 s.beamCd=Math.max(0,s.beamCd-step);s.scaleCd=Math.max(0,s.scaleCd-step);s.stakeCd=Math.max(0,s.stakeCd-step);s.overloadCd=Math.max(0,s.overloadCd-step);
 for(const id of Object.keys(s.resonance))if(Number(s.resonance[id])<=now())delete s.resonance[id];
 if(s.stake){s.stake.ttl-=step;if(s.stake.ttl<=0)s.stake=null;}
 for(const v of api.survivors()){
  const id=String(v.id),was=Number(s.chairSeen[id])||0,chair=Number(v.chairProgress)||0;
  if(chair>0&&was<=0){if(s.resonance[id])delete s.resonance[id];s.gauge=Math.min(100,s.gauge+15);}
  if(was>0&&chair<=0&&v.alive!==false&&!v.escaped)v._shJudgeAfterglowUntil=now()+1500;
  s.chairSeen[id]=chair;
 }
 const h=api.hunter();if(!h)return;
 if(s.stake){for(const v of api.survivors())if(alive(v)&&!v.soul&&Math.hypot(v.x-s.stake.x,v.y-s.stake.y)<=C.stakeRadius)v._shJudgeStakeSlowUntil=now()+220;}
 if(s.mode==='charge'){s.charge=Math.min(C.charge,s.charge+step);if(s.charge>=C.charge)fire();}
 if(s.mode==='beam'){
  s.beamTime+=step;let drain=100/C.beamDuration*step,soulTouched=false;
  const f=facing(),over=now()<s.overloadUntil,threshold=over?35:50,high=s.gauge>=threshold;
  const damage=high?C.beamHighDamage:C.beamLowDamage;
  const stakeDx=s.stake?s.stake.x-h.x:0,stakeDy=s.stake?s.stake.y-h.y:0;
  const stakeAlong=stakeDx*f.x+stakeDy*f.y,stakeSide=Math.abs(stakeDx*f.y-stakeDy*f.x);
  const stakeCrossed=!!s.stake&&stakeAlong>=0&&stakeAlong<=C.beamRange&&stakeSide<=C.stakeRadius;
  const width=(high?C.beamHighWidth:C.beamLowWidth)*(stakeCrossed?1.35:1);
  for(const v of api.survivors()){
   if(!alive(v))continue;const p=v.soul?{x:v.sx,y:v.sy}:v;
   const dx=p.x-h.x,dy=p.y-h.y,along=dx*f.x+dy*f.y,side=Math.abs(dx*f.y-dy*f.x);
   const afterglow=!high&&Number(v._shJudgeAfterglowUntil)>now(),targetWidth=width*(afterglow?1.5:1);
   if(along<0||along>C.beamRange||side>targetWidth/2)continue;
   const id=String(v.id);if(Number(v._shJudgeBeamImmuneUntil)>now())continue;if(s.lastHits[id]!==undefined&&s.beamTime-s.lastHits[id]<C.beamHitInterval)continue;
   s.lastHits[id]=s.beamTime;
   if(v.soul){api.returnSoul(v);v._shJudgeBodyRevealUntil=now()+2500;soulTouched=true;continue;}
   const hit=api.damage(v,damage);
   if(hit!==false){v._shJudgeBeamImmuneUntil=now()+C.beamHitInterval*1000;v._shJudgeBeamSpeedUntil=now()+C.beamSpeedBoostDuration*1000;drain+=C.beamHitGaugeCost;}
   if(over&&!high)v._shJudgeSlowUntil=now()+1500;
  }
  s.gauge=Math.max(0,s.gauge-drain*(soulTouched?.35:1));
  if(s.beamTime>=C.beamDuration||s.gauge<=0){s.mode='idle';s.beamCd=C.beamEmptyCd;s.charge=0;s.stakeArmed=false;}
 }
 if(s.mode==='idle')s.gauge=Math.min(100,s.gauge+C.beamNaturalRecovery*step);
}
function aiTick(){
 if(!active()||bridge().playerRole()==='hunter')return;
 const s=state(),h=bridge()?.hunter();if(!s||!h)return;
 const targets=bridge().survivors().filter(alive).map(v=>({v,p:v.soul?{x:v.sx,y:v.sy}:v,d:Math.hypot((v.soul?v.sx:v.x)-h.x,(v.soul?v.sy:v.y)-h.y)})).sort((a,z)=>a.d-z.d);
 const t=targets[0];if(!t)return;const dx=t.p.x-h.x,dy=t.p.y-h.y,l=Math.hypot(dx,dy)||1;const desired=Math.atan2(dy,dx),current=Math.atan2(Number(h.dirY)||0,Number(h.dirX)||1);if(s.mode==='beam'){const delta=(desired-current+Math.PI*3)%(Math.PI*2)-Math.PI;const turn=Math.min(Math.abs(delta),C.beamRotation*.1);const next=current+Math.sign(delta)*turn;h.dirX=Math.cos(next);h.dirY=Math.sin(next);}else{h.dirX=dx/l;h.dirY=dy/l;}
 const resonant=Number(s.resonance[String(t.v.id)])>now();
 if(resonant&&t.d<=360&&s.scaleCd<=0)scale();
 if(s.mode==='idle'&&s.beamCd<=0&&s.gauge>=30&&t.d>180&&t.d<=C.beamRange)startBeam();
 if(bridge().presence()>=2&&s.overloadCd<=0&&t.d<1100)overload();
 if(bridge().presence()>=1&&s.stakeCd<=0&&t.d<500&&!s.stake)placeStakeAt(t.p.x,t.p.y);
 if(s.mode==='idle'&&!t.v.soul&&t.d<=C.normalRange&&h.attackState?.phase==='idle'&&Number(h.attackRecovery||0)<=0&&(Number(h.stun)||0)<=0)bridge().attack();
}
function render(){
 let host=document.getElementById('sh-judge-controls');
 if(!host){host=document.createElement('div');host.id='sh-judge-controls';host.style.cssText='position:fixed;right:12px;bottom:76px;z-index:120;display:none;gap:6px;flex-wrap:wrap;max-width:min(48vw,360px);justify-content:flex-end;pointer-events:auto';document.body.appendChild(host);
  // Bind once to a stable parent. Rebuilding innerHTML every 100ms used to
  // detach the button between pointerdown and click on touch devices.
  host.addEventListener('click',event=>{
   const button=event.target?.closest?.('button[data-judge-action]');if(!button||!host.contains(button))return;
   event.preventDefault();event.stopPropagation();
   const action=button.dataset.judgeAction;
   if(action==='beam'){const current=state();if(current?.mode==='charge')cancelBeam();else startBeam();}
   else if(action==='scale')scale();
   else if(action==='stake')armStake();
   else if(action==='overload')overload();
  });
 }
 const on=active()&&bridge().playerRole()==='hunter',s=state();
 host.style.display=on?'flex':'none';if(!on||!s)return;
 const presence=Number(bridge().presence())||0;
 const structure='beam,scale'+(presence>=1?',stake':'')+(presence>=2?',overload':'');
 if(host.dataset.judgeStructure!==structure){
  host.dataset.judgeStructure=structure;
  const btn=(id,label)=>'<button type="button" data-judge-action="'+id+'" id="sh-judge-'+id+'" style="position:static;min-width:74px;min-height:42px;padding:8px 10px;border-radius:12px;border:1px solid #d8c58a;background:#171523;color:#fff;font-weight:700;touch-action:manipulation;pointer-events:auto">'+label+'</button>';
  host.innerHTML='<div id="sh-judge-status" style="width:100%;text-align:right;color:#fff;text-shadow:0 1px 3px #000;font-size:12px"></div>'+
   btn('beam','裁定ビーム')+btn('scale','光の秤')+(presence>=1?btn('stake','裁定の杭'):'')+(presence>=2?btn('overload','断罪過負荷'):'');
 }
 const updateButton=(id,label,disabled)=>{const el=document.getElementById('sh-judge-'+id);if(el){el.textContent=label;el.disabled=!!disabled;}};
 const status=document.getElementById('sh-judge-status');if(status)status.textContent='ビームゲージ '+Math.ceil(s.gauge)+'%　存在感 '+presence+'/2 '+(s.mode==='charge'?'充填中 '+Math.floor(s.charge/C.charge*100)+'%':s.mode==='beam'?'照射中':'');
 updateButton('beam',s.mode==='charge'?'チャージ取消':s.mode==='beam'?'照射中':s.beamCd>0?'裁定ビーム '+Math.ceil(s.beamCd)+'s':'裁定ビーム',s.mode==='beam'||(s.mode==='idle'&&(s.beamCd>0||s.gauge<1)));
 updateButton('scale',s.scaleCd>0?'光の秤 '+Math.ceil(s.scaleCd)+'s':'光の秤',s.scaleCd>0);
 if(presence>=1)updateButton('stake',s.stakeArmed?'設置位置を選択中':s.stakeCd>0?'裁定の杭 '+Math.ceil(s.stakeCd)+'s':'裁定の杭',s.stakeCd>0);
 if(presence>=2)updateButton('overload',s.overloadCd>0?'断罪過負荷 '+Math.ceil(s.overloadCd)+'s':'断罪過負荷',s.overloadCd>0);
}
function placeFromPointer(event){
 const s=state(),api=bridge();if(!active()||!s?.stakeArmed||event.target?.id!=='c')return;
 event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
 const canvas=api.canvas?.(),rect=canvas?.getBoundingClientRect?.(),cam=api.camera?.();if(!rect||!cam)return;
 const sx=(event.clientX-rect.left)*(canvas.width/rect.width),sy=(event.clientY-rect.top)*(canvas.height/rect.height);
 const wx=cam.cx+sx/cam.zoom,wy=cam.cy+sy/cam.zoom;
 if(placeStakeAt(wx,wy))api.say('裁定の杭を設置しました');else api.say('杭を設置できません。壁や距離を確認してください');
}
function draw(ctx){
 if(!active()||!ctx)return;const s=state(),h=bridge().hunter();if(!s||!h)return;
 const f=facing(),high=s.gauge>=(now()<s.overloadUntil?35:50),beamWidth=(high?44:26)*(s.stake?1.0:1);
 if(s.stake){ctx.save();ctx.globalAlpha=Math.max(.2,Math.min(1,s.stake.ttl/C.stakeDuration));ctx.beginPath();ctx.arc(s.stake.x,s.stake.y,C.stakeRadius,0,Math.PI*2);ctx.fillStyle='rgba(220,190,255,.10)';ctx.fill();ctx.strokeStyle='#cdb6ff';ctx.lineWidth=4;ctx.setLineDash([10,7]);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#f2eaff';ctx.fillRect(s.stake.x-5,s.stake.y-34,10,68);ctx.beginPath();ctx.moveTo(s.stake.x-15,s.stake.y-25);ctx.lineTo(s.stake.x,s.stake.y-48);ctx.lineTo(s.stake.x+15,s.stake.y-25);ctx.closePath();ctx.fill();ctx.restore();}
 if(s.stakeArmed){ctx.save();ctx.beginPath();ctx.arc(h.x,h.y,C.stakeRange,0,Math.PI*2);ctx.strokeStyle='rgba(210,190,255,.55)';ctx.lineWidth=2;ctx.setLineDash([8,8]);ctx.stroke();ctx.setLineDash([]);ctx.restore();}
 if(s.mode==='charge'){ctx.save();const p=s.charge/C.charge;ctx.beginPath();ctx.arc(h.x,h.y,34+p*16,-Math.PI/2,-Math.PI/2+Math.PI*2*p);ctx.strokeStyle=p>=1?'#fff2a6':'#c8d6ff';ctx.lineWidth=6;ctx.shadowColor='#d9c8ff';ctx.shadowBlur=18;ctx.stroke();if(p>=1){ctx.beginPath();ctx.arc(h.x,h.y,55,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();}ctx.restore();}
 if(s.mode==='beam'){ctx.save();const activeHigh=s.gauge>=(now()<s.overloadUntil?35:50),stakeDx=s.stake?s.stake.x-h.x:0,stakeDy=s.stake?s.stake.y-h.y:0,stakeAlong=stakeDx*f.x+stakeDy*f.y,stakeSide=Math.abs(stakeDx*f.y-stakeDy*f.x),stakeCrossed=!!s.stake&&stakeAlong>=0&&stakeAlong<=C.beamRange&&stakeSide<=C.stakeRadius,w=(activeHigh?44:26)*(stakeCrossed?1.35:1),color=activeHigh?(s.gauge>75?'#f3f0e8':'#e8b75e'):(s.gauge>20?'#d6a3ee':'#e25c66');ctx.globalAlpha=.88;ctx.lineCap='round';ctx.strokeStyle=color;ctx.shadowColor=color;ctx.shadowBlur=activeHigh?20:12;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(h.x,h.y);ctx.lineTo(h.x+f.x*C.beamRange,h.y+f.y*C.beamRange);ctx.stroke();ctx.globalAlpha=.95;ctx.strokeStyle=activeHigh?'#fff':'#ffd4ff';ctx.lineWidth=activeHigh?5:3;ctx.shadowBlur=0;ctx.beginPath();ctx.moveTo(h.x,h.y);ctx.lineTo(h.x+f.x*C.beamRange,h.y+f.y*C.beamRange);ctx.stroke();ctx.restore();ctx.save();ctx.lineCap='round';if(activeHigh){ctx.strokeStyle='rgba(255,245,195,.9)';ctx.lineWidth=2;for(let i=0;i<11;i++){const d=(i+1)*C.beamRange/12,jitter=Math.sin(now()/85+i*2.7)*7,px=h.x+f.x*d-f.y*jitter,py=h.y+f.y*d+f.x*jitter;ctx.beginPath();ctx.moveTo(px-f.y*5,py+f.x*5);ctx.lineTo(px+f.y*5,py-f.x*5);ctx.stroke();}}else{ctx.beginPath();for(let i=0;i<=40;i++){const d=C.beamRange*i/40,wave=Math.sin(i*.68+now()/95)*6,px=h.x+f.x*d-f.y*wave,py=h.y+f.y*d+f.x*wave;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}ctx.strokeStyle='rgba(255,210,255,.8)';ctx.lineWidth=3;ctx.shadowColor='#e66af0';ctx.shadowBlur=9;ctx.stroke();}ctx.restore();}
 for(const v of bridge().survivors()){
  const until=Number(s.resonance[String(v.id)])||0;if(until>now()&&!v.soul){ctx.save();ctx.beginPath();ctx.arc(v.x,v.y,25+Math.sin(now()/120)*3,0,Math.PI*2);ctx.strokeStyle='#ffe59a';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#fff0b5';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText('共鳴',v.x,v.y-34);ctx.restore();}
  if(Number(v._shJudgeBodyRevealUntil)>now()){ctx.save();ctx.beginPath();ctx.arc(v.x,v.y,36,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.shadowColor='#d9eaff';ctx.shadowBlur=16;ctx.stroke();ctx.restore();}
  if(Number(v._shJudgeAfterglowUntil)>now()){ctx.save();ctx.beginPath();ctx.arc(v.x,v.y,30+Math.sin(now()/90)*5,0,Math.PI*2);ctx.strokeStyle='rgba(255,238,170,.9)';ctx.lineWidth=4;ctx.shadowColor='#ffe9a3';ctx.shadowBlur=14;ctx.stroke();ctx.restore();}
 }
}
function hook(){
 let last=now();root.setInterval(()=>{const t=now(),dt=Math.min(.25,(t-last)/1000);last=t;update(dt);aiTick();render();},100);
 root.document.addEventListener('pointerdown',placeFromPointer,true);
}
root.__SH_JUDGE__=Object.freeze({config:C,state,startBeam,scale,stake,armStake,placeStakeAt,overload,setAim,update,aiTick,draw});
if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',hook,{once:true});else hook();
})(window);
