import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const integration = readFileSync(new URL('../idora-integration.js', import.meta.url), 'utf8');
const accounts = readFileSync(new URL('../ai-accounts.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../supabase/migrations/20261217030000_soul_hunt_ai_clue_rewards_and_idora_purchase.sql', import.meta.url), 'utf8');

test('AI Idora wall orientation is quantized to the same two axes as player placement', () => {
  assert.ok(integration.includes('function axisAlignedWallAngle(dx, dy)'));
  assert.ok(integration.includes('Math.abs(dx) >= Math.abs(dy) ? Math.PI / 2 : 0'));
  assert.ok(integration.includes('axisAlignedWallAngle(dx, dy)'));
  assert.ok(!integration.includes('Math.atan2(uy, ux) + Math.PI / 2'));
});

test('AI local account initialization preserves purchased survivor, Idora, and Marie ownership', () => {
  assert.ok(accounts.includes('ownedNew=[...new Set(previous.filter(id=>newSurvivorChars.includes(id)))'));
  assert.ok(accounts.includes('previousHunters.filter(id=>id===\'idora\'||id===\'marie\')'));
  assert.ok(accounts.includes("[...hunters,'idora','marie'].includes(a.equipped.hunterCharacter)"));
});

test('AI survivor accounts rotate only through characters they own, with a stable per-account offset', () => {
  assert.ok(accounts.includes("const newSurvivorChars=['traveler','helper','magician','collector','offense','farmer','dopagagi']"));
  assert.ok(accounts.includes('const validSurvivors=new Set([...chars,...newSurvivorChars])'));
  assert.ok(accounts.includes("const owned=Array.from(new Set((account.inventory?.characters?.survivor||[]).filter(id=>validSurvivors.has(id))))"));
  assert.ok(accounts.includes('const start=hash%pool.length;entity.role=pool[(start+matches)%pool.length]'));
  assert.ok(!accounts.includes('farmerCycle'));
  const roster = ['doctor', 'farmer', 'offense'];
  const stableOffset = 1;
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(matches => roster[(stableOffset + matches) % roster.length]),
    ['farmer', 'offense', 'doctor', 'farmer', 'offense', 'doctor']);
});

test('AI accounts receive 50 clues per match and buy every missing survivor at 3508', () => {
  assert.ok(migration.includes("(account_row.stats->>'matches')::integer * 50"));
  assert.ok(migration.includes("array['traveler','helper','magician','collector','offense']"));
  assert.ok(migration.includes('earned_clues >= 3508'));
  assert.ok(migration.includes("'survivor_character_purchase'"));
  assert.ok(migration.includes("survivor_characters := survivor_characters || jsonb_build_array(survivor_id)"));
  assert.ok(migration.includes('new_matches - old_matches) * 50'));
});

test('hunter-capable AI accounts buy Idora after survivor purchases at 4508', () => {
  assert.ok(migration.includes("account_row.main_role in ('hunter','flex')"));
  assert.ok(migration.includes("new.main_role in ('hunter','flex')"));
  assert.ok(migration.includes('earned_clues >= 4508'));
  assert.ok(migration.includes("'hunter_character_purchase'"));
});

test('historical backfill preserves initial launch purchase accounting and owned characters', () => {
  assert.ok(migration.includes('clue_total_earned = coalesce(account_row.clue_total_earned, 0)'));
  assert.ok(migration.includes('clue_total_spent = spent_clues'));
  assert.ok(migration.includes('for update'));
  assert.ok(migration.includes('account_row.history'));
});
test('AI account panel displays actual clue balances and omits unrelated RP/currency fields', () => {
  assert.ok(accounts.includes("手掛かり 🧩 '+(Number(a.clueFragments)||0).toLocaleString()"));
  assert.ok(accounts.includes('手掛かり 🧩'));
  assert.ok(accounts.includes("sort==='clues'"));
  assert.ok(!accounts.includes('RP '));
  assert.ok(!accounts.includes('所持通貨 '));
  assert.ok(!accounts.includes('<option value="rank">RP順</option>'));
});
