import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const accounts = readFileSync(new URL('../ai-accounts.js', import.meta.url), 'utf8');
const telemetry = readFileSync(new URL('../ai-learning.js', import.meta.url), 'utf8');
const cloud = readFileSync(new URL('../ai-cloud-sync.js', import.meta.url), 'utf8');
const edge = readFileSync(new URL('../supabase/functions/soul-hunt-ai-report/index.ts', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('AI character selection uses persistent per-character match outcomes gradually', () => {
  assert.match(accounts, /behaviorMemory\?\.characters\?\.\[role\]\?\.\[id\]/);
  assert.match(accounts, /learningConfidence/);
  assert.match(accounts, /observedWinRate/);
  assert.match(accounts, /learnedPerformance/);
});

test('AI tactical profile adapts to rescue, decoding, chase and opponent matchup outcomes', () => {
  for (const key of ['matchupFailure','rescueFailure','decodeFailure','stuckRate','rescueSense','routeSense']) {
    assert.ok(accounts.includes(key), 'missing learned profile input: ' + key);
  }
  assert.match(accounts, /profile\(account,role,characterId\)/);
});

test('live telemetry records rescue, chase, decode, healing and stuck outcomes', () => {
  for (const key of ['rescueAttempts','rescueSuccesses','rescueAborts','chaseSeconds','chaseDowns','decodeSeconds','decodeInterruptions','decodeCompleted','healsStarted','healsCompleted','stuckEvents']) {
    assert.ok(telemetry.includes(key), 'missing telemetry counter: ' + key);
  }
  assert.match(telemetry, /setInterval\(sample,400\)/);
  assert.doesNotThrow(() => new Function(telemetry));
  assert.match(html, /ai-learning\.js/);
});

test('each match report includes character and tactical learning data', () => {
  assert.match(accounts, /tactical:window\.SoulHuntAITacticalLearning\?\.reportFor/);
  assert.match(edge, /recentEvents/);
  assert.match(edge, /characterId/);
  assert.match(edge, /opponentId/);
  assert.match(edge, /rescueAttempts/);
  assert.match(edge, /anonymous_session_required/);
  assert.match(edge, /apply_soul_hunt_ai_player_report/);
});

test('failed learning reports are retained and retried after reconnection', () => {
  assert.match(cloud, /PENDING_REPORTS_KEY/);
  assert.match(cloud, /flushPendingReports/);
  assert.match(cloud, /addEventListener\('online'/);
  assert.match(cloud, /sync\(\)\.then\(flushPendingReports\)/);
});
