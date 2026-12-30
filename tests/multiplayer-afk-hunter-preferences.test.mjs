import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const runtime = await readFile(new URL('../multiplayer-runtime.js', import.meta.url), 'utf8');
const migration = await readFile(new URL('../supabase/migrations/20261230002100_multiplayer_ai_hunter_main_and_practice_characters.sql', import.meta.url), 'utf8');
const personalityMigration = await readFile(new URL('../supabase/migrations/20261230002200_balance_ai_hunter_main_practice_by_personality.sql', import.meta.url), 'utf8');
const hunterGraceMigration = await readFile(new URL('../supabase/migrations/20261230002300_hunter_disconnect_grace_and_reclaim.sql', import.meta.url), 'utf8');
const indexHtml = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('a disconnected remote survivor is frozen before the 60-second AI takeover threshold', () => {
  assert.match(runtime, /const disconnectedFor=Date\.now\(\)-remote\.at/);
  assert.match(runtime, /disconnectedFor>=1800\)\{a\.sx=0;a\.sy=0;remote\.x=0;remote\.y=0;remote\.actions\.length=0;return;/);
  assert.match(runtime, /disconnectedFor>=60000\)\{remote\.aiTakeover=true/);
});

test('reconnecting before one minute restores manual control without discarding the actor state', () => {
  assert.match(runtime, /else if\(current\.session!==p\.session\)current=\{\.\.\.current,session:p\.session,seq:0,actions:\[\],at:current\.at\|\|0\}/);
  assert.match(runtime, /if\(!remote\.aiTakeover&&disconnectedFor<1800\)/);
});

test('after one minute the authority hands the disconnected survivor to AI and keeps that takeover', () => {
  assert.match(runtime, /if\(remote\.aiTakeover\)return fn\.apply\(this,arguments\)/);
  assert.match(runtime, /aiTakeover:false/);
  assert.match(runtime, /remote\.aiTakeover=true;remote\.mode='ai'/);
});

test('the database migration gives AI hunters multiple unlocked options and stores main/practice preferences', () => {
  assert.match(migration, /'mainCharacter',p\.main_character,'practiceCharacter',p\.practice_character/);
  assert.match(migration, /'flab','ivy','idora','marie','nurse','judge'/);
  assert.match(migration, /equipped=jsonb_set[\s\S]*?p\.main_character/);
});

test('multiplayer hunter selection alternates between stored main and practice preferences', () => {
  assert.match(migration, /preferred_hunter:=case when mod\(match_count,2\)=1 then practice_hunter else main_hunter end/);
  assert.match(migration, /when c=preferred_hunter then 4\.0/);
  assert.match(migration, /a\.mastery->'hunter'->>'mainCharacter'/);
  assert.match(migration, /a\.mastery->'hunter'->>'practiceCharacter'/);
});

test('seeded AI personalities map to varied hunter main and practice pools', () => {
  assert.match(personalityMigration, /when '積極的' then array\['idora','judge','marie'\]/);
  assert.match(personalityMigration, /when '協力的' then array\['marie','nurse','flab'\]/);
  assert.match(personalityMigration, /when '慎重' then array\['ivy','nurse','flab'\]/);
  assert.match(personalityMigration, /ordered_choices\[choice_offset\+1\] as main_character/);
});

test('a disconnected human hunter is held still for the remaining one-minute grace period', () => {
  assert.match(runtime, /data\.hunter_last_seen_at/);
  assert.match(runtime, /window\.__shHunterDisconnectGraceUntil=hunterSeen\+60000/);
  assert.match(indexHtml, /HN\.stun=Math\.max\(Number\(HN\.stun\)\|\|0,\(Number\(window\.__shHunterDisconnectGraceUntil\)-Date\.now\(\)\)\/1000\)/);
});

test('a hunter can reclaim authority only when returning within 60 seconds', () => {
  assert.match(hunterGraceMigration, /member_team='hunter'[\s\S]*?member_last_seen>=now\(\)-interval '60 seconds'/);
  assert.match(hunterGraceMigration, /authority_user_id=me,authority_last_seen_at=now\(\)/);
  assert.match(hunterGraceMigration, /'hunter_last_seen_at',hunter_last_seen/);
});

test('multiplayer AI hunter runtime uses the server-selected character ID, never a stale local Flab pick', () => {
  assert.match(runtime, /const requestedHunterId=String\(c\.hunter\?\.character_id\|\|''\)/);
  assert.match(runtime, /selectedHunterId=validHunterIds\.includes\(requestedHunterId\)\?requestedHunterId:'ivy'/);
  assert.match(runtime, /function enforceHunterIdentity\(\)[\s\S]*?window\.__shAIHunterCharacter=id;window\.__shAIHunterRuntimeCharacter=id/);
  assert.match(runtime, /selectedHunterId=id;hunterVisual=id;HN\.type=id;HN\.aiCharacterId=id/);
  assert.match(indexHtml, /hunterVisual\|\|HN\.aiCharacterId\|\|HN\.type\|\|window\.__shAIHunterCharacter/);
  assert.match(indexHtml, /const id=\['flab','ivy','idora','marie','nurse','judge'\]\.includes\(selectedId\)\?selectedId:'ivy'/);
});


test('multiplayer hunter identity stays locked across snapshots and invalid IDs fall back to Ivy', () => {
  assert.match(runtime, /let config=null,pendingActions=\[\],inputSession=null,inputSequence=0,selectedHunterId='ivy'/);
  assert.match(runtime, /function enforceHunterIdentity\(\)/);
  assert.match(runtime, /selectedHunterId=validHunterIds\.includes\(requestedHunterId\)\?requestedHunterId:'ivy'/);
  assert.match(runtime, /if\(k!=='type'&&k!=='aiCharacterId'\)HN\[k\]=clone\(value\)/);
  assert.match(runtime, /h\.type=enforceHunterIdentity\(\);h\.aiCharacterId=selectedHunterId/);
  assert.match(runtime, /startMatch\(hunterId\);[\s\S]*?enforceHunterIdentity\(\)/);
  assert.match(indexHtml, /const id=\['flab','ivy','idora','marie','nurse','judge'\]\.includes\(selectedId\)\?selectedId:'ivy'/);
});
