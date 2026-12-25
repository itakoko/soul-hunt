import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../ai-accounts.js', import.meta.url), 'utf8');

function loadAIAccounts() {
  const element = () => ({ style: {}, addEventListener() {}, appendChild() {}, value: '', innerHTML: '', textContent: '' });
  const document = {
    body: { appendChild() {} },
    head: { appendChild() {} },
    createElement: element,
    getElementById: element
  };
  const window = { addEventListener() {} };
  const context = {
    window, document, console,
    localStorage: { getItem() { return null; }, setItem() {} },
    setInterval() {},
    performance: { now: () => 0 },
    Date, Math, JSON, Set, Object, Array, String, Number
  };
  vm.runInNewContext(source, context, { filename: 'ai-accounts.js' });
  return window.SoulHuntAIAccounts;
}

test('survivor character choice follows account playstyle instead of global character rotation', () => {
  const api = loadAIAccounts();
  const ids = ['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','knight'];
  const decodeAccount = {
    traits: { efficiency: 1 },
    inventory: { characters: { survivor: ids } },
    mastery: { survivor: {} }
  };
  const counts = Object.fromEntries(ids.map(id => [id, 0]));
  for (let i = 0; i < 600; i++) counts[api.chooseSurvivorCharacter(decodeAccount)]++;
  assert.ok(counts.dopagagi + counts.collector > counts.mercenary + counts.doctor,
    'decode-focused accounts should favor decode specialists');
});

test('rescue-focused accounts favor rescue and protection characters', () => {
  const api = loadAIAccounts();
  const ids = ['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','farmer','dopagagi','knight'];
  const rescueAccount = {
    traits: { rescueSense: 1, teamwork: .8, boldness: .7, skillUse: .7, prediction: .5 },
    inventory: { characters: { survivor: ids } },
    mastery: { survivor: {} }
  };
  const counts = Object.fromEntries(ids.map(id => [id, 0]));
  for (let i = 0; i < 600; i++) counts[api.chooseSurvivorCharacter(rescueAccount)]++;
  const rescue = counts.mercenary + counts.knight + counts.doctor + counts.helper;
  assert.ok(rescue > counts.dopagagi + counts.collector,
    'rescue-focused accounts should favor mercenary, Knight, Doctor, and Helper');
});

test('aggressive hunter accounts favor aggressive hunters', () => {
  const api = loadAIAccounts();
  const ids = ['flab','ivy','idora','marie','nurse'];
  const hunter = {
    traits: { aggression: 1, boldness: 1 },
    inventory: { characters: { hunter: ids } },
    mastery: { hunter: {} },
    stats: { matches: 0 },
    equipped: {}
  };
  const counts = Object.fromEntries(ids.map(id => [id, 0]));
  for (let i = 0; i < 600; i++) counts[api.chooseHunterCharacter(hunter)]++;
  assert.ok(counts.flab > counts.ivy && counts.flab > counts.idora && counts.flab > counts.marie,
    'aggression-focused hunter accounts should prefer Flaballow');
});

test('new characters receive a decaying 14-day popularity spotlight', () => {
  const api = loadAIAccounts();
  const now = Date.UTC(2026, 11, 25);
  assert.equal(api.registerCharacterRelease('dopagagi', now), true);
  assert.equal(api.getCharacterSpotlight('dopagagi', now), 1);
  assert.ok(api.getCharacterSpotlight('dopagagi', now + 7 * 24 * 60 * 60 * 1000) > .49);
  assert.equal(api.getCharacterSpotlight('dopagagi', now + 14 * 24 * 60 * 60 * 1000), 0);
});

test('AI survivor selection keeps the guaranteed Knight slot while personalizing other slots', () => {
  assert.match(source, /const requiredCharacter=v\?\.role==='knight'\?'knight':null/);
  assert.match(source, /chooseSurvivorCharacter\(account,usedCharacters\)/);
  assert.match(source, /choose\('survivor',used,null,requiredCharacter\)/);
});
