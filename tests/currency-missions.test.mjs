import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = await readFile(new URL('../supabase/migrations/20261226051144_soul_hunt_currency_missions_dec26.sql', import.meta.url), 'utf8');
const missions = await readFile(new URL('../currency-missions.js', import.meta.url), 'utf8');
const index = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('daily and weekly mission progress and one-time reward claims are server-side', () => {
  for (const id of ['daily_decode_5','daily_rescue_2','daily_chase_10','daily_matches_3','weekly_decode_25','weekly_rescue_10','weekly_chase_50','weekly_matches_12']) {
    assert.ok(migration.includes(id), 'missing mission '+id);
  }
  assert.match(migration, /private\.claim_soul_hunt_mission/);
  assert.match(migration, /mission already claimed/);
  assert.match(missions, /get_soul_hunt_mission_state/);
  assert.match(missions, /claim_soul_hunt_mission/);
  assert.match(missions, /ウィークリーミッション/);
});

test('quest button opens a dedicated screen directly from Home', () => {
  assert.match(index, /currency-missions\.js\?v=/);
  assert.match(missions, /sh-menu-quests/);
  assert.match(missions, /sh-quests-overlay/);
  assert.match(missions, /sh-quests-back/);
  assert.doesNotMatch(missions, /sh-cosmetics-overlay/);
});

test('mission rewards display progress and both currencies with touch-sized controls', () => {
  assert.match(missions, /進捗/);
  assert.match(missions, /報酬/);
  assert.match(missions, /min-height:34px/);
  assert.match(missions, /shards_awarded/);
});
