import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../judge.js', import.meta.url), 'utf8');
function loadJudge({ role = 'hunter', survivors = [], presence = 0 } = {}) {
  const calls = { damage: [], attacks: 0, messages: [], returns: 0 };
  const hunter = { x: 0, y: 0, dirX: 1, dirY: 0, attackState: { phase: 'idle' }, attackRecovery: 0 };
  const api = {
    state: () => 'play', playerRole: () => role, hunterId: () => 'judge', hunter: () => hunter,
    survivors: () => survivors, presence: () => presence, canvas: () => null, camera: () => null,
    wallBlocked: () => false, damage: (v, amount) => calls.damage.push({ id: v.id, amount }),
    attack: () => { calls.attacks++; }, say: message => calls.messages.push(message),
    returnSoul: v => { v.soul = false; calls.returns++; }
  };
  const document = { readyState: 'loading', addEventListener() {}, getElementById() { return null; }, createElement() { return {}; } };
  const window = { document, __SH_JUDGE_BRIDGE__: api, setInterval() { return 1; } };
  vm.runInNewContext(source, { window, Date, Math, Object, Number, String, Array });
  return { judge: window.__SH_JUDGE__, hunter, calls, api };
}

test('Judge publishes the agreed 1,500-unit beam and core timing values', () => {
  const { judge } = loadJudge();
  assert.equal(judge.config.beamRange, 1500);
  assert.equal(judge.config.charge, 4);
  assert.equal(judge.config.beamDuration, 5.5);
  assert.equal(judge.config.beamHitInterval, 2.5);
  assert.equal(judge.config.beamRotation, .3);
  assert.equal(judge.config.beamHitGaugeCost, 10);
  assert.equal(judge.config.beamSpeedBoost, 1.15);
  assert.equal(judge.config.beamSpeedBoostDuration, 1.2);
  assert.equal(judge.config.normalDamage, 1.5);
  assert.equal(judge.config.normalRecovery, 2.1);
});

test('Judge charges for four seconds, fires, and hits a target inside the 1,500-unit lane', () => {
  const target = { id: 's1', x: 900, y: 0, hp: 2, alive: true };
  const { judge, calls, hunter } = loadJudge({ survivors: [target] });
  assert.equal(judge.startBeam(), true);
  for (let i = 0; i < 16; i++) judge.update(.25);
  assert.equal(judge.state().mode, 'beam');
  judge.update(.25);
  assert.deepEqual(calls.damage.map(x => x.amount), [1]);
  assert.equal(calls.damage[0].id, 's1');
  assert.equal(hunter.judge.gauge < 100, true);
});

test('Judge beam forces a detached survivor soul to return and reveals its body', () => {
  const target = { id: 'soul', x: 900, y: 0, sx: 700, sy: 0, soul: true, hp: 2, alive: true };
  const { judge, calls } = loadJudge({ survivors: [target] });
  judge.startBeam();
  for (let i = 0; i < 16; i++) judge.update(.25);
  judge.update(.25);
  assert.equal(calls.returns, 1);
  assert.equal(target.soul, false);
  assert.ok(Number(target._shJudgeBodyRevealUntil) > Date.now());
  assert.equal(calls.damage.length, 0);
});

test('Judge stake placement is clamped to 300 units and requires Presence 1', () => {
  const low = loadJudge({ presence: 0 });
  assert.equal(low.judge.placeStakeAt(900, 0), false);
  const ready = loadJudge({ presence: 1 });
  assert.equal(ready.judge.placeStakeAt(900, 0), true);
  assert.equal(Math.round(Math.hypot(ready.hunter.judge.stake.x, ready.hunter.judge.stake.y)), 300);
});

test('Judge survivor-side AI can invoke the normal attack bridge at close range', () => {
  const target = { id: 'near', x: 60, y: 0, hp: 2, alive: true };
  const { judge, calls } = loadJudge({ role: 'survivor', survivors: [target] });
  judge.aiTick();
  assert.equal(calls.attacks, 1);
});

test('Judge resonance is checked before rescue/vault terror-strike damage', () => {
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(index, /if\(hunterVisual==='judge'\)\{const judgeState=HN\.judge\|\|\{\},resonanceUntil=Number\(judgeState\.resonance\?\.\[String\(target\.id\)\]\)\|\|0;if\(resonanceUntil>Date\.now\(\)\)\{say\('共鳴中の対象には通常攻撃が効きません'\);return false;\}\}/);
});

