const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const window = {};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname, '..', 'idora.js'), 'utf8'), { window });
const Idora = window.SoulHuntIdora;

test('module exposes stable character configuration', () => {
  assert.equal(Idora.CONFIG.clueCost, 4508);
  assert.equal(Idora.CONFIG.attackRange, 60);
  assert.equal(Idora.CONFIG.attackHitStun, 2.2);
  assert.equal(Idora.CONFIG.attackCooldown, 1);
  assert.equal(Idora.CONFIG.allyRemovalSeconds, 7);
});

test('start creates an indestructible companion sharing Idora gauge', () => {
  const state = Idora.createState();
  Idora.start(state, 300, 400);
  assert.equal(state.body.gauge, 50);
  assert.equal(state.companion.gauge, 50);
  assert.equal(state.controlledId, state.body.id);
  assert.equal(state.body.controlled, true);
  assert.equal(state.companion.controlled, false);
  assert.equal(Idora.attack(state, state.body.id, { id: 's1', x: 1, y: 1 }), false);
  assert.equal(Idora.removeFollower(state, state.companion.id), false);
});

test('parasites have independent starting gauges and respect the four-follower cap', () => {
  const state = Idora.createState();
  Idora.start(state, 100, 100);
  const survivors = [1, 2, 3, 4, 5].map(id => ({ id: 's' + id, x: 100 + id * 10, y: 100 }));
  let initialFollowerGauge = null;
  survivors.slice(0, 4).forEach((v, i) => { if (i) Idora.tick(state, 45); const follower = Idora.createParasite(state, v); assert.ok(follower); if (i === 0) initialFollowerGauge = follower.gauge; });
  assert.equal(state.followers.length, 4);
  assert.equal(initialFollowerGauge, 25);
  assert.equal(Idora.createParasite(state, survivors[4]), null);
});

test('removal durations reflect elimination and current parasitism counts', () => {
  const state = Idora.createState();
  Idora.start(state, 0, 0);
  assert.equal(Idora.removalSeconds(state, true), 35);
  assert.equal(Idora.removalSeconds(state, false), 7);
  ['s1', 's2'].forEach((id, i) => { if (i) Idora.tick(state, 45); assert.ok(Idora.createParasite(state, { id, x: i * 10, y: 0 })); });
  assert.equal(Idora.removalSeconds(state, true), 25);
  state.eliminatedCount = 2;
  assert.equal(Idora.removalSeconds(state, true), 10);
  Idora.removeFollower(state, state.followers[0].id);
  assert.equal(state.parasitizedCount, 1);
});

test('follower attack does not remove itself; damage to its host removes it and preserves gauge', () => {
  const state = Idora.createState();
  Idora.start(state, 0, 0);
  const host = { id: 's1', x: 20, y: 0 };
  const follower = Idora.createParasite(state, host);
  assert.equal(Idora.attack(state, follower.id, host), true);
  assert.equal(state.followers.length, 1);
  assert.equal(Idora.onHostDamaged(state, host.id), true);
  assert.equal(state.followers.length, 0);
  assert.equal(state.retainedHostGauges.s1, 50);
  Idora.tick(state, 45);
  const again = Idora.createParasite(state, host);
  assert.equal(again.gauge, 50);
});

test('creation gauge transfer is exact and never overflows target capacity', () => {
  const state = Idora.createState();
  Idora.start(state, 0, 0);
  const f1 = Idora.createParasite(state, { id: 's1', x: 10, y: 0 });
  Idora.tick(state, 45);
  const f2 = Idora.createParasite(state, { id: 's2', x: 20, y: 0 });
  f2.gauge = 80;
  const sourceBefore = state.body.gauge;
  assert.equal(Idora.transferGauge(state, state.body.id, f2.id), false);
  assert.equal(state.body.gauge, sourceBefore);
  f2.gauge = 75;
  assert.equal(Idora.transferGauge(state, state.body.id, f2.id), true);
  assert.equal(state.body.gauge, sourceBefore - 25);
  assert.equal(state.companion.gauge, sourceBefore - 25);
  assert.equal(f2.gauge, 100);
});

test('support skill adds twenty seconds to every other follower cooldown', () => {
  const state = Idora.createState();
  Idora.start(state, 0, 0);
  const f1 = Idora.createParasite(state, { id: 's1', x: 10, y: 0 });
  Idora.tick(state, 45);
  const f2 = Idora.createParasite(state, { id: 's2', x: 20, y: 0 });
  assert.equal(Idora.useSupportSkill(state, f1.id, 'test', 8), true);
  assert.equal(f1.supportCooldown, 8);
  assert.equal(f2.supportCooldown, 20);
  assert.equal(Idora.useSupportSkill(state, f2.id, 'test', 8), false);
});

test('control cannot switch while a follower skill is resolving', () => {
  const state = Idora.createState();
  Idora.start(state, 0, 0);
  const follower = Idora.createParasite(state, { id: 's1', x: 20, y: 0 });
  const wall = Idora.createWall(state, state.body.id, 0, 0, 0);
  assert.ok(wall);
  assert.equal(Idora.switchControl(state, follower.id), false);
  Idora.tick(state, 0.36);
  assert.equal(Idora.switchControl(state, follower.id), true);
  Idora.tick(state, 2.01);
  assert.equal(Idora.useSupportSkill(state, follower.id, 'test', 8), true);
  assert.equal(Idora.switchControl(state, state.body.id), false);
  Idora.tick(state, 2.01);
  assert.equal(Idora.switchControl(state, state.body.id), true);
});

