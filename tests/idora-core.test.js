/* Focused regression tests for the isolated Idora gameplay subsystem.
 * Includes current hit-stun and hunter-control regression contracts.
 * Run with: node --test tests/idora-core.test.js
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'idora.js'), 'utf8');
const integrationSource = fs.readFileSync(path.join(__dirname, '..', 'idora-integration.js'), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox, { filename: 'idora.js' });
const Idora = sandbox.window.SoulHuntIdora;

function freshState() {
  const state = Idora.createState();
  Idora.start(state, 100, 120);
  return state;
}

test('start creates a separately positioned original follower', () => {
  const state = freshState();
  assert.equal(state.active, true);
  assert.equal(state.body.x, 100);
  assert.equal(state.body.y, 120);
  assert.equal(state.body.soulX, state.body.x);
  assert.equal(state.body.soulY, state.body.y);
  assert.ok(state.companion);
  assert.notEqual(state.companion.x, state.body.x);
  assert.notEqual(state.companion.y, state.body.y);
  assert.notEqual(state.companion.id, state.body.id);
});

test('followers receive a bounded emergence animation window when created', () => {
  const state = freshState();
  assert.equal(state.companion.spawnStartedAt, state.elapsed);
  assert.ok(state.companion.spawnDuration > 0.5 && state.companion.spawnDuration <= 1.2);
  Idora.tick(state, 45);
  const follower = Idora.createParasite(state, { id: 'spawn-host', x: 180, y: 140 });
  assert.ok(follower);
  assert.equal(follower.spawnStartedAt, state.elapsed);
  assert.ok(follower.spawnDuration > 0.5 && follower.spawnDuration <= 1.2);
});

test('created walls include a short formation animation without changing lifetime', () => {
  const state = freshState();
  const wall = Idora.createWall(state, state.body.id, 240, 260, 0);
  assert.ok(wall);
  assert.equal(wall.formedAt, state.elapsed);
  assert.ok(wall.formDuration > 0.5 && wall.formDuration <= 1);
  assert.equal(wall.expiresAt - state.elapsed, Idora.CONFIG.idoraWallDuration);
});

test('soul separation is independent for body and follower', () => {
  const state = freshState();
  const bodyBefore = { x: state.body.x, y: state.body.y };
  const followerBefore = { x: state.companion.x, y: state.companion.y };

  assert.equal(Idora.toggleSoul(state, state.companion.id), true);
  state.companion.soulX += 90;
  state.companion.soulY += 35;

  assert.equal(state.body.x, bodyBefore.x);
  assert.equal(state.body.y, bodyBefore.y);
  assert.equal(state.companion.x, followerBefore.x);
  assert.equal(state.companion.y, followerBefore.y);
  assert.equal(state.companion.soulActive, true);
  assert.equal(state.body.soulActive, false);

  assert.equal(Idora.toggleSoul(state, state.body.id), true);
  assert.equal(state.body.soulActive, true);
  assert.equal(state.companion.soulActive, true);
});

test('soul position is retained after returning and re-entering soul form', () => {
  const state = freshState();
  const follower = state.companion;
  const bodyPosition = { x: follower.x, y: follower.y };
  assert.equal(Idora.toggleSoul(state, follower.id), true);
  follower.soulX = 420;
  follower.soulY = 360;
  assert.equal(Idora.toggleSoul(state, follower.id), true);
  assert.equal(follower.soulX, 420);
  assert.equal(follower.soulY, 360);
  assert.equal(follower.x, bodyPosition.x);
  assert.equal(follower.y, bodyPosition.y);
  assert.equal(Idora.toggleSoul(state, follower.id), true);
  assert.equal(follower.soulX, 420);
  assert.equal(follower.soulY, 360);
});

test('explicit soul return moves the spirit back to its own body position', () => {
  const state = freshState();
  const follower = state.companion;
  assert.equal(Idora.toggleSoul(state, follower.id), true);
  follower.soulX = 480;
  follower.soulY = 390;
  assert.equal(Idora.returnSoulToBody(state, follower.id), true);
  assert.equal(follower.soulActive, false);
  assert.equal(follower.soulX, follower.x);
  assert.equal(follower.soulY, follower.y);
  assert.equal(Idora.returnSoulToBody(state, follower.id), false);
});

test('control transfer selects the follower without moving the mother body', () => {
  const state = freshState();
  const before = { x: state.body.x, y: state.body.y };
  assert.equal(Idora.switchControl(state, state.companion.id), true);
  assert.equal(state.controlledId, state.companion.id);
  assert.equal(state.body.controlled, false);
  assert.equal(state.companion.controlled, true);
  assert.equal(state.body.x, before.x);
  assert.equal(state.body.y, before.y);
});

test('2.2s hit stun blocks a second attack even after the 1s attack cooldown expires', () => {
  const state = freshState();
  const follower = state.companion;
  const target = { id: 's1', x: follower.x + 20, y: follower.y, hp: 2 };
  let damageCalls = 0;

  assert.equal(Idora.switchControl(state, follower.id), true);
  Idora.tick(state, Idora.CONFIG.controlSwitchCooldown + 0.01);
  assert.equal(
    Idora.attack(state, follower.id, target, () => { damageCalls += 1; return true; }, target.id),
    true
  );
  assert.equal(damageCalls, 1);
  assert.equal(follower.hitStun, 2.2);
  assert.equal(follower.attackCooldown, Idora.CONFIG.attackCooldown);
  assert.equal(Idora.switchControl(state, state.body.id), false);

  Idora.tick(state, Idora.CONFIG.attackCooldown + 0.01);
  assert.equal(follower.attackCooldown, 0);
  assert.ok(follower.hitStun > 1.1 && follower.hitStun < 1.3);
  // The ordinary cooldown has elapsed, but the separate 2.2s hit stun
  // must still reject attack input and must not apply damage a second time.
  assert.equal(
    Idora.attack(state, follower.id, target, () => { damageCalls += 1; return true; }, target.id),
    false
  );
  assert.equal(damageCalls, 1);

  Idora.tick(state, follower.hitStun + 0.01);
  assert.equal(follower.hitStun, 0);
  assert.equal(
    Idora.attack(state, follower.id, target, () => { damageCalls += 1; return true; }, target.id),
    true
  );
  assert.equal(damageCalls, 2);
});

test('wall creation uses the selected actor position, not the mother position', () => {
  const state = freshState();
  const follower = state.companion;
  const wallX = follower.x + 11;
  const wallY = follower.y + 7;
  const wall = Idora.createWall(state, follower.id, wallX, wallY, Math.PI / 2);
  assert.ok(wall);
  assert.equal(wall.ownerId, follower.id);
  assert.equal(wall.x, wallX);
  assert.equal(wall.y, wallY);
  assert.equal(wall.angle, Math.PI / 2);
});

test('switching is rejected during cooldown and resumes after ticking', () => {
  const state = freshState();
  assert.equal(Idora.switchControl(state, state.companion.id), true);
  assert.equal(Idora.switchControl(state, state.body.id), false);
  Idora.tick(state, Idora.CONFIG.controlSwitchCooldown + 0.01);
  assert.equal(Idora.switchControl(state, state.body.id), true);
  assert.equal(state.controlledId, state.body.id);
});

test('Idora soul input is not auto-steered by the legacy Ivy update', () => {
  assert.match(integrationSource, /HN\.soul = false;[\s\S]*oldUpdate\.apply\(this, arguments\)/);
  assert.match(integrationSource, /root\.moveHunterSoul\(oldX, oldY, speed, dt\)/);
});

test('AI follower following is advanced once by the shared update wrapper', () => {
  const aiBlock = integrationSource.slice(
    integrationSource.indexOf('  function aiDecision(dt) {'),
    integrationSource.indexOf('  function createButton', integrationSource.indexOf('  function aiDecision(dt) {'))
  );
  assert.doesNotMatch(aiBlock, /followActors\(dt\)/);
});

test('Idora UI is hidden and legacy controls are restored outside its match', () => {
  assert.match(integrationSource, /if \(!active\(\)\) \{[\s\S]*?refreshUI\(\);[\s\S]*?oldUpdate\.apply/);
  assert.match(integrationSource, /legacyControlDisplay\.delete\(id\)/);
  assert.match(integrationSource, /game\.ui\.style\.setProperty\('display', show \? 'grid' : 'none', 'important'\)/);
});

test('Idora management HUD (preaching/follower count) is visible only to the hunter', () => {
  assert.match(integrationSource, /const show = active\(\) && playerRole === 'hunter'/);
  assert.match(integrationSource, /const statusDisplay = show \? 'block' : 'none'/);
  assert.match(integrationSource, /if \(show\) \{[\s\S]*?statusText = '操作：'[\s\S]*?' \/ 信者：'/);
});

test('manual Ivy soul form does not auto-return at the legacy body-distance boundary', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(source, /if\(playerRole!=='hunter'&&d\(\{x:HN\.sx,y:HN\.sy\},HN\)>HN\.range\)/);
});

test('Idora hunter control panel is lifted clear of the bottom gesture edge', () => {
  assert.match(integrationSource, /safe-area-inset-bottom/);
  assert.ok(integrationSource.includes("'bottom', 'max(12px, env(safe-area-inset-bottom))'"));
  assert.match(integrationSource, /setImportantStyle\(game\.ui, 'overscroll-behavior', 'contain'\)/);
});

test('Idora AI uses the same wind-up attack cycle and supports chair pickup/seat objectives', () => {
  assert.match(integrationSource, /attackControlled\(\);/);
  assert.match(integrationSource, /advanceControlledAttack\(dt\);/);
  assert.match(integrationSource, /getHunterObjective\?\.\(\)/);
  assert.match(integrationSource, /tryHunterPickup\?\.\(\)/);
  assert.match(integrationSource, /getHunterChairTarget\?\.\(\)/);
  assert.match(integrationSource, /tryHunterSeat\?\.\(\)/);
});

test('Idora follower can receive Offense tackle knockback', () => {
  assert.match(integrationSource, /function applyOffenseTackle\(/);
  assert.match(integrationSource, /function advanceOffenseTackle\(/);
  const source = fs.readFileSync(path.join(__dirname, '..', 'survivor-characters-v1.js'), 'utf8');
  assert.match(source, /idoraRuntime\.applyOffenseTackle\?\.\(push,dirX,dirY\)/);
});

test('Idora integration shares hunter attack geometry and uses obstacle-aware follower routing', () => {
  assert.match(integrationSource, /root\.hunterAttackGeometry\(v, origin\.x, origin\.y, facingX, facingY\)/);
  assert.match(integrationSource, /root\.aiFindPath\(proxy, target, proxy\)/);
  assert.match(integrationSource, /chaseCountdown/);
  assert.match(integrationSource, /追尾開始まで|宿主追尾/);
  assert.match(integrationSource, /addEventListener\('pointerdown'/);
  assert.doesNotMatch(integrationSource, /game\.state\.marks\.filter\(m => m\.active\)/);
});

test('hunter attack control is exposed for follower actors, not the mother body', () => {
  assert.match(integrationSource, /const attackVisible = !!\(show && a && a\.kind !== 'body'\)/);
  assert.match(integrationSource, /setButton\('hAttack', attackVisible, attackLabel, attackReady\)/);
});

test('Idora reuses shared hunter attack and soul controls with a bottom-center gauge HUD', () => {
  assert.match(integrationSource, /getElementById\('hunterSkills'\)/);
  assert.match(integrationSource, /getElementById\('hAttack'\)/);
  assert.match(integrationSource, /getElementById\('hSoul'\)/);
  assert.match(integrationSource, /getElementById\('hSoulReturn'\)/);
  assert.match(integrationSource, /left:50%;bottom:max\(14px,env\(safe-area-inset-bottom\)\)/);
  assert.match(integrationSource, /returnSoulToBody\(game\.state, a\.id\)/);
});


test('Idora return cooldown blocks preaching for one full second', () => {
  assert.match(integrationSource, /game\.conveyBlockedUntil = game\.state\.elapsed \+ 1/);
  assert.match(integrationSource, /conveyRemaining <= 0 &&/);
  assert.match(integrationSource, /伝道 ' \+ Math\.ceil\(conveyRemaining\)/);
});

test('Idora wall placement shows a preview at the exact wall collision dimensions', () => {
  assert.match(integrationSource, /function wallPlacementFor/);
  assert.match(integrationSource, /width: 112, thickness: 22/);
  assert.match(integrationSource, /壁の設置位置/);
  assert.match(integrationSource, /preview\.x, preview\.y/);
});

test('Idora attack uses a visible wind-up and does not show its attack sector continuously', () => {
  assert.match(integrationSource, /phase: 'windup', actorId: a\.id/);
  assert.match(integrationSource, /function advanceControlledAttack/);
  assert.match(integrationSource, /game\.attack\?\.phase === 'windup'/);
  assert.doesNotMatch(integrationSource, /const soulPosition = actorPosition\(controlled\);[\s\S]{0,700}x\.arc\(soulPosition/);
});

test('Idora follower artwork stays fixed-facing while movement path uses cached waypoints', () => {
  assert.match(integrationSource, /Keep the portrait-facing sprite fixed/);
  assert.doesNotMatch(integrationSource, /x\.rotate\(facing\)/);
  assert.match(integrationSource, /root\.aiFindPath\(proxy, target, proxy\)/);
  assert.match(integrationSource, /path\.repathAt = now \+ \.85/);
});

test('Idora separates hit-control lock from shared hunter re-attack cooldown', () => {
  assert.match(integrationSource, /HN\.attackRecovery = Math\.max\(0, Number\(a\.attackCooldown\) \|\| 0, attackCycleRemaining\)/);
  assert.match(integrationSource, /!followerMovementLocked\(a\)/);
  assert.match(integrationSource, /再攻撃まで ' \+ attackCooldown\.toFixed\(1\) \+ '秒'/);
  assert.match(integrationSource, /const attackReady = !!\(attackVisible && !hitStunned && attackCooldown <= 0/);
  assert.match(integrationSource, /操作硬直 /);
  assert.match(integrationSource, /attack\.duration = attackCooldownSeconds\(\)/);
  assert.doesNotMatch(integrationSource, /a\.attackRecovery/);
});

test('Idora wall placement is confirmed in a dedicated mode at the exact soul anchor', () => {
  assert.match(integrationSource, /Walls are anchored to this actor's separated soul coordinates/);
  assert.match(integrationSource, /a\.soulInitialized && Number\.isFinite\(a\.soulX\) && Number\.isFinite\(a\.soulY\)/);
  assert.match(integrationSource, /return \{ x: pos\.x, y: pos\.y, angle: game\.wallAngle/);
  assert.match(integrationSource, /game\.wallPlacementActive = true/);
  assert.match(integrationSource, /function cancelWallPlacement\(\)/);
  assert.match(integrationSource, /const preview = game\.wallPlacementActive \? wallPlacementFor\(controlled\) : null/);
  assert.match(integrationSource, /const wall = Idora\.createWall\(game\.state, a\.id, preview\.x, preview\.y, preview\.angle\)/);
});

const indexSource = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('Flaballow and Ivy keep attack, soul, and soul-return controls visible', () => {
  const block = indexSource.slice(indexSource.indexOf('function updateHunterSkillLabels()'),
    indexSource.indexOf('function startMatch(h)'));
  assert.match(block, /\['hSoul','hSoulReturn','hAttack'\]/);
  assert.match(block, /soulReturn\.style\.setProperty\('display'/);
  assert.match(block, /returnAvailable/);
});

test('AI survivor soul state has one owner and cannot flicker each frame', () => {
  const decision = indexSource.slice(indexSource.indexOf('window.aiSurvivorDecision=function(dt)'),
    indexSource.indexOf('window.survivorKeepMovingDuringAttack=function(dt)'));
  assert.doesNotMatch(decision, /if\(S\.soul\)\{S\.soul=false/);
  const movement = indexSource.slice(indexSource.indexOf('window.survivorKeepMovingDuringAttack=function(dt)'),
    indexSource.indexOf('// ===== CPU hunter'));
  assert.match(movement, /soulRearm/);
  assert.match(movement, /soulReentryCD=3\.0/);
});

test('Idora only owns shared hunter controls while active and restores them after exit', () => {
  assert.match(integrationSource, /const legacyCoreControlState = new Map\(\)/);
  assert.match(integrationSource, /function captureLegacyCoreControls\(\)/);
  assert.match(integrationSource, /function restoreLegacyCoreControls\(\)/);
  const core = integrationSource.slice(integrationSource.indexOf('// These three controls are shared with Flaballow/Ivy.'),
    integrationSource.indexOf("setButton('idoraConvey'"));
  assert.match(core, /if \(show\) \{[\s\S]*captureLegacyCoreControls\(\)/);
  assert.match(core, /setButton\('hAttack'/);
  assert.match(core, /setButton\('hSoul'/);
  assert.match(core, /setButton\('hSoulReturn'/);
  assert.match(core, /\} else \{\s*restoreLegacyCoreControls\(\)/);
});

test('Idora integration rejects attack input and disables attack UI during hit stun', () => {
  assert.match(integrationSource, /a\.attackCooldown > 0 \|\| Number\(a\.hitStun\) > 0/);
  assert.match(integrationSource, /f\.attackCooldown > 0 \|\| Number\(f\.hitStun\) > 0/);
  assert.match(integrationSource, /attackVisible && !hitStunned && attackCooldown <= 0/);
  assert.match(integrationSource, /操作硬直 /);
});

test('Idora integration restores legacy hunter controls and captures their soul actions', () => {
  assert.match(integrationSource, /Restore the exact previous inline display even when switching directly/);
  assert.match(integrationSource, /invokeIdoraControl\('hSoul', hunterSoulToggle\)/);
  assert.match(integrationSource, /invokeIdoraControl\('hSoulReturn', returnHunterSoulToBody\)/);
  assert.match(integrationSource, /setImportantStyle\(game\.ui, 'grid-template-columns', 'minmax\(0, 1fr\)'\)/);
  assert.match(integrationSource, /Attack overlap Convey/);
});


test('survivor HP roster overrides legacy hidden HUD state during a match', () => {
  assert.match(indexSource, /roster\.style\.setProperty\('display',active\?'flex':'none','important'\)/);
  assert.match(indexSource, /soul-hunt-survivor-roster-restore-v1/);
  assert.match(indexSource, /body\.soul-hunt-in-match #ui78-hunter-roster/);
});

test('Idora hunter controls size the panel to the available viewport and contain its grid children', () => {
  assert.match(integrationSource, /min\(62dvh, calc\(100dvh - 24px\), 520px\)/);
  assert.match(integrationSource, /setImportantStyle\(game\.ui, 'grid-auto-rows', 'minmax\(40px, auto\)'\)/);
  assert.match(integrationSource, /setImportantStyle\(game\.ui, 'overflow-x', 'hidden'\)/);
  assert.match(integrationSource, /'box-sizing','overscroll-behavior','touch-action'/);
});


test('Idora follower forward attack sectors and 60-unit range rings are drawn continuously', () => {
  assert.match(integrationSource, /Always show the real forward attack area for every living doll/);
  assert.match(integrationSource, /Idora\.allFollowers\(game\.state\)\.filter\(f => f\.alive\)/);
  assert.match(integrationSource, /x\.arc\(origin\.x, origin\.y, attackRange, facing - halfAngle, facing \+ halfAngle\)/);
  assert.match(integrationSource, /x\.arc\(origin\.x, origin\.y, attackRange, 0, Math\.PI \* 2\)/);
});

test('Idora attack, soul, and soul-return controls stay owned by the hunter skill panel', () => {
  assert.match(indexSource, /panel\.style\.setProperty\('z-index','48','important'\)/);
  assert.match(indexSource, /\['hAttack','hSoul','hSoulReturn'\]\.forEach\(\(id,index\)=>/);
  assert.match(indexSource, /\['position','relative'\].*\['width','100%'\]/s);
  assert.match(indexSource, /activeKey==='hunter:idora'\?\[\]:\['hSoul','hSoulReturn','hAttack'\]/);
  assert.match(indexSource, /innerWidth<=520\?'minmax\(0,1fr\)'/);
});


test('Idora uses one authoritative panel layout without a competing alignment loop', () => {
  assert.doesNotMatch(indexSource, /sh-idora-all-controls-panel-alignment-v3/);
  assert.match(integrationSource, /setImportantStyle\(game\.ui, 'grid-template-columns', 'minmax\(0, 1fr\)'\)/);
  assert.match(integrationSource, /setImportantStyle\(game\.ui, 'z-index', '80'\)/);
  assert.match(integrationSource, /setImportantStyle\(game\.ui, 'align-content', 'start'\)/);
  assert.match(integrationSource, /setImportantStyle\(game\.ui, 'overflow-y', 'auto'\)/);
});

test('Idora range overlay matches the base canvas DPR and camera transform', () => {
  assert.match(integrationSource, /const dpr = Math\.min\(2, Number\(root\.devicePixelRatio\) \|\| 1\)/);
  assert.match(integrationSource, /x\.setTransform\(dpr \* camera\.zoom, 0, 0, dpr \* camera\.zoom,/);
  assert.match(integrationSource, /-dpr \* camera\.cx \* camera\.zoom/);
  assert.match(integrationSource, /-dpr \* camera\.cy \* camera\.zoom/);
});

test('Idora followers cannot move during attack cooldown, hit stun, windup, or recovery', () => {
  assert.match(integrationSource, /function followerMovementLocked\(a\)/);
  assert.match(integrationSource, /Number\(a\.hitStun\) > 0 \|\| Number\(a\.attackCooldown\) > 0/);
  assert.match(integrationSource, /attack\.phase === 'windup' \|\| attack\.phase === 'recovery'/);
  assert.match(integrationSource, /f\.movementState === 'auto' && !followerMovementLocked\(f\)/);
  assert.match(integrationSource, /f\.movementState === 'returning' && !followerMovementLocked\(f\)/);
  assert.match(integrationSource, /prey\.distance > Idora\.CONFIG\.attackRange && !followerMovementLocked\(controlled\)/);
  assert.match(integrationSource, /!followerMovementLocked\(a\).*game\.attack\?\.phase !== 'recovery'/);
});


test('AI Idora can create a tactical wall without reducing its attack or movement loop', () => {
  assert.match(integrationSource, /function maybeCreateAIWall\(s, owner, prey\)/);
  assert.match(integrationSource, /maybeCreateAIWall\(s, controlled, prey\)/);
  assert.match(integrationSource, /s\.aiWallCooldownUntil = s\.elapsed \+ 9/);
  assert.match(integrationSource, /Idora\.createWall\(s, owner\.id, wallX, wallY/);
  assert.match(integrationSource, /moveActor\(controlled, prey\.v, Idora\.CONFIG\.followerSpeed, dt\)/);
  assert.match(integrationSource, /attackControlled\(\)/);
});

test('Idora HUD refresh is throttled independently of simulation updates', () => {
  assert.match(integrationSource, /function refreshUI\(force = false\)/);
  assert.match(integrationSource, /now - game\.lastUiRefreshAt < 100/);
  assert.match(integrationSource, /Idora\.tick\(game\.state, dt\)/);
  assert.match(integrationSource, /followActors\(dt\)/);
});

test('Idora target selection uses the currently controlled soul position without sorting allocations', () => {
  assert.match(integrationSource, /const pos = actorPosition\(origin\) \|\| origin/);
  assert.doesNotMatch(integrationSource.slice(
    integrationSource.indexOf('  function nearestSurvivor'),
    integrationSource.indexOf('  function followerMovementLocked')
  ), /\.map\(|\.sort\(/);
});

test('Idora explicitly clears Marie hidden attributes when reclaiming shared controls', () => {
  assert.match(integrationSource, /const isVisible = show && visible;/);
  assert.match(integrationSource, /el\\.hidden = !isVisible;/);
  assert.match(integrationSource, /setImportantStyle\\(el, 'display', isVisible \\? 'inline-flex' : 'none'\\)/);
  assert.match(integrationSource, /setButton\\('hAttack', attackVisible/);
  assert.match(integrationSource, /setButton\\('hSoul', !!a/);
  assert.match(integrationSource, /setButton\\('hSoulReturn', !!\\(a && a\\.soulActive\\)/);
});