test('Judge gauge naturally recovers during the post-beam cooldown', () => {
  const { judge } = loadJudge();
  judge.startBeam();
  for (let i = 0; i < 16; i++) judge.update(.25);
  for (let i = 0; i < 22; i++) judge.update(.25);
  assert.equal(judge.state().mode, 'idle');
  assert.ok(judge.state().beamCd > 0);
  const before = judge.state().gauge;
  for (let i = 0; i < 4; i++) judge.update(.25);
  assert.ok(judge.state().gauge > before);
});

test('Judge rescue afterglow widens only the low-damage beam hitbox', () => {
  const target = { id: 'afterglow', x: 500, y: 18, hp: 2, alive: true };
  const { judge, calls } = loadJudge({ survivors: [target] });
  judge.state().gauge = 40;
  judge.startBeam();
  for (let i = 0; i < 16; i++) judge.update(.25);
  target._shJudgeAfterglowUntil = Date.now() + 2000;
  judge.update(.25);
  assert.deepEqual(calls.damage.map(x => x.amount), [.5]);
});

test('Judge AI hunter uses its beam against a resonant survivor in the 1,500-unit lane', () => {
  const target = { id: 'resonant-ai', x: 420, y: 0, hp: 2, alive: true };
  const { judge } = loadJudge({ role: 'survivor', survivors: [target] });
  judge.state().resonance[target.id] = Date.now() + 30000;
  judge.aiTick();
  assert.equal(judge.state().mode, 'charge');
});

test('Judge AI hunter uses the scale, stake, and overload when their Presence gates are met', () => {
  const target = { id: 'resonant-ai-skills', x: 220, y: 0, hp: 2, alive: true };
  const { judge, hunter } = loadJudge({ role: 'survivor', survivors: [target], presence: 2 });
  judge.state().resonance[target.id] = Date.now() + 30000;
  judge.aiTick();
  assert.ok(judge.state().scaleCd > 0);
  assert.ok(judge.state().stake);
  assert.ok(judge.state().overloadUntil > Date.now());
  assert.equal(hunter.dirX, 1);
});

