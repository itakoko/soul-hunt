(function(){
'use strict';
if(window.__SH_SOCIAL_V1)return;window.__SH_SOCIAL_V1=true;
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const survivors=[['itako','イタコ'],['gambler','ギャンブラー'],['doctor','医師'],['mercenary','傭兵'],['traveler','旅人'],['magician','マジシャン'],['collector','収集家'],['offense','オフェンス'],['farmer','農家'],['dopagagi','ドパガキ'],['knight','騎士']];
const hunters=[['flab','フラバルー'],['ivy','アイヴィ'],['idora','イドーラ'],['marie','王妃'],['nurse','ナース'],['judge','ジャジメント']];
let client=null,me=null,room=null,channel=null,refreshTimer=null;
const call=async(fn,args={})=>{const {data,error}=await client.rpc(fn,args);if(error)throw error;return data;};
const notify=(msg)=>{const n=$('sh-social-notice');if(n){n.textContent=msg;n.classList.add('show');setTimeout(()=>n.classList.remove('show'),3200);}};
const panel=document.createElement('section');panel.id='sh-social';panel.innerHTML='<div class="shs-shell"><header><div><small>SOUL HUNT / ONLINE</small><h2 id="shs-title">オンライン</h2></div><button id="shs-close" type="button">閉じる</button></header><nav><button data-tab="friends">フレンド</button><button data-tab="party">パーティ</button><button data-tab="match">マルチモード</button></nav><main id="shs-content"><p>接続しています…</p></main></div><div id="sh-social-notice" role="status"></div>';
document.body.appendChild(panel);
const style=document.createElement('style');style.textContent=`
#sh-social{display:none;position:fixed;inset:0;z-index:25000;background:radial-gradient(ellipse at top,#213653,#080d18 70%);color:#edf4ff;font-family:inherit;overflow:auto;padding:clamp(8px,2vw,24px);box-sizing:border-box}
.shs-shell{width:min(1050px,100%);min-height:min(700px,94vh);margin:auto;background:#101b2beF;border:1px solid #91b9e044;border-radius:18px;box-shadow:0 18px 70px #0009;padding:clamp(12px,2vw,24px);box-sizing:border-box}
 .shs-shell header{position:relative!important;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:12px!important;border-bottom:1px solid #ffffff20;padding-bottom:14px}
.shs-shell header small{letter-spacing:.2em;color:#83b6df;font-weight:900}.shs-shell h2{margin:4px 0;font-size:clamp(20px,3vw,30px)}
 .shs-shell button{position:static!important;inset:auto!important;transform:none!important;float:none!important;border:1px solid #ffffff28;border-radius:9px;background:#294765;color:white;padding:9px 13px;font-weight:800;cursor:pointer}
 .shs-shell nav{position:static!important;inset:auto!important;display:flex!important;align-items:center!important;gap:8px!important;flex-wrap:wrap!important;margin:14px 0!important;padding:0!important;transform:none!important;z-index:auto!important}.shs-shell nav button.active{background:#c49b5b;color:#161b22}
#shs-content{min-height:380px}.shs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px}
.shs-card{padding:14px;border:1px solid #ffffff20;border-radius:12px;background:#17263a}.shs-card h3{margin:0 0 10px;font-size:16px}.shs-card p{color:#b8c8db;font-size:13px}
.shs-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 0;border-bottom:1px solid #ffffff12;flex-wrap:wrap}
.shs-row small{display:block;color:#9db1c9}.shs-scroll-list{max-height:min(48vh,430px);overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding-right:5px;touch-action:pan-y}.shs-scroll-list::-webkit-scrollbar{width:7px}.shs-scroll-list::-webkit-scrollbar-thumb{background:#6886a5;border-radius:8px}.shs-scroll-list::-webkit-scrollbar-track{background:#0c1725;border-radius:8px}.shs-input,.shs-select{width:100%;box-sizing:border-box;background:#0b1421;color:white;border:1px solid #ffffff35;border-radius:8px;padding:10px;margin:5px 0 9px}
.shs-actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:10px}.shs-actions>button{flex:1 1 180px;min-width:0;min-height:46px;white-space:normal;line-height:1.35}.shs-faction-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:16px 0}.shs-faction-actions>button{min-width:0;min-height:58px;white-space:normal;line-height:1.35}@media(max-width:520px){.shs-faction-actions{grid-template-columns:1fr}}.shs-primary{background:#98713f!important}.shs-muted{background:#253548!important}
.shs-slots{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:14px 0}
.shs-slot{border:1px solid #ffffff2b;background:linear-gradient(145deg,#263b53,#111c2b);border-radius:12px;padding:13px;min-height:100px}
.shs-slot strong{display:block;font-size:13px;color:#c7d8eb}.shs-slot b{display:block;margin:10px 0 4px}.shs-slot.ready{border-color:#69c99b}.shs-persona{display:block;min-height:30px;color:#f2d39a;font-size:11px;line-height:1.4;margin-bottom:8px}.shs-portrait{display:grid;place-items:center;min-height:76px;border-radius:8px;background:linear-gradient(145deg,#39516c,#172538);font-weight:900;font-size:15px;margin-bottom:8px}.shs-team-slots{grid-template-columns:repeat(5,minmax(115px,1fr))}.shs-input{font-family:inherit}@media(max-width:700px){.shs-team-slots{grid-template-columns:repeat(2,minmax(0,1fr))}}
#sh-social-notice{position:fixed;bottom:20px;left:50%;transform:translate(-50%,20px);opacity:0;pointer-events:none;background:#172d43;border:1px solid #80b6db;border-radius:10px;padding:10px 16px;transition:.2s;max-width:90vw;text-align:center}
#sh-social-notice.show{opacity:1;transform:translate(-50%,0)}
@media(max-width:600px){.shs-shell{min-height:95vh}.shs-shell header{align-items:flex-start}#shs-content{min-height:300px}}
`;document.head.appendChild(style);
let activeTab='friends';let pendingPick={};let pickInteractionUntil=0;let aiRequestSelection={};let matchRenderBusy=false;let matchRefreshQueued=false;
function refreshMatchSafely(root){if(panel.style.display!=='block'||activeTab!=='match')return;const focused=document.activeElement;const editing=focused&&root.contains(focused)&&/^(SELECT|INPUT|TEXTAREA)$/.test(focused.tagName);if(editing||Date.now()<pickInteractionUntil){matchRefreshQueued=true;return;}if(matchRenderBusy){matchRefreshQueued=true;return;}matchRenderBusy=true;match(root).catch(e=>notify(e.message)).finally(()=>{matchRenderBusy=false;if(matchRefreshQueued&&Date.now()>=pickInteractionUntil){matchRefreshQueued=false;setTimeout(()=>refreshMatchSafely(root),250);}});}
function open(tab){panel.style.display='block';document.body.style.overflow='hidden';switchTab(tab||'friends');}
function close(){panel.style.display='none';document.body.style.overflow='';if(channel){client.removeChannel(channel);channel=null;}if(refreshTimer){clearInterval(refreshTimer);refreshTimer=null;}}
async function ready(){if(!window.SoulHuntAICloud)throw new Error('クラウド接続モジュールが読み込まれていません');client=await window.SoulHuntAICloud.getPlayerClient();const {data:{user},error}=await client.auth.getUser();if(error||!user)throw error||new Error('プレイヤー認証に失敗しました');me=user.id;}
function switchTab(tab){activeTab=tab;panel.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));$('shs-title').textContent=({friends:'フレンド',party:'パーティ',match:'マルチモード'})[tab];render().catch(e=>notify(e.message||'読み込みに失敗しました'));}
async function render(){if(!client)await ready();const root=$('shs-content');root.innerHTML='<p>読み込み中…</p>';if(activeTab==='friends')await friends(root);else if(activeTab==='party')await party(root);else await match(root);}
async function friends(root){
 const [profiles,requests,accepted,ai]=await Promise.all([
 client.from('sh_profiles').select('user_id,display_name').neq('user_id',me).limit(100),
 client.from('sh_friendships').select('id,requester_id,addressee_id,status,created_at').eq('addressee_id',me).eq('status','pending'),
 client.from('sh_friendships').select('id,requester_id,addressee_id,status').eq('status','accepted'),
 client.from('sh_ai_friendships').select('ai_account_id')
 ]);
 for(const r of [profiles,requests,accepted,ai])if(r.error)throw r.error;
 const friendIds=new Set(accepted.data.map(x=>x.requester_id===me?x.addressee_id:x.requester_id));
 const profileMap=new Map(profiles.data.map(x=>[x.user_id,x]));
 const aiIds=ai.data.map(x=>x.ai_account_id);let aiRows=[];
 if(aiIds.length){const q=await client.from('soul_hunt_ai_accounts').select('id,name,personality,main_role').in('id',aiIds);if(!q.error)aiRows=q.data;}
 const incoming='<div class="shs-scroll-list">'+(requests.data.map(x=>'<div class="shs-row"><span>プレイヤー '+esc(x.requester_id.slice(0,8))+'</span><span class="shs-actions"><button data-accept="'+x.id+'">承認</button><button class="shs-muted" data-decline="'+x.id+'">拒否</button></span></div>').join('')||'<p>受信した申請はありません。</p>')+'</div>';
 const human='<div class="shs-scroll-list">'+([...friendIds].map(id=>{const p=profileMap.get(id);return '<div class="shs-row"><span>'+esc(p?.display_name||('プレイヤー '+id.slice(0,8)))+'<small>'+esc(id)+'</small></span><span>オンラインフレンド</span></div>';}).join('')||'<p>プレイヤーのフレンドはいません。</p>')+'</div>';
 const aiHtml='<div class="shs-scroll-list">'+(aiRows.map(x=>'<div class="shs-row"><span>'+esc(x.name)+'<small>'+esc(x.personality||'マイペース')+' ・ AIアカウント</small></span><button class="shs-muted" data-ai-remove="'+esc(x.id)+'">解除</button></div>').join('')||'<p>AIフレンドはいません。</p>')+'</div>';
 const candidates=(await client.from('soul_hunt_ai_accounts').select('id,name,personality,main_role').limit(500)).data||[];
 root.innerHTML='<div class="shs-grid"><section class="shs-card"><h3>プレイヤーをフレンド追加</h3><p>相手のプレイヤーID（クラウドID）を入力してください。</p><input class="shs-input" id="shs-friend-id" placeholder="プレイヤーID / UUID"><button class="shs-primary" id="shs-send-friend">申請を送る</button></section><section class="shs-card"><h3>AIアカウントをフレンド追加</h3><select class="shs-select" id="shs-ai-select"><option value="">AIアカウントを選択</option>'+candidates.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+' / '+esc(x.personality||'マイペース')+'</option>').join('')+'</select><button id="shs-add-ai">AIフレンドに追加</button></section><section class="shs-card"><h3>フレンド申請</h3>'+incoming+'</section><section class="shs-card"><h3>プレイヤーフレンド</h3>'+human+'</section><section class="shs-card"><h3>AIフレンド</h3>'+aiHtml+'</section></div>';
 $('shs-send-friend').onclick=async()=>{try{await call('sh_send_friend_request',{target:$('shs-friend-id').value.trim()});notify('フレンド申請を送信しました');await friends(root);}catch(e){notify(e.message);}};
 $('shs-add-ai').onclick=async()=>{try{const id=$('shs-ai-select').value;if(!id)throw new Error('AIアカウントを選択してください');const {error}=await client.from('sh_ai_friendships').insert({user_id:me,ai_account_id:id});if(error)throw error;notify('AIをフレンドに追加しました');await friends(root);}catch(e){notify(e.message);}};
 root.querySelectorAll('[data-accept]').forEach(b=>b.onclick=async()=>{try{await call('sh_friend_respond',{request_id:b.dataset.accept,accept:true});await friends(root);}catch(e){notify(e.message);}});
 root.querySelectorAll('[data-decline]').forEach(b=>b.onclick=async()=>{try{await call('sh_friend_respond',{request_id:b.dataset.decline,accept:false});await friends(root);}catch(e){notify(e.message);}});
 root.querySelectorAll('[data-ai-remove]').forEach(b=>b.onclick=async()=>{const {error}=await client.from('sh_ai_friendships').delete().eq('user_id',me).eq('ai_account_id',b.dataset.aiRemove);if(error)notify(error.message);else await friends(root);});
}
async function party(root){
 const [mine,invites]=await Promise.all([client.from('sh_party_members').select('party_id,user_id,ready,joined_at').eq('user_id',me).maybeSingle(),client.from('sh_party_invites').select('id,party_id,inviter_id,created_at').eq('invitee_id',me).eq('status','pending')]);
 if(mine.error)throw mine.error;if(invites.error)throw invites.error;
 if(!mine.data){root.innerHTML='<div class="shs-card"><h3>パーティを作成</h3><p>最大4人でパーティを組めます。リーダーはフレンドを招待できます。</p><button class="shs-primary" id="shs-create-party">パーティを作成</button></div><div class="shs-card"><h3>パーティ招待</h3>'+(invites.data.map(x=>'<div class="shs-row"><span>パーティ招待 '+esc(x.party_id.slice(0,8))+'</span><span class="shs-actions"><button data-join="'+x.id+'">参加</button><button class="shs-muted" data-reject="'+x.id+'">辞退</button></span></div>').join('')||'<p>招待はありません。</p>')+'</div>';
 $('shs-create-party').onclick=async()=>{try{await call('sh_create_party');notify('パーティを作成しました');await party(root);}catch(e){notify(e.message);}};
 root.querySelectorAll('[data-join]').forEach(b=>b.onclick=async()=>{try{await call('sh_party_respond',{invite_id:b.dataset.join,accept:true});await party(root);}catch(e){notify(e.message);}});
 root.querySelectorAll('[data-reject]').forEach(b=>b.onclick=async()=>{try{await call('sh_party_respond',{invite_id:b.dataset.reject,accept:false});await party(root);}catch(e){notify(e.message);}});return;
 }
 const [partyInfo,members,friendRows,partyAiQ,aiFriendQ]=await Promise.all([client.from('sh_parties').select('id,leader_id,status').eq('id',mine.data.party_id).single(),client.from('sh_party_members').select('user_id,ready,joined_at').eq('party_id',mine.data.party_id).order('joined_at'),client.from('sh_friendships').select('requester_id,addressee_id').eq('status','accepted'),client.from('sh_party_ai_members').select('ai_account_id,joined_at').eq('party_id',mine.data.party_id).order('joined_at'),client.from('sh_ai_friendships').select('ai_account_id').eq('user_id',me)]);
 if(partyInfo.error)throw partyInfo.error;if(members.error)throw members.error;if(partyAiQ.error)throw partyAiQ.error;if(aiFriendQ.error)throw aiFriendQ.error;
 const ids=members.data.map(x=>x.user_id);const profiles=await client.from('sh_profiles').select('user_id,display_name').in('user_id',ids);
 const names=new Map((profiles.data||[]).map(x=>[x.user_id,x.display_name]));
 const aiIds=partyAiQ.data.map(x=>x.ai_account_id);
 const aiRows=aiIds.length?(await client.from('soul_hunt_ai_accounts').select('id,name,personality,main_role').in('id',aiIds)).data||[]:[];
 const aiNames=new Map(aiRows.map(x=>[x.id,x]));
 const myAiIds=aiFriendQ.data.map(x=>x.ai_account_id).filter(id=>!aiIds.includes(id));
 const aiFriends=myAiIds.length?(await client.from('soul_hunt_ai_accounts').select('id,name,personality,main_role').in('id',myAiIds)).data||[]:[];
 const isLeader=partyInfo.data.leader_id===me;
 const friendIds=[...new Set(friendRows.data.map(x=>x.requester_id===me?x.addressee_id:x.requester_id))].filter(id=>!ids.includes(id));
 const friendProfiles=friendIds.length?(await client.from('sh_profiles').select('user_id,display_name').in('user_id',friendIds)).data||[]:[];
 const total=members.data.length+partyAiQ.data.length;
 const humanSlots=members.data.map((m,i)=>'<div class="shs-slot '+(m.ready?'ready':'')+'"><strong>PLAYER '+(i+1)+'</strong><b>'+esc(names.get(m.user_id)||m.user_id.slice(0,8))+'</b><small>'+(m.ready?'準備完了':'準備中')+'</small></div>').join('');
 const aiSlots=partyAiQ.data.map((m,i)=>'<div class="shs-slot ready"><strong>AI FRIEND</strong><b>'+esc(aiNames.get(m.ai_account_id)?.name||m.ai_account_id)+'</b><small>性格：'+esc(aiNames.get(m.ai_account_id)?.personality||'マイペース')+'</small>'+(isLeader?'<button class="shs-muted" data-party-ai-remove="'+esc(m.ai_account_id)+'">AIを外す</button>':'')+'</div>').join('');
 root.innerHTML='<section class="shs-card"><h3>パーティ '+esc(mine.data.party_id.slice(0,8))+'</h3><p>最大4人（プレイヤー・AI合計） ・ '+(isLeader?'あなたがリーダーです':'リーダー：'+esc(names.get(partyInfo.data.leader_id)||partyInfo.data.leader_id.slice(0,8)))+'</p><div class="shs-slots">'+humanSlots+aiSlots+Array.from({length:Math.max(0,4-total)},(_,i)=>'<div class="shs-slot"><strong>PLAYER '+(total+i+1)+'</strong><b>空き</b></div>').join('')+'</div><div class="shs-actions"><button id="shs-ready">'+(mine.data.ready?'準備解除':'準備完了')+'</button><button class="shs-muted" id="shs-leave">パーティを退出</button></div></section>'+(isLeader?'<section class="shs-card"><h3>フレンドを招待</h3><select class="shs-select" id="shs-invite-target"><option value="">フレンドを選択</option>'+friendProfiles.map(x=>'<option value="'+x.user_id+'">'+esc(x.display_name)+'</option>').join('')+'</select><button id="shs-invite">招待を送る</button><h3>AIフレンドをパーティに追加</h3><select class="shs-select" id="shs-party-ai"><option value="">AIフレンドを選択</option>'+aiFriends.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+' / '+esc(x.personality||'マイペース')+'</option>').join('')+'</select><button id="shs-party-ai-add" '+(total>=4?'disabled':'')+'>AIフレンドを追加</button></section>':'');
 $('shs-ready').onclick=async()=>{try{await call('sh_party_ready',{is_ready:!mine.data.ready});await party(root);}catch(e){notify(e.message);}};
 $('shs-leave').onclick=async()=>{try{await call('sh_party_leave');await party(root);}catch(e){notify(e.message);}};
 if(isLeader&&$('shs-invite'))$('shs-invite').onclick=async()=>{try{await call('sh_party_invite',{target:$('shs-invite-target').value});notify('招待を送信しました');}catch(e){notify(e.message);}};
 if(isLeader&&$('shs-party-ai-add'))$('shs-party-ai-add').onclick=async()=>{try{const id=$('shs-party-ai').value;if(!id)throw new Error('AIフレンドを選択してください');await call('sh_party_ai_add',{p_ai:id});notify('AIフレンドを追加しました');await party(root);}catch(e){notify(e.message||'AIを追加できませんでした');}};
 root.querySelectorAll('[data-party-ai-remove]').forEach(b=>b.onclick=async()=>{try{await call('sh_party_ai_remove',{p_ai:b.dataset.partyAiRemove});await party(root);}catch(e){notify(e.message);}});
}
async function match(root){
 const memberQ=await client.rpc('sh_match_current_member');
 if(memberQ.error)throw memberQ.error;
 const currentMember=Array.isArray(memberQ.data)?memberQ.data[0]||null:memberQ.data||null;
 if(!currentMember){
  const queueQ=await client.rpc('sh_match_queue_status');
  if(queueQ.error)throw queueQ.error;
  const q=queueQ.data;
  if(q&&q.queued){
   root.innerHTML='<section class="shs-card"><h3>マッチング中</h3><p>選択陣営：'+(q.team==='hunter'?'ハンター':'サバイバー')+'</p><p>対戦相手を探しています。マッチング成立後にキャラピックへ進みます。</p><div class="shs-actions"><button class="shs-muted" id="shs-cancel-queue">マッチングをキャンセル</button></div></section>';
   $('shs-cancel-queue').onclick=async()=>{try{await call('sh_match_queue_leave');await match(root);}catch(e){notify(e.message);}};
   if(refreshTimer)clearInterval(refreshTimer);refreshTimer=setInterval(()=>{if(panel.style.display==='block'&&activeTab==='match'&&Date.now()>pickInteractionUntil)match(root).catch(e=>notify(e.message));},2000);
   return;
  }
  root.innerHTML='<section class="shs-card"><h3>陣営を選択</h3><p>最初に陣営だけを選びます。キャラクターはマッチング成立後に選択します。</p><div class="shs-faction-actions"><button class="shs-primary" id="shs-queue-survivor">サバイバーで参加</button><button id="shs-queue-hunter">ハンターで参加</button></div><p>サバイバー4人対ハンター1人。パーティはサバイバー側で参加します。キャラクター重複可。</p></section>';
  const enter=async team=>{try{await call('sh_match_queue_enter',{p_team:team});await match(root);}catch(e){notify(e.message||'マッチングに参加できませんでした');}};
  $('shs-queue-survivor').onclick=()=>enter('survivor');$('shs-queue-hunter').onclick=()=>enter('hunter');return;
 }
 room=currentMember.room_id;
 const [roomQ,membersQ,aiMembersQ]=await Promise.all([
  client.from('sh_match_rooms').select('id,status,revision,snapshot,created_at,updated_at').eq('id',room).single(),
  client.from('sh_match_members').select('user_id,team,slot,character_id,outfit_id,persona,ready,last_seen_at').eq('room_id',room).order('team').order('slot'),
  client.from('sh_match_ai_members').select('ai_account_id,team,slot,character_id,persona,profile,ready').eq('room_id',room).order('team').order('slot')
 ]);
 if(roomQ.error)throw roomQ.error;if(membersQ.error)throw membersQ.error;if(aiMembersQ.error)throw aiMembersQ.error;
 const mine=membersQ.data.find(x=>x.user_id===me);if(!mine)throw new Error('試合参加情報が見つかりません');
 if(roomQ.data.status==='loading'||roomQ.data.status==='playing'){
  const startCurrentMatch=async()=>{
   const allMembers=membersQ.data.map(x=>({...x,isAi:false})).concat(aiMembersQ.data.map(x=>({...x,isAi:true,user_id:null})));
   const hunter=allMembers.find(x=>x.team==='hunter');
   if(!hunter)throw new Error('ハンター参加者が見つかりません');
   if(!window.SoulHuntMultiplayerRuntime)throw new Error('マルチ同期モジュールが読み込まれていません');
   await window.SoulHuntMultiplayerRuntime.start({client,me,roomId:room,team:mine.team,slot:mine.slot,mine,members:allMembers,hunter});
   if(refreshTimer){clearInterval(refreshTimer);refreshTimer=null;}if(channel){await client.removeChannel(channel);channel=null;}
   panel.style.setProperty('display','none','important');document.body.style.overflow='';close();
  };
  if(roomQ.data.status==='playing'){
   root.innerHTML='<section class="shs-card"><h3>進行中の試合があります</h3><p>現在の試合に入り直すか、退出して次の試合へ進むか選択してください。</p><div class="shs-actions"><button class="shs-primary" id="shs-rejoin-current">現在の試合に入り直す</button><button class="shs-muted" id="shs-next-match">次の試合へ進む</button></div></section>';
   $('shs-rejoin-current').onclick=()=>startCurrentMatch().catch(e=>notify(e.message||'試合に入り直せませんでした'));
   $('shs-next-match').onclick=()=>nextMatch().catch(e=>notify(e.message||'次の試合へ進めませんでした'));
   if(refreshTimer)clearInterval(refreshTimer);
   refreshTimer=setInterval(()=>{refreshMatchSafely(root);},10000);
   return;
  }
  await startCurrentMatch();
  return;
 }
 const survivorNames=new Map(survivors),hunterNames=new Map(hunters);
 const label=x=>(x.team==='hunter'?hunterNames:survivorNames).get(x.character_id)||(x.character_id==='helper'?'未選択':x.character_id)||(x.isAi?'AI選択中':'未選択');
 const midNames={survivor:{up_0:'ウェーバーの法則',up_1:'リスク収益',up_2:'カタルシス効果',ur_0:'負傷時の集中',ur_1:'自己治療の心得',ur_2:'仲間を見捨てない',right_0:'働きに見合った報酬',right_1:'孵化効果／ディストラクション',right_2:'好奇心',dr_0:'静かな集中',dr_1:'気配を読む',dr_2:'負傷時の隠密',down_0:'救助準備',down_1:'救助後の奮起',down_2:'群れの行動',dl_0:'治療の手際',dl_1:'治療完了の連携',dl_2:'仲間への共鳴',left_0:'防御機構',left_1:'一蓮托生',left_2:'愛着効果',ul_0:'接近警戒',ul_1:'危険下の解読',ul_2:'救援への意志'},hunter:{up_0:'悪化',up_1:'執念',up_2:'パニック',ur_0:'捕獲後の加速',ur_1:'運搬の慣れ',ur_2:'倒れた獲物の追跡',right_0:'封鎖',right_1:'アナウンス',right_2:'狩猟本能',dr_0:'命中の圧力',dr_1:'空振りからの追撃',dr_2:'近距離の間合い',down_0:'臨界点',down_1:'巨大ペンチ',down_2:'傷弓之鳥',dl_0:'攻撃後の再始動',dl_1:'板破壊後の加速',dl_2:'気絶後の反撃',left_0:'指名手配',left_1:'余勢／懐旧癖',left_2:'掃除屋',ul_0:'複数人への圧力',ul_1:'負傷者の追跡',ul_2:'包囲の完成'}};
 const finalNames={survivor:{up:'フライホイール効果',ur:'不屈の魂',right:'中治り',dr:'影に潜む',down:'危機一髪',dl:'治療共鳴',left:'膝蓋腱反射',ul:'生存本能'},hunter:{up:'閉鎖空間',ur:'狩場の支配',right:'裏向きカード',dr:'恐怖の一撃',down:'引き留める',dl:'狩人の効率',left:'傲慢',ul:'完全包囲'}};
 const personaText=x=>{const p=x.persona||{},side=x.team==='hunter'?'hunter':'survivor';if(p.points&&typeof p.points==='object'){const chosen=Object.entries(p.points).filter(([k,v])=>Number(v)>0);const mid=chosen.filter(([k])=>k.endsWith('_0')||k.endsWith('_1')||k.endsWith('_2')).map(([k])=>midNames[side]?.[k]).filter(Boolean);const final=chosen.filter(([k])=>k.endsWith('_f')).map(([k])=>finalNames[side]?.[k.replace('_f','')]).filter(Boolean);const names=[...mid,...final];if(names.length)return names.join(' ・ ');}if(Array.isArray(p))return p.map(v=>typeof v==='string'?v:(v.name||v.label||v.id||'')).filter(Boolean).join(' ・ ')||'人格未設定';if(typeof p==='object')return Object.entries(p).filter(([k,v])=>v!==null&&v!==false&&v!=='').map(([k,v])=>typeof v==='string'?v:(v.name||v.label||k)).join(' ・ ')||'人格未設定';return '人格未設定';};
 const cards=team=>membersQ.data.filter(x=>x.team===team).map(x=>({...x,isAi:false})).concat(aiMembersQ.data.filter(x=>x.team===team).map(x=>({...x,isAi:true}))).sort((a,b)=>a.slot-b.slot).map(x=>{const secretHunter=x.team==='hunter'&&(x.isAi||x.user_id!==me);return '<div class="shs-slot '+(x.ready?'ready':'')+'"><small class="shs-persona">'+(secretHunter?'人格：非公開':(x.isAi?'AI人格：'+esc(personaText(x)):(x.user_id===me&&x.persona&&Object.keys(x.persona).length?'自分の人格：設定済み':'人格：非公開')))+'</small><div class="shs-portrait">'+esc(secretHunter?'ハンター（非公開）':label(x))+'</div><strong>'+(team==='hunter'?'ハンター':'サバイバー '+x.slot)+(x.isAi?' / AI':'')+'</strong><small>'+(x.ready?'選択確定':'選択中')+'</small></div>';}).join('');
 const isPicking=roomQ.data.status==='picking';
 const snapshot=roomQ.data.snapshot||{};
 const deadline=mine.team==='hunter'?snapshot.hunter_pick_deadline:snapshot.survivor_pick_deadline;
 const remaining=deadline?Math.max(0,Math.ceil((new Date(deadline).getTime()-Date.now())/1000)):null;
 const myList=mine.team==='hunter'?hunters:survivors;
 const personaSide=mine.team==='hunter'?'hunter':'survivor';
 let personaBuilds=[];try{const saved=JSON.parse(localStorage.getItem('sh-personality-v2')||'{}');personaBuilds=Array.isArray(saved?.[personaSide]?.builds)?saved[personaSide].builds:[];}catch(_){personaBuilds=[];}
 const equipped=window.__shEquippedPersonality;const selectedBuild=personaBuilds.find(b=>b.id===equipped?.id)||personaBuilds[0]||null;
 const activePersonaId=pendingPick[room]?.personaId??selectedBuild?.id??'';const personaOptions='<option value="">人格を選択しない</option>'+personaBuilds.map(b=>'<option value="'+esc(b.id)+'" '+(String(b.id)===String(activePersonaId)?'selected':'')+'>'+esc(b.name||'保存した人格')+'</option>').join('');
 root.innerHTML='<section class="shs-card"><h3>'+(isPicking?'キャラピック':'試合準備')+'</h3><p>サバイバー4人 対 ハンター1人 ・ 同キャラ選択可</p><p>あなたの陣営：'+(mine.team==='hunter'?'ハンター':'サバイバー')+' ・ 残り時間：'+(remaining===null?'--':remaining+'秒')+'</p><div class="shs-slots shs-team-slots">'+cards('survivor')+cards('hunter')+'</div>'+(isPicking?'<label>使用キャラクター</label><select class="shs-select" id="shs-pick">'+myList.filter(x=>x[0]!=='helper').map(x=>'<option value="'+x[0]+'" '+(x[0]===(pendingPick[room]?.character||mine.character_id)?'selected':'')+'>'+x[1]+'</option>').join('')+'</select><label>使用する人格（保存済みの人格から選択）</label><select class="shs-select" id="shs-persona">'+personaOptions+'</select><div class="shs-actions"><button class="shs-primary" id="shs-pick-ready">'+(mine.ready?'確定済み':'キャラ・人格を確定')+'</button><button class="shs-muted" id="shs-pick-edit">選択を変更</button><button class="shs-muted" id="shs-leave-room">退出</button></div>':'<p>全員の選択が確定しました。試合開始処理を同期しています。</p>')+'<p>キャラバン・スポーン選択はありません。</p><div class="shs-actions"><button class="shs-muted" id="shs-abandon-match">この試合を終了して次の試合へ</button></div></section>';
 $('shs-abandon-match').onclick=async()=>{if(!window.confirm('この試合を終了します。参加者全員が退出し、次のマッチングに進めるようになります。よろしいですか？'))return;const b=$('shs-abandon-match');b.disabled=true;try{await call('sh_match_abandon_room',{p_room:room});if(window.SoulHuntMultiplayerRuntime)await window.SoulHuntMultiplayerRuntime.stop();notify('試合を終了しました。次の試合に参加できます。');await match(root);}catch(e){b.disabled=false;notify(e.message||'試合を終了できませんでした');}};
 if(isPicking&&mine.team==='survivor'&&aiMembersQ.data.some(x=>x.team==='survivor')){
  const aiRows=aiMembersQ.data.filter(x=>x.team==='survivor').sort((a,b)=>a.slot-b.slot);
  root.insertAdjacentHTML('beforeend','<section class="shs-card" id="shs-ai-pick-requests"><h3>AIサバイバーへの希望</h3><p>希望を伝えると、AIは性格や得意分野に応じて受け入れるか断ります。</p><label>希望を伝えるAIサバイバー</label><select class="shs-select" id="shs-ai-request-target">'+aiRows.map(x=>'<option value="'+esc(x.ai_account_id)+'" '+(String(x.ai_account_id)===String(aiRequestSelection[room]?.target)?'selected':'')+'>サバイバー '+x.slot+' / '+esc(x.profile?.name||x.persona?.name||'AI')+' / 現在：'+esc((survivors.find(v=>v[0]===x.character_id)||[])[1]||'選択中')+'</option>').join('')+'</select><label>希望キャラクター</label><select class="shs-select" id="shs-ai-request-character">'+survivors.filter(x=>x[0]!=='helper').map(x=>'<option value="'+x[0]+'" '+(x[0]===String(aiRequestSelection[room]?.character||'itako')?'selected':'')+'>'+x[1]+'</option>').join('')+'</select><div class="shs-actions"><button class="shs-primary" id="shs-ai-request-character-btn">このキャラを希望する</button><button class="shs-muted" id="shs-ai-request-rescue-btn">救助職が足りないと伝える</button></div></section>');
  const touchAIRequest=()=>{pickInteractionUntil=Date.now()+30000;};
  $('shs-ai-request-target').onfocus=touchAIRequest;$('shs-ai-request-target').onchange=()=>{aiRequestSelection[room]={...(aiRequestSelection[room]||{}),target:$('shs-ai-request-target').value};touchAIRequest();};
  $('shs-ai-request-character').onfocus=touchAIRequest;$('shs-ai-request-character').onchange=()=>{aiRequestSelection[room]={...(aiRequestSelection[room]||{}),character:$('shs-ai-request-character').value};touchAIRequest();};
  $('shs-ai-request-target').onblur=()=>{pickInteractionUntil=Date.now()+5000;};$('shs-ai-request-character').onblur=()=>{pickInteractionUntil=Date.now()+5000;};
  const sendAIRequest=async type=>{const target=$('shs-ai-request-target')?.value;if(!target)return;aiRequestSelection[room]={target,character:$('shs-ai-request-character')?.value||'itako'};pickInteractionUntil=0;try{const result=await call('sh_match_ai_pick_request',{p_room:room,p_ai_account_id:target,p_request_type:type,p_character:type==='character'?$('shs-ai-request-character').value:null});notify(result?.accepted?'AIが希望を受け入れました。':'AIは今回は希望を断りました。');await match(root);}catch(e){notify(e.message||'AIに希望を伝えられませんでした');}};
  $('shs-ai-request-character-btn').onclick=()=>sendAIRequest('character');$('shs-ai-request-rescue-btn').onclick=()=>sendAIRequest('rescue');
 }
 if(isPicking){
  const persistPick=async()=>{const id=$('shs-persona').value;const persona=personaBuilds.find(b=>String(b.id)===String(id))||{};pendingPick[room]={character:$('shs-pick').value,personaId:id};pickInteractionUntil=Date.now()+5000;await call('sh_match_pick',{p_room:room,p_character:pendingPick[room].character,p_outfit:null,p_persona:persona,p_ready:false});};
  $('shs-pick').onchange=()=>persistPick().catch(e=>notify(e.message||'キャラクターを保存できませんでした'));$('shs-persona').onchange=()=>persistPick().catch(e=>notify(e.message||'人格を保存できませんでした'));
  if(remaining===0)call('sh_match_pick_timeout',{p_room:room}).then(()=>match(root)).catch(e=>notify(e.message));
  const save=async readyState=>{const id=$('shs-persona').value;const persona=personaBuilds.find(b=>String(b.id)===String(id))||{};const character=$('shs-pick').value;await call('sh_match_pick',{p_room:room,p_character:character,p_outfit:null,p_persona:persona,p_ready:readyState});pendingPick[room]={character,personaId:id};pickInteractionUntil=0;await match(root);};
  $('shs-pick-ready').onclick=()=>save(true).catch(e=>notify(e.message));$('shs-pick-edit').onclick=()=>save(false).catch(e=>notify(e.message));
  $('shs-leave-room').onclick=async()=>{try{if(window.SoulHuntMultiplayerRuntime)await window.SoulHuntMultiplayerRuntime.stop();await call('sh_match_room_leave',{p_room:room});await match(root);}catch(e){notify(e.message);}};
 }
 if(channel)client.removeChannel(channel);
 channel=client.channel('sh-match-'+room).on('postgres_changes',{event:'*',schema:'public',table:'sh_match_members',filter:'room_id=eq.'+room},()=>refreshMatchSafely(root)).on('postgres_changes',{event:'UPDATE',schema:'public',table:'sh_match_rooms',filter:'id=eq.'+room},()=>refreshMatchSafely(root)).subscribe();
 if(refreshTimer)clearInterval(refreshTimer);
 refreshTimer=setInterval(()=>{refreshMatchSafely(root);},10000);
}
panel.querySelector('#shs-close').onclick=e=>{e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();close();};panel.querySelectorAll('nav button').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
document.addEventListener('click',e=>{const b=e.target.closest('#sh-menu-match');if(b){e.preventDefault();open('match');} });
const home=$('sh-home-menu');if(home){const grid=home.querySelector('.sh-menu-grid');if(grid){const matchLabel=$('sh-menu-match');if(matchLabel){const status=matchLabel.querySelector('em');if(status)status.textContent='テスト実装';}const add=(id,title,sub)=>{const b=document.createElement('button');b.type='button';b.className='sh-menu-card';b.id=id;b.innerHTML='<strong>'+title+'</strong><span>'+sub+'</span><em>利用可能</em>';grid.appendChild(b);};add('sh-menu-friends','👥 フレンド','プレイヤー・AIとフレンドになる');add('sh-menu-party','🛡️ パーティ','フレンドと最大4人で編成');$('sh-menu-friends').onclick=()=>open('friends');$('sh-menu-party').onclick=()=>open('party');}}
async function nextMatch(){
 if(!client)await ready();
 panel.style.display='block';document.body.style.overflow='hidden';activeTab='match';
 panel.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab==='match'));
 $('shs-title').textContent='マルチモード';
 const root=$('shs-content');
 const fallbackTeam=typeof playerRole==='string'&&playerRole==='hunter'?'hunter':'survivor';
 if(window.SoulHuntMultiplayerRuntime)await window.SoulHuntMultiplayerRuntime.stop();
 const q=await client.rpc('sh_match_current_member');
 if(q.error)throw q.error;
 const current=Array.isArray(q.data)?q.data[0]||null:q.data||null;
 const team=current?.team||fallbackTeam;
 if(current?.room_id)await call('sh_match_room_leave',{p_room:current.room_id});
 await call('sh_match_queue_enter',{p_team:team});
 await match(root);
}
window.SoulHuntSocial={open,close,refresh:render,nextMatch};
window.addEventListener('sh-player-account-ready',()=>{if(panel.style.display==='block')render().catch(e=>notify(e.message));});
})();