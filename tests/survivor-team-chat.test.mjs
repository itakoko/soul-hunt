import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const chat = html.slice(html.lastIndexOf('<script id="sh-survivor-chat-v2-js">'));

test('survivor chat UI is present and AI phrases are also selectable by the player', () => {
  const phrasesBlock = chat.match(/const phrases=\[([\s\S]*?)\];/)?.[1] || '';
  for (const phrase of ['私が救助に行く！', '救助に向かっているよ！', '解読中だよ！', '解読をお願い！', '治療するね！', 'ハンターが近くにいる！']) {
    assert.ok(phrasesBlock.includes(phrase), `missing quick chat phrase: ${phrase}`);
  }
  assert.ok(html.includes('#sh-team-chat-feed'));
});

test('chat controls and feed are restricted to survivor player perspective', () => {
  assert.match(chat, /playerRole[^;]*===.survivor/);
  assert.match(chat, /toggle\\.style\\.display=active\\?'block':'none'/);
  assert.match(chat, /roster\\.style\\.display='none'/);
});

test('AI chat intents include rescue, healing, decoding, and danger response', () => {
  for (const intent of ['ai_rescue', 'ai_heal', 'ai_decode', 'danger', 'player_rescue', 'player_decode']) {
    assert.ok(chat.includes(intent), `missing AI intent: ${intent}`);
  }
  assert.match(chat, /getRescueTarget=function/);
  assert.match(chat, /getHealTarget=function/);
  assert.match(chat, /_hitFleeTimer/);
});

test('AI survivor messages follow the same selectable phrases and are not excessively delayed', () => {
  for (const phrase of ['私が救助に行く！', '治療するね！', '解読中だよ！', 'ハンターが近くにいる！']) {
    assert.ok(chat.includes(phrase), `AI phrase not found: ${phrase}`);
  }
  assert.match(chat, /AI_CHAT_GLOBAL_COOLDOWN=5000/);
  assert.match(chat, /AI_CHAT_ACTOR_COOLDOWN=11000/);
  assert.match(chat, /if\\(danger\\|\\|mode==='flee'\\)/);
});

test('AI decoding continues when the hunter is attacking at a distance', () => {
  assert.match(html, /HN\\.attack>0&&threatDistance<420/);
  assert.match(html, /if\\(threat&&threatDistance<190&&!rescueCommit\\)/);
  assert.match(html, /if\\(!\\(threat&&threatDistance<190\\)&&!hitFlee&&!A\\.bindTimer&&!rescueTarget/);
});

test('AI can begin and complete healing for downed teammates and the player', () => {
  assert.match(html, /target\\.hp<=0&&!target\\.down/);
  assert.match(html, /v!==S\\|\\|v\\.healBy==='ai'/);
  assert.match(html, /locked\\.hp>0\\|\\|locked\\.down/);
});

test('chat text is inserted as text nodes and has a length limit', () => {
  assert.match(chat, /textContent=m\\.text/);
  assert.match(chat, /slice\\(0,60\\)/);
  assert.match(chat, /maxlength="60"/);
});
