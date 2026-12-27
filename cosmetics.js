/* SOUL HUNT cosmetics, shards and activity rewards */
(function(){
 'use strict';
 if(window.__SH_COSMETICS_V1__)return;
 window.__SH_COSMETICS_V1__=true;
 const CHARACTERS=[
  ['itako','イタコ'],['gambler','ギャンブラー'],['doctor','医師'],['mercenary','傭兵'],
  ['traveler','旅人'],['helper','灯守'],['magician','マジシャン'],['collector','集め人'],
  ['offense','オフェンス'],['farmer','農家'],['dopagagi','ドパガギ'],['knight','騎士'],
  ['flab','フラバルー'],['ivy','アイヴィ'],['marie','マリー'],['idora','イドーラ'],['nurse','ナース']
 ];
 const SLOTS=[['outfit','衣装'],['accessory','携帯品'],['pet','ペット'],['carryItem','持ち物']];
 let cloud=null,account=null,selectedCharacter='itako',selectedSlot='outfit',loading=false,matchToken='',rewardSequence=0;
 let chaseElapsed=0,rescueWasActive=false,occupiedBefore=0,lastState='';
 const $=id=>document.getElementById(id);
 function ownedCharacters(){return new Set([...(account?.owned_survivor_characters||[]),...(account?.owned_hunter_characters||[])]);}
 function isOwnedCharacter(id){return window.__SH_TEST_SERVER__===true||ownedCharacters().has(id);}
 function ownedItem(id){return Array.isArray(account?.owned_cosmetics)&&account.owned_cosmetics.includes(id);}
 function equippedFor(id){return account?.equipped_cosmetics?.[id]||{};}
 function catalog(){return Array.isArray(account?.catalog)?account.catalog:[];}
 function itemById(id){return catalog().find(x=>x.id===id)||null;}
 function characterName(id){return CHARACTERS.find(([key])=>key===id)?.[1]||'このキャラクター';}
 function compatibleWithSelectedCharacter(item){return item.slot==='outfit'?item.character_id===selectedCharacter:(item.character_id===null||item.character_id===selectedCharacter);}
 function updateDaily(){const c=$('sh-cosmetics-daily');if(!c||!account)return;const clues=Number(account.daily_clue_earned)||0,shards=Number(account.daily_shards_earned)||0;c.textContent='本日の獲得：🧩 手掛かり '+clues.toLocaleString()+' / '+(Number(account.daily_clue_limit)||1200).toLocaleString()+'　◆ 欠片 '+shards.toLocaleString()+' / '+(Number(account.daily_shards_limit)||300).toLocaleString();}
 function message(t){const e=$('sh-cosmetics-message');if(e)e.textContent=t;}
 async function refresh(){if(!cloud&&window.SoulHuntAICloud?.ensureAnonymousSession)await window.SoulHuntAICloud.ensureAnonymousSession();if(!cloud)cloud=window.__SH_PLAYER_CLOUD__||null;if(!cloud)throw new Error('player session unavailable');const {data,error}=await cloud.rpc('get_soul_hunt_cosmetics_state');if(error)throw error;if(!data||!Array.isArray(data.catalog))throw new Error('cosmetics state response invalid');account=data;window.__SHCosmeticState=account;window.__SHCosmeticCatalog=catalog();window.__SHEquippedCosmetics=account.equipped_cosmetics||{};updateDaily();render();return true;}
 function makeMenu(){
  const home=$('sh-home-menu'),grid=home?.querySelector('.sh-menu-grid');if(!grid||$('sh-menu-cosmetics'))return;
  const button=document.createElement('button');button.type='button';button.id='sh-menu-cosmetics';button.className='sh-menu-card';button.innerHTML='<strong>👗 衣装</strong><span>キャラクターの衣装・携帯品・ペットを変更</span><em>利用可能</em>';
  const shop=$('sh-menu-shop');if(shop?.nextSibling)grid.insertBefore(button,shop.nextSibling);else grid.appendChild(button);
  button.addEventListener('click',async()=>{const overlay=$('sh-cosmetics-overlay');if(!overlay)return;overlay.style.display='flex';home.style.display='none';try{await refresh();}catch(e){console.warn('[SOUL HUNT] cosmetics load failed:',e);message(String(e?.message||'').includes('Anonymous sign-ins are disabled')?'匿名ログインが無効です。管理者による設定が必要です。':'所持品を読み込めませんでした。通信状態を確認してください。');}});
  const daily=document.createElement('div');daily.id='sh-cosmetics-daily';daily.textContent='本日の獲得量を確認中…';
  const host=$('sh-clue-area')||home.querySelector('.sh-home-foot');if(host?.parentNode)host.parentNode.insertBefore(daily,host.nextSibling);else home.querySelector('.sh-home-panel')?.appendChild(daily);
 }
 function makeOverlay(){
  if($('sh-cosmetics-overlay'))return;
  const overlay=document.createElement('section');overlay.id='sh-cosmetics-overlay';
  overlay.innerHTML='<div class="sh-cosmetics-panel"><header><div><h2>👗 衣装・携帯品</h2><p>衣装はキャラクターごとに専用です。初期状態では各キャラクターの初期衣装だけを所持しています。</p></div><div id="sh-cosmetics-wallet"></div></header><div class="sh-cosmetics-controls"><label>キャラクター<select id="sh-cosmetics-character"></select></label><div id="sh-cosmetics-tabs"></div></div><nav id="sh-cosmetics-character-buttons" aria-label="衣装を見るキャラクター"></nav><div id="sh-cosmetics-items"></div><p id="sh-cosmetics-message" role="status"></p><button type="button" id="sh-cosmetics-back">← ホーム画面へ戻る</button></div>';
  document.body.appendChild(overlay);
  const css=document.createElement('link');css.rel='stylesheet';css.href='cosmetics.css?v=20261227-wardrobe-character-picker-3';document.head.appendChild(css);
  const select=$('sh-cosmetics-character');
  CHARACTERS.forEach(([id,name])=>{const o=document.createElement('option');o.value=id;o.textContent=name;select.appendChild(o);});
  select.value=selectedCharacter;select.addEventListener('change',()=>{selectedCharacter=select.value;render();});
  const characterButtons=$('sh-cosmetics-character-buttons');
  CHARACTERS.forEach(([id,name])=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.dataset.character=id;b.setAttribute('aria-pressed',String(id===selectedCharacter));b.addEventListener('click',()=>{selectedCharacter=id;select.value=id;render();});characterButtons.appendChild(b);});
  const tabs=$('sh-cosmetics-tabs');
  SLOTS.forEach(([id,name])=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.dataset.slot=id;b.setAttribute('aria-pressed',String(id===selectedSlot));b.addEventListener('click',()=>{selectedSlot=id;render();});tabs.appendChild(b);});
  $('sh-cosmetics-back').addEventListener('click',()=>{overlay.style.display='none';$('sh-home-menu').style.display='flex';});
  overlay.addEventListener('click',e=>{if(e.target===overlay){overlay.style.display='none';$('sh-home-menu').style.display='flex';}});
 }
 function render(){
  if(!$('sh-cosmetics-items'))return;
  const select=$('sh-cosmetics-character');
  // Character browsing is always enabled; ownership is checked only for purchases and equipping.
  Array.from(select.options).forEach(o=>{o.disabled=false;});
  $('sh-cosmetics-character-buttons')?.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.character===selectedCharacter)));
  // Wardrobe browsing is independent from character ownership: allow every implemented character to be previewed.
  // Purchase/equip guards remain in buy() and equip(), so this does not grant characters or cosmetics.
  $('sh-cosmetics-wallet').textContent='🧩 '+(Number(account?.clue_fragments)||0).toLocaleString()+'　◆ 欠片 '+(Number(account?.shards)||0).toLocaleString();
  $('sh-cosmetics-tabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.slot===selectedSlot)));
   $('sh-cosmetics-character-buttons')?.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.character===selectedCharacter)));
  const list=catalog().filter(item=>item.slot===selectedSlot&&compatibleWithSelectedCharacter(item));
  const equipped=equippedFor(selectedCharacter),host=$('sh-cosmetics-items');host.innerHTML='';
  if(!list.length){host.textContent='このカテゴリのアイテムはまだありません。';return;}
  list.forEach(item=>{
   const own=ownedItem(item.id),active=equipped[selectedSlot]===item.id,card=document.createElement('article');card.className='sh-cosmetic-card';
   const icon=document.createElement('div');icon.className='icon';icon.textContent=item.icon||'✨';
   let visual=icon;
   if(item.slot==='outfit'&&window.SoulHuntOutfitArt){
    try{
     const preview=document.createElement('canvas');preview.className='sh-cosmetic-preview';preview.width=180;preview.height=210;
     const drawn=window.SoulHuntOutfitArt.drawPreview(preview,item.character_id,item);
     if(drawn!==false)visual=preview;
     else{icon.textContent='👗';icon.setAttribute('aria-label','衣装プレビューを利用できません');}
    }catch(e){
     console.warn('[SOUL HUNT] outfit preview failed:',item.character_id,item.id,e);
     icon.textContent='👗';icon.setAttribute('aria-label','衣装プレビューを利用できません');
    }
   }
   const title=document.createElement('b');title.textContent=item.name;
   const rarity=document.createElement('span');rarity.className='sh-cosmetic-rarity rarity-'+String(item.rarity||'R').toLowerCase();rarity.textContent=String(item.rarity||'R');
   const desc=document.createElement('small');desc.textContent=item.slot==='outfit'?(item.is_default?characterName(item.character_id)+'専用の初期衣装・ゲーム内の基本デザイン':characterName(item.character_id)+'専用の新デザインR衣装'):(item.character_id?characterName(item.character_id)+'専用':'キャラクター共通');
   const button=document.createElement('button');button.type='button';button.textContent=active?'✓ 装備中':own?'装備する':('◆ '+Number(item.price_shards).toLocaleString()+' 欠片で獲得');
   button.disabled=active||loading||(!own&&!isOwnedCharacter(selectedCharacter));button.addEventListener('click',()=>own?equip(item):buy(item));
   card.append(visual,rarity,title,desc,button);host.appendChild(card);
  });
 }
 async function buy(item){
  if(loading||!cloud)return;if(!compatibleWithSelectedCharacter(item)){message('この衣装は選択中のキャラクター専用です。');return;}if(!isOwnedCharacter(selectedCharacter)){message('先にキャラクターを解放してください。');return;}
  loading=true;render();try{const {data,error}=await cloud.rpc('buy_soul_hunt_cosmetic',{p_item_id:item.id});if(error)throw error;message(item.name+'を獲得しました。');await refresh();}
  catch(e){message(e.message==='not enough shards'?'欠片が足りません。':e.message==='cosmetic already owned'?'このアイテムは所持済みです。':'購入を保存できませんでした。');}
  finally{loading=false;render();}
 }
 async function equip(item){
  if(loading||!cloud)return;if(!compatibleWithSelectedCharacter(item)){message('この衣装は選択中のキャラクター専用です。');return;}if(!ownedItem(item.id)){message('所持していないアイテムは装備できません。');return;}
  loading=true;render();try{const {data,error}=await cloud.rpc('equip_soul_hunt_cosmetic',{p_character_id:selectedCharacter,p_slot:selectedSlot,p_item_id:item.id});if(error)throw error;account.equipped_cosmetics=data.equipped_cosmetics||account.equipped_cosmetics;window.__SHEquippedCosmetics=account.equipped_cosmetics;message(item.name+'を装備しました。');await refresh();}
  catch(e){message('装備状態を保存できませんでした。'+(e.message||''));}finally{loading=false;render();}
 }
 async function award(type){
  if(!cloud||!window.__SH_PLAYER_ACCOUNT_ID__)return false;
  const id=window.__SH_PLAYER_ACCOUNT_ID__;const token=matchToken||(id+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8));
  const key=token+':'+type+':'+(++rewardSequence),{data,error}=await cloud.rpc('award_soul_hunt_clues',{p_event_key:key,p_reward_type:type});
  if(error){if(!String(error.message||'').includes('daily'))console.warn('[SOUL HUNT] activity reward was not saved:',error.message);return false;}
  if(data){account=Object.assign({},account||{},{clue_fragments:Number(data.clue_fragments)||0,shards:Number(data.shards)||0,daily_clue_earned:Number(data.daily_clue_earned)||0,daily_clue_limit:Number(data.daily_clue_limit)||1200,daily_shards_earned:Number(data.daily_shards_earned)||0,daily_shards_limit:Number(data.daily_shards_limit)||300});window.__SHCosmeticState=account;updateDaily();render();}
  return true;
 }
 function occupiedCount(){try{return Array.isArray(chairs)?chairs.filter(ch=>ch&&ch.occupant).length:0;}catch(_){return 0;}}
 function distanceToHunter(){try{const h=HN?.soul?{x:HN.sx,y:HN.sy}:HN;return Math.hypot((S?.x||0)-(h?.x||0),(S?.y||0)-(h?.y||0));}catch(_){return Infinity;}}
 function distanceHunterToSurvivor(){try{const list=typeof SURVIVORS==='function'?SURVIVORS():[];return list.reduce((best,v)=>Math.min(best,Math.hypot((HN?.x||0)-(v?.x||0),(HN?.y||0)-(v?.y||0))),Infinity);}catch(_){return Infinity;}}
 function track(dt){
  if(typeof state==='undefined'||state!=='play'||!Number.isFinite(dt))return;
  if(lastState!=='play'){matchToken=(window.__SH_PLAYER_ACCOUNT_ID__||'')+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);rewardSequence=0;chaseElapsed=0;rescueWasActive=false;}
  lastState='play';const step=Math.max(0,Math.min(.25,dt));let chasing=false;
  if(typeof playerRole!=='undefined'&&playerRole==='survivor')chasing=typeof S!=='undefined'&&!S.down&&!S.escaped&&distanceToHunter()<=320;
  else if(typeof playerRole!=='undefined'&&playerRole==='hunter')chasing=distanceHunterToSurvivor()<=320;
  if(chasing){chaseElapsed+=step;if(chaseElapsed>=20){chaseElapsed-=20;award('chase');}}else chaseElapsed=0;
  if(typeof playerRole!=='undefined'&&playerRole==='survivor'&&typeof S!=='undefined'){
   const progress=Number(S.rescueProgress)||0,occupied=occupiedCount();
   if(progress>0)rescueWasActive=true;
   if(rescueWasActive&&progress<=0&&occupied<occupiedBefore){rescueWasActive=false;award('rescue');}
   if(progress<=0&&occupied>=occupiedBefore)rescueWasActive=false;
   occupiedBefore=occupied;
  }
 }
 function actorLoadout(actor,characterId,isPlayer){
  if(isPlayer&&account)return {equipped:equippedFor(characterId),owned:account.owned_cosmetics||[]};
  let ai=null;try{const api=window.SoulHuntAIAccounts;ai=actor?.aiAccountId&&api?.get?api.get(actor.aiAccountId):null;if(!ai)ai=api?.getActive?.().find(x=>x.entity===actor)?.account||null;}catch(_){}
  if(!ai)return null;const eq=ai.equipped?.cosmetics?.[characterId]||{},inv=ai.inventory||{};
  const owned=[...(inv.outfits||[]),...(inv.accessories||[]),...(inv.pets||[]),...(inv.carryItems||[])];return {equipped:eq,owned};
 }
 function drawCosmetics(){
  if(typeof state==='undefined'||state!=='play'||typeof x==='undefined'||!x?.canvas)return;
  const cs=window.soulHuntCameraState;if(!cs||!Number.isFinite(Number(cs.zoom)))return;
  const ctx=x,zoom=Number(cs.zoom)||1,dpr=Number(window.devicePixelRatio)||1,cw=ctx.canvas.width/dpr,ch=ctx.canvas.height/dpr;
  const paint=(actor,charId,isPlayer)=>{
   if(!actor||!charId)return;const loadout=actorLoadout(actor,charId,isPlayer);if(!loadout)return;
   const get=id=>loadout.owned.includes(id)?itemById(id):null;
   const outfit=get(loadout.equipped.outfit),accessory=get(loadout.equipped.accessory),pet=get(loadout.equipped.pet),carry=get(loadout.equipped.carryItem);
   if(!outfit&&!accessory&&!pet&&!carry)return;
   const px=(Number(actor.x)-Number(cs.cx||0))*zoom,py=(Number(actor.y)-Number(cs.cy||0))*zoom;
   if(!Number.isFinite(px)||!Number.isFinite(py)||px<-70||py<-70||px>cw+70||py>ch+70)return;
   ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.textAlign='center';ctx.textBaseline='middle';
   if(outfit&&!outfit.is_default&&window.SoulHuntOutfitArt)window.SoulHuntOutfitArt.drawMatch(ctx,px,py,.52,charId,outfit);
   if(accessory){ctx.globalAlpha=1;ctx.font='15px system-ui';ctx.fillText(accessory.style?.badge||accessory.icon,px,py-35);}
   if(pet){ctx.globalAlpha=1;ctx.font='17px system-ui';ctx.fillText(pet.style?.companion||pet.icon,px+20,py+18);}
   if(carry){ctx.globalAlpha=1;ctx.font='14px system-ui';ctx.fillText(carry.style?.badge||carry.icon,px-20,py+18);}
   ctx.restore();
  };
  try{
   if(typeof playerRole!=='undefined'&&playerRole==='hunter')paint(HN,hunterVisual,true);
   if(typeof playerRole!=='undefined'&&playerRole==='survivor')paint(S,survivorVisual,true);
   const list=typeof SURVIVORS==='function'?SURVIVORS():[];
   list.forEach(v=>{if(v===S)return;const id=CHARACTERS.some(q=>q[0]===v.role)?v.role:null;if(id)paint(v,id,false);});
   if(typeof playerRole!=='undefined'&&playerRole==='survivor'){const id=window.__shAIHunterCharacter||HN?.type||hunterVisual;if(CHARACTERS.some(q=>q[0]===id))paint(HN,id,false);}
  }catch(_){}
 }
 function installDraw(){const original=window.draw;if(typeof original!=='function'||original.__shCosmeticDraw)return;const wrapped=function(){const out=original.apply(this,arguments);try{drawCosmetics();}catch(e){}return out;};wrapped.__shCosmeticDraw=true;window.draw=wrapped;}
 function boot(){makeMenu();makeOverlay();installDraw();if(window.__SH_PLAYER_CLOUD__)cloud=window.__SH_PLAYER_CLOUD__;if(cloud&&!account)refresh().catch(()=>{});}
 window.addEventListener('sh-player-account-ready',()=>{cloud=window.__SH_PLAYER_CLOUD__||cloud;refresh().catch(()=>{});});
 window.addEventListener('online',()=>{if(cloud)refresh().catch(()=>{});});
 const oldUpdate=window.update;
 if(typeof oldUpdate==='function'&&!oldUpdate.__shCosmeticRewardWrapped){const wrapped=function(dt){const before=occupiedCount();const out=oldUpdate.apply(this,arguments);if(lastState!=='play')occupiedBefore=before;track(Number(dt)||0);if(typeof state!=='undefined'&&state!=='play')lastState=state;return out;};wrapped.__shCosmeticRewardWrapped=true;window.update=wrapped;}
 window.SoulHuntCosmetics={refresh:refresh,getState:()=>account,awardActivity:award};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
 const retry=setInterval(()=>{if(!$('sh-menu-cosmetics'))boot();if(window.__SH_PLAYER_CLOUD__&&!cloud){cloud=window.__SH_PLAYER_CLOUD__;refresh().catch(()=>{});}},800);
 setTimeout(()=>clearInterval(retry),20000);
})();