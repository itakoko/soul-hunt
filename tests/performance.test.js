import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const survivorSource = readFileSync(new URL('../survivor-characters-v1.js', import.meta.url), 'utf8');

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
