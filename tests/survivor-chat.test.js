import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../survivor-chat.js', import.meta.url), 'utf8');
const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('survivor chat is loaded as an isolated additive module', () => {
  assert.match(page, /src="\.\/survivor-chat\.js\?v=/);
  assert.match(source, /__shSurvivorTeamChatV1/);
});

test('chat controls and messages are restricted to survivor perspective', () => {
  assert.match(source, /const isSurvivor=\(\)=>[^;]*playerRole==='survivor'/);
  assert.match(source, /body\.hunter-player #sh-team-chat-toggle,body\.hunter-player #sh-team-chat-panel\{display:none!important\}/);
  assert.match(source, /if\(!isSurvivor\(\)\)\{root\.querySelectorAll\('\.sh-chat-bubble'\)/);
});

test('chat understands rescue, decoding, refusal, harassment, healing and danger calls', () => {
  for (const phrase of ['救助', '解読', '今はだめ', '粘着', '治療して', '治療するよ', 'ハンター']) {
    assert.ok(source.includes(phrase), 'missing chat phrase: ' + phrase);
  }
  assert.match(source, /function classify\(raw\)/);
  assert.match(source, /if\(intent==='heal_request'\)/);
  assert.match(source, /orderFor\(target,'heal_wait'\)/);
  assert.match(source, /order\?\.type==='heal_wait'/);
  assert.match(source, /if\(intent==='decode_request'\)/);
  assert.match(source, /if\(intent==='rescue_offer'\)/);
  assert.match(source, /if\(intent==='rescue_request'\)/);
  assert.match(source, /if\(intent==='harass_request'\)/);
  assert.match(source, /if\(intent==='gate_request'\)/);
});

test('chat bubbles are attached before the speaker name in the right-side roster', () => {
  assert.match(source, /head\.insertBefore\(bubble,name\)/);
  assert.match(source, /latest\.get\(actorId\(actor\)\)/);
  assert.match(source, /DISPLAY_MS=10000/);
  assert.match(source, /id="sh-chat-input"/);
  assert.match(source, /sh-chat-send/);
});

test('AI teammate chat orders use live safety checks before healing, rescue or harassment', () => {
  assert.match(source, /function safeForAction\(actor,range=310\)/);
  assert.match(source, /api\.getHealTarget=function\(actor\)/);
  assert.match(source, /api\.getRescueTarget=function\(actor\)/);
  assert.match(source, /__shUpdateSecondSurvivorAIImpl/);
  assert.match(source, /__shUpdateSecondSurvivorAIOriginal/);
  assert.match(page, /window\.__shUpdateSecondSurvivorAIOriginal=updateSecondSurvivorAI/);
  assert.match(page, /if\(typeof window\.__shUpdateSecondSurvivorAIOriginal==='function'\)window\.__shUpdateSecondSurvivorAIImpl=window\.__shUpdateSecondSurvivorAIOriginal/);
  assert.match(page, /\(target\.hp<=0&&!target\.down\)/);
  assert.match(source, /今はだめだ/);
  assert.match(source, /window\.aiMoveSmart=wrappedMove/);
});

test('AI teammates send concise status updates without replacing the existing AI loop', () => {
  assert.match(source, /救助に向かうよ/);
  assert.match(source, /ここを解読するよ/);
  assert.match(source, /治療するよ/);
  assert.match(source, /6500/);
  assert.match(page, /新機能｜2026年12月17日（サバイバーチームチャット）/);
});
