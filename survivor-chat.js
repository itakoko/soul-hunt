/* SOUL HUNT survivor team chat + context-aware AI coordination v1 */
(function(){
'use strict';
if(window.__shSurvivorTeamChatV1)return;
window.__shSurvivorTeamChatV1=true;
const LIMIT=32,DISPLAY_MS=10000,ORDER_MS=12000;
const messages=[],latest=new Map();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now=()=>Date.now();
const isSurvivor=()=>typeof state!=='undefined'&&state==='play'&&typeof playerRole!=='undefined'&&playerRole==='survivor';
const roster=()=>document.getElementById('ui78-hunter-roster');
const actorId=v=>typeof survivorId==='function'?survivorId(v):(v?.id||'unknown');
const actorName=v=>typeof survivorName==='function'?survivorName(v):(v?.aiAccountName||'サバイバー');
const getAll=()=>typeof SURVIVORS==='function'?SURVIVORS():[];
const distance=(a,b)=>Math.hypot((Number(a?.x)||0)-(Number(b?.x)||0),(Number(a?.y)||0)-(Number(b?.y)||0));
function classify(raw){
 const t=String(raw||'').replace(/\s/g,'');
 if(/今はだめ|無理|待って|まだだめ|危険|やめて/.test(t))return 'decline';
 if(/隠れて|離れて|逃げて|ハンターから離/.test(t))return 'danger';
 if(/救助に行く|救助向かう/.test(t))return 'rescue_offer';
 if(/救助をお願い|救助して|救助頼む|救助に行って|助けに来て/.test(t))return 'rescue_request';
 if(/救助|椅子|拘束/.test(t))return 'rescue_offer';
 if(/解読する|暗号機を解読中/.test(t))return 'decode_offer';
 if(/解読して|ここを解読|暗号機お願い/.test(t))return 'decode_request';
 if(/暗号機|解読/.test(t))return 'decode_offer';
 if(/治療して|治療お願い|回復して|治して/.test(t))return 'heal_request';
 if(/治療するよ|治療する|回復するよ|治すよ/.test(t))return 'heal_offer';
 if(/粘着して|妨害して|援護して/.test(t))return 'harass_request';
 if(/粘着|妨害|援護|サポート/.test(t))return 'harass_offer';
 if(/ハンター.*近|ハンター.*いる|危ない|見つかった|追われ/.test(t))return 'danger';
 if(/ゲートへ向かって|ゲートを開けて|脱出ゲート/.test(t))return 'gate_request';
 if(/ありがとう|助かった|ナイス/.test(t))return 'thanks';
 return 'general';
}
function record(actor,text,kind='general'){
 if(!isSurvivor())return null;
 const id=actorId(actor),entry={id,name:actorName(actor),text:String(text).slice(0,48),kind,at:now()};
 messages.push(entry);while(messages.length>LIMIT)messages.shift();
 latest.set(id,entry);renderBubbles();return entry;
}
function renderBubbles(){
 const root=roster();if(!root)return;
 if(!isSurvivor()){root.querySelectorAll('.sh-chat-bubble').forEach(n=>n.remove());return;}
 const actors=[];if(typeof S!=='undefined'&&S)actors.push(S);getAll().forEach(v=>{if(v&&v!==S&&!actors.includes(v))actors.push(v);});
 Array.from(root.children).forEach((card,i)=>{
  const actor=actors[i];if(!actor)return;
  const head=card.querySelector('.ui78-head');if(!head)return;
  const name=head.querySelector('.sh-chat-name')||head.querySelector('span:first-child');if(!name)return;
  name.classList.add('sh-chat-name');
  let bubble=head.querySelector('.sh-chat-bubble');
  const entry=latest.get(actorId(actor));
  if(!entry||now()-entry.at>DISPLAY_MS){if(bubble)bubble.remove();return;}
  if(!bubble){bubble=document.createElement('span');bubble.className='sh-chat-bubble';head.insertBefore(bubble,name);}
  if(bubble.textContent!==entry.text)bubble.textContent=entry.text;if(bubble.title!==entry.name+'：'+entry.text)bubble.title=entry.name+'：'+entry.text;
 });
}
function reply(actor,text,kind){record(actor,text,kind);}
function safeForAction(actor,range=310){
 return !!actor&&actor.alive!==false&&!actor.down&&!actor.carried&&!(typeof HN!=='undefined'&&(HN.attack>0||HN.stun>0))&&(distance(actor,typeof HN!=='undefined'?HN:null)>range||Number(HN?.attackRecovery)>0);
}
function safeForHealing(actor){return !!actor&&actor.alive!==false&&!actor.down&&!actor.carried&&distance(actor,HN)>360&&HN.attack<=0&&HN.stun<=0;}
function safeForHarass(actor){return !!actor&&actor.alive!==false&&!actor.down&&!actor.carried&&distance(actor,HN)>350&&HN.attack<=0&&HN.stun<=0;}
function clearOrder(actor){if(actor?.ai)actor.ai._shChatOrder=null;}
function orderFor(actor,type){if(!actor?.ai)return;actor.ai._shChatOrder={type,until:now()+ORDER_MS,from:'player'};}
function eligibleHealTarget(target){
 if(!target||target===S||target.alive===false||target.escaped||target.carried||target.selfHealing||target.beingHealed)return false;
 let chair=null;try{chair=window.soulHuntTeamState?.getChairProgress?.(target);}catch(e){}
 return chair===null&&((!!target.down&&Number(target.hp)<=0)||(Number(target.hp)===1&&!target.down));
}
function deliver(text){
 if(!isSurvivor())return false;
 const intent=classify(text),player=S,allies=getAll().filter(v=>v&&v!==player&&v.ai&&v.alive!==false&&!v.escaped);
 record(player,text,intent);
 if(intent==='decline'){player._shChatRescueIntentUntil=0;allies.forEach(clearOrder);return true;}
 if(intent==='danger'){player._shChatRescueIntentUntil=0;allies.forEach(a=>{a.ai._shChatThreatUntil=now()+5000;a.ai._hitFleeTimer=Math.max(Number(a.ai._hitFleeTimer)||0,2.5);});return true;}
 if(intent==='decode_offer'){allies.slice(0,1).forEach(a=>reply(a,'了解、別の暗号機を探すよ','reply'));return true;}
 if(intent==='gate_request'){if(typeof ciphersReady==='function'&&ciphersReady()){allies.forEach(a=>{orderFor(a,'gate');a.ai.mode='gate';});}else allies.slice(0,1).forEach(a=>reply(a,'まだ暗号機が必要だよ','reply'));return true;}
 if(intent==='decode_request'){allies.forEach(a=>{orderFor(a,'decode');a.ai.mode='decode';a.ai.decodeTarget=null;});return true;}
 if(intent==='rescue_offer'){player._shChatRescueIntentUntil=now()+ORDER_MS;allies.forEach(a=>{if(a.ai?._shChatOrder?.type==='rescue')clearOrder(a);});allies.slice(0,1).forEach(a=>reply(a,'了解、救助は任せるよ','reply'));return true;}
 if(intent==='rescue_request'){
  player._shChatRescueIntentUntil=0;
  const safe=allies.filter(a=>safeForAction(a,330));
  if(!safe.length){const nearest=allies.slice().sort((a,b)=>distance(a,player)-distance(b,player))[0];reply(nearest||player,'今はだめだ','decline');return true;}
  const api=window.soulHuntTeamState,eligible=api?.getRescueTarget?safe.filter(a=>!!api.getRescueTarget(a)):safe;
  if(!eligible.length){reply(safe[0],'救助対象を確認できないよ','reply');return true;}
  eligible.sort((a,b)=>distance(a,player)-distance(b,player));orderFor(eligible[0],'rescue');return true;
 }
 if(intent==='heal_request'){
  if(!eligibleHealTarget(player)){reply(player,'治療が必要な状態ではありません','reply');return true;}
  const candidates=allies.filter(safeForHealing).sort((a,b)=>distance(a,player)-distance(b,player));
  if(!candidates.length){const nearest=allies.slice().sort((a,b)=>distance(a,player)-distance(b,player))[0];reply(nearest||player,'今はだめだ','decline');return true;}
  orderFor(candidates[0],'heal_request');return true;
 }
 if(intent==='heal_offer'){
  const injured=allies.filter(a=>(a.down||Number(a.hp)===1)&&!a.beingHealed).sort((a,b)=>distance(a,player)-distance(b,player));
  if(!injured.length){reply(player,'治療が必要な味方はいないよ','reply');return true;}
  const target=injured[0];
  if(target.down){reply(target,'ありがとう、ここにいるよ','reply');return true;}
  if(!safeForHealing(target)){reply(target,'今はだめだ','decline');return true;}
  orderFor(target,'heal_wait');reply(target,'ありがとう、近くで待つね','reply');return true;
 }
 if(intent==='harass_offer'){allies.slice(0,1).forEach(a=>reply(a,'了解、周囲を警戒するよ','reply'));return true;}
 if(intent==='harass_request'){
  const candidates=allies.filter(safeForHarass).sort((a,b)=>distance(a,HN)-distance(b,HN));
  if(!candidates.length){reply(player,'今はだめだ','decline');return true;}
  orderFor(candidates[0],'harass');return true;
 }
 if(intent==='thanks'){allies.slice(0,1).forEach(a=>reply(a,'どういたしまして','reply'));return true;}
 return true;
}
const style=document.createElement('style');
style.textContent='#sh-team-chat-toggle{position:fixed!important;left:max(10px,env(safe-area-inset-left))!important;top:max(64px,calc(env(safe-area-inset-top) + 56px))!important;z-index:165!important;padding:8px 11px!important;border:1px solid #ffffff55!important;border-radius:10px!important;background:#14243aee!important;color:#fff!important;font-size:12px!important;font-weight:900!important;box-shadow:0 3px 12px #0008!important}'+
'#sh-team-chat-panel{position:fixed;z-index:166;left:max(10px,env(safe-area-inset-left));top:max(112px,calc(env(safe-area-inset-top) + 104px));width:min(300px,82vw);max-height:58vh;overflow:auto;box-sizing:border-box;padding:10px;border:1px solid #ffffff44;border-radius:13px;background:#101a2af5;color:#fff;box-shadow:0 8px 28px #000b;font:12px system-ui,sans-serif;display:none;touch-action:pan-y}'+
'#sh-team-chat-panel h3{margin:0 0 8px;font-size:13px}#sh-team-chat-panel .sh-chat-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}'+
'#sh-team-chat-panel button{min-height:38px;padding:7px 6px;border:1px solid #ffffff35;border-radius:8px;background:#263b56;color:#fff;font-weight:800;font-size:11px}'+
'#sh-team-chat-panel button:active{background:#41658d}#sh-team-chat-panel .sh-chat-close{width:100%;margin-top:8px;background:#394354}'+
'#sh-team-chat-panel .sh-chat-custom{display:flex;gap:5px;margin-top:7px}#sh-team-chat-panel .sh-chat-custom input{min-width:0;flex:1;padding:8px;border:1px solid #ffffff44;border-radius:8px;background:#0b1320;color:#fff;font-size:12px}#sh-team-chat-panel .sh-chat-custom button{min-width:54px}'+
'#sh-team-chat-panel .sh-chat-note{margin:7px 0 0;color:#bdc9d9;font-size:10px;line-height:1.35}'+
'#ui78-hunter-roster .ui78-head{align-items:center;flex-wrap:wrap}#ui78-hunter-roster .sh-chat-bubble{display:inline-block;order:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-right:4px;padding:2px 5px;border-radius:6px;background:#f2d58c;color:#18202b;font-size:9px;font-weight:900;line-height:1.35;vertical-align:middle}'+
'#ui78-hunter-roster .sh-chat-name{order:1;flex:1}#ui78-hunter-roster .ui78-head>span:last-child{order:2}'+
'body.ui-smartphone #sh-team-chat-toggle{top:max(58px,calc(env(safe-area-inset-top) + 50px))!important;padding:6px 8px!important;font-size:10px!important}'+
'body.ui-smartphone #sh-team-chat-panel{top:max(100px,calc(env(safe-area-inset-top) + 92px));width:min(270px,86vw);max-height:52vh}'+
'body.hunter-player #sh-team-chat-toggle,body.hunter-player #sh-team-chat-panel{display:none!important}';
document.head.appendChild(style);
const toggle=document.createElement('button');toggle.id='sh-team-chat-toggle';toggle.type='button';toggle.textContent='💬 チャット';toggle.style.display='none';document.body.appendChild(toggle);
const panel=document.createElement('section');panel.id='sh-team-chat-panel';panel.setAttribute('aria-label','サバイバーチャット');
panel.innerHTML='<h3>チームチャット</h3><div class="sh-chat-grid"></div><div class="sh-chat-custom"><input id="sh-chat-input" type="text" maxlength="48" placeholder="メッセージを入力"><button type="button" id="sh-chat-send">送信</button></div><p class="sh-chat-note">発言は味方サバイバーにだけ表示されます。ハンター視点には表示されません。</p><button type="button" class="sh-chat-close">閉じる</button>';
document.body.appendChild(panel);
const phrases=['救助に行く','救助をお願い','解読する','ここを解読して','今はだめだ','ハンターが近い','隠れて','粘着する','粘着して','治療して','治療するよ','ゲートへ向かって','ありがとう'];
const grid=panel.querySelector('.sh-chat-grid');
phrases.forEach(text=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',()=>{deliver(text);panel.style.display='none';});grid.appendChild(b);});
toggle.addEventListener('click',()=>{if(!isSurvivor())return;panel.style.display=panel.style.display==='block'?'none':'block';});
panel.querySelector('#sh-chat-send').addEventListener('click',()=>{const value=panel.querySelector('#sh-chat-input').value.trim();if(value){deliver(value);panel.querySelector('#sh-chat-input').value='';panel.style.display='none';}});
panel.querySelector('#sh-chat-input').addEventListener('keydown',e=>{if(e.key==='Enter')panel.querySelector('#sh-chat-send').click();});
panel.querySelector('.sh-chat-close').addEventListener('click',()=>{panel.style.display='none';});
function updateVisibility(){startObserver();const visible=isSurvivor();toggle.style.display=visible?'block':'none';if(!visible)panel.style.display='none';renderBubbles();}
const observer=new MutationObserver(()=>renderBubbles());
const startObserver=()=>{const r=roster();if(r&&!observer.__shObserved){observer.observe(r,{childList:true,subtree:true});observer.__shObserved=true;}};
startObserver();
setInterval(updateVisibility,300);
function installTeamAPI(){
 const api=window.soulHuntTeamState;if(!api||api.__shChatWrapped)return;
 const originalHeal=api.getHealTarget?.bind(api);
 if(originalHeal)api.getHealTarget=function(actor){
  const order=actor?.ai?._shChatOrder;
  if(order?.type==='heal_request'&&order.until>now()){
   if(!safeForHealing(actor)){reply(actor,'今はだめだ','decline');clearOrder(actor);return null;}
   if(eligibleHealTarget(S))return{x:S.x,y:S.y,target:S};
   reply(actor,'治療は必要なさそうだよ','reply');clearOrder(actor);
  }
  return originalHeal?originalHeal(actor):null;
 };
 const originalRescue=api.getRescueTarget?.bind(api);
 if(originalRescue)api.getRescueTarget=function(actor){
  if(isSurvivor()&&Number(S?._shChatRescueIntentUntil)>now())return null;
  const result=originalRescue(actor),order=actor?.ai?._shChatOrder;
  if(order?.type==='rescue'&&order.until>now()){
   if(!safeForAction(actor,330)){reply(actor,'今はだめだ','decline');clearOrder(actor);return null;}
   if(result){reply(actor,'救助に向かうよ','reply');clearOrder(actor);return result;}
   const waiting=getAll().some(v=>v!==actor&&v.down);
   if(!waiting){reply(actor,'救助対象が見つからないよ','reply');clearOrder(actor);}
  }
  return result;
 };
 api.__shChatWrapped=true;
}
function installAIHooks(){
 if(typeof window.__shWrapSurvivorAIUpdater!=='function'||!window.__shWrapSurvivorAIUpdater.__shChatFactory){
  const cache=new WeakMap();
  const factory=function(original){
   if(typeof original!=='function')return original;
   const cached=cache.get(original);if(cached)return cached;
   const wrapped=function(dt,actor){
    if(isSurvivor()&&actor&&actor!==S&&actor.ai?._shChatOrder){
     const order=actor.ai._shChatOrder;
     if(order.until<=now())clearOrder(actor);
     else if(order.type==='decode'){actor.ai.mode='decode';actor.ai.decodeTarget=null;reply(actor,'了解、解読するよ','reply');clearOrder(actor);}
     else if((order.type==='heal_request'||order.type==='heal_wait'||order.type==='rescue'||order.type==='harass')&&!(order.type==='rescue'?safeForAction(actor,330):order.type==='harass'?safeForHarass(actor):safeForHealing(actor))){
      reply(actor,'今はだめだ','decline');clearOrder(actor);
     }
    }
    const before=actor?.ai?.mode,result=original.apply(this,arguments);
    if(isSurvivor()&&actor&&actor!==S&&actor.alive!==false){
     const a=actor.ai||{},order=a._shChatOrder;
     if(order?.type==='harass'&&order.until>now()&&a.mode!=='flee'&&distance(actor,HN)<=360){reply(actor,'援護位置についたよ','reply');clearOrder(actor);}
     const mode=a.mode;
     if(mode&&mode!==before){
      const last=Number(a._shChatLastAt)||0;
      if(now()-last>6500){
       const line=mode==='rescue'?'救助に向かうよ':mode==='heal'?'治療するよ':mode==='decode'?'ここを解読するよ':mode==='flee'?'ハンターが近い、離れる！':mode==='gate'?'ゲートへ向かうよ':'';
       if(line){reply(actor,line,'status');a._shChatLastAt=now();}
      }
     }
     if(order?.type==='heal_request'&&order.until>now()&&a.mode==='heal'&&actor.healingTarget===S){reply(actor,'治療するよ','reply');clearOrder(actor);}
    }
    return result;
   };
   wrapped.__shChatWrapped=true;cache.set(original,wrapped);return wrapped;
  };
  factory.__shChatFactory=true;window.__shWrapSurvivorAIUpdater=factory;
 }
 const move=window.aiMoveSmart;
 if(typeof move==='function'&&!move.__shChatWrapped){
  const wrappedMove=function(actor,target,speed,dt,ai){
   const args=Array.from(arguments),order=ai?._shChatOrder;
   if(isSurvivor()&&actor&&actor!==S&&order?.type==='heal_wait'&&order.until>now()&&safeForHealing(actor)){
    if(distance(actor,S)>110)target={x:S.x,y:S.y};
    else{target={x:actor.x,y:actor.y};if(!order.reached){order.reached=true;reply(actor,'ここで待つね','reply');}}
   }else if(isSurvivor()&&actor&&actor!==S&&order?.type==='harass'&&order.until>now()&&safeForHarass(actor)){
    const dx=actor.x-HN.x,dy=actor.y-HN.y,len=Math.hypot(dx,dy)||1;
    target={x:HN.x+dx/len*360,y:HN.y+dy/len*360};
   }
   args[1]=target;return move.apply(this,args);
  };
  wrappedMove.__shChatWrapped=true;window.aiMoveSmart=wrappedMove;
 }
}
function installStartGuard(){const start=window.startMatch;if(typeof start==='function'&&!start.__shChatResetWrapped){const wrapped=function(){if(typeof S!=='undefined'&&S)S._shChatRescueIntentUntil=0;return start.apply(this,arguments);};wrapped.__shChatResetWrapped=true;window.startMatch=wrapped;}}
function tick(){if(!isSurvivor())return;installTeamAPI();installAIHooks();}
window.SoulHuntTeamChat={send(text){return deliver(text);},classify,getMessages(){return messages.slice();},getLatest(actor){return latest.get(actorId(actor))||null;}};
installStartGuard();installAIHooks();setInterval(tick,250);tick();
})();