/* Soul Hunt hunter ownership and Idora clue shop. */
(function(root){
 'use strict';
 if(root.__SH_HUNTER_CHARACTERS_V1__)return;
 root.__SH_HUNTER_CHARACTERS_V1__=true;
 const PRICE=4508,ID='idora',MARIE='marie',NURSE='nurse',JUDGE='judge';
 const HUNTER_RUNTIME_DEFAULTS=JSON.parse(JSON.stringify(HN));
 const HUNTER_RUNTIME_POSITION_FIELDS=Object.freeze(['x','y','sx','sy','dirX','dirY','attackStartX','attackStartY']);
 const HUNTER_RUNTIME_DYNAMIC_DEFAULTS=Object.freeze({
  _flabNoTargetTimer:0,_shAftereffectActive:false,_shAftereffectMultiplier:1,_shAftereffectStartedAt:0,_shNurseBlinkDashing:false,
  marie:{soldiers:[],placeStock:2,placeCd:0,marchCd:0,rookCd:0,haste:0,nextId:1},
  judge:{gauge:100,mode:'idle',charge:0,beamTime:0,beamCd:0,scaleCd:0,stakeCd:0,overloadCd:0,stake:null,lastHits:{},resonance:{},aim:{x:1,y:0},overloadUntil:0,chairSeen:{}},
  nurse:{blinkCharges:2,blinkCd:0,blinkChainUntil:0,blinkChainCount:0,blinkCharge:0,blinkCharging:false,blinkSerial:0,blinkMaxApplied:false,ampules:3,ampuleCd:0,ampuleRecoveries:[],projectiles:[],adrenalineCd:0,adrenalineUntil:0,mistCd:0,mists:[],silenceCd:0,aiBlinkCharging:false,aiBlinkCharge:0,aiBlinkDx:1,aiBlinkDy:0,hitMarks:{},lastAim:{x:1,y:0},attackRecoveryApplied:false},
  _shDetentionStarted:false,_shDetentionUntil:0,_shHerdBehaviorImmuneUntil:0,_shHuntUntil:0,
  _shNostalgicMultiplier:1,_shNostalgicUntil:0,_shRevealedToSurvivorsUntil:0,
  _shTippingPointGateAt:0,_shTippingPointNextAt:0,
  carryTarget:null,carrying:false,curse:0,decodeTarget:null,dir:null,
  fourAreaRadius:97.5,fourMoveTargets:null,fourOffsets:[],
  hunterVaulting:null,ivySoulStoneFx:null,ivyTransferFx:null,palletBreaking:null,
  possessTarget:null,possessed:null,possessedTarget:null,range:180,shOffenseKnockback:null,aiAccountName:'',
  supplementaryImmunity:0,vaultLand:0,shFarmerSlowUntil:0
 });
 const HUNTER_RUNTIME_FIELDS=Object.freeze([...new Set([...Object.keys(HUNTER_RUNTIME_DEFAULTS),...Object.keys(HUNTER_RUNTIME_DYNAMIC_DEFAULTS),'aiAccountName','supplementaryTrait','type'])]);
 const HUNTER_RUNTIME_INITIAL_STATE=Object.fromEntries(Object.entries({...HUNTER_RUNTIME_DEFAULTS,...HUNTER_RUNTIME_DYNAMIC_DEFAULTS}).filter(([key])=>!HUNTER_RUNTIME_POSITION_FIELDS.includes(key)));
 function bindHunterRuntimeState(id){
  const runtime=root.SoulHuntCharacterRuntime;
  if(!runtime||!['flab','ivy','idora','marie','nurse','judge'].includes(id))return;
  const initialState={...HUNTER_RUNTIME_INITIAL_STATE,x:HN.x,y:HN.y,sx:HN.sx,sy:HN.sy,dirX:HN.dirX,dirY:HN.dirY,attackStartX:HN.attackStartX,attackStartY:HN.attackStartY};
  runtime.bindActorState('hunter',id,HN,HUNTER_RUNTIME_FIELDS,'hunter-main',initialState);
  if(id==='marie')HN.marie={soldiers:[],placeStock:2,placeCd:0,marchCd:0,rookCd:0,haste:0,nextId:1,rookSelecting:false};
  if(id==='judge')HN.judge={gauge:100,mode:'idle',charge:0,beamTime:0,beamCd:0,scaleCd:0,stakeCd:0,overloadCd:0,stake:null,stakeArmed:false,lastHits:Object.create(null),resonance:Object.create(null),aim:{x:1,y:0},overloadUntil:0,chairSeen:Object.create(null)};
  HN.type=id;
  if(id==='flab'&&typeof root.flabInitSoulOffsets==='function')root.flabInitSoulOffsets();
 }
 const runtime=root.SoulHuntCharacterRuntime;
 if(runtime){
  runtime.register('hunter','flab','update',({dt})=>{
   if(state==='play'&&playerRole==='survivor'&&hunterVisual==='flab')HN.flabAI=Math.max(0,(Number(HN.flabAI)||0)-Math.max(0,Number(dt)||0));
  });
  runtime.register('hunter','ivy','update',({dt})=>{
   if(state!=='play'||hunterVisual!=='ivy')return;
   const step=Math.max(0,Number(dt)||0);
   ivyUpdateCooldowns(step);ivyUpdateCarry(step);
   ['soulStoneFx','ivySoulStoneFx','ivyTransferFx'].forEach(key=>{const fx=HN[key];if(fx){fx.ttl-=step;if(fx.ttl<=0)HN[key]=null;}});
  });
  runtime.register('hunter','flab','aiDecision',({context})=>{
   const {a,target,near,skillUse}=context;
   const marked=Array.isArray(target.flabColors)?target.flabColors.length:0;
   if(!HN.fourActive&&a.skillCD<=0&&(near>110+skillUse*140||marked<3)){
    playerFlabAIMove(target);a.skillCD=10;context.handled=true;return;
   }
   if(HN.fourActive&&presence>=1&&near<260&&a.skillCD<=0){flabRotateSouls();a.skillCD=3;}
   if(HN.fourActive&&near<180&&marked<3)window.hunterAIState().mode='pressure';
   context.handled=true;
  });
  runtime.register('hunter','flab','aiCombat',({dt,context})=>{
   const {a,victim,predicted,nearBody,nearSoul,presence,phase}=context;
   if(phase==='beforeAttack'){
    if(!victim.soul&&nearBody<52&&(a.flabBackstepCD||0)<=0){
     const awayX=HN.x-victim.x,awayY=HN.y-victim.y,len=Math.hypot(awayX,awayY)||1;
     const back={x:HN.x+awayX/len*54,y:HN.y+awayY/len*54};
     const sideA={x:HN.x-awayY/len*48,y:HN.y+awayX/len*48},sideB={x:HN.x+awayY/len*48,y:HN.y-awayX/len*48};
     const options=[back,sideA,sideB].filter(p=>p.x>24&&p.x<M.w-24&&p.y>24&&p.y<M.h-24&&!circleBlocked(p.x,p.y));
     if(options.length){options.sort((p,q)=>Math.hypot(q.x-victim.x,q.y-victim.y)-Math.hypot(p.x-victim.x,p.y-victim.y));moveSolid(HN,options[0].x-HN.x,options[0].y-HN.y,105,dt);a.flabBackstepCD=1.0;a.mode='reposition';context.returnNow=true;return;}
    }
    if(!victim.soul){
     const inAnyRegion=!!flabColorAt(victim),anyoneInRegion=SURVIVORS().some(v=>!v.soul&&!!flabColorAt(v));
     if(!anyoneInRegion&&HN.fourActive){
      HN._flabNoTargetTimer=(HN._flabNoTargetTimer||0)+Math.max(0,dt);
      if(HN._flabNoTargetTimer>=1.15){HN.fourActive=false;HN.fourTimer=0;HN.fourMoveTargets=null;flabInitSoulOffsets();HN._flabNoTargetTimer=0;a.mode='reposition';}
     }else HN._flabNoTargetTimer=0;
     if(!inAnyRegion){context.skipAttack=true;return;}
    }
    return;
   }
   if(phase!=='afterAttack')return;
   const col=flabColorAt(victim),marks=Array.isArray(victim.flabColors)?victim.flabColors:[];
   if(!HN.fourActive&&HN.fourMoveCD<=0){
    if(nearBody>110||!marks.length||(col&&marks.indexOf(col)<0)){
     window.playerFlabAIMove(victim);a.skillCD=2.2;context.returnNow=true;return;
    }
   }
   if(HN.fourActive&&nearBody<250&&marks.length<3&&a.skillCD<=0){
    const base=HN.fourSouls.map(p=>({...p}));let best=null;
    for(let turn=1;turn<=4;turn++){
     const ang=turn*Math.PI/2,cx=base.reduce((v,p)=>v+p.x,0)/4,cy=base.reduce((v,p)=>v+p.y,0)/4;
     const candidate=base.map(p=>{const dx=p.x-cx,dy=p.y-cy;return{x:clamp(cx+dx*Math.cos(ang)-dy*Math.sin(ang),24,M.w-24),y:clamp(cy+dx*Math.sin(ang)+dy*Math.cos(ang),24,M.h-24)}});
     const previous=HN.fourSouls;HN.fourSouls=candidate;const color=flabColorAt(predicted);HN.fourSouls=previous;
     if(color&&!marks.includes(color)){best=candidate;break;}
    }
    if(best){HN.fourMoveTargets=best;HN.fourRotation=(HN.fourRotation+90)%360;a.skillCD=2.0;context.returnNow=true;return;}
   }
   if(marks.length>=2&&nearBody<180)a.mode='pressure';
  });
  runtime.register('hunter','ivy','aiCombat',({dt,context})=>{
   const {a,victim,predicted,nearBody,nearSoul,presence,phase}=context;
   if(phase!=='afterAttack')return;
   if(presence>=1&&HN.ivyStoneCD<=0&&nearBody<200&&ivySoulStone()){a.skillCD=1.2;context.returnNow=true;return;}
   if(!HN.soul&&HN.stones.length&&nearBody>230){
    const best=HN.stones.filter(st=>!st.carried&&(st.cd||0)<=0).sort((a,b)=>Math.hypot(a.x-predicted.x,a.y-predicted.y)-Math.hypot(b.x-predicted.x,b.y-predicted.y))[0];
    if(best&&Math.hypot(HN.x-best.x,HN.y-best.y)>180){
     const safe=findSafeHunterBodyPoint(best.x,best.y);
     if(safe){HN.x=safe.x;HN.y=safe.y;best.cd=window.SOUL_HUNT_BALANCE.hunter.ivyTransferCooldown;HN.ivyTransferFx={x:HN.x,y:HN.y,ttl:1};const brain=window.hunterAIState();brain.waypoint=null;brain.nav=null;brain.sideUntil=0;brain.stuck=0;brain.lastX=HN.x;brain.lastY=HN.y;brain.mode='chase-after-transfer';a.skillCD=2;context.returnNow=true;return;}
    }
   }
   if(!HN.soul&&nearBody>250&&HN.soulTimer<=0){HN.soul=true;HN.sx=HN.x;HN.sy=HN.y;HN.soulTimer=12;a.skillCD=1;context.returnNow=true;return;}
   if(HN.soul&&nearSoul<125&&!victim.possessedByIvy&&(victim.ivyPossessionCD||0)<=0){if(ivyPossess(victim)){a.skillCD=2;context.returnNow=true;return;}}
   if(presence>=2&&HN.soul&&HN.ivyCarryCD<=0&&!HN.ivyCarry.stone){if(ivyCarryStone()){a.skillCD=1.5;context.returnNow=true;return;}}
  });
  runtime.register('hunter','ivy','aiDecision',({context})=>{
   const {a,target,near,skillUse}=context;
   if(presence>=1&&HN.ivyStoneCD<=0&&skillUse>.12)ivySoulStone();
   if(presence>=2&&HN.trackingTarget!==(target.soul?'soul':'body'))HN.trackingTarget=target.soul?'soul':'body';
   if(HN.soul){
    if(presence>=2&&HN.ivyCarryCD<=0&&!HN.ivyCarry.stone)ivyCarryStone();
    if(target.soul&&HN.ivySoulDependCD<=0&&d({x:HN.sx,y:HN.sy},{x:target.sx,y:target.sy})<=window.SOUL_HUNT_BALANCE.hunter.ivySoulDependRange){if(ivySoulDepend(target)){context.handled=true;return;}}
    const targetPoint=target.soul?{x:target.sx,y:target.sy}:{x:target.x,y:target.y};
    if(!target.possessedByIvy&&(target.ivyPossessionCD||0)<=0&&d({x:HN.sx,y:HN.sy},targetPoint)<=window.SOUL_HUNT_BALANCE.hunter.ivyPossessRange){if(ivyPossess(target)){a.skillCD=3;context.handled=true;return;}}
   }else{
    if(near>300&&HN.stones.length&&a.skillCD<=0&&a.ivyTransferCD<=0&&ivyTransfer()){a.ivyTransferCD=window.SOUL_HUNT_BALANCE.hunter.ivyTransferCooldown;a.skillCD=window.SOUL_HUNT_BALANCE.hunter.ivyTransferCooldown;context.handled=true;return;}
    if(near>280&&HN.soulTimer<=0){HN.soul=true;HN.sx=HN.x;HN.sy=HN.y;HN.soulTimer=12;context.handled=true;return;}
   }
   context.handled=true;
  });
 }

 let client=null,account=null,ready=false,loading=false,shopHost=null;
 const $=id=>document.getElementById(id);
 const message=t=>{const el=$('sh-hunter-shop-message');if(el)el.textContent=t;};
 const owns=id=>id==='flab'||id==='ivy'||!!account?.owned?.includes(id);
 function render(){
  if(!shopHost)return;
  const clues=Number(account?.clues)||0;
  const card=(id,name,icon,desc,ownedNow)=>'<div class="sh-shop-card '+(ownedNow?'is-selected':'')+'"><div class="sh-shop-icon">'+icon+'</div><h3>'+name+'</h3><small>ハンター</small><p>'+desc+'</p><button type="button" id="sh-buy-'+id+'" '+(!ready||loading||(!ownedNow&&clues<PRICE)?'disabled':'')+'>'+(loading?'処理中…':ownedNow?'✓ 所持済み・装備する':'🧩 '+PRICE.toLocaleString()+'個で購入')+'</button><em>'+(ownedNow?'所持済み':'未購入')+'</em></div>';
  shopHost.innerHTML=card(ID,'原初の母 イドーラ','🌑','本体と信者を切り替え、創造の壁で戦場を変えるハンター。',owns(ID))+card(MARIE,'王妃 マリー・アントワネット','♛','くるみ割り人形を配置し、突撃と位置交換で戦場を制圧するハンター。',owns(MARIE))+card(NURSE,'ナース','✚','高速連続ブリンクと鎮静剤で追跡を続けるハンター。',owns(NURSE))+card(JUDGE,'審判者（ジャッジ）','⚖','共鳴と射程1,500の裁定ビームで制圧する高難度ハンター。',owns(JUDGE));
  [ID,MARIE,NURSE,JUDGE].forEach(id=>{const button=$('sh-buy-'+id);if(button)button.addEventListener('click',()=>owns(id)?equip(id):buy(id));});
 }
 async function refresh(){
  client=root.__SH_PLAYER_CLOUD__;
  if(!client){ready=false;message('クラウドアカウントを確認できません。通信状態を確認してください。');render();return;}
  loading=true;render();
  try{
   const {data,error}=await client.from('soul_hunt_player_accounts')
    .select('clue_fragments,owned_hunter_characters,equipped_hunter_character')
    .eq('user_id',root.__SH_PLAYER_ACCOUNT_ID__).single();
   if(error)throw error;
   account={clues:Number(data.clue_fragments)||0,owned:Array.isArray(data.owned_hunter_characters)?data.owned_hunter_characters:[],equipped:data.equipped_hunter_character||'flab'};
   ready=true;message('');
  }catch(error){
   ready=false;
   const msg=String(error?.message||error);
   message(msg.includes('owned_hunter_characters')||msg.includes('column')?
    'ハンター購入用データベース更新がまだ適用されていません。':
    'ハンター情報を取得できませんでした。購入状態は変更していません。');
   console.warn('Idora hunter account load failed:',msg);
  }finally{loading=false;render();}
 }
 async function buy(id){
  if(![ID,MARIE,NURSE,JUDGE].includes(id)||!ready||loading)return;
  if(owns(id))return equip(id);
  if(account.clues<PRICE){message('手掛かりが足りません。必要数：4,508');return;}
  loading=true;render();
  try{
   const {data,error}=await client.rpc('buy_soul_hunt_hunter_character',{p_character_id:id});
   if(error)throw error;
   account.clues=Number(data.clue_fragments)||0;
   account.owned=Array.isArray(data.owned_hunter_characters)?data.owned_hunter_characters:[];
   account.equipped=data.equipped_hunter_character||id;
   message((id===MARIE?'マリー・アントワネット':id===NURSE?'ナース':id===JUDGE?'審判者':'イドーラ')+'を購入しました。購入状態はサーバーに保存されました。');
  }catch(error){
   message(error?.message==='not enough clue fragments'?'手掛かりが足りません。':'購入を保存できませんでした。残高は変更していません。');
   console.warn('Idora purchase failed:',error?.message||error);
  }finally{loading=false;render();}
 }
 async function equip(id){
  if(!ready||loading||!owns(id))return;
  loading=true;render();
  try{
   const {data,error}=await client.rpc('equip_soul_hunt_hunter_character',{p_character_id:id});
   if(error)throw error;
   account.clues=Number(data.clue_fragments)||account.clues;
   account.owned=Array.isArray(data.owned_hunter_characters)?data.owned_hunter_characters:account.owned;
   account.equipped=data.equipped_hunter_character||id;
   message((id===MARIE?'マリー・アントワネット':id===NURSE?'ナース':'イドーラ')+'を使用可能なハンターに設定しました。');
  }catch(error){message('装備状態を保存できませんでした。');}
  finally{loading=false;render();}
 }
 function install(){
  const panel=$('sh-character-shop')?.querySelector('.sh-shop-panel');
  if(!panel)return false;
  if(!$('sh-hunter-shop-section')){
   const section=document.createElement('section');section.id='sh-hunter-shop-section';
   section.innerHTML='<h3 style="margin:18px 0 8px">ハンター</h3><div id="sh-hunter-shop-grid"></div><p id="sh-hunter-shop-message" role="status"></p>';
   panel.insertBefore(section,$('sh-shop-message'));
   shopHost=$('sh-hunter-shop-grid');
  }else shopHost=$('sh-hunter-shop-grid');
  render();return true;
 }
 const oldStart=root.startMatch;
 if(typeof oldStart==='function'){
  const guarded=function(h){
   if((h===ID||h===MARIE||h===NURSE||h===JUDGE) && playerRole==='hunter'){
    if(!ready && client){if(typeof root.say==='function')root.say('ハンターの所持情報を確認できません。ショップで同期状態を確認してください。');return false;}
    if(ready && !owns(h)){message((h===MARIE?'マリー・アントワネット':h===NURSE?'ナース':'イドーラ')+'は未購入です。ショップで手掛かり4,508個を使って解放してください。');return false;}
    if(!ready && !client && typeof root.say==='function')root.say('オフライン試遊：購入状態は保存されません。');
   }
   // Bind the selected hunter state before match initialization. Binding after
   // startMatch used to replace freshly initialized match values with stale defaults.
   try{bindHunterRuntimeState(h);}catch(error){console.error('Hunter runtime state binding failed; continuing match start:',h,error);}
   return oldStart.apply(this,arguments);
  };
  guarded.__shHunterOwnershipGuard=true;root.startMatch=guarded;
 }
 root.__SH_HUNTER_CHARACTERS__={
  refresh,owns,ready:()=>ready,
  getAccount:()=>account&&({...account,owned:account.owned.slice()}),
  install
 };
 document.addEventListener('DOMContentLoaded',()=>{install();if(root.__SH_PLAYER_CLOUD__)refresh();});
 root.addEventListener('sh-player-account-ready',()=>{install();if(root.__SH_PLAYER_CLOUD__)refresh();});
 root.addEventListener('sh-player-account-updated',()=>{if(root.__SH_PLAYER_CLOUD__)refresh();});
 const poll=setInterval(()=>{if(install())clearInterval(poll);},300);
})(window);
