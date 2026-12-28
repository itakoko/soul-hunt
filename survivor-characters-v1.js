/* SOUL HUNT survivor characters & clue economy v1 — additive layer */
(function(){
'use strict';
if(window.__SH_SURVIVOR_CHARACTERS_V1__)return;window.__SH_SURVIVOR_CHARACTERS_V1__=true;
const PRICE=3508,KEY='soulHunt.playerAccount.v1',GIFT='survivor_launch_20261210';
const EQUIPPED_KEY='soulHunt.equippedSurvivor.v1',ALL_IDS=['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','knight','prisoner'];
const NEW={
traveler:{name:'旅人',role:'チェイス職',icon:'🧭',color:'#5b9bba',lore:'旅人のカイは、地図にない道を探すことを生業にしていた。ある夜、霧に包まれた山道で帰る場所を失った魂の声を聞く。声の主は「道は二つある。進む道と、誰かを連れ戻す道だ」と告げた。カイは魂と共鳴する術を学び、迷い込んだ人々を現世へ導くため、霧の研究施設へ足を踏み入れた。',buff:'魂との位置交換は1試合1回。ハンターが近い間は移動速度+5%。被弾後2秒間+17%。味方の解読速度+10%を7秒間付与。板・窓操作+20%。チェア耐久時間+10%。15秒間チェイスするごとに解読速度+3%、最大+15%。',debuff:'位置交換は1試合に1回のみ。'},
helper:{name:'灯守（ともり）',role:'補助職',icon:'🕯️',color:'#b58bd7',lore:'灯守のミナは、停電した療養棟で夜勤を続けていた見習い看護師だった。暗闇の中で患者の手を握ると、不思議と互いの鼓動が聞こえ、恐怖が和らいだ。彼女はその現象を「魂の共鳴」と呼び、離れた仲間にも小さな灯を届ける方法を見つける。霧の向こうにいる誰かを一人にしないため、彼女は自ら魂となって仲間のもとへ向かう。',buff:'魂状態で味方に触れると「補助」を発動。対象の移動速度+10%を15秒、解読速度+10%を30秒付与。クールタイム40秒。',debuff:'補助を使うには魂状態で味方に接触する必要がある。'},
magician:{name:'マジシャン',role:'救助職',icon:'🎩',color:'#a58cda',lore:'舞台奇術師のレオンは、観客の目を欺くことより、舞台裏で消えた助手を探すことに人生を費やした。最後の公演で霧が舞台を覆い、彼は古いステッキに刻まれた座標の術を発見する。印を置いた場所へ一瞬で移る力は、喝采のためではなく、誰かが取り残された場所へ駆けつけるために使われるようになった。',buff:'マジックステッキを3回所持。1回目で前方160に印を設置、2回目で印へ瞬間移動。移動後2秒透明化・移動速度+15%。クールタイム10秒。救助恐怖を無効化。味方がチェアにいる間、被弾時にハンターの攻撃硬直+0.7秒。',debuff:'解読速度-8%。ステッキは1試合3回まで。'},
collector:{name:'集め人',role:'解読職',icon:'🔮',color:'#6fb6a2',lore:'収集家のノアは、廃棄された研究棟から小さな記憶の欠片を集めていた。誰も価値を認めない欠片の中に、失踪者たちが残した記録が眠っていると信じていたからだ。魂になった彼の目には、床の隙間や機械の陰に隠れた微かな光が見える。欠片を集めるほど暗号の規則がつながり、施設の真実へ近づいていく。',buff:'魂状態で小さな魂を視認・回収。最大10個、1個につき解読速度+2%。魂化しても解読は中断されない。進捗50%以上の暗号機ではさらに解読速度+10%。',debuff:'小さな魂は魂状態で触れなければ回収できない。'},
offense:{name:'オフェンス',role:'粘着職',icon:'🏉',color:'#c58c54',lore:'元競技選手のダンは、仲間を守るためなら自分が最後尾に残ることを選ぶ青年だった。霧の施設で目覚めた彼の手には、使い込まれたラグビーボールが残されていた。壁にぶつかる危険を知りながらも、彼は仲間を運ぶハンターの前へ走り込む。勝利よりも、誰一人置き去りにしないこと。それが彼の掲げる唯一の作戦だった。',buff:'耐久100%のボールを所持。タックル中は高速移動し、走行距離に応じてハンターをノックバック。壁・障害物に当たると距離に応じてスタン。運搬中の味方をスタンで救出可能。抵抗速度+15%、板スタン+30%。救出成功ごとに解読速度+10%、最大+20%。',debuff:'ボールは走行1秒ごとに約9%消費、再使用クールタイム5秒。壁に衝突すると自身も距離に応じてスタン。解読速度-20%。'},
farmer:{name:'農家（サイラス・ヘイル）',role:'牽制・盤面遅延・補助職',icon:'🌾',color:'#78934b',lore:'霧深い渓谷の村で枯れた土地を耕してきた農家。飢饉の夜、先祖の納屋で見つけた黒い種に血を与え、村へ豊かな収穫をもたらした。しかし作物を食べた村人たちは、次第に土のように冷たく動かなくなった。「枯れない土壌と最高の肥料が手に入る」という招待状を受け、錆びた手鍬と種袋を抱えて屋敷を訪れた。',buff:'棘の播種：種を最大3個所持。種は8秒で棘の蔓に成長し、20秒で赤い花が開く。ハンターが成長した蔓を踏むと1.2秒間移動速度-20%。開花後は1.5秒間視界に赤いノイズ。サバイバーは蔓を踏むと移動速度+8%（1秒）。成長した蔓は通常攻撃で破壊可能。半径12m以内をハンターが通ると農家に方向通知。板操作+10%、板スタン+0.2秒。',debuff:'窓乗り越え速度-10%。解読速度-10%。種は30秒ごとに1個補充。播種クールタイム10秒。'},
 dopagagi:{name:'ドパガギ（ノア・ショート）',role:'解読特化・短期集中',icon:'⚡',color:'#e2a64d',lore:'歯車と火花に夢中な少年。退屈な反復作業が苦手で、確認手順を飛ばしてでも暗号機を一気に完成させようとする。報酬よりも、騒がしく忙しい場所に惹かれて屋敷の招待を受けた。',buff:'通常解読速度+45%。エナジー小瓶：追加+45%を12秒間、3回使用可能。オーバードライブ：追加+90%を3秒間、CT28秒。魂の覗き見：魂化中に最も近いハンターの方角を5秒間表示、CT25秒。解読チェック免除。',debuff:'負傷中・ロケットチェア付近・ハンター接近中は解読速度+10%に低下。板・窓操作速度-15%、救助時間+20%。魂化中に本体が攻撃されると帰還後の硬直が延長。魂が暗号機に近づいている間、本体の解読速度-10%。'},
 prisoner:{name:'囚人（プリズナー）',role:'解読特化・領域結線・デバフ解除',icon:'⚡',color:'#c58b55',lore:'かつて禁じられた高圧電流と回路の実験に没頭した罪で地下牢へ収監された天才発明家。壁に刻まれた微かな配線の跡を辿り、複数の暗号機を三角形に結ぶ「伝送領域」の理論を完成させた。霧の施設へ引きずり込まれたときも、錆びた銅線と拘束具の欠片を手元に残していた。「回路がひとつに繋がれば、逃げ道は作れる。すべてが繋がったとき、この檻そのものが開くはずだ」',buff:'赤と青は別々の暗号機3台を結んで同時展開可能。黄の伝送とは同時使用不可。赤の伝送：暗号機3台を三角形に結び、領域内の味方の移動速度を滞在0/7/12秒で+4/+8/+13%。接続暗号機の解読量15%を他の接続先へ伝送（領域外の味方の解読も対象）。青の伝送：同じ領域内のハンターを-8/-12/-18%減速。累計解読150%で黄の伝送が解放され、全暗号機接続・全員の解読デバフ解除と110%加速。魂は別の暗号機を常時85%で解読できる。魂化中も本体は解読を継続し、解読チェックは発生しない（本体速度-10%）。',debuff:'板・窓操作速度-25%。ロケットチェア耐久時間-25%。救助時間+80%。魂化中も本体は解読を継続するが、本体の解読速度-10%。'},
 knight:{name:'騎士（ナイト）',role:'チェイス・風船救助職',icon:'⚔️',color:'#b9c5d2',lore:'かつて王宮の城門を守った若き近衛騎士。王妃マリーの晩餐とからくり兵隊が増えるほど、彼は城門の外で暮らす民の姿を見つめていた。地下室から響く行進の音を調べた夜、王宮の記録から彼の名は消えた。霧の異界へ引きずり込まれたとき、ロングソードは欠けていた。それでも「剣は民と仲間を守るために振るう」という誓いだけは失われなかった。魂化のたび、欠けた刃には王宮の紋章に似た光が一瞬だけ戻る。',buff:'剣士の誇り：耐久値200。4方向剣技と追加スキル、魂化中スキルで消費。砥石のみで70回復（試合中2回、詠唱2秒）。連撃の冴え：6秒以内の再スタンで最大3段階。2連撃はスタン+1秒、3連撃以上は+2秒・効果時間+35%・耐久消費20%軽減。救出の刃：掴み始め／担ぎ中の対象スタンで風船救助。救助された味方は1.5秒間移動速度+22%。',debuff:'重装の代償：解読速度-15%。チェア救助速度+10%。耐久値は砥石以外では回復しない。'},
};
const IDS=Object.keys(NEW);
const SURVIVOR_RUNTIME_FIELDS=Object.freeze({
 itako:['x','y','prevX','prevY','faceX','faceY','soul','sx','sy','en','range','soulTarget','soulInitialized','ai','spiritIndex','spiritCD','spiritCooldown','spiritActive','spiritTargetId','spiritRevealUntil','have','eq','cd','decoy'],
 gambler:['x','y','prevX','prevY','faceX','faceY','soul','sx','sy','en','range','soulTarget','soulInitialized','ai','gamblerStacks','gamblerCD','gamblerPending','gamblerNextCost','gamblerFailure','gamblerReveal'],
 doctor:['x','y','prevX','prevY','faceX','faceY','soul','sx','sy','en','range','soulTarget','soulInitialized','ai','doctorProgress','doctorCharges','doctorActive'],
 mercenary:['x','y','prevX','prevY','faceX','faceY','soul','sx','sy','en','range','soulTarget','soulInitialized','ai','elbowCharges','elbowDash','elbowCooldown','adrenaline'],
 traveler:['x','y','prevX','prevY','faceX','faceY','soul','sx','sy','en','range','soulTarget','soulInitialized','ai','shTravelChase','shTravelStacks','shSoulSwapUsed','shHitSpeedUntil'],
 helper:['x','y','prevX','prevY','faceX','faceY','soul','sx','sy','en','range','soulTarget','soulInitialized','ai','shSupportCD','shSupportSpeedUntil','shSupportDecodeUntil','shSupportTargetId'],
 magician:['x','y','prevX','prevY','faceX','faceY','soul','sx','sy','en','range','soulTarget','soulInitialized','ai','shMagicCharges','shMagicCD','shMagicMark','shInvisibleUntil','shMagicSpeedUntil'],
 collector:['x','y','prevX','prevY','faceX','faceY','soul','sx','sy','en','range','soulTarget','soulInitialized','ai','shFragments','shCollectibleTargetId'],
 offense:['x','y','prevX','prevY','faceX','faceY','soul','sx','sy','en','range','soulTarget','soulInitialized','ai','shBall','shBallCD','shBallDash','shBallDistance','shBallDir','shBallSteer','shRescueDecode'],
 farmer:['x','y','prevX','prevY','faceX','faceY','soul','sx','sy','en','range','soulTarget','soulInitialized','ai','shFarmerCharges','shFarmerCooldown','shFarmerRecharge','shFarmerSpeedUntil','shFarmerSlowUntil','shFarmerSensorAt'],
 dopagagi:['x','y','prevX','prevY','faceX','faceY','soul','sx','sy','en','range','soulTarget','soulInitialized','ai','shDopaBottleUses','shDopaBottleUntil','shDopaBottlePenaltyUntil','shDopaOverdriveUntil','shDopaOverdriveCD','shDopaPeekUntil','shDopaPeekCD','shDopaPeekDirection','_shDopaReveal','_shDopaWasSoul','_shDopaMainBodyHit'],
 knight:['x','y','prevX','prevY','faceX','faceY','soul','sx','sy','en','range','soulTarget','soulInitialized','ai','shKnightAIAt','shKnightThrustDash','shKnightDanceDash','shKnightDurability','shKnightCD','shKnightComboStage','shKnightComboUntil','shKnightLastStunAt','shKnightWhetstoneUses','shKnightWhetstoneUntil','shKnightWhetstoneStartX','shKnightWhetstoneStartY','shKnightParryUntil','shKnightParryReserved','shKnightSlowUntil','shKnightSlowMultiplier','shKnightSpeedUntil','shKnightAttackSpeedUntil','shKnightNextStunBonus','shKnightRescueSpeedUntil','shKnightInitialized'],
 prisoner:['x','y','prevX','prevY','faceX','faceY','soul','sx','sy','en','range','soulTarget','soulInitialized','ai','shPrisonerTotalDecode','shPrisonerYellowUnlocked','shPrisonerSoulTarget']
});
function bindSurvivorRuntimeState(v){
 const runtime=window.SoulHuntCharacterRuntime;
 if(!runtime||!v)return;
 const id=roleOf(v)||survivorCharacterId(v);
 const fields=SURVIVOR_RUNTIME_FIELDS[id];
 if(!fields)return;
 runtime.bindActorState('survivor',id,v,fields,v===S?'player':String(v.id==null?'actor':v.id));
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function load(){let a;try{a=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}if(!a||typeof a!=='object')a={id:'guest-'+Math.random().toString(36).slice(2,10),clues:0,owned:[],claimed:[]};a.clues=Math.max(0,Math.floor(+a.clues||0));a.owned=Array.isArray(a.owned)?a.owned.filter(x=>IDS.includes(x)):[];a.claimed=Array.isArray(a.claimed)?a.claimed:[];let saved='itako';try{saved=localStorage.getItem(EQUIPPED_KEY)||'itako'}catch(e){}a.equipped=ALL_IDS.includes(a.equipped)?a.equipped:(ALL_IDS.includes(saved)?saved:'itako');return a;}
const PENDING_KEY='soulHunt.pendingClueRewards.v1';
function loadPending(){try{const q=JSON.parse(localStorage.getItem(PENDING_KEY)||'[]');return Array.isArray(q)?q.filter(v=>v&&typeof v.eventKey==='string'&&['cipher','match'].includes(v.type)):[];}catch(e){return [];}}
let pendingRewards=loadPending(),account=load(),cloud=null,cloudReady=false,accountLoading=true,currentMatchKey='offline-match',rewardSequence=0,rewardQueue=Promise.resolve(),matchRewardArmed=false,matchRewarded=false,rewardSyncBusy=false,nextRewardRetryAt=0;const owns=id=>!IDS.includes(id)||account.owned.includes(id);const roleOf=v=>v===S?(playerRole==='survivor'?survivorVisual:(v&&ALL_IDS.includes(v.role)?v.role:null)):(v&&ALL_IDS.includes(v.role)?v.role:null);const hunterPoint=()=>HN.soul?{x:HN.sx,y:HN.sy}:HN;const nearHunter=v=>Math.min(dist(v,HN),dist(v,hunterPoint()));function save(){try{localStorage.setItem(KEY,JSON.stringify(account));localStorage.setItem(EQUIPPED_KEY,account.equipped||'itako')}catch(e){}}
function msg(t){const e=document.getElementById('sh-clue-message');if(e)e.textContent=t;const shop=document.getElementById('sh-shop-message');if(shop)shop.textContent=t;}
function wallet(){const clueText='🧩 手掛かり：'+account.clues.toLocaleString(),shopText='🧩 所持手掛かり：'+account.clues.toLocaleString();const e=document.getElementById('sh-clue-wallet');if(e&&e.textContent!==clueText)e.textContent=clueText;const sw=document.getElementById('sh-shop-wallet');if(sw&&sw.textContent!==shopText)sw.textContent=shopText;const b=document.getElementById('sh-clue-gift');if(b){const disabled=accountLoading||account.claimed.includes(GIFT),label=accountLoading?'アカウント確認中…':(disabled?'✓ 受け取り済み':'🎁 記念プレゼントを受け取る');if(b.disabled!==disabled)b.disabled=disabled;if(b.textContent!==label)b.textContent=label;}}
function persistPending(){try{localStorage.setItem(PENDING_KEY,JSON.stringify(pendingRewards));}catch(e){msg('報酬の一時保存に失敗しました。通信状態を確認してください。');}}
function flushClueRewards(){if(!cloudReady||!cloud||!pendingRewards.length||rewardSyncBusy||Date.now()<nextRewardRetryAt)return rewardQueue;rewardSyncBusy=true;rewardQueue=rewardQueue.then(async()=>{while(cloudReady&&cloud&&pendingRewards.length){const item=pendingRewards[0];const {data,error}=await cloud.rpc('award_soul_hunt_clues',{p_event_key:item.eventKey,p_reward_type:item.type});if(error)throw error;if(!data||!Number.isFinite(Number(data.clue_fragments)))throw new Error('サーバーから報酬残高を取得できませんでした');account.clues=Math.max(0,Math.floor(Number(data.clue_fragments)));account.owned=Array.isArray(data.owned_survivor_characters)?data.owned_survivor_characters.filter(x=>IDS.includes(x)):account.owned;pendingRewards=pendingRewards.filter(v=>v.eventKey!==item.eventKey);persistPending();save();wallet();if(window.SoulHuntCosmetics?.refresh)window.SoulHuntCosmetics.refresh().catch(()=>{});msg('手掛かり +'+item.amount+'：'+item.why+'（保存完了）');}}).catch(e=>{console.warn('clue reward sync failed',e&&e.message||e);nextRewardRetryAt=Date.now()+10000;msg('手掛かり報酬の保存に失敗しました。未保存分は保持し、10秒後または再接続時に再送します。');}).finally(()=>{rewardSyncBusy=false;});return rewardQueue;}
function addClues(n,why){const type=why==='暗号機完成'?'cipher':'match',eventKey=currentMatchKey+':'+type+':'+(++rewardSequence),item={eventKey,type,amount:type==='cipher'?80:type==='match'?150:Math.max(0,Math.floor(n)),why:String(why||'報酬'),createdAt:Date.now()};if(cloudReady&&cloud){pendingRewards.push(item);persistPending();msg('手掛かり報酬をサーバーへ保存中…');flushClueRewards();}else{account.clues+=item.amount;save();wallet();msg('オフライン保存：手掛かり +'+item.amount+'（サーバー同期は未完了）');}if(why&&state==='play'&&typeof say==='function')say('手掛かり +'+item.amount+'：'+why);}
function claim(){if(accountLoading)return;if(account.claimed.includes(GIFT)){msg('記念プレゼントは受け取り済みです。');return;}account.claimed.push(GIFT);account.clues+=PRICE;save();wallet();msg('新キャラクター実装記念：手掛かり3,508個を受け取りました！');}
async function buy(id){if(accountLoading){msg('アカウント情報を確認中です。少し待ってください。');return;}if(owns(id)||!NEW[id])return;if(account.clues<PRICE){msg('手掛かりが足りません。必要数：3,508');return;}if(cloudReady&&cloud){const {data,error}=await cloud.rpc('buy_soul_hunt_survivor_character',{p_character_id:id});if(error){msg(error.message==='not enough clue fragments'?'手掛かりが足りません。':error.message);return;}account.clues=Number(data.clue_fragments)||0;account.owned=Array.isArray(data.owned_survivor_characters)?data.owned_survivor_characters.filter(x=>IDS.includes(x)):account.owned;}else{account.clues-=PRICE;account.owned.push(id);msg('オフライン購入：この端末に保存しました。クラウド同期後に購入状態を再確認してください。');}save();wallet();cards();renderShop();msg(NEW[id].name+'を解放しました！');}

const SHOP_CHARACTERS=['itako','gambler','doctor','mercenary',...IDS];
const SHOP_ICONS={itako:'🪬',gambler:'🎲',doctor:'🩺',mercenary:'🛡️'};
let shopOverlay=null,shopConfirmId=null;
function shopOwned(id){return !IDS.includes(id)||owns(id);}
function shopMessage(t){const e=document.getElementById('sh-shop-message');if(e)e.textContent=t;}
function renderShop(){
 const host=document.getElementById('sh-shop-grid');if(!host)return;
 host.innerHTML=SHOP_CHARACTERS.map(id=>{
  const q=SURVIVOR_INFO[id]||NEW[id],owned=shopOwned(id),selected=survivorVisual===id;
  const icon=(NEW[id]&&NEW[id].icon)||SHOP_ICONS[id]||'👤';
  const role=q.role||'サバイバー';
  const desc=q.buff||'能力の詳細はキャラクター図鑑で確認できます。';
  const action=owned?(selected?'✓ 使用中':'このキャラクターを使用'):'🧩 '+PRICE.toLocaleString()+' で購入';
  return '<article class="sh-shop-card '+(selected?'is-selected':'')+'"><div class="sh-shop-icon">'+icon+'</div><h3>'+esc(q.name)+'</h3><small>'+esc(role)+'</small><p>'+esc(desc)+'</p><button type="button" data-sh-shop-action="'+id+'" '+(accountLoading?'disabled':'')+'>'+action+'</button><em>'+(owned?'所持済み': '未購入')+'</em></article>';
 }).join('');
 host.querySelectorAll('[data-sh-shop-action]').forEach(btn=>btn.addEventListener('click',()=>{
  const id=btn.dataset.shShopAction;
  if(shopOwned(id)){equip(id);}
  else{openShopConfirm(id);}
 }));
 wallet();
}
function openShopConfirm(id){
 const q=NEW[id];if(!q)return;shopConfirmId=id;
 const confirm=document.getElementById('sh-shop-confirm');if(!confirm)return;
 document.getElementById('sh-shop-confirm-text').textContent=q.name+'を手掛かり '+PRICE.toLocaleString()+'個で購入しますか？';
 confirm.style.display='flex';
}
function closeShopConfirm(){const e=document.getElementById('sh-shop-confirm');if(e)e.style.display='none';shopConfirmId=null;}
async function confirmShopPurchase(){
 const id=shopConfirmId;if(!id)return;
 const b=document.getElementById('sh-shop-confirm-buy');if(b){b.disabled=true;b.textContent='購入処理中…';}
 await buy(id);
 closeShopConfirm();
 if(b){b.disabled=false;b.textContent='購入する';}
 renderShop();
}
async function equip(id){
 if(accountLoading){shopMessage('アカウント情報を確認中です。少し待ってください。');return false;}
 if(!ALL_IDS.includes(id)||!shopOwned(id)){shopMessage('このキャラクターはまだ所持していません。');return false;}
 if(cloudReady&&cloud){
  const {data,error}=await cloud.rpc('equip_soul_hunt_survivor_character',{p_character_id:id});
  if(error){shopMessage(error.message==='character not owned'?'このキャラクターは未購入です。':'キャラクター変更を保存できませんでした：'+error.message);return false;}
  account.clues=Number(data.clue_fragments)||account.clues;
  account.owned=Array.isArray(data.owned_survivor_characters)?data.owned_survivor_characters.filter(x=>IDS.includes(x)):account.owned;
  account.equipped=data.equipped_survivor_character||id;
 }else{account.equipped=id;}
 save();
 if(typeof pickSurvivor==='function')pickSurvivor(id);
 renderShop();wallet();shopMessage((SURVIVOR_INFO[id]||NEW[id]).name+'に変更しました。次回起動時もこのキャラクターが選択されます。');
 return true;
}
function installShop(){
 const home=document.getElementById('sh-home-menu'),button=document.getElementById('sh-menu-shop');
 if(!home||!button||document.getElementById('sh-character-shop'))return;
 const overlay=document.createElement('section');overlay.id='sh-character-shop';overlay.innerHTML='<div class="sh-shop-panel"><header><div><h2>🛍️ キャラクターショップ</h2><p>キャラクターを購入・変更できます。</p></div><div id="sh-shop-wallet"></div></header><div id="sh-shop-grid"></div><p id="sh-shop-message" role="status"></p><button type="button" id="sh-shop-back">← ホーム画面へ戻る</button></div>';
 document.body.appendChild(overlay);shopOverlay=overlay;
 const confirm=document.createElement('div');confirm.id='sh-shop-confirm';confirm.innerHTML='<div class="sh-shop-confirm-panel"><h3>購入確認</h3><p id="sh-shop-confirm-text"></p><div><button type="button" id="sh-shop-confirm-cancel">キャンセル</button><button type="button" id="sh-shop-confirm-buy">購入する</button></div></div>';
 overlay.appendChild(confirm);
 document.getElementById('sh-shop-confirm-cancel').addEventListener('click',closeShopConfirm);
 document.getElementById('sh-shop-confirm-buy').addEventListener('click',confirmShopPurchase);
 confirm.addEventListener('click',e=>{if(e.target===confirm)closeShopConfirm();});
 button.disabled=false;button.classList.remove('is-locked');button.querySelector('em').textContent='利用可能';
 button.querySelector('span').textContent='サバイバーの購入・変更';
 button.addEventListener('click',()=>{renderShop();overlay.style.display='flex';home.style.display='none';});
 document.getElementById('sh-shop-back').addEventListener('click',()=>{overlay.style.display='none';home.style.display='flex';});
 overlay.addEventListener('click',e=>{if(e.target===overlay){overlay.style.display='none';home.style.display='flex';}});
 const style=document.createElement('style');style.id='sh-character-shop-style';style.textContent=String.raw`
 #sh-character-shop{position:fixed;inset:0;z-index:140;display:none;align-items:center;justify-content:center;box-sizing:border-box;padding:12px;background:rgba(5,8,15,.97);overflow:auto;color:#fff;font-family:system-ui,sans-serif}
 .sh-shop-panel{width:min(100%,1040px);max-height:100%;overflow:auto;padding:clamp(12px,2.5vw,24px);box-sizing:border-box;border:1px solid #ffffff30;border-radius:18px;background:linear-gradient(145deg,#172238,#0b111d);box-shadow:0 18px 60px #000a}
 .sh-shop-panel header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}
 .sh-shop-panel h2{margin:0;font-size:clamp(19px,3vw,27px)}.sh-shop-panel header p{margin:5px 0 0;color:#b9c6d9;font-size:12px}
 #sh-shop-wallet{color:#f4d58b;font-weight:900;font-size:15px}
 #sh-shop-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
 .sh-shop-card{min-width:0;display:flex;flex-direction:column;align-items:center;padding:12px;border:1px solid #ffffff24;border-radius:13px;background:#111b2b;text-align:center}
 .sh-shop-card.is-selected{border:2px solid #e6c778;background:#252a32}
 .sh-shop-icon{font-size:30px}.sh-shop-card h3{margin:4px 0;font-size:15px}.sh-shop-card small{color:#b9c7dc}.sh-shop-card p{flex:1;margin:8px 0;color:#d0d8e5;font-size:11px;line-height:1.5;text-align:left}
 .sh-shop-card button,#sh-shop-back{position:static!important;width:100%;min-height:40px;padding:8px;border:1px solid #d7b969;border-radius:9px;background:#6c5428;color:#fff;font-weight:800;font-size:12px}
 .sh-shop-card button:disabled{opacity:.55}.sh-shop-card em{margin-top:6px;color:#c5d2e3;font-size:10px;font-style:normal}
 #sh-shop-message{min-height:1.3em;margin:10px 0;color:#bdebd0;font-size:12px;text-align:center}
 #sh-shop-back{display:block;max-width:260px;margin:10px auto 0;background:#253c59;border-color:#7894b8}
 #sh-shop-confirm{position:fixed;inset:0;z-index:145;display:none;align-items:center;justify-content:center;padding:16px;background:#000b}
 .sh-shop-confirm-panel{width:min(100%,380px);padding:18px;border:1px solid #e5c77777;border-radius:14px;background:#172238;text-align:center}
 .sh-shop-confirm-panel h3{margin:0 0 10px}.sh-shop-confirm-panel p{font-size:13px;line-height:1.6}
 .sh-shop-confirm-panel>div{display:flex;gap:8px}.sh-shop-confirm-panel button{position:static!important;flex:1;min-height:40px;border-radius:8px;border:1px solid #ffffff44;background:#34455e;color:#fff}
 .sh-shop-confirm-panel button:last-child{background:#74572a;border-color:#e6c778}
 @media(max-width:650px){#sh-shop-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.sh-shop-card{padding:9px}.sh-shop-card p{font-size:10px}}
 @media(max-width:360px){#sh-shop-grid{grid-template-columns:1fr}}
 `;document.head.appendChild(style);
 renderShop();
}
function applyEquippedCharacter(){
 const id=ALL_IDS.includes(account.equipped)?account.equipped:'itako';
 account.equipped=id;
 if(!shopOwned(id))account.equipped='itako';
 if(typeof pickSurvivor==='function')pickSurvivor(account.equipped);
 save();
}

const PICK_ORDER=['itako','gambler','doctor','mercenary',...IDS];
function cards(){const host=document.getElementById('survivorChoices');if(!host)return;PICK_ORDER.forEach(id=>{const baseId={itako:'pickItako',gambler:'pickGambler',doctor:'pickDoctor',mercenary:'pickMercenary'}[id];let b=document.getElementById('sh-pick-'+id)||(baseId&&document.getElementById(baseId));if(!b){b=document.createElement('button');b.type='button';b.id='sh-pick-'+id;b.className='sh-new-character';}const q=NEW[id];if(q){b.innerHTML='<span>'+(q.icon||'👤')+'</span><b>'+esc(q.name)+'</b><small>'+esc(q.role)+'</small><em>'+(owns(id)?'選択':'🧩 '+PRICE.toLocaleString())+'</em>';b.style.borderColor=survivorVisual===id?'#fff':(q.color||'#789');if(!baseId)b.onclick=()=>owns(id)?pickSurvivor(id):buy(id);}b.dataset.shPickOrder=String(PICK_ORDER.indexOf(id));host.appendChild(b);});wallet();}
function installGift(){const home=document.getElementById('sh-home-menu');if(!home||document.getElementById('sh-clue-gift'))return;const panel=home.querySelector('.sh-home-panel');if(!panel)return;const a=document.createElement('section');a.id='sh-clue-area';a.innerHTML='<div id="sh-clue-wallet"></div><button id="sh-clue-gift"></button><p id="sh-clue-message"></p><small>キャラクターは各3,508手掛かり。試合・暗号機完成報酬でも入手できます。</small>';panel.insertBefore(a,panel.querySelector('.sh-home-foot')||null);document.getElementById('sh-clue-gift').addEventListener('click',claim);wallet();}
function styles(){if(document.getElementById('sh-survivor-characters-v1-style'))return;const st=document.createElement('style');st.id='sh-survivor-characters-v1-style';st.textContent=String.raw`
#sh-clue-area{margin:14px auto 0;padding:12px;border:1px solid #d6b66b66;border-radius:14px;background:#101a2c;text-align:center}
#sh-clue-wallet{font-weight:900;color:#f3d78d;font-size:17px;margin-bottom:8px}
#sh-clue-gift{display:block;width:100%;min-height:44px;border:1px solid #e7c879;border-radius:10px;background:linear-gradient(120deg,#6d4f23,#a77b36);color:#fff;font-weight:900}
#sh-clue-gift:disabled{opacity:.6;background:#30394a;border-color:#667085}
#sh-clue-message{min-height:1.2em;color:#c9e7d8;font-size:12px;margin:7px 0}
#sh-clue-area small{display:block;color:#aebbd0;font-size:10px;line-height:1.5}
.sh-new-character{position:static!important;min-height:86px;padding:8px!important;border:1px solid #ffffff33;border-radius:11px;background:#18263a;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px}
.sh-new-character span{font-size:20px}.sh-new-character b{font-size:12px}.sh-new-character small{font-size:10px;color:#c4cede}.sh-new-character em{font-style:normal;font-size:10px;color:#f3d78d;font-weight:900}
#sh-new-status{position:fixed;right:12px;bottom:220px;z-index:48;max-width:210px;padding:8px 10px;border-radius:10px;background:#101827ee;border:1px solid #ffffff44;color:#fff;font-size:11px;line-height:1.5;pointer-events:none}
body.sh-hide-spirit #spirit{display:none!important;}
#sh-new-mark{position:fixed;z-index:46;pointer-events:none;width:20px;height:20px;border:2px solid #f6df86;border-radius:50%;box-shadow:0 0 0 5px #f6df8633;transform:translate(-50%,-50%);display:none}`;document.head.appendChild(st);}
function addInfo(){IDS.forEach(id=>{const q=NEW[id];SURVIVOR_INFO[id]={name:q.name,lore:q.lore,buff:q.buff,debuff:q.debuff};if(!SURVIVOR_ROLES.includes(id))SURVIVOR_ROLES.push(id);});}
function aiPurchase(){const store=typeof AI_PROFILE_STORE!=='undefined'?AI_PROFILE_STORE:null;if(!store)return;Object.keys(store).filter(id=>/^survivor-\d+$/.test(id)).forEach((id,i)=>{const p=store[id];if(!p)return;if(!p.shCluesGranted){p.clues=(+p.clues||0)+PRICE;p.shCluesGranted=true;}if(!Array.isArray(p.ownedCharacters))p.ownedCharacters=[];const hasNew=p.ownedCharacters.some(q=>IDS.includes(q));if(!hasNew&&p.clues>=PRICE){const char=IDS[i%IDS.length];p.clues-=PRICE;p.ownedCharacters.push(char);p.inventory=p.inventory||{};p.inventory.characters=p.inventory.characters||{};p.inventory.characters.survivor=Array.isArray(p.inventory.characters.survivor)?p.inventory.characters.survivor:['itako'];if(!p.inventory.characters.survivor.includes(char))p.inventory.characters.survivor.push(char);p.history=Array.isArray(p.history)?p.history:[];p.history.push({event:'survivor_character_purchase',character_id:char,price:PRICE});}});try{localStorage.setItem(typeof AI_PROFILE_STORAGE_KEY!=='undefined'?AI_PROFILE_STORAGE_KEY:'soulHunt.aiProfiles.v1',JSON.stringify(store))}catch(e){}}
function aiRole(id,fallback){const store=typeof AI_PROFILE_STORE!=='undefined'?AI_PROFILE_STORE:null,p=store&&store[id];if(!p||!Array.isArray(p.ownedCharacters))return fallback;return p.ownedCharacters.find(q=>IDS.includes(q))||fallback;}
function initV(v){v.shFarmerCharges=3;v.shFarmerCooldown=0;v.shFarmerRecharge=0;v.shFarmerSpeedUntil=0;v.shFarmerSlowUntil=0;v.shFarmerSensorAt=0;v.shSupportSpeedUntil=0;v.shSupportDecodeUntil=0;v.shHitSpeedUntil=0;v.shTravelChase=0;v.shTravelStacks=0;v.shSoulSwapUsed=false;v.shMagicCharges=3;v.shMagicCD=0;v.shMagicMark=null;v.shInvisibleUntil=0;v.shBall=100;v.shBallCD=0;v.shBallDash=0;v.shBallDistance=0;v.shBallDir={x:1,y:0};v.shBallSteer=null;v.shRescueDecode=0;v.shFragments=0;v.shKnightAIAt=0;v.shKnightThrustDash=null;v.shKnightDanceDash=null;v.shKnightDurability=200;v.shKnightCD={};v.shKnightComboStage=0;v.shKnightComboUntil=0;v.shKnightLastStunAt=0;v.shKnightWhetstoneUses=0;v.shKnightWhetstoneUntil=0;v.shKnightParryUntil=0;v.shKnightParryReserved=0;v.shKnightSlowUntil=0;v.shKnightSlowMultiplier=1;v.shKnightSpeedUntil=0;v.shKnightAttackSpeedUntil=0;v.shKnightNextStunBonus=0;v.shKnightRescueSpeedUntil=0;v.shKnightInitialized=false;}
const dist=(a,b)=>Math.hypot((a.x||0)-(b.x||0),(a.y||0)-(b.y||0));
function say(t){if(typeof window.say==='function')window.say(t);}
const FARMER_VINE_RADIUS=105,FARMER_SENSOR_RADIUS=360;
if(!Array.isArray(window.__shFarmerVines))window.__shFarmerVines=[];
function plantFarmerSeed(v,announce){const now=performance.now()/1000;if(!v||v.alive===false||v.down||v.escaped||(Number(v.shFarmerCharges)||0)<=0||(Number(v.shFarmerCooldown)||0)>0||window.__shFarmerVines.filter(q=>!q.destroyed).length>=3)return false;window.__shFarmerVines.push({id:'farmer-'+now+'-'+Math.random().toString(36).slice(2),owner:String(v.id||'player'),x:v.x,y:v.y,plantedAt:now,stage:0,triggered:false,destroyed:false});const wasFull=Number(v.shFarmerCharges)>=3;v.shFarmerCharges--;v.shFarmerCooldown=10;if(wasFull||!(Number(v.shFarmerRecharge)>0))v.shFarmerRecharge=30;if(announce)say('棘の種を蒔きました。残り '+v.shFarmerCharges+'/3');return true;}
function farmerVineStage(q,now){const elapsed=Math.max(0,now-Number(q.plantedAt||now));return elapsed>=20?2:elapsed>=8?1:0;}
function updateFarmerVines(dt){const now=performance.now()/1000;window.__shFarmerVines=window.__shFarmerVines.filter(q=>!q.destroyed&&now-q.plantedAt<90);for(const v of SURVIVORS())if(roleOf(v)==='farmer'){v.shFarmerCooldown=Math.max(0,(Number(v.shFarmerCooldown)||0)-dt);if((Number(v.shFarmerCharges)||0)<3){v.shFarmerRecharge=Math.max(0,(Number(v.shFarmerRecharge)||0)-dt);if(v.shFarmerRecharge<=0){v.shFarmerCharges++;v.shFarmerRecharge=v.shFarmerCharges<3?30:0;}}}window.__shFarmerVines.forEach(q=>q.stage=farmerVineStage(q,now));if(playerRole==='survivor'&&survivorVisual==='farmer'&&state==='play'){const h=HN.soul?{x:HN.sx,y:HN.sy}:HN,near=window.__shFarmerVines.filter(q=>!q.destroyed&&Math.hypot(h.x-q.x,h.y-q.y)<=FARMER_SENSOR_RADIUS);if(near.length&&performance.now()>(S.shFarmerSensorAt||0)){S.shFarmerSensorAt=performance.now()+3000;const q=near.sort((a,b)=>Math.hypot(h.x-a.x,h.y-a.y)-Math.hypot(h.x-b.x,h.y-b.y))[0],dx=h.x-q.x,dy=h.y-q.y,dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'東':'西'):(dy>0?'南':'北');say('肥沃な土壌：ハンターの振動を感知 '+dir+'方向');}}}
function useFarmerSkill(){if(!plantFarmerSeed(S,true))say((S.shFarmerCharges||0)<=0?'棘の種の補充を待ってください。':'種を蒔ける場所がありません。');return true;}
function useTravelerSkill(){
 if(S.shSoulSwapUsed)return say('魂との位置交換は1試合に1回です。');
 if(!S.soul)return say('先に「魂化」ボタンで魂を出し、魂を移動させてください。');
 const bx=Number(S.x),by=Number(S.y),tx=Number(S.sx),ty=Number(S.sy);
 if(![bx,by,tx,ty].every(Number.isFinite))return say('魂の位置を確認できません。魂化し直してください。');
 if(dist({x:tx,y:ty},S)<8)return say('魂を移動させてから位置交換してください。');
 if(typeof circleBlocked==='function'&&circleBlocked(tx,ty,16))return say('魂の位置に障害物があるため交換できません。');
 S.x=tx;S.y=ty;S.sx=bx;S.sy=by;S.soul=false;S.soulTarget=null;S.soulInitialized=true;S.shSoulSwapUsed=true;
 const sb=document.getElementById('soul');if(sb)sb.textContent='魂化';
 return say('共鳴交換：本体と魂の位置を入れ替えました。');
}
function useHelperSkill(now){
 if(!S.soul)return say('魂化して味方に触れてください。');
 if((S.shSupportCD||0)>0)return say('補助：あと'+Math.ceil(S.shSupportCD)+'秒');
 const target=SURVIVORS().filter(v=>v!==S&&v.alive!==false&&!v.down&&!v.escaped).sort((a,b)=>dist({x:S.sx,y:S.sy},a)-dist({x:S.sx,y:S.sy},b))[0];
 if(!target||dist({x:S.sx,y:S.sy},target)>62)return say('味方の近くまで魂を移動してください。');
 target.shSupportSpeedUntil=now+15000;target.shSupportDecodeUntil=now+30000;S.shSupportCD=40;
 return say('補助を発動：味方を支援！');
}
function useMagicianSkill(now){
 if(!S.shMagicMark&&(S.shMagicCD||0)>0)return say('ステッキ：あと'+Math.ceil(S.shMagicCD)+'秒');
 if(!S.shMagicMark&&(S.shMagicCharges||0)<=0)return say('ステッキを使い切りました。');
 if(!S.shMagicMark){
  const fx=+S.faceX||1,fy=+S.faceY||0,l=Math.hypot(fx,fy)||1,m={x:Math.max(24,Math.min(M.w-24,S.x+fx/l*160)),y:Math.max(24,Math.min(M.h-24,S.y+fy/l*160))};
  if(typeof circleBlocked==='function'&&circleBlocked(m.x,m.y,18))return say('印の位置に障害物があります。向きを変えてください。');
  S.shMagicMark=m;return say('印を設置しました。もう一度能力を押すと移動します。');
 }
 const m=S.shMagicMark;
 if(typeof circleBlocked==='function'&&circleBlocked(m.x,m.y,18))return say('印の位置に障害物があります。');
 S.x=m.x;S.y=m.y;S.sx=S.x;S.sy=S.y;S.shMagicMark=null;S.shMagicCharges=Math.max(0,S.shMagicCharges-1);
 S.shInvisibleUntil=now+2000;S.shMagicSpeedUntil=now+2000;S.shMagicCD=10;
 return say('瞬間移動！2秒間、姿を隠します。');
}
function offenseControlLocked(v){
 if(!v||v.alive===false||v.escaped||v.down||v.carried||Number(v.hp)<=0)return true;
 if(typeof chairs!=='undefined'&&Array.isArray(chairs)&&chairs.some(ch=>ch&&ch.occupant===v))return true;
 return false;
}
function useOffenseSkill(){
 if(offenseControlLocked(S))return say('ダウン中・運搬中・ロケットチェア拘束中はタックルできません。');
 if(S.shBallDash>0){S.shBallDash=0;S.shBallSteer=null;S.shBallCD=Math.max(Number(S.shBallCD)||0,5);return say('タックルを中断しました。');}
 if((S.shBallCD||0)>0||S.shBall<9)return say('ボールの回復を待ってください。');
 const fx=+S.faceX||1,fy=+S.faceY||0,l=Math.hypot(fx,fy)||1;
 S.shBallDir={x:fx/l,y:fy/l};S.shBallSteer=null;S.shBallDash=1;S.shBallDistance=0;
 return say('ラグビーボールでタックル！');
}
const NEW_SKILL_HANDLERS=Object.freeze({
 dopagagi:useDopagagiSkill,
 traveler:useTravelerSkill,
 helper:useHelperSkill,
 magician:useMagicianSkill,
 collector:()=>false,
 offense:useOffenseSkill,
 farmer:useFarmerSkill,
 knight:()=>window.__shKnight?.useMainSkill?.()||false
});
function useDopagagiBottle(){const now=performance.now();if(playerRole!=='survivor'||state!=='play'||survivorVisual!=='dopagagi'||S.soul)return false;if((S.shDopaBottleUses||0)>=3)return say('エナジー小瓶は使い切りました'),false;const q=S.decodeTarget;if(!q||q.done||Math.hypot(S.x-q.x,S.y-q.y)>100)return say('暗号機の前で解読中に使用してください'),false;if(Number(S.shDopaBottleUntil)>now)return false;S.shDopaBottleUses=(S.shDopaBottleUses||0)+1;S.shDopaBottleUntil=now+12000;S.shDopaBottlePenaltyUntil=0;window.soulHuntAudio?.play('dopagagiBoost');say('エナジー小瓶！12秒間、解読速度+45%');return true;}
function useDopagagiSkill(now=performance.now()){if(playerRole!=='survivor'||state!=='play'||survivorVisual!=='dopagagi')return false;if(S.soul){if((S.shDopaPeekCD||0)>0)return say('魂の覗き見：クールタイム中'),false;const hp=HN.soul?{x:HN.sx,y:HN.sy}:HN,dx=hp.x-S.sx,dy=hp.y-S.sy,angle=Math.atan2(dy,dx),dirs=['東','南東','南','南西','西','北西','北','北東'];S.shDopaPeekDirection=dirs[Math.round(angle/(Math.PI/4)+8)%8];S.shDopaPeekUntil=now+5000;S.shDopaPeekCD=25;window.soulHuntAudio?.play('dopagagiBoost');say('魂の覗き見：ハンターは'+S.shDopaPeekDirection+'方向！');return true;}if(!S.decodeTarget||S.decodeTarget.done)return say('暗号機を解読中に使用してください'),false;if((S.shDopaOverdriveCD||0)>0)return say('オーバードライブ：クールタイム中'),false;S.shDopaOverdriveUntil=now+3000;S.shDopaOverdriveCD=28;S._shDopaReveal={x:S.x,y:S.y,until:now+3000};window.__shDopaHunterReveal=S._shDopaReveal;window.soulHuntAudio?.play('dopagagiBoost');say('オーバードライブ！3秒間、解読速度+90%。位置がハンターに通知された！');return true;}
function tickDopagagi(v,dt,now){v.shDopaOverdriveCD=Math.max(0,(v.shDopaOverdriveCD||0)-dt);v.shDopaPeekCD=Math.max(0,(v.shDopaPeekCD||0)-dt);if(v.shDopaBottleUntil&&now>=v.shDopaBottleUntil){v.shDopaBottleUntil=0;v.shDopaBottlePenaltyUntil=now+4000;}if(v.soul)v._shDopaWasSoul=true;else if(v._shDopaWasSoul){if(v._shDopaMainBodyHit){v.hitStun=Math.max(Number(v.hitStun)||0,.8);v._shDopaMainBodyHit=false;}v._shDopaWasSoul=false;}}
function abilityNew(characterId=survivorVisual){
 if(playerRole!=='survivor'||state!=='play'||!IDS.includes(characterId)||survivorVisual!==characterId)return false;
 const handler=NEW_SKILL_HANDLERS[characterId];
 return typeof handler==='function'?handler(performance.now()):false;
}
function spawnCollectibles(){if(!window.__shCollectibleSouls){const sources=Array.isArray(cps)&&cps.length?cps:[{x:M.w*.2,y:M.h*.2},{x:M.w*.8,y:M.h*.2},{x:M.w*.5,y:M.h*.5},{x:M.w*.2,y:M.h*.8},{x:M.w*.8,y:M.h*.8}];window.__shCollectibleSouls=Array.from({length:10},(_,i)=>{const p=sources[i%sources.length],ring=Math.floor(i/sources.length),angle=i*2.399963;return{x:Math.max(24,Math.min(M.w-24,p.x+Math.cos(angle)*(34+ring*24))),y:Math.max(24,Math.min(M.h-24,p.y+Math.sin(angle)*(34+ring*24))),got:false};});}}
function collectSoul(v=S){if(roleOf(v)!=='collector'||!v.soul||(v.shFragments||0)>=10)return false;spawnCollectibles();const q=window.__shCollectibleSouls.find(q=>!q.got&&Math.hypot(q.x-v.sx,q.y-v.sy)<56);if(!q)return false;q.got=true;v.shFragments++;if(v===S)say('小さな魂を回収！解読速度+'+(v.shFragments*2)+'%');return true;}
function status(){if(playerRole==='hunter'){let reveal=document.getElementById('sh-dopa-hunter-reveal');if(!reveal){reveal=document.createElement('div');reveal.id='sh-dopa-hunter-reveal';reveal.style.cssText='display:none;position:fixed;left:50%;top:72px;transform:translateX(-50%);z-index:1300;padding:8px 12px;border:1px solid #e2a64d;border-radius:9px;background:#24180deF;color:#ffe3ad;font-size:12px;font-weight:900;pointer-events:none';document.body.appendChild(reveal);}const r=window.__shDopaHunterReveal;if(r&&r.until>performance.now()){reveal.textContent='ノアの位置を感知！ 最終位置 '+Math.round(r.x)+', '+Math.round(r.y);reveal.style.display='block';}else reveal.style.display='none';}renderSoulMarkers();let noise=document.getElementById('sh-farmer-noise');if(!noise){noise=document.createElement('div');noise.id='sh-farmer-noise';noise.style.cssText='display:none;position:fixed;inset:0;z-index:75;pointer-events:none;background:repeating-linear-gradient(0deg,#a22 0 1px,transparent 1px 4px),repeating-linear-gradient(90deg,#e44 0 1px,transparent 1px 6px);opacity:.16;mix-blend-mode:screen';document.body.appendChild(noise);}noise.style.display=Number(window.__shFarmerNoiseUntil)>performance.now()?'block':'none';const el=document.getElementById('sh-new-status');if(!el)return;if(state!=='play'||playerRole!=='survivor'||!IDS.includes(survivorVisual)){el.style.display='none';return;}el.style.display='block';if(survivorVisual==='magician')el.innerHTML='ステッキ：'+S.shMagicCharges+'/3<br>クールタイム：'+Math.ceil(S.shMagicCD||0)+'秒';else if(survivorVisual==='offense'){el.innerHTML='ボール耐久：'+Math.floor(S.shBall||0)+'%<br>'+(S.shBallDash>0?'タックル中（能力ボタンで中止）':'クールタイム '+Math.ceil(S.shBallCD||0)+'秒');const b=document.getElementById('skill');if(b){b.textContent=S.shBallDash>0?'タックル中止':'タックル開始';b.disabled=offenseControlLocked(S)||(S.shBallDash<=0&&((S.shBallCD||0)>0||S.shBall<9));}}else if(survivorVisual==='collector')el.innerHTML='小さな魂：'+(S.shFragments||0)+'/10<br>解読ボーナス：+'+((S.shFragments||0)*2)+'%';else if(survivorVisual==='dopagagi')el.innerHTML='エナジー小瓶：'+Math.max(0,3-(S.shDopaBottleUses||0))+'/3<br>小瓶効果：'+(Number(S.shDopaBottleUntil)>performance.now()?'有効':'なし')+'<br>オーバードライブ：'+Math.ceil(S.shDopaOverdriveCD||0)+'秒<br>魂の覗き見：'+Math.ceil(S.shDopaPeekCD||0)+'秒'+(Number(S.shDopaPeekUntil)>performance.now()?'<br>ハンター：'+S.shDopaPeekDirection+'方向':'');else if(survivorVisual==='farmer')el.innerHTML='棘の種：'+(S.shFarmerCharges||0)+'/3<br>播種クールタイム：'+Math.ceil(S.shFarmerCooldown||0)+'秒<br>次の補充：'+Math.ceil(S.shFarmerRecharge||0)+'秒<br>蔓：'+window.__shFarmerVines.length+'/3';else if(survivorVisual==='helper')el.innerHTML='補助クールタイム：'+Math.ceil(S.shSupportCD||0)+'秒<br>魂状態で味方に接触';else if(survivorVisual==='knight')el.innerHTML='剣の耐久：'+Math.floor(S.shKnightDurability||0)+'/200<br>連撃：'+(S.shKnightComboStage||0)+'/3<br>砥石：'+(2-(S.shKnightWhetstoneUses||0))+'/2';else if(survivorVisual==='prisoner')el.innerHTML='累計解読：'+Math.floor(S.shPrisonerTotalDecode||0)+'%<br>黄の伝送：'+(S.shPrisonerYellowUnlocked?'解放済み':'150%で解放');else el.innerHTML='チェイス解読強化：+'+((S.shTravelStacks||0)*3)+'%<br>位置交換：'+(S.shSoulSwapUsed?'使用済み':'1回使用可能');}
function beginHunterOffenseKnockback(push,dirX,dirY){
 const soul=!!HN.soul,startX=soul?HN.sx:HN.x,startY=soul?HN.sy:HN.y;
 let allowed=0,blocked=false;
 for(let distance=3;distance<push;distance+=3){
  const tx=startX+dirX*distance,ty=startY+dirY*distance;
  if(tx<20||tx>M.w-20||ty<20||ty>M.h-20||(typeof circleBlocked==='function'&&circleBlocked(tx,ty,18))){blocked=true;break;}
  allowed=distance;
 }
 if(!blocked){
  const tx=startX+dirX*push,ty=startY+dirY*push;
  if(tx<20||tx>M.w-20||ty<20||ty>M.h-20||(typeof circleBlocked==='function'&&circleBlocked(tx,ty,18)))blocked=true;
  else allowed=push;
 }
 const targetX=startX+dirX*allowed,targetY=startY+dirY*allowed;
 // ノックバック移動の演出時間と、ハンターが行動不能になる時間を分離する。
 const duration=Math.max(.28,Math.min(.68,.24+allowed/650));
 // ハンターのスタンは、押し戻し先に実際の障害物がある場合だけ発生する。
 const stunDuration=blocked?Math.max(1.2,Math.min(4.0,1.2+allowed/95)):0;
 HN.shOffenseKnockback={soul,startX,startY,targetX,targetY,elapsed:0,duration};
 if(stunDuration>0)HN.stun=Math.max(Number(HN.stun)||0,stunDuration);
 return {blocked:blocked||allowed<push-.5,distance:allowed,duration};
}
function updateHunterOffenseKnockback(dt){
 const k=HN&&HN.shOffenseKnockback;if(!k)return;
 if(state!=='play'){HN.shOffenseKnockback=null;return;}
 k.elapsed=Math.min(k.duration,k.elapsed+Math.max(0,Number(dt)||0));
 const t=k.duration>0?k.elapsed/k.duration:1,eased=1-Math.pow(1-t,3);
 const desiredX=k.startX+(k.targetX-k.startX)*eased,desiredY=k.startY+(k.targetY-k.startY)*eased;
 let x=k.soul?HN.sx:HN.x,y=k.soul?HN.sy:HN.y;
 const dx=desiredX-x,dy=desiredY-y,distNow=Math.hypot(dx,dy),steps=Math.max(1,Math.ceil(distNow/3));
 for(let i=0;i<steps;i++){
  const nx=x+dx/steps,ny=y+dy/steps;
  if(nx<20||nx>M.w-20||ny<20||ny>M.h-20||(typeof circleBlocked==='function'&&circleBlocked(nx,ny,18))){
   k.targetX=x;k.targetY=y;k.elapsed=k.duration;break;
  }
  x=nx;y=ny;
 }
 if(k.soul){HN.sx=x;HN.sy=y;}else{HN.x=x;HN.y=y;}
 // ノックバック演出だけを終了し、スタンは共通の試合更新処理に減算させる。
 if(k.elapsed>=k.duration){HN.shOffenseKnockback=null;}
}
function stopOffenseDash(v,reason){
 v.shBallDash=0;v.shBallSteer=null;v.shBallCD=Math.max(Number(v.shBallCD)||0,5);
 if(v===S&&reason)say(reason);
}
function stepOffenseDash(v,dt){
 if(!v||!(v.shBallDash>0))return;
 // A dash started before a hit must not continue after downing, pickup,
 // or rocket-chair restraint changes the survivor's state.
 if(offenseControlLocked(v)){stopOffenseDash(v);return;}
 const step=Math.max(0,Number(dt)||0);
 if(v===S&&v.shBallSteer){
  const steer=v.shBallSteer,sl=Math.hypot(steer.x,steer.y);
  if(sl>.12)v.shBallDir={x:steer.x/sl,y:steer.y/sl};
 }
 const dir=v.shBallDir||{x:1,y:0},beforeX=v.x,beforeY=v.y;
 const wanted=260*step,steps=Math.max(1,Math.ceil(wanted/3)),piece=wanted/steps;
 let wallHit=false;
 // Move in short straight-line samples. Do not let moveSmart sidestep around a wall.
 for(let i=0;i<steps;i++){
  const nx=v.x+dir.x*piece,ny=v.y+dir.y*piece;
  if(nx<20||nx>M.w-20||ny<20||ny>M.h-20||(typeof circleBlocked==='function'&&circleBlocked(nx,ny,16,v))){wallHit=true;break;}
  v.x=nx;v.y=ny;
 }
 const moved=dist(v,{x:beforeX,y:beforeY});
 v.shBallDistance=(Number(v.shBallDistance)||0)+moved;
 v.shBall=Math.max(0,(Number(v.shBall)||0)-step*9);
 const hunter=HN.soul?{x:HN.sx,y:HN.sy}:HN;
 if(wallHit){
  // 自分が障害物へ衝突した場合はタックルを終了し、プレイヤー操作も一時停止する。
  v.hitStun=Math.max(Number(v.hitStun)||0,Math.min(2,Math.max(.5,(Number(v.shBallDistance)||0)/160)));
  if(v===S)S.decodeTarget=null;
  stopOffenseDash(v,'壁・障害物に衝突！自身が硬直しました。');
 }else if(dist(v,hunter)<56){
  const run=Number(v.shBallDistance)||0,nx=hunter.x-v.x,ny=hunter.y-v.y,l=Math.hypot(nx,ny)||1;
  const dirX=nx/l,dirY=ny/l,push=Math.min(260,Math.max(55,run*.7));
  const idoraRuntime=window.__SH_IDORA_INTEGRATION__;
  const knockback=idoraRuntime?.isActive?.()
    ? (idoraRuntime.applyOffenseTackle?.(push,dirX,dirY)||beginHunterOffenseKnockback(push,dirX,dirY))
    : beginHunterOffenseKnockback(push,dirX,dirY);
  const rescued=knockback.blocked?!!window.soulHuntTeamState?.rescueCarriedByTackle?.(v):false;
  if(!rescued&&v===S)say(knockback.blocked?'タックル成功！障害物への衝突でハンターをスタンさせました。':'タックル成功！ハンターを押し戻しました。');
  stopOffenseDash(v);
 }else if(v.shBall<=0){
  stopOffenseDash(v,'ボールの耐久がなくなり、タックル終了！');
 }else{
  v.shBallDash=1;
 }
}
function bestSupportTarget(v){
return SURVIVORS().filter(a=>a&&a!==v&&a.alive!==false&&!a.down&&!a.escaped&&!a.carried)
.sort((a,b)=>{
const score=q=>dist(v,q)-(Number(q.hp)<2?90:0)-(nearHunter(q)<320?80:0)-(q.decodeTarget?12:0);
return score(a)-score(b);
})[0]||null;
}
function prepareTravelerAI(v,{threatDistance}){
 if(v.soul||v.shSoulSwapUsed||threatDistance>=300||(Number(v.en)||0)<=15)return;
 v.soul=true;v.sx=v.x;v.sy=v.y;v.soulTarget={x:v.x+(v.x-HN.x)*.5,y:v.y+(v.y-HN.y)*.5};
}
function prepareHelperAI(v,{safeToSoul}){
 if(v.soul||(v.shSupportCD||0)>0||!safeToSoul)return;
 const target=bestSupportTarget(v);
 if(target&&dist(v,target)<520){v.soul=true;v.sx=v.x;v.sy=v.y;v.soulTarget={x:target.x,y:target.y};v.shSupportTargetId=target.id;}
}
function prepareCollectorAI(v,{safeToSoul}){
 if(v.soul||(v.shFragments||0)>=10||!safeToSoul)return;
 if(v.ai&&(!v.ai.decodeTarget||v.ai.decodeTarget.done||!cps.includes(v.ai.decodeTarget))){const decode=cps.filter(q=>!q.done).sort((a,b)=>dist(v,a)-dist(v,b))[0]||null;v.ai.decodeTarget=decode;if(decode)v.ai.mode='decode';}
 spawnCollectibles();
 const next=window.__shCollectibleSouls?.filter(q=>!q.got).sort((a,b)=>dist(v,a)-dist(v,b))[0];
 if(next&&dist(v,next)<620){v.soul=true;v.sx=v.x;v.sy=v.y;v.soulTarget={x:next.x,y:next.y};}
}
const AI_PREPARE_HANDLERS=Object.freeze({traveler:prepareTravelerAI,helper:prepareHelperAI,collector:prepareCollectorAI});
const AI_SOUL_START_HANDLERS=Object.freeze({
 itako:v=>{if(v.soul||!v.ai||(Number(v.ai.autoSkillCD)||0)>0||(Number(v.en)||0)<=18)return;const spirit=spirits.filter(q=>!q.got).sort((a,b)=>dist(v,a)-dist(v,b))[0];if(spirit&&dist(v,spirit)<520){v.sx=v.x;v.sy=v.y;v.soulInitialized=true;v.soul=true;v.soulTarget={x:spirit.x,y:spirit.y};v.ai.autoSkillCD=8;}}
});
function prepareAIPassive(v){
 if(!v||v===S&&playerRole==='survivor'||!v.alive||v.down||v.escaped)return;
 const handler=AI_PREPARE_HANDLERS[roleOf(v)];
 if(!handler)return;
 const threatDistance=nearHunter(v);
 const safeToSoul=threatDistance>400&&HN.attack<=0&&HN.attackRecovery<=0&&Number(v.ai?._hitFleeTimer||0)<=0;
 handler(v,{threatDistance,safeToSoul});
}
function aiCollectorDecodeWhileSoul(v,dt){
if(roleOf(v)!=='collector'||!v.soul||!v.ai||v.down||v.escaped)return;
const q=v.ai.decodeTarget;
if(!q||q.done||!cps.includes(q)||dist(v,q)>=82)return;
const bal=window.SOUL_HUNT_BALANCE.survivor,now=performance.now();
let mult=1+Math.min(10,Number(v.shFragments)||0)*.02+((Number(q.p)||0)>=50?.10:0);
if(Number(v.shSupportDecodeUntil)>now)mult*=1.10;
mult*=Number(v.aiPersonalityEffects?.decode)||1;
mult*=Number(window.__shHunterDecodePenalty)||1;
mult*=Number(window.__shMiddleDecode)||1;
const deterioration=Number(v.hp)===1?([1,.97,.96,.95][Number(window.__shHunterDeteriorateRank)||0]||1):1;
q.p=Math.min(100,(Number(q.p)||0)+(100/bal.decodeBaseSeconds)*Math.max(0,dt)*mult*deterioration);
if(q.p>=100){q.p=100;q.done=true;grantWellEarned(v);if(v.ai.decodeTarget===q)v.ai.decodeTarget=null;}
}
function updateTravelerAIPassive(v,dt){
 if(nearHunter(v)<300){v.shTravelChase=(v.shTravelChase||0)+dt;if(v.shTravelChase>=15){const n=Math.floor(v.shTravelChase/15);v.shTravelStacks=Math.min(5,(v.shTravelStacks||0)+n);v.shTravelChase-=n*15;}}else v.shTravelChase=0;
 const soulThreat=dist({x:v.sx,y:v.sy},hunterPoint());
 if(v.soul&&!v.shSoulSwapUsed&&nearHunter(v)<300&&soulThreat>240&&!circleBlocked(v.sx,v.sy,16)){
  const bx=v.x,by=v.y;v.x=v.sx;v.y=v.sy;v.sx=bx;v.sy=by;v.shSoulSwapUsed=true;v.soul=false;v.soulTarget=null;
 }
}
function updateCollectorAIPassive(v){
 if(!v.soul)return;
 collectSoul(v);
 if((v.shFragments||0)>=10){v.soul=false;v.soulTarget=null;}
 else{
  const next=window.__shCollectibleSouls?.filter(q=>!q.got).sort((a,b)=>dist({x:v.sx,y:v.sy},a)-dist({x:v.sx,y:v.sy},b))[0];
  if(next)v.soulTarget={x:next.x,y:next.y};else{v.soul=false;v.soulTarget=null;}
 }
}
function updateHelperAIPassive(v,now){
 v.shSupportCD=Math.max(0,(v.shSupportCD||0));
 if(!v.soul||(v.shSupportCD||0)>0)return;
 if(nearHunter(v)<260){v.soul=false;v.soulTarget=null;return;}
 const target=bestSupportTarget(v);
 if(target&&dist({x:v.sx,y:v.sy},target)<=42){
  target.shSupportSpeedUntil=now+15000;target.shSupportDecodeUntil=now+30000;v.shSupportCD=40;v.soul=false;v.soulTarget=null;
 }
}
function updateMagicianAIPassive(v,now){
 v.shMagicCD=Math.max(0,(v.shMagicCD||0));
 if((v.shMagicCharges||0)<=0||v.shMagicCD>0)return;
 const threat=nearHunter(v)<260;
 if(v.shMagicMark){
  if(!circleBlocked(v.shMagicMark.x,v.shMagicMark.y,18)){v.x=v.shMagicMark.x;v.y=v.shMagicMark.y;v.sx=v.x;v.sy=v.y;v.shMagicMark=null;v.shMagicCharges--;v.shInvisibleUntil=now+2000;v.shMagicSpeedUntil=now+2000;v.shMagicCD=10;}
 }else if(threat){
  const hp=hunterPoint(),dx=v.x-hp.x,dy=v.y-hp.y,l=Math.hypot(dx,dy)||1;
  for(const range of [160,140,120,100]){const m={x:Math.max(24,Math.min(M.w-24,v.x+dx/l*range)),y:Math.max(24,Math.min(M.h-24,v.y+dy/l*range))};if(!circleBlocked(m.x,m.y,18)){v.shMagicMark=m;break;}}
 }
}
function updateOffenseAIPassive(v,dt){
 v.shBallCD=Math.max(0,(v.shBallCD||0)-dt);
 if(v.shBallDash>0){stepOffenseDash(v,dt);return;}
 if(v.shBallCD<=0&&v.shBall>=9&&nearHunter(v)<250){const hp=hunterPoint(),dx=hp.x-v.x,dy=hp.y-v.y,l=Math.hypot(dx,dy)||1;v.shBallDir={x:dx/l,y:dy/l};v.shBallDash=1;v.shBallDistance=0;}
}
const AI_SOUL_MOVE_HANDLERS=Object.freeze({
 itako:()=>{},
 gambler:(v,ctx)=>{ctx.canMove=(Number(v.en)||0)>0;ctx.energyDrain=(v.gamblerFailure>0?5:1.5)*ctx.dt;},
 doctor:()=>{},mercenary:()=>{},traveler:()=>{},helper:()=>{},magician:()=>{},collector:()=>{},offense:()=>{}
});
const AI_MOVEMENT_POST_HANDLERS=Object.freeze({
 itako:()=>{},gambler:(v,ctx)=>{if(ctx.moving)v.en=Math.max(0,(Number(v.en)||0)-(v.gamblerFailure>0?5:1.5)*ctx.dt);if(v.en<=0)ctx.moving=false;},
 doctor:()=>{},mercenary:()=>{},traveler:()=>{},helper:()=>{},magician:()=>{},collector:()=>{},offense:()=>{}
});
const AI_DECODE_HANDLERS=Object.freeze({
 dopagagi:(v,q,ctx)=>{const now=performance.now(),threat=nearHunter(v)<300,chair=[{x:520,y:1080},{x:1500,y:520},{x:2580,y:980},{x:1200,y:1660}].some(p=>Math.hypot(v.x-p.x,v.y-p.y)<220);ctx.multiplier*=1.45;if(Number(v.hp)===1||threat||chair)ctx.multiplier*=1.10/1.45;if(Number(v.shDopaBottleUntil)>now)ctx.multiplier+=.45;if(Number(v.shDopaOverdriveUntil)>now)ctx.multiplier+=.90;if(v.soul&&q&&Math.hypot(v.sx-q.x,v.sy-q.y)<180)ctx.multiplier*=.90;},
 itako:()=>{},
 gambler:()=>{},
 doctor:()=>{},
 mercenary:()=>{},
 traveler:(v,q,ctx)=>{ctx.multiplier*=1+Math.min(5,Number(v.shTravelStacks)||0)*.03;},
 helper:(v,q,ctx)=>{if(Number(v.shSupportDecodeUntil)>ctx.now)ctx.multiplier*=1.10;},
 magician:(v,q,ctx)=>{ctx.multiplier*=.92;},
 collector:(v,q,ctx)=>{ctx.multiplier*=1+Math.min(10,Number(v.shFragments)||0)*.02+((Number(q.p)||0)>=50?.10:0);},
 offense:(v,q,ctx)=>{ctx.multiplier*=.8*(1+Math.min(2,Number(v.shRescueDecode)||0)*.10);},
 farmer:(v,q,ctx)=>{ctx.multiplier*=.90;}
});
const AI_SKILL_HANDLERS=Object.freeze({
 dopagagi:(v,ctx)=>{const now=performance.now(),target=v.ai?.decodeTarget||v.decodeTarget;if(v.soul){if(v.shDopaPeekCD>0)return false;const hp=HN.soul?{x:HN.sx,y:HN.sy}:HN,dx=hp.x-v.sx,dy=hp.y-v.sy,angle=Math.atan2(dy,dx),dirs=['東','南東','南','南西','西','北西','北','北東'];v.shDopaPeekDirection=dirs[Math.round(angle/(Math.PI/4)+8)%8];v.shDopaPeekUntil=now+5000;v.shDopaPeekCD=25;if(v.ai){v.ai.dopaHunterDirection=v.shDopaPeekDirection;v.ai.dopaHunterDirectionUntil=now+5000;}return true;}if(target&&!target.done&&!v.soul&&(v.shDopaBottleUses||0)<3&&!(v.shDopaBottleUntil>now)&&Math.random()<Math.min(.08,Math.max(0,ctx.dt||0)*.08)){v.shDopaBottleUses=(v.shDopaBottleUses||0)+1;v.shDopaBottleUntil=now+12000;return true;}if(!target||target.done||v.soul||v.shDopaOverdriveCD>0)return false;v.shDopaOverdriveUntil=now+3000;v.shDopaOverdriveCD=28;v._shDopaReveal={x:v.x,y:v.y,until:now+3000};window.__shDopaHunterReveal=v._shDopaReveal;ctx.cooldown=28;return true;},
 itako:(v,ctx)=>{
  if(v.soul||!v.eq||(hunterVisual==='flab'&&HN.survivorSkillLocked)||(!ctx.useRangeChecks&&(ctx.autoSkillCD>0||!ctx.threat)))return false;
  const near=Number.isFinite(Number(ctx.near??ctx.bodyDist))?Number(ctx.near??ctx.bodyDist):Infinity,skillUse=Number.isFinite(Number(ctx.skillUse))?Number(ctx.skillUse):.5;
  const setCooldown=key=>{ctx.cooldown=Number(ctx.cooldownBySkill&&ctx.cooldownBySkill[key])||5;};
  if(v.eq==='探索'&&!ctx.useRangeChecks&&ctx.autoSkillCD<=0&&ctx.threat){v.ai.soulTarget={x:HN.x,y:HN.y};setCooldown('explore');return true;}
  if(v.eq==='走者'&&ctx.autoSkillCD<=0&&(!ctx.useRangeChecks||near<150+skillUse*210&&near>130)){v.cd=5;setCooldown('runner');return true;}
  if(v.eq==='癒し'&&v.hp<2&&v.en>=20&&(!ctx.useRangeChecks||near>220+skillUse*100)){v.hp=2;v.en-=20;setCooldown('heal');return true;}
  if(v.eq==='欺き'&&ctx.autoSkillCD<=0&&(!ctx.useRangeChecks||near<160+skillUse*170)){const dx=v.x-HN.x,dy=v.y-HN.y,l=Math.hypot(dx,dy)||1;v.decoy={x:v.x,y:v.y,ttl:6,dx:dx/l,dy:dy/l};setCooldown('decoy');return true;}
  return false;
 },
 gambler:(v,ctx)=>{
  if(v.gamblerCD>0||v.en<v.gamblerNextCost||!(ctx.threat||ctx.autoSkillCD<=0&&Math.random()<ctx.dt*.18))return false;
  const used=allyGamblerBetFor(v);if(used)ctx.cooldown=1.2;return used;
 },
 doctor:(v,ctx)=>{
  const skillUse=Number.isFinite(Number(ctx.skillUse))?Number(ctx.skillUse):.5;
  const proactive=ctx.hasTarget&&v.hp<2&&v.doctorCharges<4&&!v.doctorActive&&ctx.bodyDist>430&&Math.random()<ctx.dt*(.18+skillUse*.34);
  if(proactive)return useDoctorSedative(v,false);
  if(ctx.autoSkillCD<=0&&ctx.threat)return useDoctorSedative(v,false);
  return false;
 },
 mercenary:(v,ctx)=>ctx.autoSkillCD<=0&&ctx.threat?useMercenaryElbow(v,false):false,
 traveler:()=>false,
 helper:()=>false,
 magician:()=>false,
 collector:()=>false,
 offense:()=>false,
 farmer:(v,ctx)=>{if(!ctx.threat||Number(v.shFarmerCharges)<=0||Number(v.shFarmerCooldown)>0)return false;const hp=HN.soul?{x:HN.sx,y:HN.sy}:HN,dx=v.x-hp.x,dy=v.y-hp.y,l=Math.hypot(dx,dy)||1,ox=v.x,oy=v.y;v.x=Math.max(24,Math.min(M.w-24,v.x+dx/l*55));v.y=Math.max(24,Math.min(M.h-24,v.y+dy/l*55));const planted=plantFarmerSeed(v,false);v.x=ox;v.y=oy;return planted;}
});
const AI_TIMERS_HANDLERS=Object.freeze({
 dopagagi:(v,dt)=>{const now=performance.now();v.shDopaOverdriveCD=Math.max(0,(Number(v.shDopaOverdriveCD)||0)-dt);v.shDopaPeekCD=Math.max(0,(Number(v.shDopaPeekCD)||0)-dt);if(v.shDopaBottleUntil&&now>=v.shDopaBottleUntil){v.shDopaBottleUntil=0;v.shDopaBottlePenaltyUntil=now+4000;}if(v.soul)v._shDopaWasSoul=true;else if(v._shDopaWasSoul){if(v._shDopaMainBodyHit){v.hitStun=Math.max(Number(v.hitStun)||0,.8);v._shDopaMainBodyHit=false;}v._shDopaWasSoul=false;}},
 itako:(v,dt)=>{v.cd=Math.max(0,(Number(v.cd)||0)-dt);},
 gambler:(v,dt)=>{v.gamblerCD=Math.max(0,(Number(v.gamblerCD)||0)-dt);v.gamblerFailure=Math.max(0,(Number(v.gamblerFailure)||0)-dt);v.gamblerReveal=Math.max(0,(Number(v.gamblerReveal)||0)-dt);},
 doctor:()=>{},mercenary:()=>{},traveler:()=>{},helper:()=>{},magician:()=>{},collector:()=>{},offense:()=>{}
});
const AI_MOVEMENT_HANDLERS=Object.freeze({
 itako:(v,ctx)=>{if(v.eq==='走者'&&v.cd>0)ctx.speed=165;},
 gambler:(v,ctx)=>{ctx.speed*=1+.04*(Number(v.gamblerStacks)||0);if(v.gamblerFailure>0)ctx.speed*=.8;if(!ctx.soul)v.en=Math.min(100,(Number(v.en)||0)+5*(1+.015*(Number(v.gamblerStacks)||0))*ctx.dt);},
 doctor:(v,ctx)=>{if(v.doctorActive&&(ctx.strictStop||!ctx.threat)){ctx.skip=true;return;}if(ctx.threat&&v.doctorActive){v.doctorActive=false;v.doctorProgress=0;}ctx.speed*=.95;},
 mercenary:(v,ctx)=>{ctx.speed*=1+(v.adrenaline>0?.18:0);ctx.skipMovement=(Number(v.elbowDash)||0)>0;},
 traveler:(v,ctx)=>{if(ctx.threatDistance<300)ctx.speed*=1.05;if(Number(v.shHitSpeedUntil)>ctx.now)ctx.speed*=1.17;},
 helper:()=>{},
 magician:(v,ctx)=>{if(Number(v.shMagicSpeedUntil)>ctx.now)ctx.speed*=1.15;},
 collector:()=>{},
 offense:()=>{}
});
const AI_POST_UPDATE_HANDLERS=Object.freeze({
 traveler:updateTravelerAIPassive,
 helper:(v,dt,now)=>{v.shSupportCD=Math.max(0,(v.shSupportCD||0)-dt);updateHelperAIPassive(v,now);},
 magician:(v,dt,now)=>{v.shMagicCD=Math.max(0,(v.shMagicCD||0)-dt);updateMagicianAIPassive(v,now);},
 collector:updateCollectorAIPassive,
 offense:updateOffenseAIPassive
});
function updateAIPassives(v,dt){
 if(!v||v===S&&playerRole==='survivor'||!v.alive||v.down||v.escaped)return;
 const handler=AI_POST_UPDATE_HANDLERS[roleOf(v)];
 if(handler)handler(v,Math.max(0,Number(dt)||0),performance.now());
}
function tickTraveler(v,dt){
 if(nearHunter(v)<300){v.shTravelChase=(v.shTravelChase||0)+dt;if(v.shTravelChase>=15){const n=Math.floor(v.shTravelChase/15);v.shTravelStacks=Math.min(5,(v.shTravelStacks||0)+n);v.shTravelChase-=n*15;}}
 else v.shTravelChase=0;
}
function tickHelper(v,dt,now){
 v.shSupportCD=Math.max(0,(v.shSupportCD||0)-dt);
 if(!v.soul||(v.shSupportCD||0)>0)return;
 const target=SURVIVORS().filter(a=>a!==v&&a.alive!==false&&!a.down&&!a.escaped).sort((a,b)=>dist({x:v.sx,y:v.sy},a)-dist({x:v.sx,y:v.sy},b))[0];
 if(target&&dist({x:v.sx,y:v.sy},target)<=36){target.shSupportSpeedUntil=now+15000;target.shSupportDecodeUntil=now+30000;v.shSupportCD=40;say('魂が味方に触れ、補助を自動発動！');}
}
function tickMagician(v,dt){v.shMagicCD=Math.max(0,(v.shMagicCD||0)-dt);}
function tickCollector(v){if(v.soul)collectSoul(v);}
function tickOffense(v,dt){
 v.shBallCD=Math.max(0,(v.shBallCD||0)-dt);
 if(v.shBallDash>0)stepOffenseDash(v,dt);
}
const NEW_CHARACTER_TICK_HANDLERS=Object.freeze({
 dopagagi:tickDopagagi,
 traveler:tickTraveler,
 helper:tickHelper,
 magician:tickMagician,
 collector:tickCollector,
 offense:tickOffense
});
function tick(dt){
 const now=performance.now();updateHunterOffenseKnockback(dt);updateFarmerVines(dt);
 // Character-specific passive updates are dispatched by the active runtime scope.
 // This shared pass only expires cross-character support effects on their owners.
 SURVIVORS().forEach(v=>{if(v.shSupportSpeedUntil&&now>=v.shSupportSpeedUntil)v.shSupportSpeedUntil=0;if(v.shSupportDecodeUntil&&now>=v.shSupportDecodeUntil)v.shSupportDecodeUntil=0;});
}
function hooks(){
let dopaBottleButton=document.getElementById('sh-dopagagi-bottle');if(!dopaBottleButton){dopaBottleButton=document.createElement('button');dopaBottleButton.id='sh-dopagagi-bottle';dopaBottleButton.type='button';dopaBottleButton.textContent='エナジー小瓶';dopaBottleButton.style.cssText='display:none;position:fixed!important;right:136px;bottom:120px;z-index:1210;width:104px;height:58px;min-width:0;min-height:0;border-radius:12px;background:#9a6a2c;color:#fff;font-size:12px;font-weight:900;touch-action:manipulation';dopaBottleButton.addEventListener('click',useDopagagiBottle);document.body.appendChild(dopaBottleButton);}setInterval(()=>{const show=state==='play'&&playerRole==='survivor'&&survivorVisual==='dopagagi'&&!S.soul;dopaBottleButton.style.display=show?'block':'none';dopaBottleButton.disabled=!show||(S.shDopaBottleUses||0)>=3||!S.decodeTarget||Number(S.shDopaBottleUntil)>performance.now();dopaBottleButton.textContent='小瓶 '+Math.max(0,3-(S.shDopaBottleUses||0))+'/3';},250);
const oldPick=window.pickSurvivor;if(oldPick)window.pickSurvivor=function(id){if(IDS.includes(id)&&!owns(id)){msg('このキャラクターは未購入です。3,508手掛かりで購入してください。');return;}return oldPick(id);};
const syncSpiritButton=()=>{const spiritButton=document.getElementById('spirit');const show=playerRole==='survivor'&&state==='play'&&survivorVisual==='itako';document.body.classList.toggle('sh-hide-spirit',!show);if(spiritButton){spiritButton.style.setProperty('display',show?'block':'none','important');spiritButton.disabled=!show;}};const oldUI=window.updateGamblerUI;if(oldUI)window.updateGamblerUI=function(){oldUI();syncSpiritButton();const b=document.getElementById('skill');if(!b)return;if(playerRole==='survivor'&&state==='play'&&IDS.includes(survivorVisual)){b.style.display=survivorVisual==='collector'?'none':'block';if(survivorVisual!=='offense')b.disabled=false;if(survivorVisual==='traveler'){b.textContent=S.shSoulSwapUsed?'魂共鳴（使用済み）':(S.soul?'魂共鳴（位置交換）':'魂共鳴（魂化後に使用）');b.disabled=!!S.shSoulSwapUsed;}if(survivorVisual==='dopagagi'){b.textContent=S.soul?'魂の覗き見（CT '+Math.ceil(S.shDopaPeekCD||0)+'秒）':'オーバードライブ（CT '+Math.ceil(S.shDopaOverdriveCD||0)+'秒）';b.disabled=S.soul?(S.shDopaPeekCD||0)>0:(!S.decodeTarget||(S.shDopaOverdriveCD||0)>0);}if(survivorVisual==='farmer'){b.textContent='棘の播種（'+(S.shFarmerCharges||0)+'/3）';b.disabled=(S.shFarmerCharges||0)<=0||(S.shFarmerCooldown||0)>0||window.__shFarmerVines.length>=3;}if(survivorVisual==='helper'){b.textContent=(S.shSupportCD>0?'補助 CD '+Math.ceil(S.shSupportCD)+'秒':'補助');b.disabled=!S.soul||S.shSupportCD>0;}if(survivorVisual==='magician'){b.textContent=S.shMagicMark?'印へ瞬間移動（残り'+S.shMagicCharges+'）':'マジックステッキ（残り'+S.shMagicCharges+'）';b.disabled=!S.shMagicMark&&(S.shMagicCD>0||S.shMagicCharges<=0);}/* Offense button label and disabled state are owned by status(); do not overwrite them here. */}};
const runtime=window.SoulHuntCharacterRuntime;if(runtime){runtime.register('survivor','doctor','specialUpdate',({dt,context})=>{const v=context&&context.actor;if(v)updateDoctorSpecial(v,dt,!!context.player);});runtime.register('survivor','mercenary','specialUpdate',({dt,context})=>{const v=context&&context.actor;if(v)updateMercenarySpecial(v,dt,!!context.player);});IDS.forEach(id=>{runtime.registerControl('survivor',id,'aiTimers',(v,context)=>{const handler=AI_TIMERS_HANDLERS[id];if(handler)handler(v,Math.max(0,Number(context.dt)||0));return true;});runtime.registerControl('survivor',id,'aiMovement',(v,context)=>{const handler=AI_MOVEMENT_HANDLERS[id];if(handler)handler(v,context);return true;});runtime.registerControl('survivor',id,'aiSkill',(v,context)=>{const handler=AI_SKILL_HANDLERS[id];if(handler)context.used=!!handler(v,context);return true;});runtime.registerControl('survivor',id,'aiDecode',(v,q,context)=>{const handler=AI_DECODE_HANDLERS[id];if(handler)handler(v,q,context);return true;});runtime.registerControl('survivor',id,'aiSoulStart',v=>{const handler=AI_SOUL_START_HANDLERS[id];if(handler)handler(v);return true;});runtime.registerControl('survivor',id,'aiSoulMove',(v,context)=>{const handler=AI_SOUL_MOVE_HANDLERS[id];if(handler)handler(v,context);return true;});runtime.registerControl('survivor',id,'aiMovementPost',(v,context)=>{const handler=AI_MOVEMENT_POST_HANDLERS[id];if(handler)handler(v,context);return true;});runtime.registerControl('survivor',id,'newSkill',()=>abilityNew(id));runtime.register('survivor',id,'aiPrepare',({context})=>{const v=context&&context.actor;if(roleOf(v)===id)prepareAIPassive(v);});runtime.register('survivor',id,'aiPostUpdate',({dt,context})=>{const v=context&&context.actor;if(roleOf(v)!==id)return;if(id==='doctor'||id==='mercenary')runtime.dispatchFor('survivor',id,'specialUpdate',dt,{actor:v,player:false});aiCollectorDecodeWhileSoul(v,dt);updateAIPassives(v,dt);});});Object.entries(NEW_CHARACTER_TICK_HANDLERS).forEach(([id,handler])=>runtime.register('survivor',id,'update',({dt})=>{if(playerRole==='survivor'&&state==='play'&&survivorVisual===id)handler(S,Math.max(0,Number(dt)||0),performance.now());}));}const skillButton=document.getElementById('skill');if(skillButton)skillButton.addEventListener('click',e=>{if(playerRole==='survivor'&&state==='play'&&IDS.includes(survivorVisual)){e.preventDefault();e.stopImmediatePropagation();invokeSurvivorSkill();}},true);setInterval(syncSpiritButton,80);syncSpiritButton();
const oldAbility=window.ability;if(oldAbility)window.ability=function(){if(abilityNew())return;return oldAbility.apply(this,arguments);};
const oldDecode=window.playerDecodeRateMultiplier;if(oldDecode)window.playerDecodeRateMultiplier=function(){let m=oldDecode();if(survivorVisual==='farmer')m*=.90;if(survivorVisual==='traveler')m*=1+(S.shTravelStacks||0)*.03;if(survivorVisual==='collector'){m*=1+(S.shFragments||0)*.02;if(S.decodeTarget&&(Number(S.decodeTarget.p)||0)>=50)m*=1.10;}if(Number(S.shSupportDecodeUntil)>performance.now())m*=1.10;if(survivorVisual==='magician')m*=.92;if(survivorVisual==='offense')m*=.8;if(survivorVisual==='offense')m*=1+Math.min(2,S.shRescueDecode||0)*.10;if(survivorVisual==='dopagagi'){const now=performance.now(),chair=[{x:520,y:1080},{x:1500,y:520},{x:2580,y:980},{x:1200,y:1660}].some(p=>Math.hypot(S.x-p.x,S.y-p.y)<220),threat=nearHunter(S)<300;if(Number(S.hp)===1||chair||threat)m*=1.10/1.45;if(Number(S.shDopaBottleUntil)>now)m+=.45;if(Number(S.shDopaOverdriveUntil)>now)m+=.90;if(S.soul&&cps.some(q=>Math.hypot(S.sx-q.x,S.sy-q.y)<180))m*=.90;}return m;};
const oldMove=window.moveSmart;if(oldMove)window.moveSmart=function(o,dx,dy,speed,dt){let m=1;const id=roleOf(o),now=performance.now();if(id==='traveler'&&nearHunter(o)<300)m*=1.05;if(id==='farmer'&&Number(o.shFarmerSpeedUntil)>now)m*=1.08;if((o===HN||playerRole==='hunter'&&!SURVIVORS().includes(o))&&Number(HN.shFarmerSlowUntil)>now)m*=.8;if(Number(o&&o.shHitSpeedUntil)>now)m*=1.17;if(Number(o&&o.shMagicSpeedUntil)>now)m*=1.15;if(Number(o&&o.shSupportSpeedUntil)>now)m*=1.10;if(roleOf(o)==='dopagagi'&&Number(o.shDopaBottlePenaltyUntil)>now)m*=.85;const nowSec=performance.now()/1000;for(const q of window.__shFarmerVines){if(q.destroyed)continue;const stage=farmerVineStage(q,nowSec);if(Math.hypot(o.x-q.x,o.y-q.y)>FARMER_VINE_RADIUS)continue;if(o===HN){if(stage===0)q.destroyed=true;else if(!q.triggered){q.triggered=true;q.destroyed=true;HN.shFarmerSlowUntil=performance.now()+1200;if(stage>=2)window.__shFarmerNoiseUntil=performance.now()+1500;}}else if(o&&SURVIVORS().includes(o))o.shFarmerSpeedUntil=performance.now()+1000;}return oldMove(o,dx,dy,speed*m,dt);};
const oldSolid=window.moveSolid;if(oldSolid)window.moveSolid=function(o,dx,dy,speed,dt){if(Number(HN.shFarmerSlowUntil)>performance.now()&&(o===HN||playerRole==='survivor'&&o===HN))speed*=.8;return oldSolid(o,dx,dy,speed,dt);};
const oldDamage=window.applyHunterDamage;if(oldDamage)window.applyHunterDamage=function(v,amount){const id=roleOf(v),terrorImmune=id==='magician'&&Number(v.rescueProgress)>0;const out=oldDamage(v,terrorImmune&&Number(amount)>1?1:amount);if(out&&id==='traveler'){v.shHitSpeedUntil=performance.now()+2000;v.hitBoost=0;SURVIVORS().forEach(a=>a.shSupportDecodeUntil=performance.now()+7000);}if(out&&id==='dopagagi'&&v.soul)v._shDopaMainBodyHit=true;return out;};
const oldResolve=window.resolveHunterAttack;if(oldResolve)window.resolveHunterAttack=function(targetId){const target=typeof survivorById==='function'?survivorById(targetId):SURVIVORS().find(v=>String(v.id)===String(targetId));if(target&&roleOf(target)==='magician'&&Number(target.rescueProgress)>0){target.rescueProgress=0;target.rescueChairId=null;target.rescueTarget=null;const result=oldResolve.apply(this,arguments);if(result)say('マジシャン：救助恐怖を無効化！');return result;}return oldResolve.apply(this,arguments);};
const oldAI=window.updateSecondSurvivorAI;if(oldAI)window.updateSecondSurvivorAI=function(dt,v){v=v||ALLY2;const id=roleOf(v),runtime=window.SoulHuntCharacterRuntime;if(runtime&&id){runtime.dispatchFor('survivor',id,'aiPrepare',dt,{actor:v});}else prepareAIPassive(v);if(id==='offense'&&v.shBallDash>0){if(runtime&&id)runtime.dispatchFor('survivor',id,'aiPostUpdate',dt,{actor:v});else updateAIPassives(v,dt);return;}const out=oldAI.apply(this,arguments);if(runtime&&id){runtime.dispatchFor('survivor',id,'aiPostUpdate',dt,{actor:v});}else{aiCollectorDecodeWhileSoul(v,dt);updateAIPassives(v,dt);}return out;};
const oldWindowVault=window.beginWindowVault;if(oldWindowVault)window.beginWindowVault=function(v){const ok=oldWindowVault.apply(this,arguments);if(ok&&roleOf(v)==='traveler'&&v.vaulting)v.vaulting.duration=Math.max(.2,v.vaulting.duration/1.2);if(ok&&roleOf(v)==='farmer'&&v.vaulting)v.vaulting.duration=Math.max(.2,v.vaulting.duration/0.9);return ok;};
const oldPalletVault=window.beginSoulHuntPalletVault;if(oldPalletVault)window.beginSoulHuntPalletVault=function(v){const ok=oldPalletVault.apply(this,arguments);if(ok&&roleOf(v)==='traveler'&&v.palletVaulting)v.palletVaulting.duration=Math.max(.2,v.palletVaulting.duration/1.2);if(ok&&roleOf(v)==='farmer'&&v.palletVaulting)v.palletVaulting.duration=Math.max(.2,v.palletVaulting.duration/0.9);return ok;};
const oldDropPallet=window.dropSoulHuntPallet;if(oldDropPallet)window.dropSoulHuntPallet=function(b,v){const before=Number(HN.stun)||0,oldSpeed=v&&v._shPalletDropSpeed;if(v&&roleOf(v)==='farmer')v._shPalletDropSpeed=1.1;const ok=oldDropPallet.apply(this,arguments);if(v&&roleOf(v)==='farmer')v._shPalletDropSpeed=oldSpeed||1;const after=Number(HN.stun)||0;if(ok&&roleOf(v)==='offense'&&after>before)HN.stun=Math.max(before,after*1.3);if(ok&&roleOf(v)==='farmer'&&after>before)HN.stun=Math.max(before,after+.2);return ok;};
const oldAttackUpdate=window.updateHunterAttack;if(oldAttackUpdate)window.updateHunterAttack=function(dt){const before=HN.attackState&&HN.attackState.phase,result=oldAttackUpdate.apply(this,arguments),after=HN.attackState&&HN.attackState.phase;if(before==='windup'&&after==='recovery'){const ax=HN.attackState.originX+HN.attackState.dirX*60,ay=HN.attackState.originY+HN.attackState.dirY*60;const target=window.__shFarmerVines.filter(q=>!q.destroyed&&farmerVineStage(q,performance.now()/1000)>=1).sort((a,b)=>Math.hypot(a.x-ax,a.y-ay)-Math.hypot(b.x-ax,b.y-ay))[0];if(target&&Math.hypot(target.x-ax,target.y-ay)<=65)target.destroyed=true;}return result;};
const oldUpdate=window.update;if(oldUpdate)window.update=function(dt){const hold=playerRole==='survivor'&&survivorVisual==='collector'&&S.soul,dashLock=playerRole==='survivor'&&survivorVisual==='offense'&&S.shBallDash>0,ix=input.x,iy=input.y;if(dashLock){const steerLength=Math.hypot(ix,iy);S.shBallSteer=steerLength>.12?{x:ix,y:iy}:null;}if(hold||dashLock){input.x=0;input.y=0;}if(hold){S.soul=false;}try{const wasPlaying=state==='play';const r=oldUpdate.apply(this,arguments);if(wasPlaying&&playerRole==='survivor'&&Array.isArray(cps)){cps.forEach((c,i)=>{if(c.done&&!(S._shClueCipherRewards||[]).includes(i)){S._shClueCipherRewards=S._shClueCipherRewards||[];S._shClueCipherRewards.push(i);addClues(20,'暗号機完成');}});}if(hold){S.soul=true;input.x=ix;input.y=iy;const l=Math.hypot(ix,iy)||1;if(Math.hypot(ix,iy)>.08){S.en=Math.max(0,S.en-1.5*dt);const nx=Math.max(20,Math.min(M.w-20,S.sx+ix/l*185*dt)),ny=Math.max(20,Math.min(M.h-20,S.sy+iy/l*185*dt));if(typeof circleBlocked!=='function'||!circleBlocked(nx,S.sy,16))S.sx=nx;if(typeof circleBlocked!=='function'||!circleBlocked(S.sx,ny,16))S.sy=ny;}collectSoul(S);if(dist({x:S.sx,y:S.sy},S)>S.range||S.en<=0){S.soul=false;S.en=Math.max(0,S.en-12);say('魂が本体へ帰還しました。');}}tick(dt);status();return r;}finally{if(hold||dashLock){input.x=ix;input.y=iy;}if(S.shBallDash<=0)S.shBallSteer=null;}};
const oldStart=window.startMatch;if(oldStart)window.startMatch=function(){const r=oldStart.apply(this,arguments);currentMatchKey=(account.id||'guest')+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);rewardSequence=0;matchRewardArmed=true;matchRewarded=false;S._shClueMatchRewarded=false;SURVIVORS().forEach(initV);initV(S);S.shBall=100;S.shMagicCharges=3;S.shFragments=0;S.shTravelStacks=0;S.shTravelChase=0;S.shSoulSwapUsed=false;S.shMagicMark=null;S.shSupportCD=0;window.__shCollectibleSouls=null;window.__shFarmerVines=[];window.__shFarmerNoiseUntil=0;spawnCollectibles();S._shClueCipherRewards=[];S._shClueMatchRewarded=false;SURVIVORS().forEach(bindSurvivorRuntimeState);bindSurvivorRuntimeState(S);return r;};
}
function drawFarmerCharacter(px,py,scale=1){x.save();x.translate(px,py);x.scale(scale,scale);x.lineJoin='round';x.fillStyle='rgba(0,0,0,.28)';x.beginPath();x.ellipse(0,42,23,6,0,0,Math.PI*2);x.fill();/* worn boots */x.fillStyle='#302b25';x.fillRect(-17,34,13,12);x.fillRect(4,34,13,12);/* patched work trousers */x.fillStyle='#765b3e';x.beginPath();x.moveTo(-14,-7);x.lineTo(14,-7);x.lineTo(18,39);x.lineTo(3,40);x.lineTo(0,15);x.lineTo(-4,40);x.lineTo(-18,39);x.closePath();x.fill();x.strokeStyle='#c29b5d';x.lineWidth=3;x.beginPath();x.moveTo(-10,-6);x.lineTo(-9,23);x.moveTo(10,-6);x.lineTo(9,23);x.stroke();/* patched linen shirt */x.fillStyle='#b8ad8e';x.beginPath();x.moveTo(-11,-18);x.lineTo(-22,-8);x.lineTo(-16,13);x.lineTo(16,13);x.lineTo(22,-8);x.lineTo(11,-18);x.closePath();x.fill();x.strokeStyle='#66543c';x.lineWidth=1.5;x.stroke();/* face and stubble */x.fillStyle='#c99e7b';x.beginPath();x.arc(0,-25,12,0,Math.PI*2);x.fill();x.fillStyle='#493b2e';x.beginPath();x.arc(0,-28,12,Math.PI,Math.PI*2);x.lineTo(12,-23);x.lineTo(8,-19);x.lineTo(-8,-19);x.lineTo(-12,-23);x.fill();x.fillStyle='#544638';x.beginPath();x.moveTo(-8,-18);x.lineTo(8,-18);x.lineTo(5,-12);x.lineTo(-5,-12);x.closePath();x.fill();/* torn straw hat */x.fillStyle='#b69a55';x.beginPath();x.ellipse(0,-39,20,5,0,0,Math.PI*2);x.fill();x.beginPath();x.moveTo(-12,-41);x.quadraticCurveTo(-9,-53,0,-51);x.quadraticCurveTo(11,-52,13,-41);x.closePath();x.fill();x.strokeStyle='#5e4a2e';x.lineWidth=2;x.beginPath();x.moveTo(12,-43);x.lineTo(18,-48);x.moveTo(-14,-40);x.lineTo(-20,-44);x.stroke();/* seed pouch */x.fillStyle='#4e3827';x.beginPath();x.roundRect(12,4,12,15,3);x.fill();x.fillStyle='#a38a54';x.fillRect(14,5,8,2);/* rusty hand hoe */x.strokeStyle='#6d5b42';x.lineWidth=3;x.beginPath();x.moveTo(-21,-4);x.lineTo(-29,31);x.stroke();x.strokeStyle='#8b6040';x.lineWidth=4;x.beginPath();x.moveTo(-34,31);x.lineTo(-23,31);x.stroke();/* soil-stained fingers */x.fillStyle='#3c3328';x.beginPath();x.arc(18,-1,3,0,Math.PI*2);x.fill();x.restore();}
function drawNewCharacter(v,px,py,scale=1){const id=roleOf(v)||survivorCharacterId(v),q=NEW[id];if(id==='farmer'){drawFarmerCharacter(px,py,scale);return;}if(!q)return; x.save();x.translate(px,py);x.scale(scale,scale);x.lineJoin='round';x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.ellipse(0,42,22,6,0,0,Math.PI*2);x.fill();const colors={farmer:'#687c43',traveler:'#4e879f',helper:'#b18ac9',magician:'#493b76',collector:'#4e9d8c',offense:'#a66b3e'};x.fillStyle=colors[id];x.beginPath();x.moveTo(-12,-10);x.lineTo(-24,42);x.lineTo(-7,47);x.lineTo(0,24);x.lineTo(7,47);x.lineTo(24,42);x.lineTo(12,-10);x.closePath();x.fill();x.fillStyle='#eadbd1';x.beginPath();x.arc(0,-24,13,0,Math.PI*2);x.fill();x.fillStyle=id==='magician'?'#252036':id==='offense'?'#493d2d':'#26313c';x.beginPath();x.arc(0,-28,14,Math.PI,Math.PI*2);x.lineTo(14,-23);x.lineTo(-14,-23);x.fill();x.fillStyle='#fff';x.fillRect(-7,-25,3,2);x.fillRect(4,-25,3,2);x.strokeStyle=q.color;x.lineWidth=3;x.beginPath();if(id==='farmer'){x.moveTo(-18,-7);x.lineTo(-26,34);x.moveTo(18,-7);x.lineTo(26,34);}else if(id==='traveler'){x.moveTo(-22,-4);x.lineTo(-32,32);x.arc(-32,35,4,0,Math.PI*2);}else if(id==='helper'){x.moveTo(20,-2);x.lineTo(28,28);x.arc(28,30,4,0,Math.PI*2);}else if(id==='magician'){x.moveTo(-18,-36);x.lineTo(18,-36);x.moveTo(0,-36);x.lineTo(0,-48);}else if(id==='collector'){x.arc(20,5,8,0,Math.PI*2);}else{x.arc(0,7,18,0,Math.PI*2);}x.stroke();x.restore();}
function installDrawing(){const old=window.drawSurvivorCharacter;if(old)window.drawSurvivorCharacter=function(v,px,py,scale){const id=roleOf(v)||survivorCharacterId(v);if(NEW[id]){const invisible=Number(v&&v.shInvisibleUntil)>performance.now();x.save();if(invisible)x.globalAlpha=.18;try{return drawNewCharacter(v,px,py,scale);}finally{x.restore();}}return old(v,px,py,scale);};installFarmerFieldDrawing();}
function installFarmerFieldDrawing(){const base=window.draw;if(!base||base.__shFarmerFieldDraw)return;const wrapped=function(){base.apply(this,arguments);if(state!=='play'||!Array.isArray(window.__shFarmerVines)||!(playerRole==='hunter'||playerRole==='survivor'&&survivorVisual==='farmer'))return;const cs=window.soulHuntCameraState;if(!cs)return;const now=performance.now()/1000;x.save();x.translate(W/2,H/2);x.scale(cs.zoom,cs.zoom);x.translate(-(cs.cx+W/cs.zoom/2),-(cs.cy+H/cs.zoom/2));const leaf=(px,py,angle,size,color)=>{x.save();x.translate(px,py);x.rotate(angle);x.fillStyle=color;x.beginPath();x.ellipse(0,0,size,size*.43,0,0,Math.PI*2);x.fill();x.strokeStyle='rgba(26,55,25,.72)';x.lineWidth=1.2;x.beginPath();x.moveTo(-size*.8,0);x.lineTo(size*.8,0);x.stroke();x.restore();};const flower=(px,py,size)=>{x.save();x.translate(px,py);for(let k=0;k<7;k++){const a=k*Math.PI*2/7;x.save();x.rotate(a);x.fillStyle=k%2?'#b92d3c':'#e14b50';x.beginPath();x.ellipse(0,-size*.53,size*.29,size*.57,0,0,Math.PI*2);x.fill();x.strokeStyle='#7c1e2b';x.lineWidth=1;x.stroke();x.restore();}x.fillStyle='#e7b84e';x.beginPath();x.arc(0,0,size*.22,0,Math.PI*2);x.fill();x.fillStyle='#7d5527';for(let k=0;k<5;k++){const a=k*Math.PI*2/5;x.beginPath();x.arc(Math.cos(a)*size*.12,Math.sin(a)*size*.12,1.2,0,Math.PI*2);x.fill();}x.restore();};window.__shFarmerVines.forEach(q=>{if(q.destroyed)return;const elapsed=Math.max(0,now-q.plantedAt),stage=farmerVineStage(q,now),r=FARMER_VINE_RADIUS;x.save();x.translate(q.x,q.y);x.fillStyle='rgba(26,20,13,.16)';x.beginPath();x.ellipse(0,5,r*.98,r*.68,0,0,Math.PI*2);x.fill();const soil=x.createRadialGradient(0,0,8,0,0,r);soil.addColorStop(0,'rgba(76,65,37,.16)');soil.addColorStop(.72,'rgba(76,65,37,.08)');soil.addColorStop(1,'rgba(76,65,37,0)');x.fillStyle=soil;x.beginPath();x.arc(0,0,r,0,Math.PI*2);x.fill();x.strokeStyle='rgba(170,190,112,.42)';x.lineWidth=2;x.setLineDash([7,6]);x.beginPath();x.arc(0,0,r,0,Math.PI*2);x.stroke();x.setLineDash([]);x.strokeStyle='rgba(92,76,48,.36)';x.lineWidth=1;x.beginPath();x.arc(0,0,r-5,.2,Math.PI*.82);x.stroke();for(let k=0;k<12;k++){const a=k*Math.PI/6,rr=r-7;x.fillStyle='rgba(97,75,46,.3)';x.beginPath();x.ellipse(Math.cos(a)*rr,Math.sin(a)*rr,3,1.2,a,0,Math.PI*2);x.fill();}if(stage===0){x.fillStyle='#29251b';x.beginPath();x.ellipse(0,0,7,4,-.35,0,Math.PI*2);x.fill();x.strokeStyle='#8b7950';x.lineWidth=1.4;x.beginPath();x.moveTo(0,2);x.quadraticCurveTo(-4,9,-1,14);x.stroke();if(elapsed>=4){x.strokeStyle='#688c43';x.lineWidth=3;x.beginPath();x.moveTo(0,1);x.quadraticCurveTo(2,-8,5,-15);x.stroke();leaf(4,-11,-.55,7,'#83a84f');}}else{for(let k=0;k<8;k++){const a=k*Math.PI/4,len=35+(k%3)*12,ex=Math.cos(a)*len,ey=Math.sin(a)*len;x.strokeStyle='#557b3e';x.lineWidth=4;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(ex*.38- Math.sin(a)*9,ey*.38+Math.cos(a)*9,ex,ey);x.stroke();leaf(ex*.62-Math.sin(a)*8,ey*.62+Math.cos(a)*8,a+.9,10,k%2?'#789b49':'#92aa50');leaf(ex*.78+Math.sin(a)*7,ey*.78-Math.cos(a)*7,a-1.1,8,'#64883f');const tx=ex*.48,ty=ey*.48;x.fillStyle='#a3b45b';x.beginPath();x.moveTo(tx,ty);x.lineTo(tx+Math.cos(a+1.8)*7,ty+Math.sin(a+1.8)*7);x.lineTo(tx+Math.cos(a-1.8)*7,ty+Math.sin(a-1.8)*7);x.closePath();x.fill();}if(stage===2){for(let k=0;k<3;k++){const a=k*Math.PI*2/3+.4,px=Math.cos(a)*43,py=Math.sin(a)*43;flower(px,py,13);}flower(0,-5,15);}}x.restore();});x.restore();};wrapped.__shFarmerFieldDraw=true;window.draw=wrapped;}
function installSoulMarkers(){if(!document.getElementById('sh-small-souls')){const e=document.createElement('div');e.id='sh-small-souls';e.style.cssText='position:fixed;inset:0;z-index:25;pointer-events:none';document.body.appendChild(e);}if(!document.getElementById('sh-new-mark')){const m=document.createElement('div');m.id='sh-new-mark';document.body.appendChild(m);}}
function renderSoulMarkers(){const host=document.getElementById('sh-small-souls'),mark=document.getElementById('sh-new-mark');if(host)host.innerHTML='';if(mark)mark.style.display='none';if(state!=='play')return;const cam=window.soulHuntCameraState||{cx:0,cy:0,zoom:1};const rect=c.getBoundingClientRect(),screen=(p)=>({x:rect.left+rect.width/2+(p.x-(cam.cx+(rect.width/cam.zoom)/2))*cam.zoom,y:rect.top+rect.height/2+(p.y-(cam.cy+(rect.height/cam.zoom)/2))*cam.zoom});if(survivorVisual==='magician'&&S.shMagicMark&&mark){const p=screen(S.shMagicMark);mark.style.left=p.x+'px';mark.style.top=p.y+'px';mark.style.display='block';}if(survivorVisual==='collector'&&S.soul&&host){spawnCollectibles();window.__shCollectibleSouls.filter(q=>!q.got).forEach(q=>{const p=screen(q),dot=document.createElement('i');dot.style.cssText='position:absolute;width:10px;height:10px;border-radius:50%;background:#9effe0;box-shadow:0 0 12px #7dffdc;left:'+(p.x-5)+'px;top:'+(p.y-5)+'px';host.appendChild(dot);});}}async function initCloud(){try{const mod=await import('https://esm.sh/@supabase/supabase-js@2');cloud=mod.createClient('https://pbepbgnytxekfcldxbhz.supabase.co','sb_publishable_wBwUYMu4fHxUcloCoTPd4w_Q84_6jaz');window.__SH_PLAYER_CLOUD__=cloud;let {data:{session},error}=await cloud.auth.getSession();if(error)throw error;if(!session){const signed=await cloud.auth.signInAnonymously();if(signed.error)throw signed.error;session=signed.data.session;}const got=await cloud.from('soul_hunt_player_accounts').select('clue_fragments,owned_survivor_characters,gift_claims,equipped_survivor_character').eq('user_id',session.user.id).single();if(got.error)throw got.error;account={id:session.user.id,clues:Number(got.data.clue_fragments)||0,owned:(got.data.owned_survivor_characters||[]).filter(x=>IDS.includes(x)),claimed:Array.isArray(got.data.gift_claims)?got.data.gift_claims:[],equipped:ALL_IDS.includes(got.data.equipped_survivor_character)?got.data.equipped_survivor_character:'itako'};cloudReady=true;applyEquippedCharacter();save();}catch(e){console.warn('SOUL HUNT account sync unavailable; using local guest wallet.',e&&e.message||e);}finally{accountLoading=false;if(!cloudReady)applyEquippedCharacter();if(cloudReady){window.__SH_PLAYER_CLOUD__=cloud;window.__SH_PLAYER_ACCOUNT_ID__=account.id;}window.dispatchEvent(new Event('sh-player-account-ready'));wallet();cards();renderShop();if(cloudReady)flushClueRewards();}}
window.__SH_PLAYER_ACCOUNT_STATE__=()=>({accountLoading,cloudReady,owned:account.owned.slice(),clues:account.clues});
window.addEventListener('sh-player-account-updated',event=>{
 const detail=event.detail||{};
 if(Array.isArray(detail.owned_survivor_characters)){
  account.owned=detail.owned_survivor_characters.filter(id=>IDS.includes(id));
  if(detail.equipped_survivor_character&&ALL_IDS.includes(detail.equipped_survivor_character))account.equipped=detail.equipped_survivor_character;
  save();cards();renderShop();wallet();
 }
});
function init(){addInfo();styles();const h=document.getElementById('survivorChoices');if(h){const s=document.createElement('div');s.id='sh-new-status';document.body.appendChild(s);}installSoulMarkers();installDrawing();cards();installGift();installShop();hooks();initCloud();const u=window.updateSurvivorSelection;if(u)window.updateSurvivorSelection=function(){u();cards();};const st=window.startMatch;if(st&&!st.__shNewStartGuard){const w=window.startMatch;window.startMatch=function(){if(accountLoading){msg('アカウント情報を確認中です。少し待ってください。');return;}if(IDS.includes(survivorVisual)&&!owns(survivorVisual)){msg('キャラクターを購入してください。');return;}return w.apply(this,arguments);};window.startMatch.__shNewStartGuard=true;}setInterval(()=>{installGift();if(state==='play')status();if(matchRewardArmed&&!matchRewarded&&['win','lose','draw'].includes(state)){matchRewarded=true;matchRewardArmed=false;S._shClueMatchRewarded=true;addClues(50,'試合完了');}if(cloudReady&&pendingRewards.length)flushClueRewards();},250);
window.addEventListener('online',()=>{if(cloudReady)flushClueRewards();});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&cloudReady)flushClueRewards();});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();