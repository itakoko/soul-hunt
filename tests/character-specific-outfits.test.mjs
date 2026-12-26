import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const [cosmetics, outfitArt, migration, seed] = await Promise.all([
  read('../cosmetics.js'),
  read('../outfit-art.js'),
  read('../supabase/migrations/20261226151600_soul_hunt_character_specific_outfits.sql'),
  read('../supabase/migrations/20261226051137_soul_hunt_cosmetics_new_player_seed.sql')
]);

test('outfit catalog is strictly scoped to the selected character', () => {
  assert.match(cosmetics, /item\.slot==='outfit'\?item\.character_id===selectedCharacter/);
  assert.match(cosmetics, /この衣装は選択中のキャラクター専用です/);
  assert.match(cosmetics, /characterName\(item\.character_id\)\+'専用の初期衣装'/);
  assert.doesNotMatch(cosmetics, /初期衣装は全キャラクター共通/);
});

test('all 17 characters have their own named, colored and patterned initial and alternate outfits', () => {
  const ids = ['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','knight','flab','ivy','marie','idora','nurse'];
  for (const id of ids) assert.ok(migration.includes("'"+id+"'"), 'missing outfit for '+id);
  assert.match(migration, /soul_hunt_outfit_character_required/);
  assert.match(migration, /soul_hunt_one_default_outfit_per_character/);
  assert.match(migration, /initial_motif/);
  assert.match(migration, /alternate_motif/);
  assert.match(cosmetics, /SoulHuntOutfitArt\.drawPreview/);
  assert.match(cosmetics, /SoulHuntOutfitArt\.drawMatch/);
  assert.match(outfitArt, /const GARMENT_MASKS=/);
  assert.match(outfitArt, /function nearGarmentColor\(/);
});

test('new accounts are granted default outfits only, not alternate outfits', () => {
  assert.match(seed, /where c\.slot='outfit' and c\.is_default/);
  assert.doesNotMatch(seed, /mist_/);
  assert.match(seed, /default_owned/);
});

test('equipped cosmetics are rendered from the selected character loadout', () => {
  assert.match(cosmetics, /function equippedFor\(id\)\{return account\?\.equipped_cosmetics\?\.\[id\]\|\|\{\};\}/);
  assert.match(cosmetics, /equippedFor\(selectedCharacter\)/);
  assert.match(cosmetics, /equippedFor\(characterId\)/);
});
