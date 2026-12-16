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

test('AI local account initialization preserves purchased Idora ownership and equipment', () => {
  assert.ok(accounts.includes('previousHunters.filter(id=>id===\'idora\')'));
  assert.ok(accounts.includes("[...hunters,'idora'].includes(a.equipped.hunterCharacter)"));
});

test('AI accounts receive clue rewards from new match records and purchase Idora at 4508', () => {
  assert.ok(migration.includes('new_matches - old_matches) * 50'));
  assert.ok(migration.includes('new.clue_fragments >= 4508'));
  assert.ok(migration.includes("'hunter_character_purchase'"));
  assert.ok(migration.includes("'idora'"));
  assert.ok(migration.includes('before update of stats on public.soul_hunt_ai_accounts'));
});

test('existing AI match history is credited once without overwriting existing ownership', () => {
  assert.ok(migration.includes('least(4508'));
  assert.ok(migration.includes("not (coalesce(inventory #> '{characters,hunter}', '[]'::jsonb) @> '[\"idora\"]'::jsonb)"));
  assert.ok(migration.includes('clue_total_earned = a.clue_total_earned + earned.reward'));
  assert.ok(migration.includes('clue_total_spent = a.clue_total_spent + 4508'));
});
