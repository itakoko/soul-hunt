import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const hunter = readFileSync(new URL('../marie-antoinette.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const runtime = readFileSync(new URL('../character-runtime.js', import.meta.url), 'utf8');
const shop = readFileSync(new URL('../hunter-characters-v1.js', import.meta.url), 'utf8');

test('Marie is a separately scoped hunter runtime, not a global game-loop wrapper', () => {
  assert.match(hunter, /register\('hunter',ID,'update'/);
  assert.match(hunter, /register\('hunter',ID,'render'/);
  assert.match(hunter, /register\('hunter',ID,'collision'/);
  assert.doesNotMatch(hunter, /root\.startMatch\s*=|root\.update\s*=|root\.draw\s*=|root\.circleBlocked\s*=|root\.moveSolid\s*=/);
  assert.match(runtime, /queryActive/);
  assert.match(runtime, /collision:new Set\(\)/);
  assert.match(index, /queryActive\('collision'/);
});

test('Marie controls are isolated from Flaballow, Ivy, and other hunters every frame', () => {
  assert.match(index, /const marieMatch=state==='play'&&hunterVisual==='marie'/);
  assert.match(index, /\['hSoul','hSoulReturn','hSoulMove','hFormation','hPossess'/);
  assert.ok(index.includes('marieControls.forEach'));
  assert.ok(hunter.includes('isMarieHunter=human()'));
  assert.match(hunter, /isMarieHunter\?'block':'none'/);
});

test('Confirmed Marie rules remain enforced', () => {
  assert.match(hunter, /MAX_SOLDIERS=5/);
  assert.match(hunter, /presence<1/);
  assert.match(hunter, /presence<2/);
  assert.match(hunter, /removeProgress>=1\.2/);
  assert.match(hunter, /function inFront/);
  assert.match(hunter, /!v\.soul/);
  assert.match(hunter, /HN\.x=s\.x;HN\.y=s\.y;s\.x=hx;s\.y=hy/);
  assert.match(shop, /MARIE='marie'/);
  assert.match(shop, /PRICE=4508/);
});

test('Marie remains selectable through the existing hunter roster', () => {
  assert.match(hunter, /holder\.appendChild\(choice\)/);
  assert.match(hunter, /startMatch\(ID\)/);
});

test('Marie module cache key is bumped after the rebuild', () => {
  assert.match(index, /marie-antoinette\.js\?v=20261219-2/);
});
