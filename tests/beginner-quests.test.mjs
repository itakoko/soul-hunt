import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const quests = readFileSync(new URL('../beginner-quests.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../supabase/migrations/20261219010000_soul_hunt_beginner_quests_and_character_ticket.sql', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const cloud = readFileSync(new URL('../ai-cloud-sync.js', import.meta.url), 'utf8');

test('beginner quests expose the six gameplay milestones and persistent account UI', () => {
  for (const id of ['match_finished','cipher_completed','rescue_completed','heal_completed','hunter_hit','hunter_chair']) {
    assert.match(quests, new RegExp(id));
  }
  assert.match(index, /beginner-quests\.js\?v=20261219-1/);
  assert.match(index, /初心者クエスト・キャラクター解放チケット/);
  assert.match(quests, /record_soul_hunt_beginner_quest_event/);
  assert.match(migration, /beginner_quest_progress jsonb/);
  assert.match(migration, /equipped_survivor_character_check[\\s\\S]*dopagagi/);
});

test('final reward grants a single ticket only after all milestones', () => {
  assert.match(migration, /beginner_reward_claimed boolean/);
  assert.match(migration, /claim_soul_hunt_beginner_reward/);
  assert.match(migration, /character_unlock_tickets=character_unlock_tickets\+1/);
  assert.match(quests, /claim_soul_hunt_beginner_reward/);
});

test('ticket redemption is server-validated for every implemented survivor and hunter', () => {
  for (const id of ['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','flab','ivy','idora']) {
    assert.match(migration, new RegExp("'" + id + "'"));
  }
  assert.match(migration, /redeem_soul_hunt_character_unlock_ticket/);
  assert.match(migration, /character_unlock_tickets=character_unlock_tickets-1/);
  assert.match(migration, /character already owned/);
  assert.match(quests, /redeem_soul_hunt_character_unlock_ticket/);
});

test('quest events are idempotent and player account client is authenticated', () => {
  assert.match(migration, /primary key \(user_id, event_id\)/);
  assert.match(migration, /on conflict \(user_id,event_id\) do nothing/);
  assert.match(cloud, /getPlayerClient: async function/);
  assert.match(cloud, /window\.__SH_PLAYER_ACCOUNT_ID__ = session\.user\.id/);
});
