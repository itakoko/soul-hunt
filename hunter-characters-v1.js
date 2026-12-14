/* Soul Hunt hunter ownership and Idora clue shop. */
(function(root){
 'use strict';
 if(root.__SH_HUNTER_CHARACTERS_V1__)return;
 root.__SH_HUNTER_CHARACTERS_V1__=true;
 const PRICE=4508,ID='idora';
 const HUNTER_RUNTIME_DEFAULTS=JSON.parse(JSON.stringify(HN));
 const HUNTER_RUNTIME_POSITION_FIELDS=Object.freeze(['x','y','sx','sy','dirX','dirY','attackStartX','attackStartY']);
 const HUNTER_RUNTIME_FIELDS=Object.freeze(Object.keys(HUNTER_RUNTIME_DEFAULTS));
 const HUNTER_RUNTIME_INITIAL_STATE=Object.fromEntries(Object.entries(HUNTER_RUNTIME_DEFAULTS).filter(([key])=>!HUNTER_RUNTIME_POSITION_FIELDS.includes(key)));
 function bindHunterRuntimeState(id){
  const runtime=root.SoulHuntCharacterRuntime;
  if(!runtime||!['flab','ivy','idora'].includes(id))return;
  runtime.bindActorState('hunter',id,HN,HUNTER_RUNTIME_FIELDS,'hunter-main',HUNTER_RUNTIME_INITIAL_STATE);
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
 }

 let client=null,account=null,ready=false,loading=false,shopHost=null;
 const $=id=>document.getElementById(id);
 const message=t=>{const el=$('sh-hunter-shop-message');if(el)el.textContent=t;};
 const owns=id=>id==='flab'||id==='ivy'||!!account?.owned?.includes(id);
 function render(){
  if(!shopHost)return;
  const owned=owns(ID),clues=Number(account?.clues)||0;
  shopHost.innerHTML='<div class="sh-shop-card '+(owned?'is-selected':'')+'"><div class="sh-shop-icon">🌑</div><h3>原初の母 イドーラ</h3><small>ハンター／信者操作・寄生・地形創造</small><p>本体と信者を切り替え、創造の壁で戦場を変えるハンター。</p><button type="button" id="sh-buy-idora" '+(!ready||loading||(!owned&&clues<PRICE)?'disabled':'')+'>'+(loading?'処理中…':owned?'✓ 所持済み・装備する':'🧩 '+PRICE.toLocaleString()+'個で購入')+'</button><em>'+(owned?'所持済み':'未購入')+'</em></div>';
  const button=$('sh-buy-idora');
  if(button)button.addEventListener('click',()=>owned?equip(ID):buy(ID));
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
  if(id!==ID||!ready||loading)return;
  if(owns(id))return equip(id);
  if(account.clues<PRICE){message('手掛かりが足りません。必要数：4,508');return;}
  loading=true;render();
  try{
   const {data,error}=await client.rpc('buy_soul_hunt_hunter_character',{p_character_id:id});
   if(error)throw error;
   account.clues=Number(data.clue_fragments)||0;
   account.owned=Array.isArray(data.owned_hunter_characters)?data.owned_hunter_characters:[];
   account.equipped=data.equipped_hunter_character||id;
   message('イドーラを購入しました。購入状態はサーバーに保存されました。');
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
   message('イドーラを使用可能なハンターに設定しました。');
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
   if(h===ID && playerRole==='hunter'){
    if(!ready && client){if(typeof root.say==='function')root.say('ハンターの所持情報を確認できません。ショップで同期状態を確認してください。');return false;}
    if(ready && !owns(ID)){message('イドーラは未購入です。ショップで手掛かり4,508個を使って解放してください。');return false;}
    if(!ready && !client && typeof root.say==='function')root.say('オフライン試遊：購入状態は保存されません。');
   }
   const result=oldStart.apply(this,arguments);
   bindHunterRuntimeState(h);
   return result;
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
 const poll=setInterval(()=>{if(install())clearInterval(poll);},300);
})(window);
