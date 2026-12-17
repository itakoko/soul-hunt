import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const chat = html.slice(html.lastIndexOf('<script id="sh-survivor-chat-v1-js">'));

test('survivor chat UI is present and has quick coordination phrases', () => {
  for (const phrase of ['救助に行く', '救助をお願い', '解読する', '解読をお願い', '治療して', 'ハンターが近い']) {
    assert.ok(chat.includes(phrase), `missing quick chat phrase: ${phrase}`);
  }
  assert.ok(html.includes('#sh-team-chat-feed'));
});

test('chat controls and feed are restricted to survivor player perspective', () => {
  assert.match(chat, /playerRole[^;]*===.survivor/);
  assert.match(chat, /toggle\.style\.display=active\?'block':'none'/);
  assert.match(chat, /roster\.style\.display='none'/);
});

test('AI chat intents include rescue, healing, decoding, and danger response', () => {
  for (const intent of ['ai_rescue', 'ai_heal', 'ai_decode', 'danger', 'player_rescue', 'player_decode']) {
    assert.ok(chat.includes(intent), `missing AI intent: ${intent}`);
  }
  assert.match(chat, /getRescueTarget=function/);
  assert.match(chat, /getHealTarget=function/);
  assert.match(chat, /_hitFleeTimer/);
});

test('chat text is inserted as text nodes and has a length limit', () => {
  assert.match(chat, /textContent=m\.text/);
  assert.match(chat, /slice\(0,60\)/);
  assert.match(chat, /maxlength="60"/);
});
