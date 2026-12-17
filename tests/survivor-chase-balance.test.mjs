import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('survivor and hunter movement are gently rebalanced through shared constants', () => {
  assert.match(source, /survivor:\{baseMove:116,/);
  assert.match(source, /hunter:\{baseMove:160,boostMove:184,/);
  assert.match(source, /let base=\(S\.eq==='走者'&&S\.cd>0\?165:window\.SOUL_HUNT_BALANCE\.survivor\.baseMove\)/);
  assert.match(source, /let speed=window\.SOUL_HUNT_BALANCE\.survivor\.baseMove/);
  assert.match(source, /const hunterBalance=window\.SOUL_HUNT_BALANCE\.hunter;const speed=HN\.fourActive\?hunterBalance\.boostMove/);
});

test('two new window loops and three additional pallets are present in the map', () => {
  assert.match(source, /追加チェイスポジションA/);
  assert.match(source, /追加チェイスポジションB/);
  assert.match(source, /\{x:990,y:680,w:90,h:44\}/);
  assert.match(source, /\{x:570,y:1120,w:90,h:44\}/);
  assert.match(source, /\{x:1040,y:900,w:140,h:24\}/);
  assert.match(source, /\{x:520,y:1450,w:140,h:24\}/);
  assert.match(source, /\{x:2240,y:1180,w:24,h:140\}/);
});

test('the same window or dropped pallet cannot be vaulted repeatedly by one actor', () => {
  assert.match(source, /const SH_VAULT_REPEAT_MS=6500/);
  assert.match(source, /shVaultReady\(v,'windows',w\)/);
  assert.match(source, /window\.__shCanUseVault\?\.\(actor,'boards',b\)/);
  assert.match(source, /shVaultMark\(v,'windows',info\.window\)/);
  assert.match(source, /window\.__shMarkVault\)window\.__shMarkVault\(actor,'boards',b\)/);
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
  assert.match(source, /6\.5秒の再使用制限/);
});
