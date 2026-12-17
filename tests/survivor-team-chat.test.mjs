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
  assert.ok(chat.includes("playerRole==='survivor'"));
  assert.ok(chat.includes("toggle.style.display=active?'block':'none'"));
  assert.ok(chat.includes("roster.style.display='none'"));
});

test('AI chat intents include rescue, healing, decoding, and danger response', () => {
  for (const intent of ['ai_rescue', 'ai_heal', 'ai_decode', 'danger', 'player_rescue', 'player_decode']) {
    assert.ok(chat.includes(intent), `missing AI intent: ${intent}`);
  }
  assert.ok(chat.includes('api.getRescueTarget=function'));
  assert.ok(chat.includes('api.getHealTarget=function'));
  assert.ok(chat.includes('_hitFleeTimer'));
});

test('AI survivor messages follow the same selectable phrases and are not excessively delayed', () => {
  for (const phrase of ['私が救助に行く！', '治療するね！', '解読中だよ！', 'ハンターが近くにいる！']) {
    assert.ok(chat.includes(phrase), `AI phrase not found: ${phrase}`);
  }
  assert.ok(chat.includes('AI_CHAT_GLOBAL_COOLDOWN=5000'));
  assert.ok(chat.includes('AI_CHAT_ACTOR_COOLDOWN=11000'));
  assert.ok(chat.includes("if(danger||mode==='flee')"));
});

test('AI decoding continues when the hunter is attacking at a distance', () => {
  assert.ok(html.includes('(HN.attack>0&&threatDistance<420)'));
  assert.ok(html.includes('if(threat&&threatDistance<190&&!rescueCommit)'));
  assert.ok(html.includes('&&!hitFlee&&!A.bindTimer&&!rescueTarget&&!healTarget'));
});

test('AI can begin and complete healing for downed teammates and the player', () => {
  assert.ok(html.includes('(target.hp<=0&&!target.down)'));
  assert.ok(html.includes('(v!==S||v.healBy===\'ai\')'));
  assert.ok(html.includes('(locked.hp>0||locked.down)'));
});

test('chat text is inserted as text nodes and has a length limit', () => {
  assert.ok(chat.includes('textContent=m.text'));
  assert.ok(chat.includes('slice(0,60)'));
});
