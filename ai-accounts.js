/* SOUL HUNT — 500 persistent AI player accounts */
(function(){
'use strict';
if(window.__SH_AI_ACCOUNTS_V1)return;window.__SH_AI_ACCOUNTS_V1=true;
const KEY='soulHunt.aiAccounts.v1',VERSION=1,TOTAL=500;
const playerNames=["XSabi","しお82","あさひ_7432","こめつぶ-5501","Yua・sub","めんだこ","ことり","rKuma03","ciel","POCKY","rPico","rHina17","ponta","Nox76","yomogi","誤タップ常習","_Niko","くろまめ14","Kanon_02","Gomax02","Neko_6350","ただの人","いおりがあずき","Sryxchan","ponta!いま向かう","しお・きなこ","充電あと少しはすばる","vUme35","rinri","Kohaku97","方向音痴50","vPico89","こいぬ36","チェイス練習?mofu","Limexkun","鯖専・りん","Lily・chan","気まぐれ01","Mame52","puni","Kuma84","Noir・00","せんべい","こしょう99","あと五分54","ラムネ味?ちいさめ","momo","_Yua","vMio10","解読職がそこじゃない","404notfound-83","金平糖","xxNeru23","りつ","Asterとpuku","R0seがここにいる","0Melon","_Cocoa","狩専が今日は無理","見習い_6083","0Kuro63","tete","suzu・見間違えた","Miu75","Iroha26","犬も好き47","Vanilla48","まいご_5481","Momo70","iYume84","今日は無理_9800","koroはごはん派","まるい人","vanilla","Suzu37","ひらひら-2845","板職人","いちご大福","偶然です-9705","たぬき","お米大臣_8978","Noirxjp","mBlanc","Kanonxzzz","NekoはMira","今のなし","Yorux02","_Aoi","Hina62","Pico・jp","ここあ10","ぷりん_6275","椅子職人","Pocox00","方向音痴-5873","_Vanilla","Brb_dayo","iEcho","Mugixsub","_Tora","板読み修行中!紙ひこうき","予備垢","ゆめみ","初心者ですのこっち見ないで","ぽかぽかの板職人","Lily-jp","またね","Fuyu・dayo","ひるね76","p1yo","mGoma83","roro","通りすがり2号","Fuyu-08","xxMaron","xxYomogi","Luna51","Mikan_昼勢","MOMO78","パン派57","あと五分_8981","Kuma34","_Sabi","_AFK","もなか-8198","Mio37","noPoco97","minto-6354","Ruka?今日も迷子","らむね?無理しない","ゆう","Rai76","気のせいですはだいふく","わらびもちの窓職人","おはよう","Korox02","別に普通_natsu","すぐ戻る?カフェオレ","窓際の人","Idk80","Neko97","Koto・02","昼勢","N0A","異議あり_3100","rKage98","rai","はる49","Sry-chan","ぺんぎん09","y0ru_178","社畜","vNPC23","そこ通ります-3252","Hiyo・kun","離席します_5039","rMomo","あと五分33","そこ通ります33","火曜日","忘れてた_4728","のあ","お米大臣としらんけど","MIMI","庭師推し_2612","やきいも","みかん箱とmugi","ほたて","はむすた!またね","MARON","おもち_2021","深夜のおやつ","くらげ","甘党","Umi84","kage-1022","ちょっと待って","xxMomo53","_Nova","ひびき","tora","iMell28","あおぞら_2751","rPiyo44","回線よわめのあずき","くまさんとかくれんぼ","いつも眠い","AME","Milk50","いぬ派_2683","pukuとなぎ","xCiel84","xxRuru69","nox","MOKA","_Pocky","vNoir","_Kage","救助職_1950","iAo97","つきみ-4424","よわよわ_3608","ふわふわは404notfou","こはくがNox","Milk99","vSry56","noNoob24","野良猫です!いぬ派","vLime","たまに本気","ほのか","板職人36","niko66","Piyo","白い雲59","_Aster","iLuna","AFK13","_Rabi","kite","回線よわめ-3124","だれか","別に普通!なんでやねん","見学中-8235","まよなか91","こはく06","Mofu_dayo","Piyo_550","夜ふかし部","さくら-6002","深夜便_2793","xKite","しずく","YORI","HIYO","雨宿りのsora","つむぎ","aki","狩専84","つきみ","ましろ_1013","おやすみ_6268","あと五分!Mio","Yoru_dayo","こたつ","名前考え中?brb","パン派18","みお-3136","notfound_7873","あめ","ぺんぎん51","たまご","mHachi","Raixkun","0NPC78","_Sora","reno","afk","深夜勢14","別に普通2","Umi_kun","tsuyo_6720","りんご飴_2403","そら","Yuki-483","_Yua03","味方どこ?気にしない","Coco05","お茶係4","mofu","よるふかし-6298","chibi_8217","nekoneko_2960","nekonekoがのんびり屋","狩専_2875","気づいたら朝5","ましろ","さかな-9184","低浮上が寝てました","あおぞら","こっそり_8724","偶然です_8812","goma","風まかせ_7041","みかん箱72","noPoteto","xMikan81","解読遅延","Tora・san","rTama","mugi_うっかり者","すばる64","0Umi74","0Kiri43","noMilk","iRuru03","うっかり者83","めだまやき_6806","xxSora22","Lime・02","puniはこいぬ","狩専_3631","noir","Nene_kun","落とし物","ゆう17","xxIroha97","nekoneko40","Ume・08","しろくま-8745","回線よわめとcoco","roro73","XKai33","よるふかしとyomogi","Rai_00","お腹すいた!こっそり","窓職人30","Haku96","XSry","Kage_zzz","Sena59","xxPonta","特にない・yume","ぷかぷか-7366","てきとう_5618","そら-5361","ちいさめと予備垢","あお","mio","納棺師推し_3822","救助失敗-7584","こよみ","Tsumu04","ぺんぎん_4855","Noir-san","なんとか生存_1219","yowa!みお","ことり!koto","0Mio65","きなこ-6882","塩むすび-7218","野良猫です86","納棺師推し","xxUme42","0Shiro62","asahi!choco","_Idk","Blanc-dayo","Pico-00","Mio_02","ふくろう","自由人","Nagi","解読中ですは水分補給","おつかれ68","Mame-sub","nene73","ごめん寝96","こむぎ36","coco","うめ","Maronxzzz","Kuro55","味方どこ90","かい_7142","Mochi29","犬も好き?こたつ","xLily08","Piyo94","Nene-jp","Rabi24","Pico07","Mao・08","Noob37","TORA","すみれ","Nagi_6249","くるみはyume","AOI","黒ごま","MARU","Rose_san","Suzuxjp","sry","こたつは方向音痴","こはる","そこ通ります","kiki","Blancx08","Yua_main","気まぐれ","mTeto95","Neru02","こっち見ないで","マイペースと休憩中","rMiu","からあげ88","cocoa99","Ruka","mitsu-1256","mKiki04","Niko_zzz","知らない人33","低浮上の犬も好き","Hinaxchan","こっとんがとうふ","AFK24","Mira98","cocoa","Milk・02","Lily_02","見習い","すみれ17","Kuro","noob","iMochi","puni-7095","なまけもの!たまに本気","XUme","Sry-00","Coco01","やきいも-2999","xxMomo26","Hime70","0Nova99","ましろ79","mMaru44","suzu82","XNiko","iMao43","ねこぱんち","地図見てる","ひらひら_8457","観戦勢","のんびり屋79","お先です","くまさん-2449","xRin-2441","R0se・なまけもの","umi!Noob","xxMaron27","かすてら","くるみ?潜伏中","_Maron","遠回り14","ここあ-5206","_Ponta","Ao73","きのこ","焼きおにぎり","低浮上!すみれ","_Rara","KOTO","_Hachi","やきいも72","Nagi_san","たこやきともちもち","初心者です_04","maru","しゅがー!mofu","わからん","知らんがな","青りんご_7042","XRitsu","BAN拒否?ひなた","おやすみ-574","ゆら","おもち","低速モード_2291","おにぎり","Hina-sub","Hina・dayo","帰宅中","冷やし中華","予備垢57","hiyo_7815","すやすや","空き缶62","_Nagi","たまたまです14","ritsu","Ame","iKuro","Mimi64","狩専はさくら","ねこ派","mint","y0ru","GG_556","板職人・みたらし","Suzu90","mell40","sabi","おもち64","nene","Noxxzzz","Neko","_Nox","_Hiyo","なんとか生存62"];
function makeNick(i){return i===499?'hhu':playerNames[i%playerNames.length];}
let seed=0x51A7C0DE;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}function pick(a){return a[Math.floor(rand()*a.length)];}
const chars=['itako','gambler','doctor','mercenary'],hunters=['ivy','flab'];
function makeTraits(){const t={caution:rand(),teamwork:rand(),efficiency:rand(),boldness:rand(),skillUse:rand(),rescueSense:rand(),routeSense:rand(),aggression:rand(),patience:rand(),prediction:rand(),mindGame:rand(),adaptability:rand()};return Object.fromEntries(Object.entries(t).map(([k,v])=>[k,Math.round(v*100)/100]));}
function makeAccount(i,used){
 let name=makeNick(i);if(used.has(name))name=makeNick(i)+'_'+String(i+1);used.add(name);
 const roleRoll=rand(),mainRole=roleRoll<.43?'survivor':roleRoll<.79?'hunter':'flex',sv=pick(chars),hv=pick(hunters),traits=makeTraits();
 const personality=pick(['慎重派','積極派','協力型','職人肌','読み合い重視','マイペース','勝負師','冷静沈着','救助優先','奇襲好き']);
 const bias={慎重派:{caution:.2,boldness:-.16},積極派:{boldness:.2,aggression:.14},協力型:{teamwork:.24,rescueSense:.18},職人肌:{efficiency:.2,routeSense:.18},読み合い重視:{prediction:.22,mindGame:.2},マイペース:{patience:.22},勝負師:{boldness:.2,skillUse:.12},冷静沈着:{caution:.1,patience:.16},救助優先:{teamwork:.15,rescueSense:.28},奇襲好き:{aggression:.16,mindGame:.2}}[personality];
 Object.entries(bias).forEach(([k,v])=>traits[k]=Math.max(0,Math.min(1,traits[k]+v)));
 const strengths=Object.entries(traits).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]),weaknesses=Object.entries(traits).sort((a,b)=>a[1]-b[1]).slice(0,2).map(x=>x[0]);
 return {id:'ai-'+String(i+1).padStart(3,'0'),name,version:VERSION,mainRole,rolePreference:mainRole==='flex'?{survivor:.5,hunter:.5}:mainRole==='survivor'?{survivor:.94,hunter:.06}:{survivor:.06,hunter:.94},personality,traits,strengths,weaknesses,skillRating:Math.round(35+rand()*60),rankPoints:Math.round(rand()*900),level:1,xp:0,stats:{matches:0,wins:0,losses:0,draws:0,escapes:0,eliminations:0,rescues:0,decodes:0,attacks:0},roleStats:{survivor:{matches:0,wins:0},hunter:{matches:0,wins:0}},mastery:{survivor:{},hunter:{}},currency:Math.round(rand()*180),shards:0,shardTotalEarned:0,shardTotalSpent:0,inventory:{characters:{survivor:chars.slice(),hunter:hunters.slice()},outfits:[],accessories:[],pets:[],carryItems:[]},equipped:{survivorCharacter:sv,hunterCharacter:hv,outfit:null,accessory:null,pet:null,carryItem:null},history:[],createdAt:Date.now()};
}
function load(){let saved=null;try{saved=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}if(saved&&saved.version===VERSION&&Array.isArray(saved.accounts)&&saved.accounts.length===TOTAL){const ids=new Set(saved.accounts.map(a=>a.id)),names=new Set(saved.accounts.map(a=>a.name));if(ids.size===TOTAL&&names.size===TOTAL)return saved;}const used=new Set(),accounts=Array.from({length:TOTAL},(_,i)=>makeAccount(i,used)),data={version:VERSION,accounts,rotation:{survivor:0,hunter:0},lastMatch:null};try{localStorage.setItem(KEY,JSON.stringify(data));}catch(e){}return data;}
const newSurvivorChars=['traveler','helper','magician','collector','offense','farmer','dopagagi','knight','prisoner'];
const db=load();
const CHARACTER_SPOTLIGHT_MS=14*24*60*60*1000;
const survivorCharacterIds=[...chars,...newSurvivorChars];
const hunterCharacterIds=[...hunters,'idora','marie','nurse','judge'];
const legacyCharacterIds=new Set(['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','knight','flab','ivy','idora','marie','nurse']);
db.characterReleaseAt=db.characterReleaseAt&&typeof db.characterReleaseAt==='object'?db.characterReleaseAt:{};
for(const id of [...survivorCharacterIds,...hunterCharacterIds]){
 if(!Number.isFinite(Number(db.characterReleaseAt[id])))db.characterReleaseAt[id]=legacyCharacterIds.has(id)?Date.UTC(2026,0,1):Date.now();
}
function registerCharacterRelease(id,at=Date.now()){if(!id)return false;db.characterReleaseAt[id]=Math.max(0,Number(at)||Date.now());save();return true;}
function getCharacterSpotlight(id,now=Date.now()){const released=Number(db.characterReleaseAt[id])||0;if(!released)return 0;const age=Math.max(0,Number(now)-released);return Math.max(0,1-age/CHARACTER_SPOTLIGHT_MS);}
const survivorFit={
 itako:{skillUse:.25,teamwork:.2,adaptability:.15,mindGame:.1},
 gambler:{boldness:.25,skillUse:.25,adaptability:.15,prediction:.1},
 doctor:{teamwork:.35,rescueSense:.2,patience:.15},
 mercenary:{rescueSense:.48,boldness:.16,teamwork:.12,caution:.08},
 traveler:{routeSense:.3,adaptability:.25,boldness:.1,patience:.1},
 helper:{teamwork:.42,rescueSense:.18,patience:.12},
 magician:{mindGame:.32,adaptability:.22,routeSense:.12,skillUse:.1},
 collector:{efficiency:.4,patience:.18,routeSense:.08},
 offense:{boldness:.3,aggression:.2,skillUse:.12,teamwork:.08},
 farmer:{routeSense:.28,caution:.16,adaptability:.18,patience:.08},
 dopagagi:{efficiency:.48,patience:.18,routeSense:.08},
 knight:{rescueSense:.3,boldness:.2,skillUse:.18,teamwork:.14,prediction:.08},
 prisoner:{efficiency:.42,patience:.2,routeSense:.18,skillUse:.12,prediction:.08}
};
const hunterFit={
 flab:{aggression:.34,boldness:.24,skillUse:.14},
 ivy:{prediction:.28,adaptability:.22,patience:.18,skillUse:.12},
 idora:{patience:.25,prediction:.25,skillUse:.2,mindGame:.12},
 marie:{mindGame:.3,prediction:.22,patience:.2,adaptability:.12},
 nurse:{skillUse:.3,aggression:.2,routeSense:.18,prediction:.12},
 judge:{prediction:.34,skillUse:.3,mindGame:.18,patience:.12}
};
function weightedCharacterChoice(account,role,pool,used=new Set(),requested=null){
 const traits=account?.traits||{},fitTable=role==='survivor'?survivorFit:hunterFit;
 const weighted=pool.map(id=>{
  const weights=fitTable[id]||{},entries=Object.entries(weights),sum=entries.reduce((n,[,w])=>n+w,0)||1;
  const fit=entries.reduce((n,[key,w])=>n+(Math.max(0,Math.min(1,Number(traits[key])||0))*w),0)/sum;
  const mastery=Math.max(0,Number(account?.mastery?.[role]?.[id])||0);
  const characterMemory=account?.behaviorMemory?.characters?.[role]?.[id]||{};
  const learnedMatches=Math.max(0,Number(characterMemory.matches)||0);
  const observedWinRate=(Math.max(0,Number(characterMemory.wins)||0)+1)/(learnedMatches+2);
  const learningConfidence=Math.min(1,learnedMatches/12);
  // Give a character's observed results a gradual influence only after enough
  // matches; the prior keeps one lucky win/loss from dominating character picks.
  const learnedPerformance=(observedWinRate-.5)*1.1*learningConfidence;
  let weight=.42+fit*1.6+getCharacterSpotlight(id)*1.15+Math.min(.22,mastery*.01)+learnedPerformance;if(id==='prisoner')weight+=1.8+Math.max(0,(Number(traits.efficiency)||0)-.45)*1.4;
  if(used.has(id))weight*=.38;
  if(requested===id)weight+=.22;
  return {id,weight:Math.max(.04,weight)};
 });
 const total=weighted.reduce((n,x)=>n+x.weight,0);
 // Hunter selection must not depend on the page-global PRNG: its seed is reset on
 // every reload, which made repeated matches reuse the same early roll.
 const selectionNo=Math.max(0,Number(account?.aiCharacterSelections?.hunter)||0);
 const roll=role==='hunter'
  ?(stableCharacterHash(String(account?.id||'ai')+':hunter:'+selectionNo)/4294967296)*total
  :rand()*total;
 let remaining=roll;
 for(const item of weighted){remaining-=item.weight;if(remaining<=0)return item.id;}
 return weighted[weighted.length-1]?.id||pool[0]||null;
}
function chooseSurvivorCharacter(a,used=new Set()){
 const valid=new Set(survivorCharacterIds),owned=Array.from(new Set((a?.inventory?.characters?.survivor||[]).filter(id=>valid.has(id))));
 const pool=owned.length?owned:chars.slice();
 return weightedCharacterChoice(a,'survivor',pool,used);
}
db.accounts.forEach((a,i)=>{a.name=makeNick(i);a.inventory=a.inventory||{};a.inventory.characters=a.inventory.characters||{};const previous=Array.isArray(a.inventory.characters.survivor)?a.inventory.characters.survivor:[];const ownedNew=[...new Set(previous.filter(id=>newSurvivorChars.includes(id)))];a.inventory.characters.survivor=[...new Set([...chars,...ownedNew])];const previousHunters=Array.isArray(a.inventory.characters.hunter)?a.inventory.characters.hunter:[];a.inventory.characters.hunter=[...new Set([...hunters,...previousHunters.filter(id=>hunterCharacterIds.includes(id))])];a.equipped=a.equipped||{};a.equipped.cosmetics=a.equipped.cosmetics||{};a.shards=Math.max(0,Number(a.shards)||0);a.shardTotalEarned=Math.max(0,Number(a.shardTotalEarned)||0);a.shardTotalSpent=Math.max(0,Number(a.shardTotalSpent)||0);a.clueFragments=Math.max(0,Number(a.clueFragments)||0);a.clueTotalEarned=Math.max(0,Number(a.clueTotalEarned)||0);a.clueTotalSpent=Math.max(0,Number(a.clueTotalSpent)||0);a.history=Array.isArray(a.history)?a.history:[];let chosen=ownedNew[0];if(!chosen){chosen=newSurvivorChars[i%newSurvivorChars.length];if(a.clueFragments<3508){a.clueFragments+=3508;a.clueTotalEarned+=3508;}a.clueFragments-=3508;a.clueTotalSpent+=3508;a.inventory.characters.survivor.push(chosen);a.history.push({event:'survivor_character_purchase',character_id:chosen,price:3508,event_id:'survivor_launch_20261210'});}if(!newSurvivorChars.includes(a.equipped.survivorCharacter)||!a.inventory.characters.survivor.includes(a.equipped.survivorCharacter))a.equipped.survivorCharacter=chosen;if(!hunterCharacterIds.includes(a.equipped.hunterCharacter)||!a.inventory.characters.hunter.includes(a.equipped.hunterCharacter))a.equipped.hunterCharacter=hunters[0];a.inventory.outfits=a.inventory.outfits||[];a.inventory.accessories=a.inventory.accessories||[];a.inventory.pets=a.inventory.pets||[];a.inventory.carryItems=a.inventory.carryItems||[];});
const legacyLaunchCharacterIds=new Set(['traveler','helper','magician','collector','offense','farmer','dopagagi','knight','idora','marie','nurse']);
db.aiCharacterDistribution=db.aiCharacterDistribution&&typeof db.aiCharacterDistribution==='object'?db.aiCharacterDistribution:{};
function stableCharacterHash(value){let h=2166136261;for(const ch of String(value)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function distributeNewCharacterToAI(id,role){
 const price=window.__SH_TEST_SERVER__===true?0:(role==='survivor'?3508:4508),offset=stableCharacterHash(id)%100;
 db.accounts.forEach((a,i)=>{
  if(((i*37+offset)%100)>=38)return;
  a.inventory=a.inventory||{};a.inventory.characters=a.inventory.characters||{};
  const list=a.inventory.characters[role]||(a.inventory.characters[role]=[]);
  if(list.includes(id))return;
  a.clueFragments=Math.max(0,Number(a.clueFragments)||0);a.clueTotalEarned=Math.max(0,Number(a.clueTotalEarned)||0);a.clueTotalSpent=Math.max(0,Number(a.clueTotalSpent)||0);
  if(a.clueFragments<price){a.clueFragments+=price;a.clueTotalEarned+=price;}
  a.clueFragments-=price;a.clueTotalSpent+=price;list.push(id);
  a.history=Array.isArray(a.history)?a.history:[];
  a.history.push({event:role+'_character_purchase',character_id:id,price,event_id:'ai_launch_'+role+'_'+id+'_20261225'});
 });
 db.aiCharacterDistribution[id]=Date.now();
}
for(const id of newSurvivorChars){if(legacyLaunchCharacterIds.has(id)){if(!db.aiCharacterDistribution[id])db.aiCharacterDistribution[id]=Date.UTC(2026,0,1);}else if(!db.aiCharacterDistribution[id])distributeNewCharacterToAI(id,'survivor');}

/* Prisoner is available to every persistent AI account. Reconcile existing
   local saves too, so the release marker can never hide missing ownership. */
function reconcilePrisonerOwnership(){
 const price=window.__SH_TEST_SERVER__===true?0:3508;
 db.accounts.forEach(account=>{
  account.inventory=account.inventory||{};
  account.inventory.characters=account.inventory.characters||{};
  const owned=account.inventory.characters.survivor||(account.inventory.characters.survivor=[]);
  if(owned.includes('prisoner'))return;
  account.clueFragments=Math.max(0,Number(account.clueFragments)||0);
  account.clueTotalEarned=Math.max(0,Number(account.clueTotalEarned)||0);
  account.clueTotalSpent=Math.max(0,Number(account.clueTotalSpent)||0);
  const deficit=Math.max(0,price-account.clueFragments);
  if(deficit){account.clueFragments+=deficit;account.clueTotalEarned+=deficit;}
  account.clueFragments-=price;account.clueTotalSpent+=price;
  owned.push('prisoner');
  account.history=Array.isArray(account.history)?account.history:[];
  account.history.push({event:'survivor_character_purchase',character_id:'prisoner',price,event_id:'ai_prisoner_all_accounts_20261228'});
 });
 db.aiCharacterDistribution.prisoner_all_accounts_v1=Date.now();
}
reconcilePrisonerOwnership();
// Reconcile actual ownership, not only the historical distribution marker. Older saves
// could mark Idora/Marie/Nurse as "legacy" without ever granting them to any AI account.
function reconcileHunterCharacterDistribution(id){
 const price=window.__SH_TEST_SERVER__===true?0:4508,offset=stableCharacterHash(id)%100;
 db.accounts.forEach((account,i)=>{
  if(((i*37+offset)%100)>=38)return;
  account.inventory=account.inventory||{};account.inventory.characters=account.inventory.characters||{};
  const owned=account.inventory.characters.hunter||(account.inventory.characters.hunter=[]);
  if(owned.includes(id))return;
  account.clueFragments=Math.max(0,Number(account.clueFragments)||0);
  account.clueTotalEarned=Math.max(0,Number(account.clueTotalEarned)||0);
  account.clueTotalSpent=Math.max(0,Number(account.clueTotalSpent)||0);
  const deficit=Math.max(0,price-account.clueFragments);
  if(deficit){account.clueFragments+=deficit;account.clueTotalEarned+=deficit;}
  account.clueFragments-=price;account.clueTotalSpent+=price;owned.push(id);
  account.history=Array.isArray(account.history)?account.history:[];
  account.history.push({event:'hunter_character_purchase',character_id:id,price,event_id:'ai_hunter_distribution_'+id+'_v2'});
 });
 if(!db.aiCharacterDistribution[id])db.aiCharacterDistribution[id]=Date.now();
}
for(const id of hunterCharacterIds.filter(id=>!hunters.includes(id)))reconcileHunterCharacterDistribution(id);
function save(){try{localStorage.setItem(KEY,JSON.stringify(db));return true;}catch(e){console.warn('AI account save failed',e);return false;}}save();
function get(id){return db.accounts.find(a=>a.id===id)||null;}
function canPlay(a,role){return !!a&&(a.rolePreference?.[role]||0)>.15&&(a.inventory?.characters?.[role]||[]).length>0;}
function choose(role,exclude,requiredHunterCharacter,requiredSurvivorCharacter){let pool=db.accounts.filter(a=>!exclude.has(a.id)&&canPlay(a,role));if(role==='survivor'&&requiredSurvivorCharacter){const owners=pool.filter(a=>(a.inventory?.characters?.survivor||[]).includes(requiredSurvivorCharacter));if(owners.length)pool=owners;}const preferred=pool.filter(a=>a.mainRole===role),flex=pool.filter(a=>a.mainRole==='flex'),list=preferred.length?preferred.concat(flex):pool;if(!list.length)return null;const idx=(db.rotation[role]||0)%list.length;db.rotation[role]=idx+1;const ranked=list.slice().sort((a,b)=>a.stats.matches-b.stats.matches).slice(0,Math.min(24,list.length));return ranked[idx%ranked.length]||list[idx];}
function ensureHunterCharacterOwned(a,id){if(!a||!hunterCharacterIds.includes(id)||hunters.includes(id))return false;a.inventory=a.inventory||{};a.inventory.characters=a.inventory.characters||{};const owned=a.inventory.characters.hunter||(a.inventory.characters.hunter=[]);if(owned.includes(id))return true;const price=window.__SH_TEST_SERVER__===true?0:4508;a.clueFragments=Math.max(0,Number(a.clueFragments)||0);a.clueTotalEarned=Math.max(0,Number(a.clueTotalEarned)||0);a.clueTotalSpent=Math.max(0,Number(a.clueTotalSpent)||0);if(a.clueFragments<price){a.clueFragments+=price;a.clueTotalEarned+=price;}a.clueFragments-=price;a.clueTotalSpent+=price;owned.push(id);a.history=Array.isArray(a.history)?a.history:[];a.history.push({event:'hunter_character_purchase',character_id:id,price,event_id:'ai_hunter_purchase_'+id+'_20261222'});return true;}
function chooseHunterCharacter(a,requested,forceRequested=false){
 if(!a)return 'flab';
 if(forceRequested&&hunterCharacterIds.includes(requested)){
  if(!hunters.includes(requested))ensureHunterCharacterOwned(a,requested);
  a.equipped=a.equipped||{};a.equipped.hunterCharacter=requested;return requested;
 }
 if(hunterCharacterIds.includes(requested)&&!hunters.includes(requested))ensureHunterCharacterOwned(a,requested);
 const owned=Array.from(new Set((a.inventory?.characters?.hunter||hunters).filter(id=>hunterCharacterIds.includes(id))));
 const pool=owned.length?owned:hunters.slice();
 a.equipped=a.equipped||{};
 a.aiCharacterSelections=a.aiCharacterSelections||{};
 const previous=a.equipped.hunterCharacter;
 const avoidPrevious=pool.length>1&&pool.includes(previous)?new Set([previous]):new Set();
 const chosen=weightedCharacterChoice(a,'hunter',pool,avoidPrevious,requested)||'flab';
 a.aiCharacterSelections.hunter=Math.max(0,Number(a.aiCharacterSelections.hunter)||0)+1;
 a.equipped.hunterCharacter=chosen;
 return chosen;
}
function profile(a,role,characterId){const t=a.traits||{},base={caution:Number(t.caution)||.5,teamwork:Number(t.teamwork)||.5,efficiency:Number(t.efficiency)||.5,boldness:Number(t.boldness)||.5,skillUse:Number(t.skillUse)||.5,aggression:Number(t.aggression)||.5,persistence:Number(t.patience)||.5,prediction:Number(t.prediction)||.5,rescueSense:Number(t.rescueSense)||.5,routeSense:Number(t.routeSense)||.5,mindGame:Number(t.mindGame)||.5,adaptability:Number(t.adaptability)||.5};const learned=a.behaviorMemory?.characters?.[role]?.[characterId]||{};const opponent=role==='survivor'?(typeof hunterVisual!=='undefined'?hunterVisual:'unknown'):'survivor_team';const matchup=learned.matchups?.[opponent]||{};const matchupCounters=matchup.totals||{};const matchupAttempts=Math.max(0,Number(matchupCounters.rescueAttempts)||0),matchupSuccesses=Math.max(0,Number(matchupCounters.rescueSuccesses)||0);const matchupFailure=matchupAttempts?Math.max(0,matchupAttempts-matchupSuccesses)/matchupAttempts:0;const attempts=Math.max(0,Number(learned.rescueAttempts)||0),successes=Math.max(0,Number(learned.rescueSuccesses)||0),failed=Math.max(0,attempts-successes),rescueFailure=attempts?failed/attempts:0,decodeTotal=(Number(learned.decodeCompleted)||0)+(Number(learned.decodeInterruptions)||0),decodeFailure=decodeTotal?Number(learned.decodeInterruptions||0)/decodeTotal:0,stuckRate=(Number(learned.stuckEvents)||0)/Math.max(1,Number(learned.chaseSeconds)||0);if(role==='survivor'){base.caution=Math.min(1,base.caution+rescueFailure*.08+decodeFailure*.04+matchupFailure*.035);base.rescueSense=Math.max(0,Math.min(1,base.rescueSense+(successes/Math.max(1,attempts))*.04-rescueFailure*.06-matchupFailure*.025));base.routeSense=Math.min(1,base.routeSense+Math.min(.08,stuckRate*.08));base.efficiency=Math.max(0,base.efficiency-decodeFailure*.035);}else{const downs=Math.max(0,Number(learned.chaseDowns)||0),chaseSeconds=Math.max(0,Number(learned.chaseSeconds)||0);base.prediction=Math.min(1,base.prediction+Math.min(.06,downs/Math.max(1,chaseSeconds)*.08));}return{id:a.id,name:a.name,side:a.mainRole,mainRole:a.mainRole,personality:a.personality,rolePreference:a.rolePreference,skillRating:a.skillRating,accountId:a.id,characterId,traits:base,behaviorMemory:a.behaviorMemory||{}};}
function attach(entity,account,role,selectedCharacter){if(!entity||!account)return;const characterId=selectedCharacter||(role==='hunter'?account.equipped?.hunterCharacter:account.equipped?.survivorCharacter)||entity.role||'itako';entity.aiAccountId=account.id;entity.aiAccountName=account.name;entity.name=account.name;entity.profile=profile(account,role,characterId);if(!entity.ai)entity.ai={};entity.ai.profile=entity.profile;const sharedMemory=Object.assign({},entity.memory||entity.ai.memory||{},{accountId:account.id,personality:account.personality,rolePreference:account.rolePreference,traits:account.traits,behaviorMemory:account.behaviorMemory||{}});entity.memory=sharedMemory;entity.ai.memory=sharedMemory;if(role==='survivor'){const validSurvivors=new Set([...chars,...newSurvivorChars]);const owned=Array.from(new Set((account.inventory?.characters?.survivor||[]).filter(id=>validSurvivors.has(id))));const pool=owned.length?owned:chars.slice(0,1);const matches=Math.max(0,Number(account.stats?.matches)||0);let hash=0;const identity=String(account.id||account.name||'ai');for(let i=0;i<identity.length;i++)hash=(hash*31+identity.charCodeAt(i))>>>0;const start=hash%pool.length;entity.role=pool.includes(selectedCharacter)?selectedCharacter:pool[(start+matches)%pool.length];account.equipped=account.equipped||{};account.equipped.survivorCharacter=entity.role;}}
let active=[],recorded=false,activeMatchId=0,preparedHunter=null,preparedHunterCharacter=null;
db.rotation=db.rotation||{survivor:0,hunter:0};function chooseSurvivorForActor(v,used,usedCharacters){const requiredCharacter=v?.role==='knight'?'knight':null;let account=choose('survivor',used,null,requiredCharacter);if(!account)account=choose('survivor',used);if(!account)return;used.add(account.id);const character=requiredCharacter||chooseSurvivorCharacter(account,usedCharacters);if(character)usedCharacters.add(character);active.push({account,role:'survivor',entity:v});attach(v,account,'survivor',character);}function bindMatch(){active=[];recorded=false;activeMatchId++;const used=new Set(),usedCharacters=new Set();if(playerRole==='survivor'){const h=preparedHunter||choose('hunter',used);preparedHunter=null;if(h){used.add(h.id);active.push({account:h,role:'hunter',entity:AI.hunter});} [ALLY2,ALLY3,ALLY4].forEach(v=>chooseSurvivorForActor(v,used,usedCharacters));if(h){attach(AI.hunter,h,'hunter');const selected=preparedHunterCharacter||chooseHunterCharacter(h);window.__shAIHunterCharacter=hunterCharacterIds.includes(selected)?selected:'flab';h.equipped.hunterCharacter=window.__shAIHunterCharacter;if(typeof window.__shApplyAIHunterCharacter==='function'){const applied=window.__shApplyAIHunterCharacter(window.__shAIHunterCharacter);if(!applied)throw new Error('AI hunter character could not be activated: '+window.__shAIHunterCharacter);}}preparedHunterCharacter=null;}else{preparedHunterCharacter=null;[S,ALLY2,ALLY3,ALLY4].forEach(v=>chooseSurvivorForActor(v,used,usedCharacters));const a=active.find(x=>x.entity===S)?.account;if(a&&AI?.survivor)attach(AI.survivor,a,'survivor',S.role);window.__shAIHunterCharacter=null;}active.forEach(x=>{x.account.lastPlayedAt=Date.now();});db.accounts.forEach(a=>{const ownedNew=(a.inventory?.characters?.survivor||[]).filter(id=>newSurvivorChars.includes(id));if(ownedNew.length){a.equipped=a.equipped||{};if(!ownedNew.includes(a.equipped.survivorCharacter))a.equipped.survivorCharacter=ownedNew[0];}});save();window.__shActiveAIAccounts=active.map(x=>({id:x.account.id,name:x.account.name,role:x.role}));}
function recordMatch(result){if(recorded||!result)return;recorded=true;const winner=result.winner==='survivors'?'survivor':result.winner;active.forEach(({account:a,role})=>{const won=winner===role;a.behaviorMemory=a.behaviorMemory||{};const mem=a.behaviorMemory,rm=mem[role]||(mem[role]={matches:0,wins:0});rm.matches=(rm.matches||0)+1;if(won)rm.wins=(rm.wins||0)+1;rm.last_result=winner;mem.streak=winner==='draw'?0:won?Math.max(0,Number(mem.streak)||0)+1:Math.min(0,Number(mem.streak)||0)-1;mem.last_role=role;mem.last_result=winner;mem.total_matches=(Number(mem.total_matches)||0)+1;const learn=role==='survivor'?(won?{teamwork:.006,routeSense:.004,caution:.002}:{adaptability:.006,patience:.003,prediction:.002}):(won?{aggression:.006,skillUse:.004,mindGame:.003}:{prediction:.005,patience:.004,adaptability:.004});Object.entries(learn).forEach(([k,v])=>a.traits[k]=Math.min(1,Math.round((Number(a.traits[k]||0)+v)*1000)/1000));a.stats.matches++;a.shards=(Number(a.shards)||0)+10;a.shardTotalEarned=(Number(a.shardTotalEarned)||0)+10;a.roleStats[role].matches++;if(winner==='draw'){a.stats.draws++;a.xp+=8;a.currency+=8;}else if(won){a.stats.wins++;a.roleStats[role].wins++;a.xp+=28;a.currency+=22;a.rankPoints+=role==='hunter'?18:20;}else{a.stats.losses++;a.xp+=12;a.currency+=10;a.rankPoints=Math.max(0,a.rankPoints-4);}a.skillRating=Math.min(100,Math.round((a.skillRating+(won?.45:winner==='draw'?.12:.08))*100)/100);if(a.stats.matches%5===0){const weakest=Object.entries(a.traits).sort((x,y)=>x[1]-y[1])[0];if(weakest)a.traits[weakest[0]]=Math.min(1,Math.round((weakest[1]+.015)*1000)/1000);a.strengths=Object.entries(a.traits).sort((x,y)=>y[1]-x[1]).slice(0,3).map(x=>x[0]);a.weaknesses=Object.entries(a.traits).sort((x,y)=>x[1]-y[1]).slice(0,2).map(x=>x[0]);}const ent=active.find(x=>x.account===a)?.entity;if(role==='survivor'&&ent?.escaped)a.stats.escapes++;if(role==='hunter')a.stats.eliminations+=Number(result.eliminated)||0;const key=role==='survivor'?'survivorCharacter':'hunterCharacter',char=a.equipped[key];a.mastery[role][char]=(a.mastery[role][char]||0)+1;const old=a.level;a.level=1+Math.floor(Math.sqrt(a.xp/35));if(a.level>old)a.currency+=a.level-old;a.history.unshift({date:Date.now(),role,winner,won,escaped:result.escaped,eliminated:result.eliminated});a.history=a.history.slice(0,12);});db.lastMatch={id:activeMatchId,date:Date.now(),winner,accounts:active.map(x=>x.account.id)};save();if(window.SoulHuntAICloud?.recordPlayerMatch)window.SoulHuntAICloud.recordPlayerMatch({matchId:(window.crypto&&crypto.randomUUID?crypto.randomUUID():('sh-'+Date.now()+'-'+Math.random().toString(36).slice(2))),winner:['survivor','hunter','draw'].includes(winner)?winner:'unknown',aiAccounts:active.map(x=>x.account.id),report:{playedAt:Date.now(),eliminated:Number(result.eliminated)||0,escaped:Number(result.escaped)||0,participants:active.map(x=>({id:x.account.id,role:x.role,escaped:!!x.entity?.escaped,characterId:x.role==='hunter'?(x.account.equipped?.hunterCharacter||'ivy'):(x.account.equipped?.survivorCharacter||x.entity?.role||'itako'),tactical:window.SoulHuntAITacticalLearning?.reportFor?.(x.account,x.role)||{}}))}});}
const oldStart=window.startMatch;
if(typeof oldStart==='function')window.startMatch=function(h){
 preparedHunter=playerRole==='survivor'?choose('hunter',new Set()):null;
 const forcedTestHunter=window.__SH_TEST_SERVER__===true&&hunterCharacterIds.includes(window.__shTestAIHunterCharacter)?window.__shTestAIHunterCharacter:null;
 const explicitTrialChoice=window.__shTrialExplicitHunterSelection===true;
 preparedHunterCharacter=preparedHunter?chooseHunterCharacter(preparedHunter,forcedTestHunter||(explicitTrialChoice?h:null),!!forcedTestHunter||explicitTrialChoice):h;
 const chosen=preparedHunterCharacter;
 const out=oldStart.call(this,chosen);
 bindMatch();
 return out;
};
const oldName=window.survivorName;
if(typeof oldName==='function')window.survivorName=function(v){const a=v&&v.aiAccountId?get(v.aiAccountId):null;return a?a.name:oldName.apply(this,arguments);};
const oldUpdate=window.update;
if(typeof oldUpdate==='function')window.update=function(dt){
 // Trial mode runs the AI hunter through the survivor-side match loop. Keep
 // its selected character authoritative before every simulation tick so a
 // later legacy/UI initializer cannot silently fall back to Flaballow.
 if(playerRole==='survivor'&&state==='play'&&['flab','ivy','idora','marie','nurse','judge'].includes(window.__shAIHunterCharacter)){
  const selected=window.__shAIHunterCharacter;
  if(hunterVisual!==selected||HN.type!==selected||HN.aiCharacterId!==selected||window.SoulHuntCharacterRuntime?.getActive('hunter')?.id!==selected){
   if(typeof window.__shApplyAIHunterCharacter==='function')window.__shApplyAIHunterCharacter(selected);
  }
 }
 const out=oldUpdate.apply(this,arguments);
 // Legacy character modules can restore their default identity during the tick.
 // Reconcile after the tick as well, before the next render/AI decision.
 if(playerRole==='survivor'&&state==='play'&&window.__shAIHunterCharacter&&
   (hunterVisual!==window.__shAIHunterCharacter||HN.type!==window.__shAIHunterCharacter||
    HN.aiCharacterId!==window.__shAIHunterCharacter||
    window.SoulHuntCharacterRuntime?.getActive('hunter')?.id!==window.__shAIHunterCharacter)){
  if(typeof window.__shApplyAIHunterCharacter==='function')window.__shApplyAIHunterCharacter(window.__shAIHunterCharacter);
 }
 if(window.__shMatchResult&&!recorded)recordMatch(window.__shMatchResult);
 return out;
};
function grant(id,kind,itemId){const a=get(id);if(!a||!['outfits','accessories','pets','carryItems'].includes(kind)||!itemId)return false;if(!a.inventory[kind].includes(itemId))a.inventory[kind].push(itemId);save();return true;}
function owns(id,kind,itemId){const a=get(id);return !!a&&Array.isArray(a.inventory?.[kind])&&a.inventory[kind].includes(itemId);}
function purchase(id,kind,itemId,cost){const a=get(id);if(!a||!Number.isFinite(cost)||cost<0||!['outfits','accessories','pets','carryItems'].includes(kind)||a.currency<cost||a.inventory[kind].includes(itemId))return false;a.currency-=cost;a.inventory[kind].push(itemId);save();return true;}
window.SoulHuntAIAccounts={version:VERSION,total:TOTAL,accounts:db.accounts,get,save,grant,owns,purchase,chooseHunterCharacter,chooseSurvivorCharacter,getCharacterSpotlight,registerCharacterRelease,bindMatch,recordMatch,getActive:()=>active.slice(),getSummary:()=>({total:TOTAL,matches:db.accounts.reduce((n,a)=>n+a.stats.matches,0),played:db.accounts.filter(a=>a.stats.matches>0).length})};
const style=document.createElement('style');style.textContent='#sh-ai-account-open{position:fixed;left:12px;bottom:12px;z-index:80;padding:10px 14px;border-radius:12px;border:1px solid #ffffff55;background:#17243a;color:#fff;font-weight:800}#sh-ai-account-panel{position:fixed;inset:0;z-index:10000;background:#070b13f2;color:#fff;display:none;padding:16px;box-sizing:border-box;font-family:system-ui,sans-serif}#sh-ai-account-panel .inner{max-width:850px;height:100%;margin:auto;display:flex;flex-direction:column;gap:10px}#sh-ai-account-panel .bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}#sh-ai-account-panel input,#sh-ai-account-panel select{background:#151e2d;color:#fff;border:1px solid #ffffff40;border-radius:9px;padding:10px;min-width:0}#sh-ai-account-panel button{position:static!important;border-radius:9px;padding:9px 12px;background:#263c5d;color:#fff;border:1px solid #ffffff40}#sh-ai-account-list{overflow:auto;flex:1;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:7px;align-content:start}#sh-ai-account-list .item{background:#141d2b;border:1px solid #ffffff22;border-radius:10px;padding:9px;font-size:12px}#sh-ai-account-list .item b{font-size:14px}#sh-ai-account-detail{background:#111a28;border:1px solid #ffffff2b;border-radius:12px;padding:12px;font-size:12px;max-height:30vh;overflow:auto}';
document.head.appendChild(style);
const open=document.createElement('button');open.id='sh-ai-account-open';open.textContent='AIアカウント 500';document.body.appendChild(open);
const panel=document.createElement('section');panel.id='sh-ai-account-panel';panel.innerHTML='<div class="inner"><div class="bar"><b style="font-size:20px">AIプレイヤーアカウント</b><span id="sh-ai-summary" style="font-size:12px;color:#aab9ce"></span><button id="sh-ai-close" style="margin-left:auto">閉じる</button></div><div class="bar"><input id="sh-ai-search" placeholder="名前・IDで検索" style="flex:1"><select id="sh-ai-role"><option value="all">全てのプレイヤー</option><option value="survivor">サバイバー専</option><option value="hunter">ハンター専</option><option value="flex">両刀</option></select><select id="sh-ai-sort"><option value="matches">試合数順</option><option value="clues">手掛かり順</option><option value="name">名前順</option></select></div><div id="sh-ai-account-detail">アカウントを選択すると所持手掛かり・所持キャラクター・戦績を表示します。</div><div id="sh-ai-account-list"></div></div>';document.body.appendChild(panel);
const $=id=>document.getElementById(id);
function render(){const q=($('sh-ai-search').value||'').toLowerCase(),role=$('sh-ai-role').value,sort=$('sh-ai-sort').value,summary=window.SoulHuntAIAccounts.getSummary();$('sh-ai-summary').textContent='登録 '+TOTAL+'人 / 実戦経験 '+summary.played+'人 / 累計 '+summary.matches+'試合';let list=db.accounts.filter(a=>(role==='all'||a.mainRole===role)&&(a.name.toLowerCase().includes(q)||a.id.includes(q)));list.sort((a,b)=>sort==='clues'?(Number(b.clueFragments)||0)-(Number(a.clueFragments)||0):sort==='name'?a.name.localeCompare(b.name):b.stats.matches-a.stats.matches);const host=$('sh-ai-account-list');host.innerHTML='';list.slice(0,100).forEach(a=>{const el=document.createElement('button');el.className='item';el.style.textAlign='left';el.innerHTML='<b>'+a.name+'</b><br>'+a.id+' ・ '+(a.mainRole==='survivor'?'サバ専':a.mainRole==='hunter'?'ハンター専':'両刀')+'<br>手掛かり 🧩 '+(Number(a.clueFragments)||0).toLocaleString()+' / 試合 '+(Number(a.stats.matches)||0)+' / 勝利 '+(Number(a.stats.wins)||0);el.addEventListener('click',()=>detail(a));host.appendChild(el);});if(!list.length)host.textContent='該当するアカウントはありません';if(list.length>100){const more=document.createElement('div');more.textContent='検索結果 '+list.length+'人中、先頭100人を表示中';more.style.cssText='grid-column:1/-1;color:#aab9ce;font-size:11px';host.appendChild(more);}}
const traitLabel={caution:'慎重さ',teamwork:'協調性',efficiency:'解読効率',boldness:'大胆さ',skillUse:'能力判断',rescueSense:'救助判断',routeSense:'ルート判断',aggression:'攻撃性',patience:'忍耐力',prediction:'予測力',mindGame:'心理戦',adaptability:'対応力'};
function detail(a){const role=a.mainRole==='survivor'?'サバイバー専':a.mainRole==='hunter'?'ハンター専':'両刀',owned=a.inventory.characters||{},survivors=Array.isArray(owned.survivor)?owned.survivor:[],hunters=Array.isArray(owned.hunter)?owned.hunter:[];$('sh-ai-account-detail').innerHTML='<b style="font-size:17px">'+a.name+'</b>　'+a.id+'　'+role+'<br><b style="font-size:16px;color:#f5d77b">所持手掛かり 🧩 '+(Number(a.clueFragments)||0).toLocaleString()+'個</b><br>獲得累計 '+(Number(a.clueTotalEarned)||0).toLocaleString()+' / 使用累計 '+(Number(a.clueTotalSpent)||0).toLocaleString()+'<br>試合 '+(Number(a.stats.matches)||0)+'・勝利 '+(Number(a.stats.wins)||0)+'・敗北 '+(Number(a.stats.losses)||0)+'・引分 '+(Number(a.stats.draws)||0)+'<br>所持サバイバー：'+survivors.join('、')+'<br>所持ハンター：'+hunters.join('、')+'<br>得意：'+(a.strengths||[]).map(k=>traitLabel[k]||k).join('・')+' / 苦手：'+(a.weaknesses||[]).map(k=>traitLabel[k]||k).join('・')+'<br>直近の戦績：'+((a.history||[]).slice(0,5).map(h=>(h.role==='survivor'?'鯖':'狩')+' '+(h.winner==='draw'?'引分':h.won?'勝':'敗')).join(' ・ ')||'まだ試合経験なし');}
open.addEventListener('click',()=>{panel.style.display='block';render();});$('sh-ai-close').addEventListener('click',()=>panel.style.display='none');window.addEventListener('soulhunt:ai-cloud-synced',()=>{if(panel.style.display==='block')render();});['sh-ai-search','sh-ai-role','sh-ai-sort'].forEach(id=>$(id).addEventListener(id==='sh-ai-search'?'input':'change',render));
const visibility=()=>{open.style.display=typeof state!=='undefined'&&state==='play'?'none':'block';};visibility();setInterval(visibility,900);
})();
