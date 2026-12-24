import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../ai-humanization-v1.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

function createAI(blockedFn, time = 1000) {
  const calls = [];
  const window = {
    M: { w: 240, h: 220 },
    circleBlocked: blockedFn,
    aiMoveSmart(actor, target, speed, dt, state) {
      calls.push({ target: { x: target.x, y: target.y }, actor: { x: actor.x, y: actor.y } });
    }
  };
  vm.runInNewContext(source, { window, performance: { now: () => time }, Math });
  return { window, calls };
}

test('detour failure falls back to the original collision-aware navigator', () => {
  const { window, calls } = createAI(() => true);
  const actor = { x: 100, y: 100 };
  window.aiMoveSmart(actor, { x: 180, y: 100 }, 100, .016, {});
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].target, { x: 180, y: 100 });
});

test('a throttled shared scan does not idle an actor without a waypoint', () => {
  const { window, calls } = createAI(() => true);
  window.aiMoveSmart({ x: 100, y: 100 }, { x: 180, y: 100 }, 100, .016, {});
  window.aiMoveSmart({ x: 110, y: 110 }, { x: 180, y: 110 }, 100, .016, {});
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1].target, { x: 180, y: 110 });
});

test('the production page loads the fallback wrapper after exposing map dimensions', () => {
  assert.match(index, /window\.M\s*=\s*M/);
  assert.match(index, /<script src=["']\.\/ai-humanization-v1\.js\?v=/);
});

test('navigation wrapper does not teleport actors or replace collision handling', () => {
  assert.doesNotMatch(source, /actor\.x\s*=\s*[^=]/);
  assert.doesNotMatch(source, /actor\.y\s*=\s*[^=]/);
  assert.match(source, /baseMove\.call\(this,actor,goal,speed,dt,state\)/);
});
