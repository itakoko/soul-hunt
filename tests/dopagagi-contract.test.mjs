import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const characters = readFileSync(new URL('../survivor-characters-v1.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../supabase/migrations/20261219000000_soul_hunt_dopagagi_survivor.sql', import.meta.url), 'utf8');

test('Dopagagi is registered as a purchasable survivor', () => {
  assert.match(index, /SURVIVOR_ROLES=\[[^\]]*'dopagagi'/);
  assert.match(characters, /ALL_IDS=\[[^\]]*'dopagagi'/);
  assert.match(characters, /dopagagi:\{name:'ドパガギ（ノア・ショート）'/);
  assert.match(migration, /'dopagagi'/);
  assert.match(migration, /clue_fragments >= 3508/);
});

test('Dopagagi appears in the survivor encyclopedia with current ability details', () => {
  const bookStart = index.indexOf("const chars=[");
  const bookEnd = index.indexOf("const grid=overlay.querySelector('#sh-encyclopedia-grid')", bookStart);
  assert.ok(bookStart >= 0 && bookEnd > bookStart, 'encyclopedia character list must exist');
  const book = index.slice(bookStart, bookEnd);
  assert.match(book, /name:'⚡ ドパガキ（ノア・ショート）'/);
  assert.match(book, /エナジー小瓶：追加\+45%・12秒・最大3回/);
  assert.match(book, /オーバードライブ：追加\+90%・3秒・クールタイム28秒/);
  assert.match(book, /魂の覗き見/);
});

test('Dopagagi decode bonuses and time windows are present', () => {
  assert.match(index, /dopagagi:1\.45/);
  assert.match(characters, /S\.shDopaBottleUntil=now\+12000/);
  assert.match(characters, /S\.shDopaOverdriveUntil=now\+3000/);
  assert.match(characters, /S\.shDopaOverdriveCD=28/);
  assert.match(characters, /S\.shDopaPeekCD=25/);
  assert.match(characters, /ctx\.multiplier\*=1\.45/);
  assert.match(characters, /ctx\.multiplier\+=\.45/);
  assert.match(characters, /ctx\.multiplier\+=\.90/);
  assert.match(characters, /v\.ai\.dopaHunterDirection/);
  assert.match(characters, /cps\.some\(q=>Math\.hypot\(S\.sx-q\.x,S\.sy-q\.y\)<180\)\)m\*=\.90/);
});

test('Dopagagi skips calibration checks and applies stated interaction penalties', () => {
  assert.match(index, /survivorVisual==='dopagagi'\)\|\|actor\.role==='dopagagi'/);
  assert.match(index, /isDopagagi\?1\.15:1/);
  assert.match(index, /rescuer\.rescueDuration=.*?1\.8:1\.5/);
  assert.match(characters, /shDopaBottlePenaltyUntil\)>now\)m\*=\.85/);
});

test('Dopagagi ability activations play a dedicated boost sound', () => {
  assert.match(index, /dopagagiBoost\(\)\{noiseSweep\(\.28,\.075,520,4200\);glide\(165,1180,\.34,'sawtooth'/);
  assert.match(characters, /useDopagagiBottle\(\)[\s\S]*?window\.soulHuntAudio\?\.play\('dopagagiBoost'\)/);
  assert.match(characters, /shDopaPeekCD=25;window\.soulHuntAudio\?\.play\('dopagagiBoost'\)/);
  assert.match(characters, /shDopaOverdriveCD=28;[\s\S]*?window\.soulHuntAudio\?\.play\('dopagagiBoost'\)/);
});

test('AI accounts can equip and use Dopagagi after purchasing it', () => {
  const aiAccounts = readFileSync(new URL('../ai-accounts.js', import.meta.url), 'utf8');
  assert.match(aiAccounts, /newSurvivorChars=\[[^\]]*'dopagagi'/);
  assert.match(aiAccounts, /const purchased=owned\.filter\(id=>newSurvivorChars\.includes\(id\)\)/);
  assert.match(aiAccounts, /entity\.role=pool\[\(start\+matches\)%pool\.length\]/);
  assert.match(characters, /dopagagi:\(v,ctx\)=>\{[\s\S]*?shDopaBottleUntil=now\+12000[\s\S]*?shDopaOverdriveUntil=now\+3000/);
});


test('AI Dopagagi receives its selected cipher target and uses skills deterministically', () => {
  const aiSkillStart = characters.indexOf('const AI_SKILL_HANDLERS');
  const aiSkillEnd = characters.indexOf('const AI_TIMERS_HANDLERS', aiSkillStart);
  assert.ok(aiSkillStart >= 0 && aiSkillEnd > aiSkillStart, 'AI skill handlers must exist');
  const aiSkills = characters.slice(aiSkillStart, aiSkillEnd);
  assert.match(index, /const skillOptions=\{[^}]*target,targetDistance:target\?d\(A,target\):Infinity/);
  assert.match(aiSkills, /dopagagi:\(v,ctx\)=>\{const now=performance\.now\(\),target=ctx\.target\|\|/);
  assert.match(aiSkills, /v\.shDopaBottleUntil=now\+12000/);
  assert.match(aiSkills, /Number\(target\.p\)<65/);
  assert.doesNotMatch(aiSkills, /dopagagi:[^\n]*Math\.random\(\)/);
});
