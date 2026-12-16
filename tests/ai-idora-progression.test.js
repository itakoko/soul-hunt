import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const integration = readFileSync(new URL('../idora-integration.js', import.meta.url), 'utf8');
const accounts = readFileSync(new URL('../ai-accounts.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../supabase/migrations/20261217030000_soul_hunt_ai_clue_rewards_and_idora_purchase.sql', import.meta.url), 'utf8');

test('AI Idora wall orientation is quantized to the same two axes as player placement', () => {
  assert.match(integration, /function axisAlignedWallAngle\(dx, dy\)/);
  assert.match(integration, /Math\.abs\(dx\) >= Math\.abs\(dy\) \? Math\.PI \/ 2 : 0/);
  assert.match(integration, /Idora\.createWall\(s, owner\.id, wallX, wallY, axisAlignedWallAngle\(dx, dy\)\)/);
  assert.doesNotMatch(integration, /Math\.atan2\(uy, ux\) \+ Math\.PI \/ 2/);
});

test('AI local account initialization preserves purchased Idora ownership', () => {
  assert.match(accounts, /previousHunters=Array\.isArray\(a\.inventory\.characters\.hunter\)/);
  assert.match(accounts, /previousHunters\.filter\(id=>id==='idora'\)/);\n  assert.match(accounts, /\[\.\.\.hunters,'idora'\]\.includes\(a\.equipped\.hunterCharacter\)/);
});

test('AI accounts receive clue rewards from new match records and purchase Idora at 4508', () => {
  assert.match(migration, /new_matches - old_matches\) \* 50/);
  assert.match(migration, /new\.clue_fragments >= 4508/);
  assert.match(migration, /'hunter_character_purchase'/);
  assert.match(migration, /'idora'/);
  assert.match(migration, /before update of stats on public\.soul_hunt_ai_accounts/);
});

test('existing AI match history is credited once without overwriting existing ownership', () => {
  assert.match(migration, /least\(4508/);
  assert.match(migration, /not \(coalesce\(inventory #> '\{characters,hunter\}', '\[\]'::jsonb\) @> '\["idora"\]'::jsonb\)/);
  assert.match(migration, /clue_total_earned = a\.clue_total_earned \+ earned\.reward/);
  assert.match(migration, /clue_total_spent = a\.clue_total_spent \+ 4508/);
});
