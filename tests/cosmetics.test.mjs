import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const [cosmetics, css, index, baseMigration, seedMigration, rewardMigration, missionMigration, aiCloud, aiAccounts, survivor] = await Promise.all([
  read('../cosmetics.js'), read('../cosmetics.css'), read('../index.html'),
  read('../supabase/migrations/20261226051133_soul_hunt_cosmetics_shards_activity_rewards.sql'),
  read('../supabase/migrations/20261226051137_soul_hunt_cosmetics_new_player_seed.sql'),
  read('../supabase/migrations/20261226051140_soul_hunt_reward_cap_zero_safe.sql'),
  read('../supabase/migrations/20261226051144_soul_hunt_currency_missions_dec26.sql'),
  read('../ai-cloud-sync.js'), read('../ai-accounts.js'), read('../survivor-characters-v1.js')
]);

test('home menu exposes wardrobe and the four equipment categories', () => {
  assert.match(index, /cosmetics\.js\?v=/);
  assert.match(cosmetics, /id='sh-menu-cosmetics'/);
  for (const slot of ['outfit','accessory','pet','carryItem']) assert.ok(cosmetics.includes("['"+slot+"'"));
  assert.match(cosmetics, /sh-cosmetics-character/);
  assert.match(css, /@media\(max-width:650px\)/);
});

test('all implemented characters receive initial outfits and purchasable cosmetics', () => {
  for (const id of ['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','knight','flab','ivy','marie','idora','nurse']) {
    assert.ok(baseMigration.includes("'"+id+"'"), 'missing cosmetic catalog entry: '+id);
  }
  assert.match(baseMigration, /初期衣装/);
  assert.match(baseMigration, /霧夜の装い/);
  assert.match(baseMigration, /魂ぎつね/);
  assert.match(baseMigration, /月光チャーム/);
  assert.match(seedMigration, /owned_cosmetics,equipped_cosmetics/);
  assert.match(seedMigration, /Preserve production's existing character ownership defaults/);
  assert.doesNotMatch(seedMigration, /array\['itako','gambler','doctor'/);
});

test('cosmetic purchase and equip are validated by authenticated server functions', () => {
  for (const name of ['buy_soul_hunt_cosmetic','equip_soul_hunt_cosmetic']) {
    assert.ok(baseMigration.includes(name));
  }
  assert.match(baseMigration, /not enough shards/);
  assert.match(baseMigration, /cosmetic not owned/);
  assert.match(baseMigration, /character not owned/);
  assert.match(cosmetics, /buy_soul_hunt_cosmetic/);
  assert.match(cosmetics, /equip_soul_hunt_cosmetic/);
});

test('shard balances sync for AI accounts and match rewards are recorded', () => {
  assert.match(baseMigration, /sync_soul_hunt_ai_cosmetic_progress/);
  assert.match(aiCloud, /shards: Number\(row\.shards \|\| 0\)/);
  assert.match(aiAccounts, /a\.shards=\(Number\(a\.shards\)\|\|0\)\+10/);
  assert.match(aiAccounts, /a\.equipped\.cosmetics=a\.equipped\.cosmetics\|\|\{\}/);
});

test('activity reward and daily cap changes are present', () => {
  assert.match(missionMigration, /daily_clue_limit',5000/);
  assert.match(missionMigration, /daily_shards_limit',6000/);
  for (const reward of [/when 'cipher' then 80/,/when 'rescue' then 100/,/when 'chase' then 40/,/else 150/]) {
    assert.match(missionMigration, reward);
  }
  assert.match(rewardMigration, /greatest\(1,reward/);
  assert.match(survivor, /amount:type==='cipher'\?80:type==='match'\?150/);
});
