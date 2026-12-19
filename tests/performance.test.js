import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const survivorSource = readFileSync(new URL('../survivor-characters-v1.js', import.meta.url), 'utf8');
const idoraSource = readFileSync(new URL('../idora-integration.js', import.meta.url), 'utf8');

test('AI pathfinding shares a collision grid within each simulation frame', () => {
  assert.match(source, /let aiPathGridFrame=0,aiPathGridCacheFrame=-1/);
  assert.match(source, /function getAIPathGrid\(actor\)/);
  assert.match(source, /aiPathGridCacheFrame!==aiPathGridFrame/);
  assert.match(source, /const blockedGrid=getAIPathGrid\(actor\)/);
  assert.match(source, /if\(closed\[ni\]\|\|blockedGrid\[ni\]\)continue/);
});

test('AI A-star work is globally staggered and bounded to prevent a blocked actor freezing the main tick', () => {
  assert.match(source, /const AI_PATH_MAX_EXPANSIONS=2200,AI_PATH_GLOBAL_INTERVAL=\.10/);
  assert.match(source, /while\(heap\.length&&iterations\+\+<Math\.min\(total\*3,AI_PATH_MAX_EXPANSIONS\)\)/);
  assert.match(source, /now>=Math\.max\(aiPathNextSearchAt,a\._shPathNextSearchAt\|\|0\)/);
  assert.match(source, /aiPathNextSearchAt=now\+AI_PATH_GLOBAL_INTERVAL/);
  assert.match(source, /if\(pathMissing&&!a\._shPath\)return false/);
});

test('AI trapped inside a wall or dropped pallet is relocated to the nearest collision-free point', () => {
  assert.match(source, /function aiRecoverStuckActor\(o,a\)/);
  assert.match(source, /for\(let radius=8;radius<=112;radius\+=8\)/);
  assert.match(source, /circleBlocked\(x,y,16,o\)/);
  assert.match(source, /a\._shNoMoveTime>1\.05&&aiRecoverStuckActor\(o,a\)/);
  assert.match(source, /__shAIStuckRecoveries/);
});

