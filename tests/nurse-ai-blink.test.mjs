import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../nurse.js', import.meta.url), 'utf8');

function loadNurse() {
  const window = {
    SoulHuntCharacterRuntime: {
      register() {},
      registerControl() {}
    }
  };
  vm.runInNewContext(source, { window, performance: { now: () => 1000 }, Math });
  return window.SoulHuntNurse;
}

test('Nurse AI blink aim leads a moving survivor instead of aiming at its old position', () => {
  const nurse = loadNurse();
  const aim = nurse.predictAIBlinkAim(
    { x: 0, y: 0 },
    { x: 200, y: 0 },
    { x: 0, y: 180 },
    0.5
  );
  assert.ok(aim.predicted.y > 80);
  assert.ok(aim.y > 0.35);
  assert.ok(aim.x > 0.7);
});

test('Nurse AI blink aim remains stable for a stationary target', () => {
  const nurse = loadNurse();
  const aim = nurse.predictAIBlinkAim(
    { x: 10, y: 20 },
    { x: 210, y: 20 },
    { x: 0, y: 0 },
    0.3
  );
  assert.ok(Math.abs(aim.x - 1) < 1e-9);
  assert.ok(Math.abs(aim.y) < 1e-9);
});

test('Nurse AI blink uses distance-scaled charge and predicted target velocity while charging', () => {
  assert.match(source, /aiBlinkDesiredCharge=clamp\(\(distance-105\)\/195,\.12,1\)/);
  assert.match(source, /updateAIBlinkAim\(n,h,target\)/);
  assert.match(source, /remaining\+dashTime/);
  assert.match(source, /blinkTo\(dx,dy,clamp\(Number\(n\.aiBlinkDesiredCharge\)/);
});

test('Nurse AI target velocity is bounded and does not create unbounded prediction', () => {
  const nurse = loadNurse();
  const aim = nurse.predictAIBlinkAim(
    { x: 0, y: 0 },
    { x: 100, y: 100 },
    { x: 100000, y: -100000 },
    2
  );
  assert.ok(Number.isFinite(aim.x) && Number.isFinite(aim.y));
  assert.ok(Math.abs(aim.predicted.x - 1300) < 1e-9);
  assert.ok(Math.abs(aim.predicted.y + 1100) < 1e-9);
});
