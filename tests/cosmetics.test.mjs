import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const [cosmetics, css, index, outfitArt, baseMigration, seedMigration, rewardMigration, missionMigration, aiCloud, aiAccounts, survivor] = await Promise.all([
  read('../cosmetics.js'), read('../cosmetics.css'), read('../index.html'), read('../outfit-art.js'),
  read('../supabase/migrations/20261226051133_soul_hunt_cosmetics_shards_activity_rewards.sql'),
  read('../supabase/migrations/20261226051137_soul_hunt_cosmetics_new_player_seed.sql'),
  read('../supabase/migrations/20261226051140_soul_hunt_reward_cap_zero_safe.sql'),
  read('../supabase/migrations/20261226051144_soul_hunt_currency_missions_dec26.sql'),
  read('../ai-cloud-sync.js'), read('../ai-accounts.js'), read('../survivor-characters-v1.js')
]);
const characterOutfitMigration = await read('../supabase/migrations/20261226151600_soul_hunt_character_specific_outfits.sql');
const prisonerMigration = await read('../supabase/migrations/20261228020000_soul_hunt_prisoner_survivor_wardrobe.sql');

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
  assert.match(prisonerMigration, /default_prisoner/);
  assert.match(prisonerMigration, /銅線の囚人服/);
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

test('cosmetics refresh ensures an authenticated player session before loading inventory', () => {
  assert.match(cosmetics, /SoulHuntAICloud\?\.ensureAnonymousSession/);
  assert.match(cosmetics, /player session unavailable/);
  assert.match(cosmetics, /cosmetics state response invalid/);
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

test('outfits are character-specific with distinct designs and default-only starting ownership', () => {
  assert.doesNotMatch(cosmetics, /初期衣装は全キャラクター共通/);
  assert.match(cosmetics, /item\.slot==='outfit'\?item\.character_id===selectedCharacter/);
  assert.match(cosmetics, /characterName\(item\.character_id\)\+'専用の初期衣装/);
  assert.match(cosmetics, /この衣装は選択中のキャラクター専用です/);
  assert.match(index, /outfit-art\.js\?v=/);
  assert.match(index, /SoulHuntBaseCharacterPreview/);
  assert.match(cosmetics, /sh-cosmetic-preview/);
  assert.match(cosmetics, /SoulHuntOutfitArt\.drawMatch/);
  assert.match(outfitArt, /const GARMENT_MASKS=/);
  assert.match(characterOutfitMigration, /soul_hunt_outfit_character_required/);
  assert.match(characterOutfitMigration, /soul_hunt_one_default_outfit_per_character/);
  for (const id of ['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','knight','flab','ivy','marie','idora','nurse']) {
    assert.ok(characterOutfitMigration.includes("'"+id+"'"), 'missing character outfit '+id);
  }
  assert.match(seedMigration, /where c\.slot='outfit' and c\.is_default/);
});


test('a single character outfit preview failure cannot abort the wardrobe inventory render', () => {
  assert.match(cosmetics, /outfit preview failed:/);
  assert.match(cosmetics, /drawn!==false/);
  assert.match(cosmetics, /catch\(e\)\{\s*console\.warn\('\[SOUL HUNT\] outfit preview failed:/);
});


test('wardrobe character selector allows previews without granting character ownership', () => {
  assert.match(cosmetics, /Wardrobe browsing is independent from character ownership/);
  assert.doesNotMatch(cosmetics, /Array\.from\(select\.options\)\.forEach\(o=>\{o\.disabled=!isOwnedCharacter/);
  assert.match(cosmetics, /if\(!isOwnedCharacter\(selectedCharacter\)\)\{message\('先にキャラクターを解放してください。'\)/);
  assert.match(cosmetics, /if\(!ownedItem\(item\.id\)\)\{message\('所持していないアイテムは装備できません。'\)/);
});


test('production wardrobe assets are cache-busted after selector and renderer fixes', () => {
  assert.match(index, /cosmetics\.js\?v=20261227-wardrobe-preview-fix-1/);
  assert.match(cosmetics, /cosmetics\.css\?v=20261227-wardrobe-render-fix-2/);
});

test('match outfit rendering respects device pixel ratio on high-DPI displays', () => {
  assert.match(cosmetics, /const ctx=x,zoom=Number\(cs\.zoom\)\|\|1,dpr=Number\(window\.devicePixelRatio\)\|\|1/);
  assert.match(cosmetics, /ctx\.setTransform\(dpr,0,0,dpr,0,0\)/);
  assert.match(cosmetics, /ctx\.canvas\.width\/dpr/);
});
