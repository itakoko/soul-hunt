import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const hunter = readFileSync(new URL('../marie-antoinette.js', import.meta.url), 'utf8');
const shop = readFileSync(new URL('../hunter-characters-v1.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../supabase/migrations/20261219020000_soul_hunt_marie_antoinette_hunter.sql', import.meta.url), 'utf8');
const aiMigration = readFileSync(new URL('../supabase/migrations/20261219030000_soul_hunt_ai_marie_purchase.sql', import.meta.url), 'utf8');\nconst story = readFileSync(new URL('../story-archive.js', import.meta.url), 'utf8');

test('Marie hunter uses five soldiers and 4,508 clue purchase', () => {
  assert.match(hunter, /PRICE=4508/);
  assert.match(hunter, /MAX_SOLDIERS=5/);
  assert.match(shop, /MARIE='marie'/);
  assert.match(migration, /clue_fragments = clue_fragments - 4508/);
});

test('Marie abilities keep their agreed cooldown and presence gates', () => {
  assert.match(hunter, /m\.placeCd=14/);
  assert.match(hunter, /m\.marchCd=18/);
  assert.match(hunter, /m\.rookCd=22/);
  assert.match(hunter, /presence<1/);
  assert.match(hunter, /presence<2/);
});

test('Marie soldiers can be dismantled and use the agreed half-damage values', () => {
  assert.match(hunter, /removeProgress>=1\.2/);
  assert.match(hunter, /applyHunterDamage\(v,\.5\)/);
  assert.match(hunter, /applyHunterDamage\(hit,\.5\)/);
});

test('Marie ownership is supported by player and AI account migrations', () => {
  assert.match(migration, /'marie'/);
  assert.match(aiMigration, /'character_id','marie'/);
  assert.match(aiMigration, /clue_fragments - 4508/);
});

test('Marie Antoinette is included in the character story archive', () => {
  assert.match(story, /marie:\{name:'王妃 マリー・アントワネット'/);
  assert.match(story, /ぜんまいの兵隊/);
  assert.match(story, /赤いリボン/);
});
