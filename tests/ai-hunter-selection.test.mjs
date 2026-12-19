import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../ai-accounts.js', import.meta.url), 'utf8');

test('explicitly selected AI hunter is passed through account selection', () => {
  assert.match(source, /choose\('hunter',new Set\(\),h\)/);
  assert.match(source, /chooseHunterCharacter\(preparedHunter,h\)/);
});

test('Marie and Idora are purchased by the selected AI account when needed', () => {
  assert.match(source, /function ensureHunterCharacterOwned\(a,id\)/);
  assert.match(source, /\['idora','marie'\]/);
  assert.match(source, /const price=4508/);
  assert.match(source, /event:'hunter_character_purchase'/);
});

test('the selected hunter ID remains authoritative when the match is bound', () => {
  assert.match(source, /preparedHunterCharacter\|\|chooseHunterCharacter\(h\)/);
  assert.match(source, /h\.equipped\.hunterCharacter=window\.__shAIHunterCharacter/);
});


test('AI hunter runtime and visual character are synchronized after AI account binding', async () => {
  const index = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(index, /window\.__shApplyAIHunterCharacter=function\(id\)/);
  assert.match(index, /hunterVisual=id;HN\.type=id/);
  assert.match(source, /window\.__shApplyAIHunterCharacter\(window\.__shAIHunterCharacter\)/);
});
