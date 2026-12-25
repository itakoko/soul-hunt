import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const survivor = readFileSync(new URL('../survivor-characters-v1.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const knight = readFileSync(new URL('../knight.js', import.meta.url), 'utf8');
const aiAccounts = readFileSync(new URL('../ai-accounts.js', import.meta.url), 'utf8');
const beginnerQuests = readFileSync(new URL('../beginner-quests.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../supabase/migrations/20261224000000_soul_hunt_knight_survivor.sql', import.meta.url), 'utf8');

test('Knight is registered as a survivor with isolated runtime state', () => {
  assert.match(survivor, /ALL_IDS=\[[^\]]*'knight'/);
  assert.match(survivor, /knight:\{name:'騎士（ナイト）'/);
  assert.match(survivor, /knight:\['x','y'[\s\S]*?'shKnightDurability'[\s\S]*?'shKnightComboStage'/);
  assert.match(survivor, /knight:\(\)=>window\.__shKnight\?\.useMainSkill/);
  assert.match(index, /const SURVIVOR_ROLES=\[[^\]]*'knight'/);
  assert.match(index, /function ensureKnightAI\(\)[\s\S]*?candidate\.role='knight'/);
  assert.match(index, /resetAlly2\(\);resetExtraSurvivors\(\);ensureKnightAI\(\)/);
  assert.match(index, /const survivorIds=\[[^\]]*'knight'/);
  assert.match(aiAccounts, /newSurvivorChars=\[[^\]]*'knight'/);
  assert.match(beginnerQuests, /id:'knight',name:'騎士（ナイト）'/);
  assert.match(migration, /'dopagagi'::text, 'knight'::text/);
  assert.match(migration, /p_character_id not in \([^)]*'knight'/);
});

test('Knight has the specified costs, cooldowns, durability and combo rules', () => {
  assert.match(knight, /MAX=200/);
  assert.match(knight, /thrust:20,left:25,right:25,parry:30,handle:15,dance:20,residual:15,spirit:20/);
  assert.match(knight, /thrust:8000,left:10000,right:10000,parry:14000,handle:12000,dance:15000,residual:14000,spirit:18000/);
  assert.match(knight, /n<=Number\(v\.shKnightComboUntil/);
  assert.match(knight, /stage===2\?1:stage>=3\?2:0/);
  assert.match(knight, /stage>=3\?1\.35:stage===2\?1\.2:1/);
  assert.match(knight, /durability\/2/);
  assert.ok(knight.includes('#sh-knight-status{position:fixed;right:10px;top:auto;bottom:calc(104px + env(safe-area-inset-bottom))'));
  assert.match(knight, /comboColor=stage>=3/);
  assert.match(knight, /v\.shKnightDurability=Math\.min\(MAX,[\s\S]*?\+70/);
});

test('Soul skills do not trigger balloon rescue; body stuns do', () => {
  assert.match(knight, /if\(eligible&&source!=='spirit-mini'\)rescueCarry\(v\)/);
  assert.match(knight, /HN\._shKnightTurnSlowUntil=NOW\(\)\+1200/);
  assert.match(knight, /v\.shKnightAttackSpeedUntil=NOW\(\)\+1500/);
  assert.match(index, /rescueCarriedByKnight\(actor\)/);
  assert.match(index, /shKnightRescueSpeedUntil=performance\.now\(\)\+1500/);
});

test('Knight is wired into the test game and its story records cross-reference Marie and Idora', () => {
  assert.match(index, /<script src="\.\/knight\.js\?v=20261225-production-port-1"><\/script>/);
  assert.match(knight, /王妃の余白/);
  assert.match(knight, /links:\['marie','idora'\]/);
  assert.match(knight, /unlockRecord\?\.\('knight:'\+index\)/);
  assert.match(knight, /hunterVisual==='marie'/);
  assert.match(knight, /原初の母/);
  assert.match(index, /name:'⚔️ 騎士（ナイト）'/);
  assert.match(index, /'survivor:knight':\{label:'サバイバー：騎士（ナイト）',ids:knightIds\}/);
  assert.match(index, /'sh-knight-controls','sh-knight-status'/);
  assert.match(index, /残影の刃/);
});

test('Tapping Knight sword opens a four-choice directional menu and choices trigger the matching swipe', () => {
  assert.match(knight, /id="sh-knight-direction-menu"/);
  assert.match(knight, /data-knight-direction="up">↑ 突き/);
  assert.match(knight, /data-knight-direction="left">← 左薙ぎ/);
  assert.match(knight, /data-knight-direction="right">右薙ぎ →/);
  assert.match(knight, /data-knight-direction="down">↓ 受け流し/);
  assert.match(knight, /if\(moved<16\)return/);
  assert.match(knight, /sword\.addEventListener\('click'.*directionMenu\.style\.display=/);
  assert.match(knight, /swipe\(b\.dataset\.knightDirection\)/);
});

test('Knight swipe and whetstone logic can run in an isolated game stub', () => {
  const S={x:100,y:100,faceX:1,faceY:0,role:'knight',hp:2};
  const HN={x:400,y:100,sx:400,sy:100,soul:false,stun:0,attackState:{phase:'idle'}};
  const context={
    window:{__SH_KNIGHT_V1__:false,soulHuntTeamState:{isHunterCarrying:()=>false},AudioContext:null},
    document:{readyState:'loading',addEventListener(){}},
    letNow:1000,performance:{now(){return context.letNow;}},
    S,ALLY2:{},ALLY3:{},ALLY4:{},HN,
    playerRole:'survivor',survivorVisual:'knight',state:'play',input:{x:0,y:0},
    M:{w:2000,h:2000},circleBlocked:()=>false,moveSolid(){},moveSmart(){},
    say(){},SURVIVORS:()=>[S],c:{getBoundingClientRect:()=>({})},W:800,H:600,
    setInterval(){},Math,Number,String,Object,Array,Date,Map,Promise,console
  };
  vm.createContext(context);
  vm.runInContext(knight,context);
  assert.equal(context.window.__shKnight.useMainSkill(),true);
  assert.equal(S.shKnightDurability,180);
  assert.equal(S.x,100,'突きは発動時に瞬間移動しない');
  assert.ok(S.shKnightThrustDash);
  for(let n=0;n<25;n++){context.letNow+=16;context.window.__shKnight.tick(S);}
  assert.ok(S.x>380&&S.x<=390,'突きは約290 unitsを高速移動する');
  assert.ok(HN._shKnightSlowUntil>1000,'移動完了後の命中判定が行われる');
  const danceStart={x:S.x,y:S.y};
  assert.equal(context.window.__shKnight.useExtra('dance'),true);
  assert.equal(S.x,danceStart.x,'剣の舞も発動時に瞬間移動しない');
  assert.equal(S.y,danceStart.y,'剣の舞も発動時に瞬間移動しない');
  assert.ok(S.shKnightDanceDash,'剣の舞の連続ダッシュ状態が開始する');
  for(let n=0;n<8;n++){context.letNow+=16;context.window.__shKnight.tick(S);}
  assert.equal(S.shKnightDanceDash,null,'剣の舞のダッシュが完了する');
  assert.ok(Math.hypot(S.x-danceStart.x,S.y-danceStart.y)>95,'剣の舞は約100 unitsを連続移動する');
  assert.ok(Math.hypot(S.x-danceStart.x,S.y-danceStart.y)<=101,'剣の舞の移動距離は100 units以内');
  assert.equal(context.window.__shKnight.swipe('down'),true);
  assert.equal(S.shKnightDurability,145);
  assert.equal(S.shKnightParryReserved,15);
});

test('AI survivor teams always include Knight and Knight AI uses its long-range thrust', () => {
  assert.ok(index.includes('function ensureKnightAI(){') && index.includes("candidate.role='knight'"));
  assert.match(index, /resetAlly2\(\);resetExtraSurvivors\(\);ensureKnightAI\(\)/);
  const S={x:100,y:100,faceX:1,faceY:0,role:'itako',hp:2};
  const aiKnight={x:100,y:100,faceX:0,faceY:1,role:'knight',hp:2,ai:{}};
  const HN={x:500,y:100,sx:500,sy:100,soul:false,stun:0,attackState:{phase:'idle'}};
  const context={
    window:{__SH_KNIGHT_V1__:false,soulHuntTeamState:{isHunterCarrying:()=>false},AudioContext:null},
    document:{readyState:'loading',addEventListener(){}},
    letNow:1000,performance:{now(){return context.letNow;}},
    S,ALLY2:aiKnight,ALLY3:{},ALLY4:{},HN,
    playerRole:'hunter',survivorVisual:'itako',state:'play',input:{x:0,y:0},
    M:{w:2000,h:2000},circleBlocked:()=>false,moveSolid(){},moveSmart(){},
    say(){},SURVIVORS:()=>[S,aiKnight],c:{getBoundingClientRect:()=>({})},W:800,H:600,
    setInterval(){},Math,Number,String,Object,Array,Date,Map,Promise,console
  };
  vm.createContext(context);
  vm.runInContext(knight,context);
  context.window.__shKnight.tick(aiKnight);
  assert.ok(aiKnight.shKnightThrustDash,'AI Knight selects the long-range thrust');
  assert.equal(aiKnight.shKnightDurability,180,'AI Knight pays the normal durability cost');
  assert.equal(aiKnight.faceX,1,'AI Knight faces the hunter before thrusting');
});

test('Knight attack hitboxes exceed hunter normal attack range and angle and are documented per skill', () => {
  assert.match(knight, /THRUST_DASH_DISTANCE=290,THRUST_DASH_SPEED=900,THRUST_HIT_RANGE=180/);
  assert.match(knight, /function startThrustDash\(v\)/);
  assert.match(knight, /function advanceThrustDash\(v\)/);
  assert.match(knight, /if\(v\.shKnightThrustDash\)\{advanceThrustDash\(v\);return;\}/);
  assert.match(knight, /gap<=190&&dot>\-\.17/);
  assert.match(knight, /inFront\(v,150,\.34\)/);
  assert.match(knight, /along<=190&&side<160/);
  assert.match(knight, /gap>120\|\|\(dx\/gap\*f\.x\+dy\/gap\*f\.y\)<\.5/);
  assert.match(knight, /near<120/);
  assert.match(index, /突き：高速踏み込み290 units（900 units\/s）＋命中射程180 units（最大到達470）／射角120°/);
  assert.match(index, /左薙ぎ：射程190 units／射角200°/);
  assert.match(index, /右薙ぎ：射程190 units／射角200°/);
  assert.match(index, /柄打ち：射程150 units／射角140°/);
  assert.match(index, /残影の刃：射程190 units／射角約80°/);
  assert.match(index, /霊体の牽制：射程120 units／射角120°/);
  assert.match(index, /ハンター通常攻撃比較：射程最大80 units／射角最大約65\.5°/);
});
