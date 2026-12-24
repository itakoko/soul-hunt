import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const moduleSource = readFileSync(new URL('../ai-humanization-v1.js', import.meta.url), 'utf8');
const indexSource = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

function loadPolicy() {
  const window = { M: { w: 1000, h: 1000 }, aiMoveSmart() {} };
  vm.runInNewContext(moduleSource, { window, performance: { now: () => 1000 }, Math });
  return window;
}

test('AI keeps its assigned rescue even when the hunter is camping nearby', () => {
  const policy = loadPolicy();
  assert.equal(policy.__shShouldCommitRescue(true, 300, 0), true);
  assert.equal(policy.__shShouldCommitRescue(true, 519, 0), true);
});

test('AI briefly dodges an active attack wind-up, then can resume the rescue', () => {
  const policy = loadPolicy();
  assert.equal(policy.__shShouldCommitRescue(true, 300, 0.2), false);
  assert.equal(policy.__shShouldCommitRescue(true, 300, 0), true);
});

test('AI does not commit to a rescue target outside its assignment radius', () => {
  const policy = loadPolicy();
  assert.equal(policy.__shShouldCommitRescue(true, 520, 0), false);
  assert.equal(policy.__shShouldCommitRescue(false, 100, 0), false);
});

test('AI stops inside the actual rescue interaction range, avoiding the 120–125px dead zone', () => {
  const policy = loadPolicy();
  assert.equal(policy.__shRescueStopDistance, 108);
  assert.ok(policy.__shRescueStopDistance < 120);
  assert.match(indexSource, /stationaryForRescue=a\.mode==='rescue'&&d\(A,target\)<\(Number\(window\.__shRescueStopDistance\)\|\|108\)/);
  assert.match(indexSource, /const rescueCommit=!!rescueTarget && d\(A,rescueTarget\)<520/);
  assert.match(indexSource, /canStartRescue\?\.\(A,rescueTarget\)/);
});

test('survivor chase escape chooses a reachable point away from the hunter', () => {
  const window = { M: { w: 1000, h: 1000 }, circleBlocked: () => false, aiMoveSmart() {} };
  vm.runInNewContext(moduleSource, { window, performance: { now: () => 1000 }, Math });
  const actor = { id: 'survivor-a', x: 500, y: 500 };
  const hunter = { x: 600, y: 500 };
  const target = window.__shChooseFleeTarget(actor, hunter, 1);
  assert.ok(target);
  assert.ok(target.x >= 28 && target.x <= 972 && target.y >= 28 && target.y <= 972);
  assert.ok(Math.hypot(target.x - hunter.x, target.y - hunter.y) > Math.hypot(actor.x - hunter.x, actor.y - hunter.y));
});

test('survivor chase escape avoids blocked corridors and map-edge corner traps', () => {
  const blocked = (x, y) => x > 440 && x < 485 && y > 400 && y < 600;
  const window = { M: { w: 1000, h: 1000 }, circleBlocked: blocked, aiMoveSmart() {} };
  vm.runInNewContext(moduleSource, { window, performance: { now: () => 1000 }, Math });
  const actor = { id: 'survivor-b', x: 400, y: 500 };
  const hunter = { x: 300, y: 500 };
  const target = window.__shChooseFleeTarget(actor, hunter, 1);
  assert.ok(target);
  assert.equal(blocked(target.x, target.y), false);
  assert.ok(Math.min(target.x, target.y, 1000 - target.x, 1000 - target.y) >= 28);
});


test('AI rescue waits out a camping hunter attack and stages outside the strike area', () => {
  assert.match(indexSource, /isRescueWindowSafe\(v,target\)[\s\S]*?phase==='windup'[\s\S]*?attackRecovery\)>=1\.2/);
  assert.match(indexSource, /getRescueApproachTarget\(v,target\)/);
  assert.match(indexSource, /target=window\.soulHuntTeamState\?\.getRescueApproachTarget\?\./);
});

test('AI and player rescue share a 0.9-second base while character and persona modifiers still apply', () => {
  assert.match(indexSource, /rescuer\.rescueDuration=0\.9\*\(\(\(rescuer===S&&playerRole==='survivor'&&survivorVisual==='dopagagi'\)\|\|rescuer\.role==='dopagagi'\)\?1\.2:1\)/);
  assert.match(indexSource, /rescueProgress>=Math\.max\(\.55,Number\(rescuer\.rescueDuration\)\|\|\.9\)\/\(\(window\.__shPersonaEffects\?\.rescue\|\|1\)\*\(window\.__shMiddleRescue\|\|1\)\)/);
  assert.doesNotMatch(indexSource, /rescuer\.rescueDuration=\(\(rescuer!==S/);
});

test('both normal AI rescue and the background rescue loop obey the safe-start policy', () => {
  assert.match(indexSource, /canStartRescue\?\.\(A,rescueTarget\)/);
  assert.match(indexSource, /canStartRescue\?\.\(v,\{occupant:ch\.occupant\}\)/);
});
