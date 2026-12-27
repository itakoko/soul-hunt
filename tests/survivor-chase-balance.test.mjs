import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const survivorSource = readFileSync(new URL('../survivor-characters-v1.js', import.meta.url), 'utf8');
const farmerMigration = readFileSync(new URL('../supabase/migrations/20261218000000_soul_hunt_farmer_survivor.sql', import.meta.url), 'utf8');

test('survivor and hunter movement are gently rebalanced through shared constants', () => {
  assert.match(source, /survivor:\{baseMove:116,/);
  assert.match(source, /hunter:\{baseMove:145,boostMove:184,/);
  assert.match(source, /let base=\(S\.eq==='走者'&&S\.cd>0\?165:window\.SOUL_HUNT_BALANCE\.survivor\.baseMove\)/);
  assert.match(source, /let speed=window\.SOUL_HUNT_BALANCE\.survivor\.baseMove/);
  assert.match(source, /const hunterBalance=window\.SOUL_HUNT_BALANCE\.hunter;const speed=HN\.fourActive\?hunterBalance\.boostMove/);
});

test('weak repeated small-loop positions are removed while additional pallets remain', () => {
  assert.doesNotMatch(source, /追加チェイスポジションA|追加チェイスポジションB/);
  assert.doesNotMatch(source, /\{x:990,y:680,w:90,h:44\}|\{x:570,y:1120,w:90,h:44\}/);
  assert.match(source, /\{x:1040,y:900,w:140,h:24\}/);
  assert.match(source, /\{x:520,y:1450,w:140,h:24\}/);
  assert.match(source, /\{x:2240,y:1180,w:24,h:140\}/);
});

test('AI survivors and player survivors can reuse windows and dropped pallets without a cooldown', () => {
  assert.doesNotMatch(source, /aiObstacleUseAllowed|_shRecentVaults|now-q\\.at<28000/);
  assert.match(source, /function windowVaultInfo\(v\)/);
  assert.match(source, /function nearestDownPallet\(actor\)/);
});

test('AI healing excludes teammates currently in an active chase', () => {
  assert.match(source, /const isBeingChased=t=>!!t&&\(Number\(t\._hitFleeTimer\)>0\|\|\(d\(t,HN\)<300&&\(HN\.attack>0\|\|HN\.attackRecovery>0\|\|t\.ai\?\.mode==='flee'\)\)\)/);
  assert.match(source, /!isBeingChased\(t\)/);
});

test('AI hunter begins breaking a nearby dropped pallet', () => {
  assert.match(source, /AI hunter prioritizes a nearby dropped pallet over circling it/);
  assert.match(source, /b\.breaking=true;b\.breakElapsed=0;HN\.palletBreaking=b/);
});

test('vaulting survivors receive a slightly more forgiving attack hitbox', () => {
  assert.match(source, /const range=hunterNormalAttackRange\(\)\+\(vaulting\?26:0\)/);
  assert.match(source, /const angle=hunterAttackHalfAngle\(\)\+\(vaulting\?Math\.PI\/18:0\)/);
  assert.match(source, /hunterNormalAttackRange\(\)\+24\+\(vaulting\?24:0\)/);
  assert.match(source, /const forgivingAngle=hunterAttackHalfAngle\(\)\+Math\.PI\/18\+\(vaulting\?Math\.PI\/12:0\)/);
});

test('hunter attacks recheck a target at impact and can terror-hit either vault type', () => {
  assert.match(source, /攻撃開始時に対象がいなくても、振り終わりまでに窓・板を乗り越えた相手を再判定/);
  assert.match(source, /if\(!a\.targetId\)\{/);
  assert.match(source, /target\.vaulting=null;target\.palletVaulting=null;/);
  assert.match(source, /wasVaulting\|\|wasPalletVaulting/);
  assert.match(source, /窓・板の乗り越え中に攻撃が命中/);
});

test('the update log describes the survivor chase rebalance', () => {
  assert.match(source, /サバイバー側チェイス調整/);
  assert.match(source, /同じ場所の再使用制限は設けない/);
});


test('Farmer Silas Hale is registered with isolated state and staged thorn-seed mechanics', () => {
  assert.match(survivorSource, /farmer:\{name:'農家（サイラス・ヘイル）'/);
  assert.match(survivorSource, /ALL_IDS=\[[^\]]*'farmer'/);
  assert.match(survivorSource, /FARMER_VINE_RADIUS=105,FARMER_SENSOR_RADIUS=360/);
  assert.match(survivorSource, /function farmerVineStage\(q,now\).*elapsed>=20\?2:elapsed>=8\?1:0/);
  assert.match(survivorSource, /v\.shFarmerCharges=3/);
  assert.match(survivorSource, /v\.shFarmerCooldown=10/);
  assert.match(survivorSource, /v\.shFarmerRecharge=30/);
  assert.match(survivorSource, /function installFarmerFieldDrawing\(\)/);
  assert.match(survivorSource, /x\.translate\(W\/2,H\/2\);x\.scale\(cs\.zoom,cs\.zoom\)/);
  assert.match(survivorSource, /HN\.shFarmerSlowUntil=performance\.now\(\)\+1200/);
  assert.match(survivorSource, /window\.__shFarmerNoiseUntil=performance\.now\(\)\+1500/);
  assert.match(survivorSource, /multiplier\*=\.90/);
  assert.match(source, /const survivorIds=\[[^\]]*'farmer'(?:,'dopagagi')?(?:,'knight')?(?:,'prisoner')?\]/);
  assert.match(farmerMigration, /'offense','farmer'/);
  assert.match(farmerMigration, /sync_soul_hunt_ai_farmer_purchase/);
  assert.match(farmerMigration, /buy_soul_hunt_survivor_character/);
});

test('survivor win-rate rebalance uses 53-second ciphers and requested hunter speeds', () => {
  assert.ok(source.includes('survivor:{baseMove:116,decodeBaseSeconds:53,'));
  assert.ok(source.includes('hunter:{baseMove:145,boostMove:184,'));
  const idora = readFileSync(new URL('../idora.js', import.meta.url), 'utf8');
  assert.ok(idora.includes('bodySpeed: 230,'));
  assert.ok(idora.includes('followerSpeed: 140,'));
});

test('chair-front normal attacks add one second recovery but Nurse blink attacks are excluded', () => {
  assert.ok(source.includes('const chairFront=window.soulHuntTeamState?.getChairInAttack?.('));
  assert.ok(source.includes('if(chairFront&&!a.nurseBlinkAttack){a.recovery+=1;'));
});