test('AI path grid is invalidated at the beginning of each simulation update', () => {
  assert.match(source, /function update\(dt\)\{\s*if\(state!=='play'\)return;\s*aiPathGridFrame\+\+/);
});

test('an individual survivor AI exception cannot abort updates for the remaining survivors', () => {
  assert.match(source, /function runSurvivorAIUpdate\(updateFn,dt,actor\)/);
  assert.match(source, /runSurvivorAIUpdate\(updateAllyAI,dt,ALLY2\)/);
  assert.match(source, /runSurvivorAIUpdate\(updateAllyAI,dt,ALLY3\)/);
  assert.match(source, /runSurvivorAIUpdate\(updateAllyAI,dt,ALLY4\)/);
  assert.match(source, /__shAIUpdateErrors/);
});

test('hunter AI exceptions are isolated from the rest of the match update', () => {
  assert.match(source, /catch\(err\)\{window\.__shHunterAIError=/);
});

test('collector soul movement attempts collection after restoring soul control', () => {
  const wrapper = survivorSource.slice(survivorSource.indexOf('const oldUpdate=window.update'), survivorSource.indexOf('const oldStart=window.startMatch'));
  assert.match(wrapper, /if\(hold\)\{S\.soul=true;[\s\S]*?collectSoul\(S\);/);
  assert.match(survivorSource, /Math\.hypot\(q\.x-v\.sx,q\.y-v\.sy\)<56/);
});

test('stuck hunter path replanning backs off instead of retrying immediately', () => {
  assert.match(source, /if\(a\.stuck>\.48\)\{nav\.path=null;nav\.replanAt=now\+\.9;nav\.failedUntil=now\+\.9;a\.stuck=0;\}/);
});


test('right-side survivor roster keeps its compact frame and scrolls contents inside it', () => {
  assert.match(source, /id="soul-hunt-roster-scroll-v91"/);
  assert.match(source, /max-height:30vh!important/);
  assert.match(source, /max-height:26vh!important/);
  assert.match(source, /overflow-y:auto!important/);
  assert.match(source, /touch-action:pan-y!important/);
  assert.match(source, /pointer-events:auto!important/);
});


test('Idora A-star path searches are spread across frames without lowering AI update frequency', () => {
  assert.match(idoraSource, /pathSearchesThisTick: 0/);
  assert.match(idoraSource, /game\.pathSearchesThisTick = 0/);
  assert.match(idoraSource, /game\.pathSearchesThisTick < 2/);
  assert.match(idoraSource, /Existing waypoints remain active while this actor waits/);
});

test('Idora follower target selection scans each follower once instead of sorting with repeated nearest-target scans', () => {
  assert.match(idoraSource, /for \(const follower of all\)/);
  assert.match(idoraSource, /const nearest = nearestSurvivor\(follower/);
  assert.doesNotMatch(idoraSource, /all\.slice\(\)\.sort\(\(a, b\) =>\s*\{\s*const da = nearestSurvivor/);
});


test('Idora follower pallet break owns its progress and always completes despite shared board flags', () => {
  assert.match(idoraSource, /_idoraPalletBreakState=breakState/);
  assert.match(idoraSource, /breakState\.elapsed=Math\.min\(1\.65/);
  assert.match(idoraSource, /b\.down=true;b\.falling=false;b\.breaking=true;b\.breakElapsed=breakState\.elapsed/);
  assert.match(idoraSource, /if\(breakState\.elapsed>=1\.65\)\{[\s\S]*?b\.broken=true;b\.breaking=false;b\.down=false/);
  assert.match(idoraSource, /_idoraPalletBreakState \|\| f\._idoraPalletBreaking/);
});

test('right-side roster stays anchored in a fixed compact viewport when chair details expand', () => {
  const rosterStart = source.indexOf('<style id="soul-hunt-roster-viewport-lock-v92">');
  const rosterEnd = source.indexOf('</style>', rosterStart);
  const rosterFix = source.slice(rosterStart, rosterEnd);
  assert.notEqual(rosterStart, -1);
  assert.match(rosterFix, /position:fixed!important/);
  assert.match(rosterFix, /top:max\(8px,env\(safe-area-inset-top\)\)!important/);
  assert.match(rosterFix, /height:min\(22vh,220px\)!important/);
  assert.match(rosterFix, /max-height:min\(22vh,220px\)!important/);
  assert.match(rosterFix, /overflow-y:auto!important/);
  assert.match(rosterFix, /touch-action:pan-y!important/);
  assert.match(rosterFix, /height:min\(19vh,150px\)!important/);
  assert.match(rosterFix, /#ui78-hunter-roster>\.ui78-card\{flex:0 0 auto!important/);
});

test('Offense only stuns a hunter when knockback is blocked by an obstacle, with a longer cap', () => {
  assert.match(survivorSource, /const stunDuration=blocked\?Math\.max\(1\.2,Math\.min\(4\.0,1\.2\+allowed\/95\)\):0/);
  assert.match(survivorSource, /if\(stunDuration>0\)HN\.stun=/);
  assert.match(idoraSource, /if \(obstacleBlocked\) a\.hitStun = Math\.max/);
  assert.match(idoraSource, /Math\.min\(4\.0,1\.2\+allowed\/95\)/);
});

test('Offense is movement-locked after colliding with a wall during a tackle', () => {
  assert.match(survivorSource, /if\(wallHit\)\{[\s\S]*?v\.hitStun=Math\.max/);
  assert.match(source, /S\.palletDropLock<=0&&S\.hitStun<=0/);
  assert.match(source, /S\.soul\|\|S\.hitStun>0\|\|movingForDecode/);
});


test('hunter roster is moved below the top-right item HUD and survivor action buttons stay tappable above HUD layers', () => {
  assert.match(source, /id="soul-hunt-roster-item-safe-zone-v93"/);
  const start = source.indexOf('<style id="soul-hunt-roster-item-safe-zone-v93">');
  const end = source.indexOf('</style>', start);
  const fix = source.slice(start, end);
  assert.match(fix, /body\.hunter-player #ui78-hunter-roster/);
  assert.match(fix, /body\.survivor-player #ui31-roster/);
  assert.match(fix, /body\.ui-smartphone\.survivor-player #ui31-roster/);
  assert.match(fix, /flex-direction:column!important/);
  assert.match(fix, /top:max\(116px,calc\(env\(safe-area-inset-top\) \+ 104px\)\)!important/);
  assert.match(fix, /height:min\(20vh,184px\)!important/);
  assert.match(fix, /body\.ui-smartphone\.hunter-player #ui78-hunter-roster/);
  assert.match(fix, /top:max\(96px,calc\(env\(safe-area-inset-top\) \+ 88px\)\)!important/);
  assert.match(fix, /#sh-selfheal-action/);
  assert.match(fix, /z-index:1200!important/);
  assert.match(fix, /pointer-events:auto!important/);
  assert.match(source, /右上味方UIと操作ボタンの重なり修正/);
});

 
test('survivor item count and cooldown HUD is shifted 40px lower without changing its behavior', () => {
  assert.match(survivorSource, /#sh-new-status\{position:fixed;right:12px;bottom:220px;z-index:48;/);
  assert.match(source, /所持数・クールタイム情報UIを40px下へ移動/);
});

test('survivor item status panel is lowered on tablet, smartphone, and phone landscape', () => {
  assert.match(source, /id="soul-hunt-item-status-lower-v94"/);
  const start = source.indexOf('<style id="soul-hunt-item-status-lower-v94">');
  const end = source.indexOf('</style>', start);
  const fix = source.slice(start, end);
  assert.match(fix, /#survivorAbilityStatus\{bottom:152px!important/);
  assert.match(fix, /ui-smartphone\.survivor-player[^}]*#survivorAbilityStatus\{bottom:124px!important/);
  assert.match(fix, /orientation:landscape/);
  assert.match(fix, /#survivorAbilityStatus\{bottom:88px!important/);
  assert.match(source, /アイテム情報UIの位置調整/);
});


test('menu and hidden-canvas frames skip gameplay simulation and full-map rendering', () => {
  assert.match(source, /function update\(dt\)\{\s*if\(state!=='play'\)return;\s*aiPathGridFrame\+\+/);
  assert.match(source, /function draw\(\)\{\s*if\(state!=='play'\|\|c\.style\.display==='none'\)return;/);
  assert.match(source, /if\(state==='play'&&c\.style\.display!=='none'\)/);
});

test('decode speed HUD is throttled and avoids rewriting unchanged text every frame', () => {
  assert.match(source, /let decodeSpeedHudLastAt=0,decodeSpeedHudLastText=''/);
  assert.match(source, /now-decodeSpeedHudLastAt<100/);
  assert.match(source, /if\(nextText!==decodeSpeedHudLastText\)\{el\.textContent=nextText/);
});

test('starting a match closes previous menu and editor overlays before showing the match UI', () => {
  assert.match(source, /state='play';\['sh-home-menu','sh-character-shop','sh-encyclopedia','sh-persona-overlay','sh-layout-screen','sh-story-overlay','sh-balance-overlay'\]/);
  assert.match(source, /document\.body\.classList\.add\('soul-hunt-in-match'\)/);
});


test('in-match diagnostics record frame, update, draw, long-task, and timer drift costs without changing simulation dt', () => {
  assert.match(source, /window\.__shPerfDiagnostics=/);
  assert.match(source, /PerformanceObserver/);
  assert.match(source, /kind:'longtask'/);
  assert.match(source, /kind:'timer-drift'/);
  assert.match(source, /const rawDt=Math\.max\(0,\(t-last\)\/1000\),dt=Math\.min\(\.04,rawDt\)/);
  assert.match(source, /updateMsMax=Math\.max\(perf\.updateMsMax,updateCost\)/);
  assert.match(source, /drawMsMax=Math\.max\(perf\.drawMsMax,drawCost\)/);
});


test('aftereffect is updated by the main match tick without a duplicate 100ms polling timer', () => {
  assert.match(source, /updateAftereffect\(\);updateStreetSweeper\(\);updateMutualSupport\(\)/);
  assert.doesNotMatch(source, /setInterval\(\(\)=>\{try\{updateAftereffect\(\)/);
});

test('Flab-only control scan is skipped for other hunters and unchanged match HUD state', () => {
  assert.match(source, /if\(!document\.body\.classList\.contains\('flabaloo-mode'\)\) return;/);
  assert.match(source, /if\(playing===lastPlaying&&isSurvivor===lastSurvivor\)return;/);
});

test('Marie soldiers never block their owning hunter and are placed clear of every survivor and existing soldier', () => {
  const marie = readFileSync(new URL('../marie-antoinette.js', import.meta.url), 'utf8');
  assert.match(marie, /if\(actor===HN\)return false/);
  assert.match(marie, /const aiControlled=!!actor&&actor!==S/);
  assert.match(marie, /const keepOut=aiControlled\?42:28/);
  assert.match(marie, /Math\.hypot\(x-s\.x,y-s\.y\)<keepOut/);
  assert.match(marie, /function findSoldierSpawn\(origin,direction\)/);
  assert.match(marie, /for\(const radius of \[120,140,160,180,200,220,240\]\)/);
  assert.match(marie, /Math\.hypot\(x-origin\.x,y-origin\.y\)<112/);
  assert.match(marie, /survivors\.some\(v=>Math\.hypot\(x-v\.x,y-v\.y\)<54\)/);
  assert.match(marie, /data\(\)\.soldiers\.some\(q=>Math\.hypot\(x-q\.x,y-q\.y\)<38\)/);
  assert.match(marie, /const p=findSoldierSpawn\(pos\(HN\),facing\(\)\)/);
  assert.match(marie, /const p=findSoldierSpawn\(pos\(HN\),\{x:dx\/l,y:dy\/l\}\)/);
  assert.match(marie, /if\(!makeSoldier\(m,p\)\)\{saySafe\('兵隊を安全に配置できる場所がありません'\);return false;\}/);
});


test('Marie soldier attack sector is 280 degrees and marching keeps soldiers separated from survivors', () => {
  const marie = readFileSync(new URL('../marie-antoinette.js', import.meta.url), 'utf8');
  assert.match(marie, /ATTACK_HALF_ANGLE=140\*Math\.PI\/180/);
  assert.match(marie, /MARCH_STOP_DISTANCE=38/);
  assert.match(marie, /Math\.max\(0,dist\(s,pos\(victim\)\)-MARCH_STOP_DISTANCE\)/);
  assert.match(marie, /Math\.max\(0,dist\(s,pos\(victim\)\)-MARCH_STOP_DISTANCE\)/);
});


test('Marie replaces the oldest soldier after reaching the five-soldier limit', () => {
  const marie = readFileSync(new URL('../marie-antoinette.js', import.meta.url), 'utf8');
  assert.match(marie, /while\(m\.soldiers\.length>=MAX_SOLDIERS\)m\.soldiers\.shift\(\)/);
  assert.doesNotMatch(marie, /m\.soldiers\.length>=MAX_SOLDIERS\)return false/);
  assert.doesNotMatch(marie, /m\.soldiers\.length<MAX_SOLDIERS/);
  assert.match(marie, /ATTACK_HALF_ANGLE=140\*Math\.PI\/180/);
  assert.match(marie, /forward\/length>=Math\.cos\(ATTACK_HALF_ANGLE\)/);
  assert.match(marie, /MARCH_STOP_DISTANCE=38/);
});
