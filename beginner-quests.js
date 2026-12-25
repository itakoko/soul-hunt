(function(){
'use strict';
if(window.__SH_BEGINNER_QUESTS_V1)return;window.__SH_BEGINNER_QUESTS_V1=true;
window.__shBeginnerOwnershipReady=false;window.__shBeginnerOwnershipError=null;
const $=id=>document.getElementById(id);
const QUESTS=[
 {id:'match_finished',name:'試合を3回完了する',desc:'サバイバー・ハンターどちらの陣営でも達成できます。',goal:3},
 {id:'cipher_completed',name:'暗号機を1台完成させる',desc:'サバイバー陣営で暗号機を完成させましょう。',goal:1},
 {id:'rescue_completed',name:'仲間を1回救助する',desc:'ロケットチェアに拘束された仲間を救助しましょう。',goal:1},
 {id:'heal_completed',name:'自分を1回治療する',desc:'負傷またはダウン状態から回復しましょう。',goal:1},
 {id:'hunter_hit',name:'ハンターで攻撃を1回命中させる',desc:'ハンター陣営でサバイバーに攻撃を当てましょう。',goal:1},
 {id:'hunter_chair',name:'ハンターで1回拘束する',desc:'ダウンしたサバイバーをロケットチェアに拘束しましょう。',goal:1}
];
const CHARACTERS=[
 {id:'itako',name:'巫女',side:'survivor'},{id:'gambler',name:'幸運児',side:'survivor'},
 {id:'doctor',name:'医師',side:'survivor'},{id:'mercenary',name:'傭兵',side:'survivor'},
 {id:'traveler',name:'旅人',side:'survivor'},{id:'helper',name:'灯守',side:'survivor'},
 {id:'magician',name:'マジシャン',side:'survivor'},{id:'collector',name:'集め人',side:'survivor'},
 {id:'offense',name:'オフェンス',side:'survivor'},{id:'farmer',name:'農家',side:'survivor'},
 {id:'dopagagi',name:'ドパガキ',side:'survivor'},
 {id:'knight',name:'騎士（ナイト）',side:'survivor'},
 {id:'flab',name:'フラバルー',side:'hunter'},{id:'ivy',name:'アイヴィ',side:'hunter'},
 {id:'idora',name:'原初の母（イドーラ）',side:'hunter'},
 {id:'marie',name:'王妃 マリー・アントワネット',side:'hunter'},
 {id:'nurse',name:'ナース',side:'hunter'}
];
const defaults=()=>Object.fromEntries(QUESTS.map(q=>[q.id,0]));
let client=null,accountId=null,progress=defaults(),tickets=0,claimed=false,loading=false,matchToken='none',sampled={cipher:0,hit:0,chairs:{},rescue:0,hp:null},lastError='',flushing=false,lastSampleAt=0;
const pendingKey='soulHunt.beginnerQuestPending.v1';
const pending=(()=>{try{const x=JSON.parse(localStorage.getItem(pendingKey)||'[]');return Array.isArray(x)?x:[];}catch(_){return [];}})();
function persistPending(){try{localStorage.setItem(pendingKey,JSON.stringify(pending));}catch(_){}}
function eventId(type){return 'beginner:'+type+':'+(window.crypto&&crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2));}
function allDone(p=progress){return QUESTS.every(q=>(Number(p[q.id])||0)>=q.goal);}
function ownedSurvivors(){return Array.isArray(window.__shBeginnerOwnedSurvivors)?window.__shBeginnerOwnedSurvivors:['itako'];}
function ownedHunters(){return Array.isArray(window.__shBeginnerOwnedHunters)?window.__shBeginnerOwnedHunters:['flab','ivy'];}
function availableCharacters(){return CHARACTERS.filter(c=>!(c.side==='survivor'?(c.id==='itako'||c.id==='gambler'||c.id==='doctor'||c.id==='mercenary'||ownedSurvivors().includes(c.id)):ownedHunters().includes(c.id)));}
function setMessage(t){const el=$('sh-bq-message');if(el)el.textContent=t;}
function updateUI(){
 const list=$('sh-bq-list');if(list)list.innerHTML=QUESTS.map(q=>{
  const n=Math.min(q.goal,Math.max(0,Number(progress[q.id])||0)),done=n>=q.goal;
  return '<article class="sh-bq-item '+(done?'is-done':'')+'"><div class="sh-bq-item-head"><b>'+q.name+'</b><strong>'+n+'/'+q.goal+'</strong></div><div class="sh-bq-track"><i style="width:'+Math.round(n/q.goal*100)+'%"></i></div><small>'+q.desc+'</small></article>';
 }).join('');
 const ticket=$('sh-bq-ticket');if(ticket)ticket.textContent='🎟️ キャラクター解放チケット：'+tickets+'枚';
 const claim=$('sh-bq-claim');if(claim){claim.disabled=loading||claimed||!allDone();claim.textContent=claimed?'✓ 最終報酬受け取り済み':(allDone()?'🎁 最終報酬を受け取る':'全クエスト達成で受け取り可能');}
 const select=$('sh-bq-character'),redeem=$('sh-bq-redeem');
 if(select){const choices=availableCharacters();const previous=select.value;select.innerHTML='<option value="">交換するキャラクターを選択</option><optgroup label="サバイバー">'+choices.filter(c=>c.side==='survivor').map(c=>'<option value="'+c.id+'">'+c.name+'</option>').join('')+'</optgroup><optgroup label="ハンター">'+choices.filter(c=>c.side==='hunter').map(c=>'<option value="'+c.id+'">'+c.name+'</option>').join('')+'</optgroup>';if(choices.some(c=>c.id===previous))select.value=previous;}
 if(redeem)redeem.disabled=loading||tickets<1||!select||!select.value;
}
async function getClient(){
 if(client&&accountId)return client;
 const existing=window.__SH_PLAYER_CLOUD__;
 if(existing&&typeof existing.rpc==='function'&&typeof existing.from==='function'){
  client=existing;
 }else{
  const api=window.SoulHuntAICloud;if(!api||typeof api.getPlayerClient!=='function')throw new Error('クラウドアカウント機能を読み込めません');
  client=await api.getPlayerClient();
 }
 const {data,error}=await client.auth.getSession();if(error)throw error;
 accountId=data?.session?.user?.id||window.__SH_PLAYER_ACCOUNT_ID__||null;if(!accountId)throw new Error('プレイヤーIDを取得できません');
 window.__SH_PLAYER_CLOUD__=client;window.__SH_PLAYER_ACCOUNT_ID__=accountId;
 window.dispatchEvent(new Event('sh-player-account-ready'));
 return client;
}
async function refresh(){
 loading=true;updateUI();
 try{
  const c=await getClient();
  const {data,error}=await c.from('soul_hunt_player_accounts').select('beginner_quest_progress,character_unlock_tickets,beginner_reward_claimed,owned_survivor_characters,owned_hunter_characters,equipped_survivor_character,equipped_hunter_character').eq('user_id',accountId).single();
  if(error)throw error;
  progress=Object.assign(defaults(),data.beginner_quest_progress||{});
  tickets=Number(data.character_unlock_tickets)||0;claimed=!!data.beginner_reward_claimed;
  window.__shBeginnerOwnedSurvivors=Array.isArray(data.owned_survivor_characters)?data.owned_survivor_characters:[];
  window.__shBeginnerOwnedHunters=Array.isArray(data.owned_hunter_characters)?data.owned_hunter_characters:['flab','ivy'];
  window.__shBeginnerOwnershipReady=true;window.__shBeginnerOwnershipError=null;
  window.dispatchEvent(new CustomEvent('sh-player-account-updated',{detail:data}));
  lastError='';setMessage('進行状況はアカウントに保存されています。');
  await flushPending();
 }catch(e){lastError=e?.message||String(e);window.__shBeginnerOwnershipReady=false;window.__shBeginnerOwnershipError=lastError;setMessage('進行状況を読み込めませんでした：'+lastError);}
 finally{loading=false;updateUI();}
}
async function sendEvent(type,id=eventId(type)){
 pending.push({type,id});persistPending();
 await flushPending();
}
async function flushPending(){
 if(!pending.length||flushing)return;
 flushing=true;
 try{
 const c=await getClient();
 while(pending.length){
  const item=pending[0];
  const {data,error}=await c.rpc('record_soul_hunt_beginner_quest_event',{p_event_id:item.id,p_event_type:item.type});
  if(error)throw error;
  progress=Object.assign(defaults(),data||{});
  pending.shift();persistPending();
 }
 updateUI();
 }finally{flushing=false;}
}
async function claimReward(){
 if(loading||claimed||!allDone())return;
 loading=true;updateUI();
 try{const c=await getClient();const {data,error}=await c.rpc('claim_soul_hunt_beginner_reward');if(error)throw error;
 tickets=Number(data.character_unlock_tickets)||tickets;claimed=!!data.beginner_reward_claimed;setMessage('最終報酬を受け取りました！キャラクター解放チケットを獲得しました。');
 }catch(e){setMessage('報酬を受け取れませんでした：'+(e?.message||e));}
 finally{loading=false;updateUI();}
}
async function redeemTicket(){
 const select=$('sh-bq-character'),id=select?.value;if(!id||loading||tickets<1)return;
 const character=CHARACTERS.find(c=>c.id===id);if(!character)return;
 if(!confirm(character.name+'をキャラクター解放チケット1枚で解放しますか？'))return;
 loading=true;updateUI();
 try{
  const c=await getClient();const {data,error}=await c.rpc('redeem_soul_hunt_character_unlock_ticket',{p_character_id:id});if(error)throw error;
  tickets=Number(data.character_unlock_tickets)||0;
  window.__shBeginnerOwnedSurvivors=data.owned_survivor_characters||[];
  window.__shBeginnerOwnedHunters=data.owned_hunter_characters||[];
  window.dispatchEvent(new CustomEvent('sh-player-account-updated',{detail:data}));
  window.dispatchEvent(new Event('sh-player-account-ready'));
  setMessage(character.name+'を解放しました！ショップ・キャラクター選択に反映されました。');
 }catch(e){setMessage('交換できませんでした：'+(e?.message||e));}
 finally{loading=false;updateUI();}
}
function open(){const panel=$('sh-beginner-quests');if(panel){panel.style.display='flex';const home=$('sh-home-menu');if(home)home.style.display='none';refresh();}}
function close(){const panel=$('sh-beginner-quests');if(panel)panel.style.display='none';const home=$('sh-home-menu');if(home)home.style.display='flex';}
function install(){
 const home=$('sh-home-menu');if(!home||$('sh-menu-beginner-quests'))return false;
 const grid=home.querySelector('.sh-menu-grid');if(!grid)return false;
 const menu=document.createElement('button');menu.type='button';menu.id='sh-menu-beginner-quests';menu.className='sh-menu-card';menu.innerHTML='<strong>📜 初心者クエスト</strong><span>基本操作を覚えてキャラを解放</span><em>挑戦</em>';grid.appendChild(menu);menu.addEventListener('click',open);
 const overlay=document.createElement('section');overlay.id='sh-beginner-quests';overlay.innerHTML='<div class="sh-bq-panel"><header><div><h2>📜 初心者クエスト</h2><p>すべて達成すると、実装済みキャラクター1体を選べるチケットを獲得できます。</p></div><div id="sh-bq-ticket">🎟️ キャラクター解放チケット：0枚</div></header><div id="sh-bq-list"></div><button type="button" id="sh-bq-claim">全クエスト達成で受け取り可能</button><div class="sh-bq-exchange"><h3>キャラクター解放チケットを使う</h3><p>未所持のサバイバー・ハンターから1体を選択できます。</p><select id="sh-bq-character"><option value="">交換するキャラクターを選択</option></select><button type="button" id="sh-bq-redeem" disabled>チケット1枚で解放</button></div><p id="sh-bq-message" role="status"></p><button type="button" id="sh-bq-back">← ホーム画面へ戻る</button></div>';
 document.body.appendChild(overlay);
 const style=document.createElement('style');style.id='sh-beginner-quests-style';style.textContent=`
 #sh-beginner-quests{position:fixed;inset:0;z-index:155;display:none;align-items:center;justify-content:center;box-sizing:border-box;padding:12px;background:#050912f5;color:#fff;font-family:system-ui,sans-serif;overflow:auto}
 .sh-bq-panel{width:min(760px,97vw);max-height:92dvh;overflow:auto;padding:clamp(13px,3vw,22px);box-sizing:border-box;border:1px solid #ffffff30;border-radius:17px;background:linear-gradient(145deg,#19283e,#0b111d);box-shadow:0 18px 60px #000b}
 .sh-bq-panel header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:12px}.sh-bq-panel h2{margin:0;font-size:clamp(20px,4vw,27px)}.sh-bq-panel header p,.sh-bq-exchange p{margin:5px 0 0;color:#bac8dc;font-size:12px;line-height:1.5}
 #sh-bq-ticket{color:#f2d58a;font-size:14px;font-weight:900}
 #sh-bq-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
 .sh-bq-item{padding:11px;border:1px solid #ffffff22;border-radius:11px;background:#ffffff08}.sh-bq-item.is-done{border-color:#79cfa177;background:#1b443322}
 .sh-bq-item-head{display:flex;justify-content:space-between;gap:8px;font-size:12px}.sh-bq-item-head strong{color:#f1d58e;white-space:nowrap}.sh-bq-item small{display:block;margin-top:6px;color:#b8c5d8;font-size:10px;line-height:1.5}
 .sh-bq-track{height:6px;margin-top:8px;border-radius:9px;background:#ffffff20;overflow:hidden}.sh-bq-track i{display:block;height:100%;background:#78cba2}
 #sh-bq-claim,#sh-bq-redeem,#sh-bq-back{position:static!important;width:100%;min-height:42px;margin-top:12px;padding:8px;border-radius:9px;border:1px solid #d5b66e;background:#6e552a;color:#fff;font-weight:900}
 #sh-bq-claim:disabled,#sh-bq-redeem:disabled{opacity:.55;background:#394355;border-color:#697386}
 .sh-bq-exchange{margin-top:15px;padding:12px;border:1px solid #d5b66e66;border-radius:12px;background:#ffffff08}.sh-bq-exchange h3{margin:0;font-size:15px}
 #sh-bq-character{display:block;width:100%;min-height:42px;margin-top:10px;padding:8px;border-radius:8px;background:#172238;color:#fff;border:1px solid #ffffff44}
 #sh-bq-redeem{margin-top:8px;background:#315d70;border-color:#8cc6d6}
 #sh-bq-message{min-height:1.4em;margin:10px 0 0;text-align:center;color:#bdebd0;font-size:12px;overflow-wrap:anywhere}
 #sh-bq-back{background:#263d5a;border-color:#7794b8}
 @media(max-width:520px){#sh-bq-list{grid-template-columns:1fr}.sh-bq-panel{max-height:94dvh;padding:12px}.sh-bq-item{padding:9px}}
 `;document.head.appendChild(style);
 $('sh-bq-claim').addEventListener('click',claimReward);$('sh-bq-redeem').addEventListener('click',redeemTicket);$('sh-bq-character').addEventListener('change',updateUI);$('sh-bq-back').addEventListener('click',close);
 overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
 updateUI();return true;
}
function sample(){
 if(typeof state!=='string'||state!=='play')return;
 const now=performance.now();if(now-lastSampleAt<250)return;lastSampleAt=now;
 const cipher=typeof ciphersDoneCount==='function'?Number(ciphersDoneCount()):null;
 if(Number.isFinite(cipher)&&cipher>sampled.cipher){for(let i=sampled.cipher;i<cipher;i++)if(typeof playerRole==='undefined'||playerRole==='survivor')sendEvent('cipher_completed').catch(()=>{});sampled.cipher=cipher;}
 if(typeof playerRole!=='undefined'&&playerRole==='hunter'&&typeof HN!=='undefined'&&HN){const hits=Number(HN.hitCount)||0;if(hits>sampled.hit){for(let i=sampled.hit;i<hits;i++)sendEvent('hunter_hit').catch(()=>{});sampled.hit=hits;}}
 if(typeof playerRole!=='undefined'&&playerRole==='survivor'&&typeof S!=='undefined'&&S){
  const rescue=Number(S._shRescuedAt)||0;if(rescue>sampled.rescue){sampled.rescue=rescue;sendEvent('rescue_completed').catch(()=>{});}
  const hp=Number(S.hp);if(sampled.hp!==null&&hp>sampled.hp)sendEvent('heal_completed').catch(()=>{});sampled.hp=hp;
 }
 if(typeof playerRole!=='undefined'&&playerRole==='hunter'&&window.soulHuntTeamState){
  const roster=window.soulHuntTeamState.survivors||[];roster.forEach(v=>{const id=String(v.id);if(v.chair&&!sampled.chairs[id])sendEvent('hunter_chair').catch(()=>{});sampled.chairs[id]=!!v.chair;});
 }
}
const oldStart=window.startMatch;
if(typeof oldStart==='function'&&!oldStart.__shBeginnerQuestStart){const wrapped=function(){matchToken=eventId('match');lastSampleAt=0;sampled={cipher:0,hit:0,chairs:{},rescue:typeof S!=='undefined'?(Number(S._shRescuedAt)||0):0,hp:typeof S!=='undefined'?Number(S.hp):null};return oldStart.apply(this,arguments);};wrapped.__shBeginnerQuestStart=true;window.startMatch=wrapped;}
const oldUpdate=window.update;
if(typeof oldUpdate==='function'&&!oldUpdate.__shBeginnerQuestUpdate){const wrapped=function(){const result=oldUpdate.apply(this,arguments);try{sample();if(matchToken!=='none'&&typeof state!=='undefined'&&['win','lose','draw'].includes(state)){const token=matchToken;matchToken='none';sendEvent('match_finished',token+':finished').catch(()=>{});}}catch(e){}return result;};wrapped.__shBeginnerQuestUpdate=true;window.update=wrapped;}
if(!install())document.addEventListener('DOMContentLoaded',install,{once:true});
// Load ownership on startup even if the beginner-quest panel is never opened.
refresh();
})();
