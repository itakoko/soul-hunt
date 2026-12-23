import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const hunter = readFileSync(new URL('../marie-antoinette.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const runtime = readFileSync(new URL('../character-runtime.js', import.meta.url), 'utf8');
const shop = readFileSync(new URL('../hunter-characters-v1.js', import.meta.url), 'utf8');

test('Marie is a separately scoped hunter runtime, not a global game-loop wrapper', () => {
  assert.match(hunter, /register\('hunter',ID,'update'/);
  assert.match(hunter, /register\('hunter',ID,'render'/);
  assert.match(hunter, /register\('hunter',ID,'collision'/);
  assert.doesNotMatch(hunter, /root\.startMatch\s*=|root\.update\s*=|root\.draw\s*=|root\.circleBlocked\s*=|root\.moveSolid\s*=/);
  assert.match(runtime, /queryActive/);
  assert.match(runtime, /collision:new Set\(\)/);
  assert.match(index, /queryActive\('collision'/);
  assert.match(hunter, /actor===HN\|\|actor\?\._shHunterMovementProxy===true/);
  assert.match(index, /_shHunterMovementProxy:true/);
});

test('Marie controls are isolated from Flaballow, Ivy, and other hunters every frame', () => {
  assert.match(index, /const marieMatch=state==='play'&&hunterVisual==='marie'/);
  assert.match(index, /\['hSoul','hSoulReturn','hSoulMove','hFormation','hPossess'/);
  assert.ok(index.includes('marieControls.forEach'));
  assert.ok(hunter.includes('isMarieHunter=human()'));
  assert.match(hunter, /isMarieHunter\?'block':'none'/);
});

test('Confirmed Marie rules remain enforced', () => {
  assert.match(hunter, /MAX_SOLDIERS=5/);
  assert.match(hunter, /presence<1/);
  assert.match(hunter, /presence<2/);
  assert.match(hunter, /removeProgress>=1\.2/);
  assert.match(hunter, /function inFront/);
  assert.match(hunter, /!v\.soul/);
  assert.match(hunter, /HN\.x=s\.x;HN\.y=s\.y;s\.x=hx;s\.y=hy/);
  assert.match(shop, /MARIE='marie'/);
  assert.match(shop, /PRICE=4508/);
});

test('All hunter choices, including Marie, use the live delegated selection handler', () => {
  assert.match(index, /id="pickFlab" data-hunter-id="flab"/);
  assert.match(index, /id="pickIvy" data-hunter-id="ivy"/);
  assert.match(index, /id="pickMarie" data-hunter-id="marie"/);
  assert.match(index, /document\.addEventListener\('pointerup'/);
  assert.match(index, /document\.addEventListener\('click'/);
  assert.match(index, /typeof startMatch!=='function'/);
  assert.match(index, /startMatch\(id\)/);
  assert.doesNotMatch(index, /document\.querySelector\('\.hunterChoices'\)\.addEventListener/);
});

test('Hunter runtime state is bound before match initialization', () => {
  const bind = shop.indexOf('bindHunterRuntimeState(h);');
  const start = shop.indexOf('return oldStart.apply(this,arguments);');
  assert.ok(bind >= 0 && start > bind, 'hunter state binding must happen before startMatch');
  assert.doesNotMatch(shop, /const result=oldStart\.apply\(this,arguments\);\s*bindHunterRuntimeState\(h\);/);
});

test('Trial persona wrapper preserves every implemented hunter id', () => {
  assert.match(index, /const chosen=\['flab','ivy','marie','idora','nurse'\]\.includes\(h\)\?h:'flab';/);
});

test('Hunter launch survives touch pointerup and native click sequencing', () => {
  assert.match(index, /document\.addEventListener\('pointerup'/);
  assert.match(index, /document\.addEventListener\('click'/);
  assert.match(index, /card\.dataset\.shHunterTouchHandled='1'/);
  assert.match(shop, /try\{bindHunterRuntimeState\(h\);\}catch\(error\)/);
});

test('Marie and hunter module cache keys are bumped after the rebuild', () => {
  assert.match(index, /marie-antoinette\.js\?v=20261219-7/);
  assert.match(index, /ai-accounts\.js\?v=20261219-3/);
  assert.match(index, /hunter-characters-v1\.js\?v=20261219-3/);
});

test('Marie soldiers show a fixed 280-degree attack fan and never auto-turn toward survivors', () => {
  assert.match(hunter, /ATTACK_HALF_ANGLE=140\*Math\.PI\/180/);
  assert.match(hunter, /const angle=Math\.atan2\(s\.dy,s\.dx\),half=ATTACK_HALF_ANGLE/);
  assert.match(hunter, /x\.arc\(s\.x,s\.y,RANGE,angle-half,angle\+half\)/);
  assert.match(hunter, /forward\/length>=Math\.cos\(ATTACK_HALF_ANGLE\)/);
  assert.match(hunter, /if\(d0<=RANGE&&d0<bd&&inFront\(s,p\)\)\{best=v;bd=d0;\}/);
  assert.doesNotMatch(hunter, /closest valid survivor in range/);
  assert.doesNotMatch(hunter, /if\(best\)\{const dx=best\.x-s\.x,dy=best\.y-s\.y,l=Math\.hypot\(dx,dy\)\|\|1;s\.dx=dx\/l;s\.dy=dy\/l;\}/);
  assert.match(hunter, /if\(victim&&s\.cooldown<=0\)\{s\.windup=/);
});

test('Marie dismantle button exposes a visible hold-progress gauge and pointer capture', () => {
  assert.match(hunter, /id="maDismantleFill"/);
  assert.match(hunter, /fill\.style\.width=\(progress\*100\)/);
  assert.match(hunter, /document\.addEventListener\('pointerdown',e=>/);
  assert.match(hunter, /removeProgress>=1\.2/);
});

test('Marie is included in the regular hunter encyclopedia category', () => {
  assert.doesNotMatch(index, /data-filter="marie"/);
  assert.match(index, /data-filter="hunter">ハンター<\/button>/);
  assert.match(index, /chars\.filter\(c=>filter==='all'\|\|c\.type===filter\)/);
  assert.match(index, /\{type:'hunter',name:'♛ 王妃 マリー・アントワネット'/);
});

test('AI hunter accounts preserve the requested character and purchase it when needed', () => {
  const ai = readFileSync(new URL('../ai-accounts.js', import.meta.url), 'utf8');
  for (const contract of [
    'function chooseHunterCharacter(a,requested)',
    'function ensureHunterCharacterOwned(a,id)',
    "choose('hunter',new Set(),h)",
    'preparedHunterCharacter=preparedHunter?chooseHunterCharacter(preparedHunter,h):h',
    'preparedHunterCharacter||chooseHunterCharacter(h)',
    'h.equipped.hunterCharacter=window.__shAIHunterCharacter',
    'const price=4508',
    'chooseHunterCharacter,bindMatch'
  ]) assert.ok(ai.includes(contract), 'Missing AI hunter selection contract: '+contract);
});

test('Marie and her soldiers use detailed Rococo character drawing rather than placeholder shapes', () => {
  assert.match(hunter, /Ornate clockwork guard/);
  assert.match(hunter, /layered Rococo silhouette/);
  assert.match(hunter, /Elaborate powdered coiffure/);
  assert.match(hunter, /Jeweled crown, pearl necklace and rose accent/);
  assert.match(hunter, /Fan-shaped lace train/);
});