test('Judge Presence 1 and 2 skill buttons appear only after their unlock tier', () => {
  const render = source.slice(source.indexOf('function render(){'), source.indexOf('function placeFromPointer'));
  assert.match(render, /const presence=Number\(bridge\(\)\.presence\(\)\)\|\|0/);
  assert.match(render, /presence>=1\?btn\('stake','裁定の杭'\)/);
  assert.match(render, /presence>=2\?btn\('overload','断罪過負荷'\)/);
  assert.doesNotMatch(render, /btn\('sh-judge-stake',[^;]*bridge\(\)\.presence\(\)<1/);
  assert.doesNotMatch(render, /btn\('sh-judge-over',[^;]*bridge\(\)\.presence\(\)<2/);
});

test('Judge beam hit grants 2.5s immunity, 1.2s speed boost, and costs 10 gauge', () => {
  const target = { id: 'beam-buff', x: 500, y: 0, hp: 2, alive: true };
  const { judge, calls } = loadJudge({ survivors: [target] });
  judge.startBeam();
  for (let i = 0; i < 16; i++) judge.update(.25);
  judge.update(.25);
  assert.equal(calls.damage.length, 1);
  assert.ok(target._shJudgeBeamImmuneUntil >= Date.now() + 2400);
  assert.ok(target._shJudgeBeamSpeedUntil >= Date.now() + 1100);
  assert.ok(judge.state().gauge <= 86);
  for (let i = 0; i < 8; i++) judge.update(.25);
  assert.equal(calls.damage.length, 1, 'target cannot be hit again during 2.5 seconds');
});

test('Judge AI starts beam without requiring resonance and uses Presence skills', () => {
  const target = { id: 'ai-unmarked', x: 420, y: 0, hp: 2, alive: true };
  const { judge, hunter } = loadJudge({ role: 'survivor', survivors: [target], presence: 2 });
  judge.aiTick();
  assert.equal(judge.state().mode, 'charge');
  assert.ok(judge.state().stake);
  assert.ok(judge.state().overloadUntil > Date.now());
  assert.equal(hunter.dirX, 1);
});

test('Judge AI does not swing outside normal attack range', () => {
  const target = { id: 'out-of-range', x: 95, y: 0, hp: 2, alive: true };
  const { judge, calls } = loadJudge({ role: 'survivor', survivors: [target] });
  judge.aiTick();
  assert.equal(calls.attacks, 0);
});

test('Judge AI swings when a survivor is inside normal attack range', () => {
  const target = { id: 'in-range', x: 70, y: 0, hp: 2, alive: true };
  const { judge, calls } = loadJudge({ role: 'survivor', survivors: [target] });
  judge.aiTick();
  assert.equal(calls.attacks, 1);
});

test('Judge AI does not swing at a detached soul position', () => {
  const target = { id: 'soul-outside-body', x: 300, y: 0, sx: 40, sy: 0, soul: true, hp: 2, alive: true };
  const { judge, calls } = loadJudge({ role: 'survivor', survivors: [target] });
  judge.aiTick();
  assert.equal(calls.attacks, 0);
});

test('Judge skill controls keep stable touch targets while refreshing cooldown labels', () => {
  const render = source.slice(source.indexOf('function render(){'), source.indexOf('function placeFromPointer'));
  assert.match(render, /host\.addEventListener\('click'/);
  assert.match(render, /host\.dataset\.judgeStructure!==structure/);
  assert.match(render, /updateButton\('beam'/);
  assert.doesNotMatch(render, /document\.getElementById\('sh-judge-beam'\)\?\.addEventListener/);
});

test('Judge is included in the independent reliable hunter launch allowlist', () => {
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(index, /if\(!\['flab','ivy','marie','idora','nurse','judge'\]\.includes\(id\)\)return;/);
});

// Keep Judge HUD assertions aligned with the stable touch-control renderer.

test('Judge player rotation matches the test server: 80% while charging and 10% while firing', () => {
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const match = index.match(/function updateHunterFacingFromInput\(dx,dy,dt\)\{[^}]+\}/);
  assert.ok(match, 'Judge-specific turn-rate limiter should exist');
  const context = {
    HN: { dirX: 1, dirY: 0, judge: { mode: 'beam' } },
    Math,
    Number,
    clamp: (value, min, max) => Math.max(min, Math.min(max, value))
  };
  vm.runInNewContext(match[0] + ';updateHunterFacingFromInput(0,1,1);', context);
  const beamTurn = Math.atan2(context.HN.dirY, context.HN.dirX);
  assert.ok(Math.abs(beamTurn - 0.3) < 1e-9, 'beam should turn at 0.3 rad/s (10% of the 3.0 rad/s normal rate)');
  context.HN.dirX = 1; context.HN.dirY = 0; context.HN.judge.mode = 'charge';
  vm.runInNewContext(match[0] + ';updateHunterFacingFromInput(-1,0,1);', context);
  const chargeTurn = Math.atan2(context.HN.dirY, context.HN.dirX);
  assert.ok(Math.abs(Math.abs(chargeTurn) - 2.4) < 1e-9, 'charge should turn at 2.4 rad/s (80% of normal)');
  assert.match(index, /hunterVisual==='judge'\)updateHunterFacingFromInput\(input\.x,input\.y,dt\)/);
});

test('Judge encyclopedia reports the implemented beam turn rate and hit interval', () => {
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(index, /旋回性能10%（通常比90%低下）となる。同じ対象には2\.5秒ごとにダメージを与える。/);
  assert.doesNotMatch(index, /旋回性能65%となる。同じ対象には1\.2秒ごとにダメージを与える。/);
});


test('Judge miss recovery continues ticking while the hunter breaks a pallet', () => {
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(index, /if\(hunterVisual==='judge'\)a\.recovery=2\.1/);
  assert.match(index, /HN\.attackState&&HN\.attackState\.phase!==['"]recovery['"]\)\{HN\.attackState\.phase=['"]idle['"]/);
  assert.match(index, /if\(HN\.attackState\?\.phase===['"]recovery['"]\)updateHunterAttack\(Math\.max\(0,Number\(dt\)\|\|0\)\)/);
});


test('Trial match start synchronizes the explicitly selected hunter into the survivor-side AI runtime', () => {
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(index, /function startMatch\(h\)\{[^]*?hunterVisual=h;if\(playerRole==='survivor'\)\{window\.__shAIHunterCharacter=h;HN\.type=h;HN\.aiCharacterId=h;window\.__shAIHunterRuntimeCharacter=h;\}/);
  assert.match(index, /playerRole==='survivor'\?\(hunterVisual\|\|HN\.aiCharacterId\|\|HN\.type\|\|window\.__shAIHunterCharacter\)/);
});
