import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const survivorSource = readFileSync(new URL('../survivor-characters-v1.js', import.meta.url), 'utf8');
const idoraSource = readFileSync(new URL('../idora-integration.js', import.meta.url), 'utf8');

test('AI pathfinding shares a collision grid within each simulation frame', () => {
  assert.match(source, /let aiPathGridFrame=0,aiPathGridCacheFrame=-1/);
  assert.match(source, /function getAIPathGrid\(actor\)/);
  assert.match(source, /aiPathGridCacheFrame!==aiPathGridFrame/);
  assert.match(source, /const blockedGrid=getAIPathGrid\(actor\)/);
  assert.match(source, /if\(closed\[ni\]\|\|blockedGrid\[ni\]\)continue/);
});

test('AI path grid is invalidated at the beginning of each simulation update', () => {
  assert.match(source, /function update\(dt\)\{\s*aiPathGridFrame\+\+/);
});

test('an individual survivor AI exception cannot abort updates for the remaining survivors', () => {
  assert.match(source, /function runSurvivorAIUpdate\(updateFn,dt,actor\)/);
  assert.match(source, /runSurvivorAIUpdate\(updateAllyAI,dt,ALLY2\)/);
  assert.match(source, /runSurvivorAIUpdate\(updateAllyAI,dt,ALLY3\)/);
  assert.match(source, /runSurvivorAIUpdate\(updateAllyAI,dt,ALLY4\)/);
  assert.match(source, /__shAIUpdateErrors/);
});

test('hunter AI exceptions are isolated from the rest of the match update', () => {
  assert.match(source, /catch\(err\)\{window\.__shHunterAIError=/);
});

test('collector soul movement attempts collection after restoring soul control', () => {
  const wrapper = survivorSource.slice(survivorSource.indexOf('const oldUpdate=window.update'), survivorSource.indexOf('const oldStart=window.startMatch'));
  assert.match(wrapper, /if\(hold\)\{S\.soul=true;[\s\S]*?collectSoul\(S\);/);
  assert.match(survivorSource, /Math\.hypot\(q\.x-v\.sx,q\.y-v\.sy\)<56/);
});

test('stuck hunter path replanning backs off instead of retrying immediately', () => {
  assert.match(source, /if\(a\.stuck>\.48\)\{nav\.path=null;nav\.replanAt=now\+\.9;nav\.failedUntil=now\+\.9;a\.stuck=0;\}/);
});


test('right-side survivor roster stays inside the viewport and accepts touch scrolling', () => {
  assert.match(source, /id="soul-hunt-roster-scroll-v91"/);
  assert.match(source, /max-height:calc\(100dvh - max\(/);
  assert.match(source, /overflow-y:auto!important/);
  assert.match(source, /touch-action:pan-y!important/);
  assert.match(source, /pointer-events:auto!important/);
});

test('Idora A-star path searches are spread across frames without lowering AI update frequency', () => {
  assert.match(idoraSource, /pathSearchesThisTick: 0/);
  assert.match(idoraSource, /game\.pathSearchesThisTick = 0/);
  assert.match(idoraSource, /game\.pathSearchesThisTick < 2/);
  assert.match(idoraSource, /Existing waypoints remain active while this actor waits/);
});

test('Idora follower target selection scans each follower once instead of sorting with repeated nearest-target scans', () => {
  assert.match(idoraSource, /for \(const follower of all\)/);
  assert.match(idoraSource, /const nearest = nearestSurvivor\(follower/);
  assert.doesNotMatch(idoraSource, /all\.slice\(\)\.sort\(\(a, b\) =>\s*\{\s*const da = nearestSurvivor/);
});
