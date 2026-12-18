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
