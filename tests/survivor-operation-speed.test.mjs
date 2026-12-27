import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = html.match(/<script id="soul-hunt-survivor-operation-speed-v1">([\s\S]*?)<\/script>/)?.[1] || '';

test('character operation speed table matches each documented survivor buff and debuff', () => {
  assert.ok(script, 'operation speed controller exists');
  assert.match(script, /traveler:Object\.freeze\(\{board:1\.20,window:1\.20\}\)/);
  assert.match(script, /farmer:Object\.freeze\(\{board:1\.10,window:0\.90\}\)/);
  assert.match(script, /dopagagi:Object\.freeze\(\{board:0\.85,window:0\.85\}\)/);
  assert.match(script, /prisoner:Object\.freeze\(\{board:0\.75,window:0\.75\}\)/);
  assert.match(script, /return entry&&Number\.isFinite\(entry\[kind\]\)\?entry\[kind\]:1/);
});

test('player and AI window vaults use the same character-specific duration', () => {
  assert.match(script, /window\.beginWindowVault=wrapped/);
  assert.match(script, /\.82\*\(1-defenseBonus\)\/speed\(actor,'window'\)/);
  assert.match(html, /duration:window\.__shSurvivorOperationDuration\?window\.__shSurvivorOperationDuration\(actor,'window',\.82\):\.82/);
});

test('pallet vault and pallet drop both apply the actor character speed', () => {
  assert.match(script, /window\.beginSoulHuntPalletVault=wrapped/);
  assert.match(script, /\.72\*\(1-\.035\*rank\)\/speed\(actor,'board'\)/);
  assert.match(script, /window\.dropSoulHuntPallet=wrapped/);
  assert.match(script, /board\._shFallSpeed=operationSpeed/);
  assert.match(script, /actor\.palletDropLock=\.42\/operationSpeed/);
});

import { runInNewContext } from 'node:vm';

test('runtime applies the expected modifiers to player and AI actors and leaves others neutral', () => {
  const context = {
    window: {
      beginWindowVault(actor) { actor.vaulting = { duration: 0.82 }; return true; },
      beginSoulHuntPalletVault(actor) { actor.palletVaulting = { duration: 0.72 }; return true; },
      dropSoulHuntPallet(board, actor) { board._shFallSpeed = 1; actor.palletDropLock = 0.42; return true; }
    },
    S: {},
    playerRole: 'survivor',
    survivorVisual: 'traveler'
  };
  runInNewContext(script, context);
  const speed = context.window.__shSurvivorOperationSpeed;
  const player = context.S;
  assert.equal(speed(player, 'board'), 1.2);
  assert.equal(speed(player, 'window'), 1.2);
  const expected = {
    traveler: [1.2, 1.2],
    farmer: [1.1, 0.9],
    dopagagi: [0.85, 0.85],
    prisoner: [0.75, 0.75],
    itako: [1, 1],
    gambler: [1, 1],
    doctor: [1, 1],
    mercenary: [1, 1],
    helper: [1, 1],
    magician: [1, 1],
    collector: [1, 1],
    offense: [1, 1],
    knight: [1, 1]
  };
  for (const [id, values] of Object.entries(expected)) {
    const actor = { role: id };
    assert.equal(speed(actor, 'board'), values[0], id + ' board speed');
    assert.equal(speed(actor, 'window'), values[1], id + ' window speed');
  }
  const ai = { role: 'prisoner', hp: 2 };
  assert.equal(context.window.beginWindowVault(ai), true);
  assert.ok(Math.abs(ai.vaulting.duration - (0.82 / 0.75)) < 1e-9);
  assert.equal(context.window.beginSoulHuntPalletVault(ai), true);
  assert.ok(Math.abs(ai.palletVaulting.duration - (0.72 / 0.75)) < 1e-9);
  const board = {};
  assert.equal(context.window.dropSoulHuntPallet(board, ai), true);
  assert.equal(board._shFallSpeed, 0.75);
  assert.ok(Math.abs(ai.palletDropLock - (0.42 / 0.75)) < 1e-9);
});
