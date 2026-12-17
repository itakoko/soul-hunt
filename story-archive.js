/* Soul Hunt scattered narrative archive. Additive UI/data layer; no gameplay state mutation. */
(function(root){
'use strict';
if(root.__SH_STORY_ARCHIVE__)return;
const KEY='soulHunt.storyArchive.v1';
const entries={
 itako:{name:'いたこ',side:'survivor',profile:'廃病院に残された声を聞き続ける霊媒師。声の主を探すうち、霧の研究施設へたどり着いた。',secret:'彼女が最初に聞いた声は、まだ施設に入っていない人物のものだった。',links:['ivy','idora'],records:[
  ['消えた呼び声','古い受信簿には、廃病院から届いたはずのない内線記録がある。発信者欄には「地下・無人区画」とだけ記されていた。'],
  ['声の主','「帰る場所を作って」と声は告げた。いたこは、その声が助けを求めているのか、誰かを呼び寄せているのか判断できなかった。']
 ]},
 gambler:{name:'ギャンブラー',side:'survivor',profile:'運命を賭けて仲間を救おうとする勝負師。施設に来る前から、失踪者の名前が並ぶ奇妙な賭け札を持っていた。',secret:'賭け札の裏には、まだ発見されていない部屋番号が書かれている。',links:['collector','flab'],records:[
  ['最後の賭け札','札に書かれた数字は、研究棟の実験番号と一致する。勝敗の記録だけが、すべて空欄だった。'],
  ['胴元の署名','署名は何度見ても読めない。ただ、四つに分かれた円の印だけは、別の記録にも残っている。']
 ]},
 doctor:{name:'医師',side:'survivor',profile:'閉鎖された研究棟で負傷者を治療していた医師。最後の鎮静剤を自分のために使う決断をした。',secret:'医療記録には、同じ患者に二つの異なる生体反応が記録されている。',links:['helper','ivy'],records:[
  ['二重の脈拍','一人の患者の記録に、同じ時刻の異なる二つの脈拍が残されていた。片方はベッド上、もう片方は廊下の奥で検出されている。'],
  ['未投与の薬','鎮静剤の在庫記録は一つ多い。医師は自分が使った薬とは別に、誰かが薬を持ち出した可能性を疑っている。']
 ]},
 mercenary:{name:'傭兵',side:'survivor',profile:'崩壊した施設の警備を担っていた元傭兵。任務の終了後も、封鎖区画から届く救難信号を無視できなかった。',secret:'警備日誌の最後には、退避命令を出した人物の名前が削り取られている。',links:['offense','idora'],records:[
  ['封鎖命令','警備記録では、封鎖は外からではなく内側から実行されたことになっている。'],
  ['空白の交代要員','交代予定者は到着していない。それでも監視映像には、交代時刻に廊下を横切る影が映っていた。']
 ]},
 traveler:{name:'旅人（カイ）',side:'survivor',profile:'地図にない道を探す旅人。霧の山道で帰る場所を失った魂の声を聞き、迷い込んだ人々を現世へ導くため施設へ向かった。',secret:'声が示した二つの道のうち、地図に記されていたのは片方だけだった。',links:['itako','idora'],records:[
  ['二つの道','「進む道」と「連れ戻す道」。カイの地図には、二つが交わる地点に見覚えのない施設の印がある。'],
  ['帰還者名簿','施設の古い名簿には、カイがまだ出会っていない人物の帰還記録がある。日付は彼が山道で声を聞くより前だった。']
 ]},
 helper:{name:'灯守（ミナ）',side:'survivor',profile:'停電した療養棟で夜勤を続けていた見習い看護師。患者と手を握ったときに生じた現象を「魂の共鳴」と名付けた。',secret:'共鳴は近くにいる相手だけでなく、記録上すでに亡くなった患者にも反応した。',links:['doctor','ivy'],records:[
  ['消えない灯','ミナが灯した小さな光は、誰もいない病室でも一度だけ強く揺れた。そこには患者の名前が書かれた空のベッドがあった。'],
  ['共鳴の返事','共鳴の実験記録には、ミナの知らない第三の鼓動が混じっている。研究者はそれを「応答」と呼んでいた。']
 ]},
 magician:{name:'マジシャン（レオン）',side:'survivor',profile:'舞台裏で消えた助手を探し続けた奇術師。最後の公演で霧に包まれ、古いステッキに刻まれた座標の術を見つけた。',secret:'助手の失踪当日、舞台の出口はすべて内側から施錠されていた。',links:['traveler','flab'],records:[
  ['空席の助手','公演記録には助手の名前だけがない。観客は全員、助手が最初から存在しなかったと証言した。'],
  ['ステッキの座標','刻まれた座標は舞台ではなく、研究棟の廃棄区画を指している。']
 ]},
 collector:{name:'集め人（ノア）',side:'survivor',profile:'廃棄研究棟から記憶の欠片を集める収集家。失踪者たちの記録が欠片の中に眠っていると信じている。',secret:'欠片の一部には、まだ起きていない出来事の記憶が含まれている。',links:['gambler','flab'],records:[
  ['未来の記憶','欠片の中に、ノア自身がまだ拾っていない欠片を拾う場面が残っていた。'],
  ['四つの分類','欠片は色ではなく、四つの異なる音で分類できる。音の並びは、古い実験番号と一致する。']
 ]},
 offense:{name:'オフェンス（ダン）',side:'survivor',profile:'仲間を守るため最後尾に残る元競技選手。霧の施設で目覚めたとき、使い込まれたボールを手にしていた。',secret:'ボールには施設の外でついた傷と、施設の内側でしか付かない刻印が同時に残っている。',links:['mercenary','idora'],records:[
  ['帰るための合図','ダンの古いチームメイトは、危険な場所から全員を連れ出す合図として三回ボールを叩いていた。施設の壁にも同じ三つの跡がある。'],
  ['持ち主','ボールの所有者欄にはダン以外の名前が薄く残る。消された文字は、警備日誌の空欄と同じ長さだった。']
 ]},
 ivy:{name:'アイヴィ',side:'hunter',profile:'魂化・憑依・石の操作を行い、魂と肉体の境界に干渉するハンター。',secret:'憑依の痕跡は、施設の古い医療記録にも残されている。',links:['itako','doctor','helper'],records:[
  ['寄生記録','研究棟の記録には「宿主」と「観測者」が別々に記されている。観測者の欄は、すべて同じ筆跡だった。'],
  ['石の記憶','石の表面には、触れた者の記憶の断片が残る。ひとつだけ、誰のものでもない記憶が混ざっている。']
 ]},
 flab:{name:'フラバルー',side:'hunter',profile:'四つの魂を操り、色の領域を作り出すハンター。',secret:'四つの魂は同じ記憶を共有していない。',links:['gambler','magician','collector'],records:[
  ['四つの声','四つの魂を別々に観測すると、それぞれ異なる時代の出来事を語る。だが、全員が同じ人物の名前を避けている。'],
  ['円環の印','四つの領域が重なる場所に、古い研究機関の紋章が浮かぶ。紋章の中心だけが削られている。']
 ]},
 idora:{name:'原初の母・イドーラ',side:'hunter',profile:'創造世界に本体を置き、信者を独立して操る存在。魂と肉体、創造と現実の境界に関わる。',secret:'施設の設計図には、建設前から存在したはずの「創造世界」への入口が描かれている。',links:['traveler','itako','mercenary'],records:[
  ['建設前の設計図','研究施設の設計図には、まだ建設されていない部屋と、現実の座標に存在しない通路が記されている。図面の日付は施設建設の数十年前だった。'],
  ['信者の名簿','信者の名簿は一人分だけ空白になっている。空白の欄には、記入者の筆圧だけが残っていた。']
 ]}
};
const worldRecords=[{id:'world:survey-ledger',place:'廃工場跡',title:'第零次測量記録',body:'施設建設より前の日付の測量記録。現在の地図にない第十区画が描かれ、担当者欄には「まだ到着していない調査員を待つこと」とある。'},{id:'world:sealed-letter',place:'中央工場',title:'宛先のない手紙',body:'「ここで起きたことを、誰か一人の罪にしてはいけない。私たちは同じ出来事を違う時間に見ている」。差出人も日付もない。封筒には未来の署名欄が残る。'},{id:'world:medical-reel',place:'北東小屋',title:'未編集の診療録',body:'既存名簿にない患者番号。診察室を出た人物が、別の場所でも同じ質問に答え続けたという。最後の音声は「私は一人目ではない」で途切れる。'},{id:'world:guard-report',place:'東倉庫',title:'警備交代表の裏面',body:'警備記録の人数が合わない。増えたのではなく、最初から数えられていない人がいたらしい。署名はイドーラの資料の空欄と同じ筆圧。'},{id:'world:four-tone',place:'中央交差点',title:'四つの音の採集票',body:'四つの異なる音の記録。「四つは分割されたのではない。ひとつを四つの方向から聞いている」と裏面にある。'},{id:'world:lost-route',place:'西廃材エリア',title:'地図にない帰還路',body:'古い避難図に、現在の地形にはない帰還路が描かれている。終点には施設名ではなく「次の舞台」と記され、作成日は未来の日付。'},{id:'world:voice-cylinder',place:'南中央廃墟',title:'二人分の録音',body:'同じ声が同じ瞬間に別々の場所から録音されている。片方は助けを求め、もう片方は「まだ助けを呼ばないで」と告げる。'},{id:'world:empty-chair',place:'南東倉庫',title:'空席の議事録',body:'出席者は七名なのに椅子は八脚。議題は「霧の発生源」ではなく「霧を必要とする理由」。最後のページには次回開催日「未到着」とある。'}];
const meta={version:2,characters:entries,worldRecords};
function load(){try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');return{unlocked:Array.isArray(v.unlocked)?v.unlocked:[],seen:Array.isArray(v.seen)?v.seen:[],lastCharacter:v.lastCharacter||null};}catch(_){return{unlocked:[],seen:[],lastCharacter:null};}}
let save=load(),overlay=null,toast=null,lastState=null,lastMatchCharacter=null,lastUnlockNotice='';
const $=id=>document.getElementById(id);
function persist(){try{localStorage.setItem(KEY,JSON.stringify(save));}catch(_){}}
function allRecords(){return [...Object.entries(meta.characters).flatMap(([id,c])=>c.records.map((r,i)=>({id,index:i,key:id+':'+i,title:r[0],body:r[1]}))),...meta.worldRecords.map(r=>({id:'world',index:0,key:r.id,title:r.title,body:r.body,place:r.place}))];}
function unlock(key,quiet){if(!allRecords().some(r=>r.key===key)||save.unlocked.includes(key))return false;save.unlocked.push(key);persist();if(!quiet)notify('新しい記録を発見：'+allRecords().find(r=>r.key===key).title);return true;}
function notify(message){if(!toast)return;toast.textContent=message;toast.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>toast.classList.remove('show'),4200);}
function selectedCharacter(){try{if(typeof playerRole!=='undefined'&&playerRole==='hunter')return typeof hunterVisual!=='undefined'?hunterVisual:'flab';return typeof survivorVisual!=='undefined'?survivorVisual:'itako';}catch(_){return'itako';}}
function recordSelection(id){if(!meta.characters[id])return;save.lastCharacter=id;unlock(id+':0',false);persist();}
function addCharacter(id,data){if(!id||!data||!data.name)return false;meta.characters[id]={name:String(data.name),side:data.side==='hunter'?'hunter':'survivor',profile:String(data.profile||'記録はまだ見つかっていない。'),secret:String(data.secret||'この人物には、まだ明かされていない秘密がある。'),links:Array.isArray(data.links)?data.links:[],records:Array.isArray(data.records)?data.records.slice(0,8).map(r=>[String(r[0]),String(r[1])]):[['未整理の記録','この人物に関する記録は、今後の調査で見つかる。']]};return true;}
function render(){if(!overlay)return;const records=allRecords(),unlocked=records.filter(r=>save.unlocked.includes(r.key));const worldCards=meta.worldRecords.map(r=>{const open=save.unlocked.includes(r.id);return '<article class="sh-story-person sh-story-world"><div class="sh-story-person-head"><b>'+escapeHTML(r.title)+'</b><small>'+escapeHTML(r.place)+'</small></div><p>'+(open?escapeHTML(r.body):'マップ内で発見できる資料です。現地を調べてください。')+'</p><div class="sh-story-record '+(open?'is-open':'is-locked')+'"><b>'+(open?'発見済み':'未発見の資料')+'</b></div></article>';}).join('');const groups=Object.entries(meta.characters).map(([id,c])=>{const own=records.filter(r=>r.id===id&&save.unlocked.includes(r.key));return '<article class="sh-story-person"><div class="sh-story-person-head"><b>'+escapeHTML(c.name)+'</b><small>'+(c.side==='hunter'?'ハンター':'サバイバー')+' ／ 記録 '+own.length+'/'+c.records.length+'</small></div><p>'+escapeHTML(c.profile)+'</p><p class="sh-story-secret">'+(own.length?'関係者の証言：'+escapeHTML(c.secret):'未発見の記録がある。試合でこの人物を使用すると手掛かりが見つかることがある。')+'</p><div class="sh-story-records">'+c.records.map((r,i)=>{const open=save.unlocked.includes(id+':'+i);return '<div class="sh-story-record '+(open?'is-open':'is-locked')+'"><b>'+(open?escapeHTML(r[0]):'？？？')+'</b><p>'+(open?escapeHTML(r[1]):'この記録はまだ発見されていない。')+'</p></div>';}).join('')+'</div></article>';}).join('');
overlay.innerHTML='<div class="sh-story-panel"><header><div><small>SOUL HUNT / ARCHIVE</small><h2>霧の記録庫</h2><p>人物の記憶、施設の記録、まだ繋がらない証言。</p></div><button type="button" id="sh-story-close">閉じる</button></header><div class="sh-story-progress">発見した記録：'+unlocked.length+' / '+records.length+'　　人物資料：'+Object.keys(meta.characters).length+'人</div><section class="sh-story-prologue"><b>断片 00 — 霧の向こう</b><p>研究施設の記録は、同じ事件を別々の名前で呼んでいる。ある者は事故と書き、ある者は帰還と書き、ある者は「まだ始まっていない」と記した。ここにあるのは真相ではない。誰かが残した、食い違う記憶の集まりだ。</p></section><div class="sh-story-section-title">人物の記録</div><div class="sh-story-grid">'+groups+'</div><div class="sh-story-section-title">マップで見つかる資料</div><div class="sh-story-grid">'+worldCards+'</div><footer>人物の記録に加え、マップ各地の資料を調べることで物語が進みます。</footer></div>';
$('sh-story-close').addEventListener('click',close);overlay.querySelectorAll('.sh-story-person').forEach((el,i)=>{el.dataset.character=Object.keys(meta.characters)[i];});
}
function escapeHTML(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function open(){render();overlay.style.display='flex';}
function close(){overlay.style.display='none';}
function install(){if($('sh-story-open'))return;function attachHomeCard(){const grid=document.querySelector('#sh-home-menu .sh-menu-grid');if(!grid||$('sh-menu-story'))return;const button=document.createElement('button');button.id='sh-menu-story';button.type='button';button.className='sh-menu-card';button.innerHTML='<strong>📖 霧の記録庫</strong><span>人物の記憶・施設の資料・世界に隠された謎</span><em>調査</em>';button.addEventListener('click',open);grid.appendChild(button);}attachHomeCard();const homeObserver=new MutationObserver(attachHomeCard);homeObserver.observe(document.body,{childList:true,subtree:true});
overlay=document.createElement('section');overlay.id='sh-story-overlay';overlay.style.cssText='display:none;position:fixed;inset:0;z-index:1000;overflow:auto;background:rgba(4,8,15,.97);color:#edf2fa;font-family:system-ui,sans-serif;padding:14px;box-sizing:border-box;';document.body.appendChild(overlay);
toast=document.createElement('div');toast.id='sh-story-toast';toast.style.cssText='position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:1001;background:#172238;border:1px solid #c6a86b;border-radius:10px;padding:10px 16px;color:#fff;opacity:0;pointer-events:none;transition:opacity .2s;max-width:90vw;text-align:center;';document.body.appendChild(toast);
const style=document.createElement('style');style.textContent='#sh-story-toast.show{opacity:1}#sh-home-menu #sh-menu-story{border-color:#c6a86b;background:linear-gradient(145deg,#51432d,#171b24)}#sh-story-overlay .sh-story-section-title{margin:20px 0 10px;color:#e7cf94;font-size:17px;font-weight:900;letter-spacing:.06em}#sh-story-overlay .sh-story-panel{max-width:1100px;margin:0 auto}#sh-story-overlay header{display:flex;justify-content:space-between;align-items:center;gap:12px;position:sticky;top:-14px;background:#0b1422;padding:12px 0;z-index:2}#sh-story-overlay h2{margin:3px 0;font-size:24px}#sh-story-overlay header p,#sh-story-overlay small{color:#aebdd1}#sh-story-overlay button{background:#34445d;color:white;border:1px solid #8e9bb0;border-radius:8px;padding:9px 13px}#sh-story-overlay .sh-story-progress{padding:10px 0;color:#e7cf94;font-weight:700}#sh-story-overlay .sh-story-prologue{padding:14px;border:1px solid #a98d55;border-radius:12px;background:#171f2c;margin:12px 0 18px}#sh-story-overlay .sh-story-prologue p,#sh-story-overlay .sh-story-person p{line-height:1.65}#sh-story-overlay .sh-story-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}#sh-story-overlay .sh-story-person{border:1px solid #526078;border-radius:12px;background:#111b2a;padding:13px;min-width:0}#sh-story-overlay .sh-story-person-head{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}#sh-story-overlay .sh-story-person-head small{font-size:11px}#sh-story-overlay .sh-story-secret{color:#e7cf94;font-size:13px}#sh-story-overlay .sh-story-record{border-top:1px solid #34445d;padding:8px 0}#sh-story-overlay .sh-story-record p{margin:5px 0;font-size:13px}#sh-story-overlay .is-locked{opacity:.5}#sh-story-overlay footer{padding:18px 0;color:#aebdd1;font-size:12px}@media(max-width:680px){#sh-story-overlay .sh-story-grid{grid-template-columns:1fr}#sh-story-open{top:58px}}';document.head.appendChild(style);
}
function tick(){const stateNow=typeof state!=='undefined'?state:null,playing=stateNow==='play';const id=selectedCharacter();if(id!==lastMatchCharacter){lastMatchCharacter=id;recordSelection(id);}if(playing&&lastState!=='play'){lastMatchCharacter=id;recordSelection(id);}if(!playing&&lastState==='play'&&lastMatchCharacter){const c=meta.characters[lastMatchCharacter];if(c&&c.records.length>1)unlock(lastMatchCharacter+':1',false);}lastState=stateNow;}
root.SoulHuntStory=Object.freeze({open,close,registerCharacter:addCharacter,unlockRecord:unlock,getProgress:()=>({unlocked:save.unlocked.slice(),total:allRecords().length}),getCharacters:()=>Object.keys(meta.characters)});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{install();setInterval(tick,1200);});else{install();setInterval(tick,1200);}
})(window);