test('walls consume the correct gauge and block both factions until expiry', () => {
  const state = Idora.createState();
  Idora.start(state, 200, 200);
  const wall = Idora.createWall(state, state.body.id, 200, 200, 0);
  assert.ok(wall);
  assert.equal(state.body.gauge, 25);
  assert.equal(state.companion.gauge, 25);
  assert.equal(Idora.wallBlocksPoint(state, 200, 200, 'survivor'), true);
  assert.equal(Idora.wallBlocksPoint(state, 200, 200, 'hunter'), true);
  assert.equal(Idora.wallBlocksPoint(state, 400, 400, 'hunter'), false);
  Idora.tick(state, 16);
  assert.equal(Idora.wallBlocksPoint(state, 200, 200, 'hunter'), false);
});

test('presence upgrades follower walls and Idora walls independently', () => {
  const state = Idora.createState();
  Idora.start(state, 0, 0);
  const follower = Idora.createParasite(state, { id: 's1', x: 20, y: 0 });
  Idora.setPresence(state, 1);
  const wall = Idora.createWall(state, follower.id, 20, 0, Math.PI / 2);
  assert.equal(wall.expiresAt - state.elapsed, 12);
  assert.equal(follower.gauge, 0);
  Idora.setPresence(state, 2);
  const ownWall = Idora.createWall(state, state.body.id, 0, 0, 0);
  assert.equal(ownWall.expiresAt - state.elapsed, 22);
});

test('follower hit makes all created walls disappear after one second', () => {
  const state = Idora.createState();
  Idora.start(state, 0, 0);
  const follower = Idora.createParasite(state, { id: 's1', x: 20, y: 0 });
  const wall = Idora.createWall(state, state.body.id, 0, 0, 0);
  assert.ok(wall);
  assert.equal(Idora.attack(state, follower.id, { id: 's2', x: 40, y: 0 }), true);
  assert.equal(wall.expiresAt, state.elapsed + 1);
  Idora.tick(state, 1.1);
  assert.equal(state.walls.length, 0);
});

test('rejected damage does not consume follower gauge or start hit stun or attack cooldown', () => {
  const state = Idora.createState();
  Idora.start(state, 0, 0);
  const follower = Idora.companion || state.companion;
  const before = follower.gauge;
  assert.equal(Idora.attack(state, follower.id, { id: 's1', x: 10, y: 0 }, () => false), false);
  assert.equal(follower.gauge, before);
  assert.equal(follower.attackCooldown, 0);
  assert.equal(follower.hitStun, 0);
  assert.equal(state.body.gauge, before);
});


test('follower attacks can use the shared hunter range when it exceeds the legacy 60-unit limit', () => {
  const state = Idora.createState();
  Idora.start(state, 100, 120);
  const follower = state.companion;
  const target = { id: 'shared-range-target', x: follower.x + 75, y: follower.y, hp: 2 };
  assert.equal(Idora.attack(state, follower.id, target, () => true, target.id), false);
  assert.equal(Idora.attack(state, follower.id, target, () => true, target.id, 110), true);
});

test('each Idora actor separates and returns its soul without changing another actor', () => {
  const state = Idora.createState();
  Idora.start(state, 100, 120);
  const host = { id: 'soul-host', x: 300, y: 320 };
  const follower = Idora.createParasite(state, host);
  assert.ok(follower);
  assert.equal(Idora.toggleSoul(state, state.body.id), true);
  state.body.soulX = 180;
  state.body.soulY = 190;
  assert.equal(Idora.toggleSoul(state, state.body.id), true);
  assert.equal(state.body.x, 100);
  assert.equal(state.body.y, 120);
  assert.equal(state.body.soulActive, false);
  assert.equal(follower.x, 300);
  assert.equal(follower.y, 320);
  assert.equal(Idora.toggleSoul(state, follower.id), true);
  follower.soulX = 410;
  follower.soulY = 420;
  assert.equal(Idora.toggleSoul(state, follower.id), true);
  assert.equal(follower.x, 300);
  assert.equal(follower.y, 320);
  assert.equal(state.body.x, 100);
  assert.equal(state.body.y, 120);
});

test('Preach control has a global two-second cooldown and preserves follower movement state', () => {
  const state = Idora.createState();
  Idora.start(state, 0, 0);
  const follower = Idora.createParasite(state, { id: 's1', x: 80, y: 90 });
  assert.ok(follower);
  assert.equal(follower.movementState, 'idle');
  assert.equal(Idora.switchControl(state, follower.id), true);
  assert.equal(state.controlSwitchCooldown, 2);
  assert.equal(follower.movementState, 'controlled');
  assert.equal(Idora.switchControl(state, state.body.id), false);
  Idora.tick(state, 2);
  assert.equal(state.controlSwitchCooldown, 0);
  assert.equal(Idora.switchControl(state, state.body.id), true);
  assert.equal(follower.controlled, false);
  assert.equal(state.body.controlled, true);
});

test('control range and grace period are represented independently from character skills', () => {
  assert.equal(Idora.CONFIG.controlRangeBaseMeters, 43);
  assert.equal(Idora.CONFIG.controlRangePresence2Meters, 60);
  assert.equal(Idora.CONFIG.controlRangeGraceSeconds, 3);
  assert.equal(Idora.CONFIG.controlSwitchCooldown, 2);
});

test('original follower starts at a distinct position and is not stacked on Idora', () => {
  const state = Idora.createState();
  Idora.start(state, 300, 400);
  assert.notEqual(state.companion.x, state.body.x);
  assert.notEqual(state.companion.y, state.body.y);
  assert.ok(Math.hypot(state.companion.x - state.body.x, state.companion.y - state.body.y) > 20);
});
