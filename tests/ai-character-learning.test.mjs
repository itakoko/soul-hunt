import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const accounts = readFileSync(new URL('../ai-accounts.js', import.meta.url), 'utf8');
const telemetry = readFileSync(new URL('../ai-learning.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../supabase/migrations/20261230002400_ai_character_learning_memory.sql', import.meta.url), 'utf8');
const tacticalMigration = readFileSync(new URL('../supabase/migrations/20261230002500_ai_tactical_matchup_memory.sql', import.meta.url), 'utf8');
const edge = readFileSync(new URL('../supabase/functions/soul-hunt-ai-report/index.ts', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const cloud = readFileSync(new URL('../ai-cloud-sync.js', import.meta.url), 'utf8');

test('AI character selection uses observed per-character match results with a confidence gate', () => {
  assert.match(accounts, /behaviorMemory\?\.characters\?\.\[role\]\?\.\[id\]/);
  assert.match(accounts, /learningConfidence/);
  assert.match(accounts, /observedWinRate/);
});

test('server stores per-character and per-role match outcomes in persistent behavior memory', () => {
  assert.match(migration, /jsonb_set\(v_role_chars,array\[v_char\],v_char_memory,true\)/);
  assert.match(migration, /'recent_results',v_recent/);
  assert.match(migration, /array\[v_role\],v_role_memory,true/);
  assert.match(migration, /before update of stats, history, equipped/);
});

test('AI telemetry and cloud retry scripts parse as valid JavaScript', () => {
  assert.doesNotThrow(() => new Function(telemetry));
  assert.doesNotThrow(() => new Function(cloud));
});

test('live AI telemetry records rescue, chase, decode, healing and stuck outcomes', () => {
  for (const key of ['rescueAttempts','rescueSuccesses','rescueAborts','chaseSeconds','chaseDowns','decodeSeconds','decodeInterruptions','decodeCompleted','healsStarted','healsCompleted','stuckEvents']) {
    assert.match(telemetry, new RegExp(key));
  }
  assert.match(accounts, /SoulHuntAITacticalLearning/);
  assert.match(html, /ai-learning\.js/);
  assert.match(cloud, /PENDING_REPORTS_KEY/);
  assert.match(cloud, /flushPendingReports/);
  assert.match(cloud, /addEventListener\('online'/);
});

test('tactical summaries are whitelisted and persisted atomically with the match report', () => {
  assert.match(edge, /rescueAttempts/);
  assert.match(edge, /characterId/);
  assert.match(edge, /opponentId/);
  assert.match(telemetry, /opponentId/);
  assert.match(telemetry, /recentEvents/);
  assert.match(edge, /recentEvents/);
  assert.match(tacticalMigration, /recent_tactical_events/);
  assert.match(tacticalMigration, /apply_soul_hunt_ai_tactical_memory/);
  assert.match(tacticalMigration, /matchups/);
  assert.match(accounts, /matchupFailure/);
  assert.match(tacticalMigration, /after insert on public\.soul_hunt_ai_player_match_reports/);
});

test('per-character tactical outcomes influence the next AI profile without large jumps', () => {
  assert.match(accounts, /rescueFailure/);
  assert.match(accounts, /decodeFailure/);
  assert.match(accounts, /stuckRate/);
  assert.match(accounts, /Math\.min\(\.08/);
});

test('learning is bounded to recent results and does not store unbounded event streams', () => {
  assert.match(migration, /order by ord desc limit 12/);
  assert.match(telemetry, /m\.recent\.length>20/);
  assert.match(tacticalMigration, /order by ord desc limit 20/);
});
