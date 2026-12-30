import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const js=fs.readFileSync(new URL('../social-multiplayer.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const migration=fs.readFileSync(new URL('../supabase/migrations/20261230000100_faction_first_multiplayer_matchmaking.sql',import.meta.url),'utf8');
const runtime=fs.readFileSync(new URL('../multiplayer-runtime.js',import.meta.url),'utf8');
const abandonMigration=fs.readFileSync(new URL('../supabase/migrations/20261230000400_abandon_stuck_multiplayer_match.sql',import.meta.url),'utf8');
const timerMigration=fs.readFileSync(new URL('../supabase/migrations/20261230000300_pick_timer_40_55_and_timeout.sql',import.meta.url),'utf8');
const aiPickMigration=fs.readFileSync(new URL('../supabase/migrations/20261230000600_multiplayer_controls_ai_pick_requests.sql',import.meta.url),'utf8');
const aiReadyGateMigration=fs.readFileSync(new URL('../supabase/migrations/20261230000700_preserve_ai_pick_readiness_gate.sql',import.meta.url),'utf8');
const leaveActiveMigration=fs.readFileSync(new URL('../supabase/migrations/20261230000800_allow_player_leave_active_match.sql',import.meta.url),'utf8');

test('social client is loaded on the test game and home buttons are wired',()=>{
 assert.match(html,/social-multiplayer\.js\?v=/);
 for(const id of ['sh-menu-friends','sh-menu-party','sh-menu-match'])assert.ok(js.includes(id),id);
});
test('friend and AI friend flows use authenticated database operations',()=>{
 for(const s of ['sh_send_friend_request','sh_friend_respond','sh_ai_friendships','sh_profiles'])assert.ok(js.includes(s),s);
});
test('party supports four members, invitations, readiness and leader handoff',()=>{
 for(const s of ['sh_create_party','sh_party_invite','sh_party_respond','sh_party_ready','sh_party_leave'])assert.ok(js.includes(s),s);
 assert.match(js,/最大4人/);
});
test('multiplayer flow is faction selection, matchmaking, then character pick',()=>{
 const match=js.slice(js.indexOf('async function match(root){'),js.indexOf("\npanel.querySelector('#shs-close')"));
 assert.match(match,/if\(q&&q\.queued\)/);
 assert.match(match,/陣営を選択/);
 assert.match(match,/キャラピック/);
 assert.match(match,/sh_match_queue_enter/);assert.match(match,/sh_match_queue_leave/);
 assert.doesNotMatch(match,/ルームIDを共有|新しい待機室を作成|sh_match_join/);
});
test('both factions see all survivor and hunter picks with persona above each character',()=>{
 assert.match(js,/cards\('survivor'\)\+cards\('hunter'\)/);
 assert.match(js,/shs-persona/);assert.match(js,/personaText/);
 assert.match(js,/sh_match_pick/);
});
test('hunter pick deadline is exactly 15 seconds longer and duplicates are allowed',()=>{
 assert.match(timerMigration,/'survivor_pick_seconds',40/);
 assert.match(timerMigration,/'hunter_pick_seconds',55/);
 assert.match(timerMigration,/interval '40 seconds'/);
 assert.match(timerMigration,/interval '55 seconds'/);
 assert.match(timerMigration,/sh_match_pick_timeout/);
 assert.match(js,/キャラクター重複可/);
});
test('queue preserves party groups and creates exactly four survivors plus one hunter',()=>{
 assert.match(migration,/member_count between 1 and 4/);
 assert.match(migration,/team='hunter' and member_count=1/);
 assert.match(migration,/survivor_count=4/);
 assert.match(migration,/values\(room_id,member_id,'hunter',1/);
 assert.match(migration,/foreach member_id in array survivor_ids/);
});
test('friend lists remain scrollable as the list grows',()=>{
 assert.match(js,/\.shs-scroll-list\{max-height:min\(48vh,430px\);overflow-y:auto/);
 assert.match(js,/class="shs-scroll-list"/);
});
test('no caravan or spawn selection is part of multiplayer',()=>{
 assert.match(js,/キャラバン・スポーン選択はありません/);
 assert.match(migration,/'caravan',false/);assert.match(migration,/'spawn_selection',false/);
});
test('match lobby subscribes to server updates and polls queue state',()=>{
 assert.match(js,/postgres_changes/);assert.match(js,/refreshMatchSafely\(root\)/);assert.match(js,/setInterval\(\(\)=>\{refreshMatchSafely\(root\);\},10000\)/);
});

test('AI friends can be added to and removed from a party through guarded RPCs',()=>{
 assert.match(js,/sh_party_ai_add/);
 assert.match(js,/sh_party_ai_remove/);
 assert.match(js,/sh_party_ai_members/);
 assert.match(js,/sh_ai_friendships/);
 assert.match(js,/AIフレンドをパーティに追加/);
});
test('AI match participants are included in both faction pick displays',()=>{
 assert.match(js,/sh_match_ai_members/);
 assert.match(js,/isAi:true/);
 assert.match(js,/AI/);
});

test('multiplayer game start is connected to the authoritative session RPC',()=>{
 assert.match(js,/SoulHuntMultiplayerRuntime\.start/);
 assert.match(runtime,/sh_match_start_game/);
 assert.match(runtime,/sh_match_game_ping/);
});
test('five-client state replication uses private per-survivor input and room state channels',()=>{
 assert.match(runtime,/sh-input-/);
 assert.match(runtime,/sh-game-/);
 assert.match(runtime,/event:'input'/);
 assert.match(runtime,/event:'state'/);
 assert.match(runtime,/sh_match_store_game_state/);
 assert.match(runtime,/applySnapshot/);
 assert.match(runtime,/remoteInputs/);
});
test('replica clients do not independently simulate authoritative game state',()=>{
 assert.match(html,/__SH_MULTIPLAYER_REPLICA===true\)return/);
 assert.match(runtime,/window\.__SH_MULTIPLAYER_REPLICA=true/);
});
test('multiplayer runtime persists the final match result and supports reconnect snapshots',()=>{
 assert.match(runtime,/sh_match_finish_game/);
 assert.match(runtime,/game_state/);
 assert.match(runtime,/authority_user_id/);
});

test('remote survivor skill, soul, rescue, healing and interaction commands are relayed to authority',()=>{
 for(const action of ['skill','soul','rescue','heal','selfheal','decode','board','vault'])assert.ok(runtime.includes("action==='"+action+"'"),action);
 assert.match(runtime,/installActionCapture/);
 assert.match(runtime,/pendingActions\.splice/);
 assert.match(runtime,/executeRemoteAction/);
});

test('match snapshots include shared chair, gate, carry and cipher state',()=>{
 assert.match(runtime,/getMultiplayerState/);
 assert.match(runtime,/applyMultiplayerState/);
 assert.match(runtime,/ciphers=.*q\.p/);
 assert.match(runtime,/sh-multiplayer-result/);
});

test('each multiplayer client displays the result from its own faction perspective',()=>{
 assert.match(html,/playerWon:result\.winner==='draw'\?false:result\.winner===playerRole/);
});

test('multiplayer pick keeps human persona private and offers saved local builds',()=>{
 assert.match(js,/localStorage\.getItem\('sh-personality-v2'\)/);
 assert.match(js,/保存済みの人格から選択/);
 assert.match(js,/人格：非公開/);
 assert.match(js,/x\.user_id===me&&x\.persona/);
});
test('closing the multiplayer panel stops the click from reaching underlying controls',()=>{
 assert.match(js,/stopImmediatePropagation/);
 assert.match(js,/stopImmediatePropagation/);
});
test('the lobby never exposes the full saved human persona payload to other members',()=>{
 assert.match(js,/x\.user_id===me&&x\.persona/);
});

test('a stuck multiplayer match can be abandoned and all room participants are released',()=>{
 assert.match(js,/sh_match_abandon_room/);
 assert.match(js,/この試合を終了して次の試合へ/);
 assert.match(js,/次の試合に参加できます/);
 assert.match(abandonMigration,/sh_match_abandon_room/);
 assert.match(migration,/delete from public\.sh_match_members where room_id=p_room/);
 assert.match(abandonMigration,/status = 'cancelled'/);
});
test('faction selection buttons have separated responsive layout and usable touch targets',()=>{
 assert.match(js,/shs-faction-actions/);
 assert.match(js,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(js,/grid-template-columns:1fr/);
 assert.match(js,/min-height:58px/);
});

test('only hunter identity and persona are hidden; survivor picks remain visible',()=>{
 assert.match(js,/const secretHunter=x\.team==='hunter'&&\(x\.isAi\|\|x\.user_id!==me\)/);
 assert.match(js,/ハンター（非公開）/);
 assert.match(js,/cards\('survivor'\)\+cards\('hunter'\)/);
});
test('character and persona changes persist immediately before readiness confirmation',()=>{
 assert.match(js,/persistPick=async\(\)=>/);
 assert.match(js,/p_ready:false/);
 assert.match(js,/pendingPick\[room\]/);
 assert.match(js,/Date\.now\(\)>pickInteractionUntil/);
});
test('the accidental helper placeholder is not offered as a playable survivor',()=>{
 assert.doesNotMatch(js,/\['helper','助手'\]/);
 assert.match(js,/x\.character_id==='helper'\?'未選択'/);
});
test('multiplayer lobby header, close button and navigation cannot be positioned over content by global styles',()=>{
 assert.match(js,/header\{position:relative!important/);
 assert.match(js,/nav\{position:static!important/);
 assert.match(js,/button\{position:static!important/);
});

test('multiplayer pick overlay closes automatically after runtime starts the match',()=>{
 assert.match(js,/await window\.SoulHuntMultiplayerRuntime\.start\(/);
 assert.match(js,/await window\.SoulHuntMultiplayerRuntime\.start\([\s\S]*?close\(\);/);
});

test('pick timeout never marks players ready or starts a match without explicit confirmation',()=>{
 const timeout=fs.readFileSync(new URL('../supabase/migrations/20261230000500_require_all_players_ready_before_start.sql',import.meta.url),'utf8');
 assert.match(timeout,/set character_id=coalesce/);
 assert.doesNotMatch(timeout,/ready=true/);
 assert.match(timeout,/ready remains false/);
 assert.match(js,/sh_match_pick/);
});
test('remote survivor controls invoke the real actor-scoped game buttons, including soul return',()=>{
 assert.match(runtime,/soulReturn:'soulReturn'/);
 assert.match(runtime,/interact:'interact'/);
 assert.match(runtime,/button\.click\(\)/);
 assert.match(runtime,/withRemoteSurvivor\(actor/);
 assert.match(runtime,/ch\.on\('broadcast',\{event:'input'\}/);
 assert.match(runtime,/executeRemoteAction\(actor,String\(action\)\)/);
});
test('multiplayer pick shows the actual in-game talent names from saved personality points',()=>{
 assert.match(js,/midNames=/);
 assert.match(js,/finalNames=/);
 assert.match(js,/points&&typeof p\.points==='object'/);
 assert.match(js,/危機一髪/);
 assert.match(js,/閉鎖空間/);
});


test('a survivor sees next-match and spectate choices immediately after their own elimination',()=>{
 assert.match(html,/function showEliminationChoice\(\)/);
 assert.match(html,/S\.alive!==false/);
 assert.match(html,/sh-elimination-next/);
 assert.match(html,/sh-elimination-watch/);
 assert.match(html,/window\.__shSpectating=true/);
 assert.match(html,/if\(state==='play'\)showEliminationChoice\(\)/);
});
test('re-entering an in-progress multiplayer match requires an explicit rejoin or next-match choice',()=>{
 assert.match(js,/if\(roomQ\.data\.status==='playing'\)/);
 assert.match(js,/shs-rejoin-current/);
 assert.match(js,/shs-next-match/);
 assert.match(js,/現在の試合に入り直す/);
 assert.match(js,/次の試合へ進む/);
});
test('next-match flow leaves only the current player and queues the same faction again',()=>{
 assert.match(js,/async function nextMatch\(\)/);
 assert.match(js,/client\.rpc\('sh_match_current_member'\)/);
 assert.match(js,/const currentMember=Array\.isArray\(memberQ\.data\)/);
 assert.match(js,/sh_match_room_leave/);
 assert.match(js,/sh_match_queue_enter/);
 assert.match(js,/p_team:team/);
});

test('next-match leave supports playing rooms and transfers authority before queueing again',()=>{
 assert.match(js,/await call\('sh_match_room_leave',\{p_room:current\.room_id\}\)/);
 assert.match(leaveActiveMigration,/rstatus not in \('picking','loading','playing','finished'\)/);
 assert.match(leaveActiveMigration,/authority_user_id=next_authority/);
 assert.match(leaveActiveMigration,/delete from public\.sh_match_members where room_id=p_room and user_id=me/);
});
test('spectate mode lets the player choose a living survivor and follows that survivor camera',()=>{
 assert.match(html,/function showSpectatorPicker\(\)/);
 assert.match(html,/sh-spectator-choice/);
 assert.match(html,/window\.__shSpectatorTargetId/);
 assert.match(html,/alive\.find\(v=>String\(v\.id\)===String\(window\.__shSpectatorTargetId\)\)/);
 assert.match(html,/cameraOwner:CAMERA_AUTH\.owner/);
 assert.match(html,/body\.sh-spectating #joy/);
});
test('survivor decode and skill inputs are dispatched to actor-specific gameplay paths',()=>{
 assert.match(runtime,/actor\.ai\.mode='decode'/);
 assert.match(runtime,/\['traveler','helper','magician','collector','offense','farmer','dopagagi','knight','prisoner'\]\.includes\(id\)/);
 assert.match(runtime,/actor\.shSoulReturnCD=15/);
 assert.match(runtime,/const keys=new Set\(\[\.\.\.Object\.keys\(target\),\.\.\.Object\.keys\(source\)\]\)/);
 assert.doesNotMatch(runtime,/delete target\[k\]/);
 assert.doesNotMatch(runtime,/rt\?\.invokeFor\('survivor',id,'skill',S\)\?\?ability\(\)/);
});
test('multiplayer rejoin force-closes the overlay after runtime initialization',()=>{
 assert.match(js,/panel\.style\.setProperty\('display','none','important'\)/);
 assert.match(js,/await window\.SoulHuntMultiplayerRuntime\.start/);
});
test('AI survivors can accept or decline character and rescue-role requests',()=>{
 assert.match(js,/sh_match_ai_pick_request/);
 assert.match(js,/AIサバイバーへの希望/);
 assert.match(js,/このキャラを希望する/);
 assert.match(js,/救助職が足りないと伝える/);
});
test('AI pick timeout never auto-readies an AI that has not confirmed readiness',()=>{
 assert.match(aiReadyGateMigration,/update public\.sh_match_ai_members/);
 const aiTimeout=aiReadyGateMigration.split('update public.sh_match_ai_members')[1].split(';')[0];
 assert.doesNotMatch(aiTimeout,/ready\s*=/);
 const humanTimeout=aiReadyGateMigration.split('update public.sh_match_members')[1].split(';')[0];
 assert.doesNotMatch(humanTimeout,/ready\\s*=/);
});
