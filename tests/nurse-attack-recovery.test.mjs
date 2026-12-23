import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = source.indexOf("function hunterAttack()");
const resolveStart = source.indexOf("function resolveHunterAttack(");
const resolveEnd = source.indexOf("\nfunction updateHunterAttack", resolveStart);
const attackStart = source.slice(start, resolveStart);
const resolve = source.slice(resolveStart, resolveEnd);

test('Nurse regular attacks begin with normal recovery, not hit recovery', () => {
  assert.match(attackStart, /a\.recovery=a\.nurseBlinkAttack\?3\.2:window\.SOUL_HUNT_BALANCE\.hunter\.recovery/);
  assert.doesNotMatch(attackStart, /hunterVisual==='nurse'\?2\.7/);
});

test('Nurse gets 2.7 seconds only after a confirmed normal hit; Ivy recovery stays Ivy-only', () => {
  assert.match(resolve, /if\(hunterVisual==='nurse'&&HN\.attackState\)HN\.attackState\.recovery=2\.7/);
  assert.match(resolve, /if\(hunterVisual==='ivy'&&HN\.attackState\)HN\.attackState\.recovery=window\.SOUL_HUNT_BALANCE\.hunter\.ivyHitRecovery/);
  assert.doesNotMatch(resolve, /if\(HN\.attackState\)HN\.attackState\.recovery=window\.SOUL_HUNT_BALANCE\.hunter\.ivyHitRecovery/);
});

test('Nurse encyclopedia exposes detailed combat and ability parameters', () => {
  assert.ok(source.includes('通常硬直1.00秒／命中時硬直2.70秒'));
  assert.match(source, /ブリンク：最大チャージ/);
  assert.match(source, /静脈の鎖：対象範囲/);
});

test('Mercenary and Dopagagi both have dedicated parameter entries', () => {
  assert.match(source, /'🛡️ 傭兵':\[/);
  assert.match(source, /'⚡ ドパガキ（ノア・ショート）':\[/);
  assert.match(source, /魂の覗き見：魂化中にハンターの方角/);
});
