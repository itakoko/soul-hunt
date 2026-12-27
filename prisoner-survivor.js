/* Soul Hunt Prisoner survivor: triangular transmission fields and split-body decoding. */
(function(root){
 'use strict';
 if(root.__SH_PRISONER_V1__)return;
 root.__SH_PRISONER_V1__=true;
 const ID='prisoner', COLORS={red:'#d84b55',blue:'#4d91e5',yellow:'#e7bd42'};
 const KEY='__shPrisonerState';
 const fieldState=root[KEY]||(root[KEY]={mode:null,machines:[],redMachines:[],blueMachines:[],owner:null,unlocked:false,total:0,dwell:new Map(),soulTarget:null});
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const isPrisoner=v=>!!v&&(v===S?((playerRole==='survivor'&&survivorVisual===ID)||v.role===ID):v.role===ID);
 const point=v=>v===HN&&HN.soul?{x:HN.sx,y:HN.sy}:v&&v.soul&&Number.isFinite(v.sx)?{x:v.sx,y:v.sy}:{x:v?.x||0,y:v?.y||0};
 const ciphers=()=>Array.isArray(cps)?cps:[];
 const active=()=>fieldState.mode==='yellow'||fieldState.redMachines.length===3||fieldState.blueMachines.length===3;
 const yellow=()=>fieldState.mode==='yellow';
 const machinesFor=mode=>mode==='red'?fieldState.redMachines:mode==='blue'?fieldState.blueMachines:[];
 const inField=(p,mode)=>!!p&&machinesFor(mode).length===3&&pointInTriangle(p,machinesFor(mode));
 const pointInTriangle=(p,pts)=>{
  if(!p||!Array.isArray(pts)||pts.length!==3)return false;
  const [a,b,c]=pts;
  const cross=(u,v,w)=>(v.x-u.x)*(w.y-u.y)-(v.y-u.y)*(w.x-u.x);
  const d1=cross(p,a,b),d2=cross(p,b,c),d3=cross(p,c,a);
  return !((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0));
 };
 const dwellFor=(v,mode)=>{const key=(v===HN?'hunter':String(v?.id??'actor'))+':'+mode,d=fieldState.dwell.get(key);return d&&d.inside?d.seconds:0;};
 const speedMultiplier=(v,p=point(v))=>{if(yellow())return 1;let mult=1;if(v!==HN&&inField(p,'red')){const sec=dwellFor(v,'red');mult=Math.max(mult,sec>=12?1.13:sec>=7?1.08:1.04);}if(v===HN&&inField(p,'blue')){const sec=dwellFor(v,'blue');mult=Math.min(mult,sec>=12?.82:sec>=7?.88:.92);}return mult;};
 const decodeMachine=(v)=>{const target=v&&(v.decodeTarget||v.ai?.decodeTarget);return target&&!target.done?target:null;};
 function updateDwell(dt){if(yellow()){fieldState.dwell.clear();return;}const actors=[...SURVIVORS(),HN];for(const mode of ['red','blue'])for(const actor of actors){const key=(actor===HN?'hunter':String(actor.id??'actor'))+':'+mode,inside=inField(point(actor),mode);const prev=fieldState.dwell.get(key)||{inside:false,seconds:0};fieldState.dwell.set(key,inside?{inside:true,seconds:prev.inside?prev.seconds+dt:0}:{inside:false,seconds:0});}}
 function addProgress(machine,amount,actor){
  if(!machine||machine.done||!(amount>0))return 0;
  const before=clamp(Number(machine.p)||0,0,100),next=Math.min(100,before+amount);
  machine.p=next;
  if(next>=100){machine.p=100;machine.done=true;}
  return next-before;
 }
 function transfer(actor,machine,delta){
  if(!delta||yellow())return;const actorPoint=actor?.soul&&decodeMachine(actor)===machine?{x:actor.x,y:actor.y}:point(actor);for(const mode of ['red','blue']){const linked=machinesFor(mode);if(!linked.includes(machine)||!inField(actorPoint,mode))continue;for(const target of linked){if(target!==machine&&!target.done)addProgress(target,delta*.15,actor);}}
 }
 function trackProgress(actor,machine,delta){
  if(!actor||!machine||!(delta>0))return;
  if(isPrisoner(actor)){
   actor.shPrisonerTotalDecode=Math.max(0,Number(actor.shPrisonerTotalDecode)||0)+delta;
   if(actor.shPrisonerTotalDecode>=150)actor.shPrisonerYellowUnlocked=true;
   if(actor===S){fieldState.total=actor.shPrisonerTotalDecode;fieldState.unlocked=!!actor.shPrisonerYellowUnlocked;}
  }
  transfer(actor,machine,delta);
 }
 function updateSoulDecode(dt,actor=S){
  if(!isPrisoner(actor)||!actor.soul||actor.down||actor.carried||actor.bindTimer>0)return;
  const p=point(actor),bodyTarget=decodeMachine(actor);
  let target=actor.shPrisonerSoulTarget;
  if(target&&(target.done||target===bodyTarget||Math.hypot(p.x-target.x,p.y-target.y)>92))target=null;
  if(!target){
   target=ciphers().filter(q=>!q.done&&q!==bodyTarget&&Math.hypot(p.x-q.x,p.y-q.y)<75)
    .sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0]||null;
   if(target)actor.shPrisonerSoulTarget=target;
  }else actor.shPrisonerSoulTarget=target;
  if(!target)return;
  const rate=.85*(yellow()?1.10:1);
  const delta=(100/(window.SOUL_HUNT_BALANCE?.survivor?.decodeBaseSeconds||53))*rate*dt;
  const before=clamp(Number(target.p)||0,0,100);
  const progressFn=root.__shDecodeProgress;
  const next=typeof progressFn==='function'
   ?progressFn(actor,target,delta,dt,actor===S&&playerRole==='survivor')
   :Math.min(100,before+delta);
  target.p=clamp(Number(next)||0,0,100);
  const gained=Math.max(0,target.p-before);
  if(gained&&typeof progressFn!=='function')trackProgress(actor,target,gained);
  if(target.p>=100&&!target.done){
   target.p=100;target.done=true;actor.shPrisonerSoulTarget=null;
   if(typeof grantWellEarned==='function')grantWellEarned(actor);
   if(actor===S&&playerRole==='survivor')say('魂で暗号機を完成！');
  }
 }
 function drawField(){
  const prisonerPresent=(playerRole==='survivor'&&survivorVisual===ID)||SURVIVORS().some(v=>v.role===ID);
  if(state!=='play'||!window.soulHuntCameraState||(!active()&&!prisonerPresent))return;
  const cs=window.soulHuntCameraState;
  x.save();
  try{
   x.translate(W/2,H/2);x.scale(cs.zoom,cs.zoom);x.translate(-(cs.cx+W/cs.zoom/2),-(cs.cy+H/cs.zoom/2));
   if(fieldState.mode==='yellow'){
    const nodes=ciphers(),center=nodes.reduce((p,q)=>({x:p.x+q.x/nodes.length,y:p.y+q.y/nodes.length}),{x:0,y:0});
    x.save();x.strokeStyle='rgba(245,199,75,.48)';x.lineWidth=4;x.shadowColor='#f3ca56';x.shadowBlur=12;
    nodes.forEach(q=>{x.beginPath();x.moveTo(q.x,q.y);x.lineTo(center.x,center.y);x.stroke();});
    x.restore();
    nodes.forEach(q=>{x.save();x.strokeStyle='#f6d56c';x.lineWidth=3;x.beginPath();x.arc(q.x,q.y,25,0,Math.PI*2);x.stroke();x.fillStyle='#ffe38a';x.font='bold 12px sans-serif';x.fillText('端子',q.x-13,q.y-31);x.restore();});
    SURVIVORS().filter(v=>v.soul&&!v.down).forEach(v=>{const p=point(v);x.save();x.translate(p.x+19,p.y-20);x.strokeStyle='#ffe18a';x.fillStyle='rgba(255,220,105,.2)';x.lineWidth=2;x.beginPath();x.arc(0,0,9,0,Math.PI*2);x.fill();x.stroke();x.beginPath();x.moveTo(-5,0);x.lineTo(5,0);x.moveTo(0,-5);x.lineTo(0,5);x.stroke();x.restore();});
   }else{for(const mode of ['red','blue']){const linked=machinesFor(mode);if(linked.length!==3)continue;const [a,b,c]=linked,color=COLORS[mode];x.save();x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.lineTo(c.x,c.y);x.closePath();x.fillStyle=mode==='red'?'rgba(216,75,85,.16)':'rgba(77,145,229,.16)';x.fill();x.strokeStyle=color;x.globalAlpha=.92;x.lineWidth=9;x.setLineDash([]);x.shadowColor=color;x.shadowBlur=13;x.stroke();x.shadowBlur=0;[a,b,c].forEach(q=>{x.globalAlpha=1;x.fillStyle=color;x.beginPath();x.arc(q.x,q.y,13,0,Math.PI*2);x.fill();x.strokeStyle='#fff';x.lineWidth=3;x.stroke();});x.restore();const affected=mode==='red'?SURVIVORS():[HN];affected.forEach(v=>{const pos=point(v);if(!inField(pos,mode))return;const seconds=dwellFor(v,mode),tier=seconds>=12?2:seconds>=7?1:0;x.save();x.globalAlpha=.35+tier*.18;x.strokeStyle=color;x.lineWidth=2+tier*2;x.beginPath();x.arc(pos.x,pos.y,30+tier*7,0,Math.PI*2);x.stroke();x.restore();});}}
   const actors=Array.from(new Set([S,...SURVIVORS()])).filter(v=>isPrisoner(v)&&!v.down&&!v.carried);
   actors.forEach(v=>{
    const bodyTarget=decodeMachine(v);
    if(bodyTarget){x.save();x.strokeStyle='rgba(208,151,82,.78)';x.lineWidth=2;x.setLineDash([5,6]);x.shadowColor='#c58b55';x.shadowBlur=5;x.beginPath();x.moveTo(bodyTarget.x,bodyTarget.y);x.lineTo(v.x,v.y);x.stroke();x.restore();}
    if(v.soul&&v.shPrisonerSoulTarget&&!v.shPrisonerSoulTarget.done){const p=point(v),target=v.shPrisonerSoulTarget;x.save();x.strokeStyle='rgba(233,187,105,.9)';x.lineWidth=2;x.setLineDash([3,5]);x.beginPath();x.moveTo(target.x,target.y);x.lineTo(p.x,p.y);x.stroke();x.restore();}
   });
  }finally{x.restore();}
 }
 function ensurePanel(){
  let panel=document.getElementById('sh-prisoner-panel');if(panel)return panel;
  panel=document.createElement('section');panel.id='sh-prisoner-panel';
  panel.style.cssText='display:none;position:fixed;left:50%;top:calc(72px + env(safe-area-inset-top));transform:translateX(-50%);z-index:1800;width:min(340px,92vw);max-height:min(70vh,520px);overflow:auto;box-sizing:border-box;padding:8px;border:1px solid #d8bd6d;border-radius:14px;background:#111b2bee;color:#fff;font:12px/1.45 sans-serif;box-shadow:0 12px 36px #0009;touch-action:pan-y';
  panel.innerHTML='<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b style="font-size:15px">囚人・伝送制御</b><span id="sh-prisoner-progress" style="margin-left:auto;color:#f5d778"></span><button type="button" id="sh-prisoner-close" style="min-height:32px;padding:4px 10px">閉じる</button></div><div id="sh-prisoner-modes" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:9px"><button data-mode="red" type="button">赤の伝送</button><button data-mode="blue" type="button">青の伝送</button><button data-mode="yellow" type="button">黄の伝送</button></div><p id="sh-prisoner-help" style="margin:4px 0 8px;color:#cbd5e1">接続する暗号機を3台選択してください。</p><div id="sh-prisoner-map-wrap" style="width:100%;overflow:hidden;border:1px solid #ffffff44;border-radius:10px;background:#17251f"><canvas id="sh-prisoner-map" width="960" height="600" style="display:block;width:100%;height:auto;max-height:34dvh;object-fit:contain;touch-action:manipulation"></canvas></div><div id="sh-prisoner-selection-count" style="text-align:center;color:#f5d778;margin-top:6px">選択 0 / 3</div><div id="sh-prisoner-actions" style="position:sticky;bottom:0;display:flex;gap:7px;margin:8px -8px -8px;padding:9px 8px calc(9px + env(safe-area-inset-bottom));background:#111b2bf5;border-top:1px solid #ffffff33"><button type="button" id="sh-prisoner-activate" style="flex:1;background:#725b27">伝送を展開</button><button type="button" id="sh-prisoner-off" style="flex:1">伝送解除</button></div><small id="sh-prisoner-status" style="display:block;margin-top:8px;color:#cbd5e1"></small>';
  const style=document.createElement('style');style.id='sh-prisoner-style';style.textContent='#sh-prisoner-panel button{position:static!important;z-index:auto!important;pointer-events:auto;border:1px solid #ffffff55;border-radius:8px;background:#26364c;color:#fff;padding:7px 5px;min-height:36px;font-weight:800}#sh-prisoner-panel button:disabled{opacity:.38}#sh-prisoner-panel button[aria-pressed=true]{outline:2px solid #ffe28b;background:#584a2d}@media (orientation:landscape) and (max-height:560px){#sh-prisoner-panel{top:max(3px,env(safe-area-inset-top))!important;max-height:min(70vh,520px)!important;padding:8px!important}#sh-prisoner-panel #sh-prisoner-map{max-height:34dvh!important;width:100%!important;max-width:none!important;margin:0}#sh-prisoner-panel #sh-prisoner-actions{bottom:0!important;margin-top:5px!important;padding-top:7px!important;padding-bottom:calc(7px + env(safe-area-inset-bottom))!important}#sh-prisoner-panel #sh-prisoner-selection-count{margin-top:3px!important}}';document.head.appendChild(style);document.body.appendChild(panel);
  panel.querySelector('#sh-prisoner-close').addEventListener('click',()=>panel.style.display='none');
  panel.querySelector('#sh-prisoner-map').addEventListener('click',event=>{
   const canvas=event.currentTarget,rect=canvas.getBoundingClientRect(),px=(event.clientX-rect.left)/rect.width*960,py=(event.clientY-rect.top)/rect.height*600;
   const wx=px/960*(M?.w||3200),wy=py/600*(M?.h||2000);
   if((fieldState.pendingMode||fieldState.mode)==='yellow')return;
   const candidates=ciphers().map((q,i)=>({q,i,d:Math.hypot(q.x-wx,q.y-wy)})).sort((a,b)=>a.d-b.d);
   if(!candidates.length||candidates[0].d>Math.max((M?.w||3200)/960*34,(M?.h||2000)/600*34))return;
   const selected=fieldState.pendingMachines||[],idx=selected.indexOf(candidates[0].i);
   if(idx>=0)selected.splice(idx,1);else if(selected.length<3)selected.push(candidates[0].i);else say('接続する暗号機は3台までです');
   fieldState.pendingMachines=selected;renderPanel();
  });
  panel.querySelectorAll('[data-mode]').forEach(btn=>btn.addEventListener('click',()=>{
   const mode=btn.dataset.mode;if(mode==='yellow'&&!S.shPrisonerYellowUnlocked){say('累計解読150%で黄の伝送が解放されます');return;}
   fieldState.pendingMode=mode;fieldState.pendingMachines=mode==='red'?fieldState.redMachines.map(q=>ciphers().indexOf(q)).filter(i=>i>=0):mode==='blue'?fieldState.blueMachines.map(q=>ciphers().indexOf(q)).filter(i=>i>=0):[];renderPanel();
  }));
  panel.querySelector('#sh-prisoner-activate').addEventListener('click',()=>{
   const mode=fieldState.pendingMode||fieldState.mode||'red';
   if(mode==='yellow'){
    if(!S.shPrisonerYellowUnlocked)return say('累計解読150%が必要です');
    fieldState.mode='yellow';fieldState.machines=ciphers().slice();fieldState.redMachines=[];fieldState.blueMachines=[];fieldState.owner='s1';
   }else{
    if((fieldState.pendingMachines||[]).length!==3)return say('暗号機を3台選択してください');
    const linked=fieldState.pendingMachines.map(i=>ciphers()[i]).filter(Boolean);if(linked.length!==3)return say('暗号機の接続を確認できません');
    // 赤と青は独立した接続配列で保持し、片方を展開してももう片方を消さない。
    fieldState.mode=null;fieldState[mode+'Machines']=linked;fieldState.machines=[];fieldState.owner='s1';
   }
   fieldState.pendingMode=mode;fieldState.pendingMachines=[];fieldState.dwell.clear();renderPanel();say(({red:'赤の伝送領域を展開！',blue:'青の伝送領域を展開！',yellow:'黄の伝送！全回路接続！'})[mode]);
  });
  panel.querySelector('#sh-prisoner-off').addEventListener('click',()=>{const mode=fieldState.pendingMode||'red';if(mode==='yellow'){fieldState.mode=null;fieldState.machines=[];fieldState.redMachines=[];fieldState.blueMachines=[];}else fieldState[mode+'Machines']=[];fieldState.owner=null;fieldState.dwell.clear();renderPanel();say((mode==='red'?'赤':mode==='blue'?'青':'黄')+'の伝送を解除しました');});
  return panel;
 }
 function drawSelectionMap(){
  const canvas=document.getElementById('sh-prisoner-map');if(!canvas)return;
  const ctx=canvas.getContext('2d'),mw=Number(M?.w)||3200,mh=Number(M?.h)||2000,sx=960/mw,sy=600/mh;
  ctx.clearRect(0,0,960,600);ctx.fillStyle='#34483a';ctx.fillRect(0,0,960,600);
  ctx.fillStyle='rgba(196,177,123,.12)';ctx.fillRect(0,0,960,600);
  ctx.strokeStyle='rgba(230,220,180,.12)';ctx.lineWidth=1;
  for(let gx=0;gx<=mw;gx+=200){ctx.beginPath();ctx.moveTo(gx*sx,0);ctx.lineTo(gx*sx,600);ctx.stroke();}
  for(let gy=0;gy<=mh;gy+=200){ctx.beginPath();ctx.moveTo(0,gy*sy);ctx.lineTo(960,gy*sy);ctx.stroke();}
  try{if(Array.isArray(walls)){ctx.fillStyle='#77746a';ctx.strokeStyle='#c1b8a2';ctx.lineWidth=1.5;walls.forEach(w=>{ctx.fillRect(w.x*sx,w.y*sy,w.w*sx,w.h*sy);ctx.strokeRect(w.x*sx,w.y*sy,w.w*sx,w.h*sy);});}}catch(_){}
  try{if(Array.isArray(boards)){ctx.fillStyle='#986b43';boards.forEach(b=>{ctx.fillRect(b.x*sx,b.y*sy,b.w*sx,b.h*sy);});}}catch(_){}
  const mode=fieldState.pendingMode||'red',color=COLORS[mode]||COLORS.red,selected=mode==='yellow'?ciphers().map((_,i)=>i):(fieldState.pendingMachines||[]);
  const pts=selected.map(i=>ciphers()[i]).filter(Boolean);for(const other of ['red','blue']){const linked=machinesFor(other);if(linked.length!==3||other===mode)continue;ctx.beginPath();ctx.moveTo(linked[0].x*sx,linked[0].y*sy);ctx.lineTo(linked[1].x*sx,linked[1].y*sy);ctx.lineTo(linked[2].x*sx,linked[2].y*sy);ctx.closePath();ctx.fillStyle=other==='red'?'rgba(216,75,85,.12)':'rgba(77,145,229,.12)';ctx.fill();ctx.strokeStyle=COLORS[other];ctx.lineWidth=5;ctx.setLineDash([10,6]);ctx.stroke();ctx.setLineDash([]);linked.forEach(q=>{ctx.fillStyle=COLORS[other];ctx.beginPath();ctx.arc(q.x*sx,q.y*sy,12,0,Math.PI*2);ctx.fill();});}
  if(pts.length===3){
   ctx.beginPath();ctx.moveTo(pts[0].x*sx,pts[0].y*sy);ctx.lineTo(pts[1].x*sx,pts[1].y*sy);ctx.lineTo(pts[2].x*sx,pts[2].y*sy);ctx.closePath();
   ctx.fillStyle=mode==='red'?'rgba(216,75,85,.22)':mode==='blue'?'rgba(77,145,229,.22)':'rgba(231,189,66,.20)';ctx.fill();
   ctx.strokeStyle=color;ctx.lineWidth=8;ctx.lineJoin='round';ctx.shadowColor=color;ctx.shadowBlur=12;ctx.stroke();ctx.shadowBlur=0;
  }else if(pts.length===2){
   ctx.beginPath();ctx.moveTo(pts[0].x*sx,pts[0].y*sy);ctx.lineTo(pts[1].x*sx,pts[1].y*sy);ctx.strokeStyle=color;ctx.lineWidth=7;ctx.shadowColor=color;ctx.shadowBlur=10;ctx.stroke();ctx.shadowBlur=0;
  }
  ciphers().forEach((q,i)=>{
   const px=q.x*sx,py=q.y*sy,isSelected=selected.includes(i);
   ctx.save();ctx.translate(px,py);
   ctx.fillStyle=q.done?'#58c986':'#4d9ccc';ctx.strokeStyle=isSelected?color:'#e7eee8';ctx.lineWidth=isSelected?7:2;
   ctx.fillRect(-10,-10,20,20);ctx.strokeRect(-13,-13,26,26);
   if(isSelected){ctx.beginPath();ctx.arc(0,0,20,0,Math.PI*2);ctx.stroke();}
   if(q.done){ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(-1,5);ctx.lineTo(7,-6);ctx.stroke();}
   ctx.restore();
  });
  ctx.fillStyle='#fff';ctx.font='bold 17px sans-serif';ctx.textAlign='left';ctx.shadowColor='#000';ctx.shadowBlur=4;ctx.fillText('マップ上の暗号機をタップして選択',14,25);ctx.shadowBlur=0;
  const count=document.getElementById('sh-prisoner-selection-count');if(count)count.textContent=mode==='yellow'?'黄の伝送：全暗号機を接続':('選択 '+pts.length+' / 3');
 }
 function renderPanel(){
  const panel=ensurePanel(),help=panel.querySelector('#sh-prisoner-help'),progress=panel.querySelector('#sh-prisoner-progress'),status=panel.querySelector('#sh-prisoner-status');
  const total=Number(S.shPrisonerTotalDecode)||0,unlocked=!!S.shPrisonerYellowUnlocked;
  progress.textContent='解読 '+Math.floor(total)+'%'+(unlocked?'・黄解放':'');
  panel.querySelectorAll('[data-mode]').forEach(btn=>{const mode=btn.dataset.mode;btn.setAttribute('aria-pressed',String((fieldState.pendingMode||fieldState.mode)===mode));btn.disabled=mode==='yellow'&&!unlocked;});
  const mode=fieldState.pendingMode||fieldState.mode||'red';
  help.textContent=mode==='yellow'?'黄の伝送：全暗号機を接続します。':'マップ上の暗号機をタップして3台選択してください。選んだ3台を結ぶ線の内側が伝送エリアになります。';
  panel.querySelector('#sh-prisoner-map-wrap').style.display='block';
  drawSelectionMap();
  status.textContent='接続状態　'+(fieldState.redMachines.length===3?'赤：接続済み':'赤：未接続')+' ／ '+(fieldState.blueMachines.length===3?'青：接続済み':'青：未接続')+' ／ '+(yellow()?'黄：接続済み':'黄：未接続');
  panel.querySelector('#sh-prisoner-activate').textContent=mode==='yellow'?'黄の伝送を発動':'選択した3台を接続';
  panel.querySelector('#sh-prisoner-activate').disabled=mode!=='yellow'&&(fieldState.pendingMachines||[]).length!==3;
 }
 function openPanel(){
  if(playerRole!=='survivor'||survivorVisual!==ID||state!=='play')return false;
  const panel=ensurePanel();fieldState.pendingMode='red';fieldState.pendingMachines=fieldState.redMachines.map(q=>ciphers().indexOf(q)).filter(i=>i>=0);
  renderPanel();panel.style.display='block';return true;
 }
 function ensureSoulDecodeButton(){
  let button=document.getElementById('sh-prisoner-soul-decode');
  if(button)return button;
  button=document.createElement('button');button.id='sh-prisoner-soul-decode';button.type='button';button.textContent='魂で解読';
  button.style.cssText='display:none;position:fixed;right:18px;bottom:185px;z-index:46;min-width:104px;height:50px;padding:0 12px;border:2px solid #e8c77a;border-radius:12px;background:#72552d;color:#fff;font-weight:900;box-shadow:0 3px 12px #0008;touch-action:manipulation';
  button.addEventListener('click',()=>{
   if(playerRole!=='survivor'||survivorVisual!==ID||!S.soul)return;
   const p=point(S),bodyTarget=decodeMachine(S);
   const target=ciphers().filter(q=>!q.done&&q!==bodyTarget&&Math.hypot(p.x-q.x,p.y-q.y)<75)
    .sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0];
   if(!target){say('魂の近くに解読できる暗号機がありません');return;}
   S.shPrisonerSoulTarget=target;
   say('魂が暗号機 '+(ciphers().indexOf(target)+1)+' の解読を開始');
  });
  document.body.appendChild(button);return button;
 }
 function tickPlayer(dt){
  if(playerRole!=='survivor'||survivorVisual!==ID||state!=='play')return;
  updateSoulDecode(dt,S);
  const rate=document.getElementById('sh-new-status');
  if(rate&&rate.style.display!=='none'){
   const mode=yellow()?'黄':[fieldState.redMachines.length===3?'赤':'',fieldState.blueMachines.length===3?'青':''].filter(Boolean).join('＋')||'未展開';
   rate.innerHTML='累計解読：'+Math.floor(Number(S.shPrisonerTotalDecode)||0)+'%<br>伝送：'+mode+'<br>魂の解読：85%'+(S.shPrisonerSoulTarget?'（稼働中）':'');
  }
  const button=document.getElementById('skill');if(button){button.textContent='伝送回路';button.disabled=false;}
  const soulDecodeButton=ensureSoulDecodeButton();soulDecodeButton.style.display=S.soul?'block':'none';
  const panel=document.getElementById('sh-prisoner-panel');if(panel&&panel.style.display!=='none'){const progress=panel.querySelector('#sh-prisoner-progress'),yellowButton=panel.querySelector('[data-mode="yellow"]');if(progress)progress.textContent='解読 '+Math.floor(Number(S.shPrisonerTotalDecode)||0)+'%'+(S.shPrisonerYellowUnlocked?'・黄解放':'');if(yellowButton)yellowButton.disabled=!S.shPrisonerYellowUnlocked;}
 }
 function aiPrepare(actor){
  if(!actor||actor.role!==ID)return;
  actor.shPrisonerTotalDecode=Number(actor.shPrisonerTotalDecode)||0;
  actor.shPrisonerYellowUnlocked=actor.shPrisonerTotalDecode>=150;
  if(fieldState.owner===String(actor.id)&&actor.shPrisonerYellowUnlocked&&fieldState.mode!=='yellow'&&fieldState.redMachines.length!==3&&fieldState.blueMachines.length!==3){fieldState.mode='yellow';fieldState.machines=ciphers().slice();fieldState.redMachines=[];fieldState.blueMachines=[];fieldState.dwell.clear();}
  if(!active()){
   const available=ciphers().filter(q=>!q.done).sort((a,b)=>Math.hypot(actor.x-a.x,actor.y-a.y)-Math.hypot(actor.x-b.x,actor.y-b.y));
   if(available.length>=3){if(actor.shPrisonerYellowUnlocked){fieldState.mode='yellow';fieldState.machines=ciphers().slice();}else{fieldState.mode=null;fieldState.redMachines=available.slice(0,3);}fieldState.owner=String(actor.id);fieldState.dwell.clear();}
  }
 }
 function aiPost(actor,dt){
  if(!actor||actor.role!==ID)return;
  // 本体側の解読はゲーム本体の共通AI解読処理に任せ、ここでは魂側だけを処理する。
  updateSoulDecode(dt,actor);
 }
 function init(){
  const runtime=root.SoulHuntCharacterRuntime;
  if(runtime){
   runtime.register('survivor',ID,'update',({dt})=>tickPlayer(Math.max(0,Number(dt)||0)));
   runtime.register('survivor',ID,'aiPrepare',({context})=>aiPrepare(context?.actor));
   runtime.register('survivor',ID,'aiPostUpdate',({dt,context})=>aiPost(context?.actor,Math.max(0,Number(dt)||0)));
   runtime.registerControl('survivor',ID,'newSkill',openPanel);
  }
  const oldMoveSolid=root.moveSolid;if(oldMoveSolid&&!oldMoveSolid.__shPrisonerSpeed){
   const wrapped=function(actor,dx,dy,speed,dt){return oldMoveSolid.call(this,actor,dx,dy,speed*speedMultiplier(actor),dt);};
   wrapped.__shPrisonerSpeed=true;root.moveSolid=wrapped;
  }
  const oldMoveSmart=root.moveSmart;if(oldMoveSmart&&!oldMoveSmart.__shPrisonerSpeed){
   const wrapped=function(actor,dx,dy,speed,dt){return oldMoveSmart.call(this,actor,dx,dy,speed*speedMultiplier(actor),dt);};
   wrapped.__shPrisonerSpeed=true;root.moveSmart=wrapped;
  }
  const oldVault=root.beginWindowVault;if(oldVault)root.beginWindowVault=function(actor){const ok=oldVault.apply(this,arguments);if(ok&&isPrisoner(actor)&&actor.vaulting&&!actor.vaulting._shPrisonerSlow){actor.vaulting.duration*=4/3;actor.vaulting._shPrisonerSlow=true;}return ok;};
  const oldPallet=root.beginSoulHuntPalletVault||root.beginPalletVault;
  if(oldPallet){const wrapped=function(actor){const ok=oldPallet.apply(this,arguments);if(ok&&isPrisoner(actor)&&actor.palletVaulting&&!actor.palletVaulting._shPrisonerSlow){actor.palletVaulting.duration*=4/3;actor.palletVaulting._shPrisonerSlow=true;}return ok;};if(root.beginSoulHuntPalletVault)root.beginSoulHuntPalletVault=wrapped;else root.beginPalletVault=wrapped;}
  const oldDecode=root.__shDecodeProgress;
  if(oldDecode&&!oldDecode.__shPrisonerTrack){
   const wrapped=function(actor,machine,amount,dt,isPlayer){
    const before=Math.max(0,Number(machine?.p)||0);
    if(isPlayer&&actor===S&&playerRole==='survivor'&&survivorVisual===ID&&actor.soul){const result=Math.min(100,before+Number(amount||0));const delta=Math.max(0,result-before);if(delta)trackProgress(actor,machine,delta);return result;}
    const result=oldDecode.call(this,actor,machine,amount,dt,isPlayer);
    const delta=Math.max(0,Math.min(100,Number(result)||0)-before);
    if(delta>0)trackProgress(actor,machine,delta);
    return result;
   };
   wrapped.__shPrisonerTrack=true;root.__shDecodeProgress=wrapped;
  }
  const oldStart=root.startMatch;
  if(oldStart&&!oldStart.__shPrisonerReset){const wrapped=function(){const result=oldStart.apply(this,arguments);if(state==='play'){fieldState.mode=null;fieldState.machines=[];fieldState.redMachines=[];fieldState.blueMachines=[];fieldState.owner=null;fieldState.total=0;fieldState.unlocked=false;fieldState.dwell.clear();fieldState.pendingMode='red';fieldState.pendingMachines=[];}return result;};wrapped.__shPrisonerReset=true;root.startMatch=wrapped;}
  const oldRate=root.playerDecodeRateMultiplier;
  if(oldRate&&!oldRate.__shPrisonerYellow){
   const wrapped=function(){if(playerRole==='survivor'&&survivorVisual===ID){if(yellow())return 1.10;return oldRate.apply(this,arguments)*(!S.soul?1:.90);}return oldRate.apply(this,arguments);};
   wrapped.__shPrisonerYellow=true;root.playerDecodeRateMultiplier=wrapped;
  }
  const oldAct=root.act;
  if(oldAct&&!oldAct.__shPrisonerAct){
   const wrapped=function(){
    if(playerRole==='survivor'&&survivorVisual===ID&&S.soul){
     const p=point(S),target=ciphers().filter(q=>!q.done&&q!==decodeMachine(S)&&Math.hypot(p.x-q.x,p.y-q.y)<75).sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0];
     if(target){S.shPrisonerSoulTarget=target;say('魂が暗号機 '+(ciphers().indexOf(target)+1)+' の解読を開始');return;}
    }
    return oldAct.apply(this,arguments);
   };
   wrapped.__shPrisonerAct=true;root.act=wrapped;
  }
  const oldGameDraw=root.draw;if(oldGameDraw&&!oldGameDraw.__shPrisonerOverlay){const wrapped=function(){const result=oldGameDraw.apply(this,arguments);drawField();return result;};wrapped.__shPrisonerOverlay=true;root.draw=wrapped;}
  const oldCharacterDraw=root.drawSurvivorCharacter;
  if(oldCharacterDraw&&!oldCharacterDraw.__shPrisonerArt){
   const drawPrisoner=function(v,px,py,scale=1){
    x.save();x.translate(px,py);x.scale(scale,scale);x.lineJoin='round';
    x.fillStyle='rgba(0,0,0,.3)';x.beginPath();x.ellipse(0,42,23,6,0,0,Math.PI*2);x.fill();
    x.fillStyle='#34343a';x.fillRect(-15,13,12,29);x.fillRect(4,13,12,29);
    x.fillStyle='#8a765f';x.beginPath();x.moveTo(-13,-15);x.lineTo(-22,12);x.lineTo(-17,39);x.lineTo(17,39);x.lineTo(22,12);x.lineTo(13,-15);x.closePath();x.fill();
    x.strokeStyle='#c69a62';x.lineWidth=2;x.beginPath();x.moveTo(-10,-9);x.lineTo(10,-9);x.moveTo(-8,-1);x.lineTo(8,-1);x.stroke();
    x.fillStyle='#d5b79a';x.beginPath();x.arc(0,-25,12,0,Math.PI*2);x.fill();
    x.fillStyle='#3b332e';x.beginPath();x.arc(0,-29,13,Math.PI,Math.PI*2);x.lineTo(12,-22);x.lineTo(-12,-22);x.fill();
    x.strokeStyle='#b87943';x.lineWidth=3;x.beginPath();x.moveTo(-18,-7);x.lineTo(-27,28);x.moveTo(17,-7);x.lineTo(27,28);x.stroke();
    x.strokeStyle='#d5a45f';x.lineWidth=2;x.beginPath();x.arc(-22,31,6,0,Math.PI*2);x.arc(22,31,6,0,Math.PI*2);x.stroke();
    x.strokeStyle='#d79c4c';x.lineWidth=2;x.beginPath();x.moveTo(16,-3);x.bezierCurveTo(35,-14,31,12,20,19);x.stroke();
    x.fillStyle='#b67a43';x.fillRect(17,13,8,7);x.restore();
   };
   const wrapped=function(v,px,py,scale){if(isPrisoner(v))return drawPrisoner(v,px,py,scale);return oldCharacterDraw.apply(this,arguments);};
   wrapped.__shPrisonerArt=true;root.drawSurvivorCharacter=wrapped;
  }
  const skill=document.getElementById('skill');
  if(skill&&playerRole==='survivor'&&survivorVisual===ID)skill.textContent='伝送回路';
  const panel=ensurePanel();panel.style.display='none';ensureSoulDecodeButton();
  setInterval(()=>{
   if(state==='play'&&(fieldState.redMachines.length===3||fieldState.blueMachines.length===3))updateDwell(.25);
   if(state!=='play'||playerRole!=='survivor'||survivorVisual!==ID){const p=document.getElementById('sh-prisoner-panel');if(p)p.style.display='none';return;}
   const button=document.getElementById('skill');if(button){button.textContent='伝送回路';button.disabled=false;}
   const soulDecodeButton=ensureSoulDecodeButton();soulDecodeButton.style.display=S.soul?'block':'none';
  },250);
 }
 root.__shPrisoner={state:fieldState,openPanel,pointInTriangle,inField,speedMultiplier,moveMultiplier:speedMultiplier,updateDwell,updateSoulDecode,trackProgress,addProgress};
 root.__shPrisonerMoveMultiplier=(actor,p)=>speedMultiplier(actor,p);
 root.__shPrisonerYellowActive=yellow;
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(window);
