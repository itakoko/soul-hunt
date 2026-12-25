/* Soul Hunt - Idora (Primeval Mother) isolated gameplay subsystem.
 * This module is deliberately isolated from the existing Flaballow/Ivy hunter state.
 * Integration points are exposed through window.SoulHuntIdora; this file does not
 * replace the shared hunter state or mutate existing survivor/hunter prototypes.
 */
(function (root) {
  'use strict';
  if (root.SoulHuntIdora) return;

  const CONFIG = Object.freeze({
    id: 'idora',
    name: '原初の母',
    realName: 'イドーラ',
    clueCost: 4508,
    attackRange: 60,
    attackHitStun: 2.2,
    attackCooldown: 1,
    parasiteCooldown: 45,
    idoraWallCost: 25,
    followerWallCost: 40,
    idoraWallDuration: 15,
    followerWallDuration: 8,
    presence1FollowerWallCost: 25,
    presence1FollowerWallDuration: 12,
    presence2IdoraWallDuration: 22,
    idoraGaugeInterval: 25,
    idoraGaugeGain: 30,
    followerGaugeGain: 15,
    hitGaugeGain: 25,
    transferGauge: 25,
    followerSpeedBonusPresence2: 7,
    followerPalletBreakBonusPresence2: 7,
    allyRemovalSeconds: 7,
    maxGauge: 100,
    bodySpeed: 230,
    followerSpeed: 140,
    maxFollowers: 4,
    controlRangeBaseMeters: 43,
    controlRangePresence2Meters: 60,
    controlSwitchCooldown: 2,
    controlRangeGraceSeconds: 3
  });

  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Number(n) || 0));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const makeActor = (id, kind, x, y, gauge) => ({
    id, kind, x, y, dirX: 1, dirY: 0, gauge,
    hostId: null, controlled: false, alive: true,
    soulActive: false, soulX: x, soulY: y, soulInitialized: false,
    movementState: kind === 'body' ? 'controlled' : 'idle',
    moveIntentX: 0, moveIntentY: 0, rangeOutsideTime: 0,
    attackCooldown: 0, hitStun: 0, supportCooldown: 0,
    createdAt: 0, lastAttackAt: 0, removalProgress: 0,
    spawnStartedAt: -999, spawnDuration: 0.9
  });

  function createState() {
    return {
      version: 1,
      active: false,
      presence: 0,
      elapsed: 0,
      nextPassiveAt: 25,
      nextId: 1,
      body: makeActor('idora-body', 'body', 0, 0, 50),
      companion: null,
      followers: [],
      controlledId: null,
      controlCooldowns: Object.create(null),
      controlSwitchCooldown: 0,
      parasiteCooldown: 0,
      walls: [],
      marks: [],
      retainedHostGauges: Object.create(null),
      eliminatedCount: 0,
      parasitizedCount: 0,
      selectedHostId: null,
      events: []
    };
  }

  function emit(state, type, detail) {
    state.events.push({ type, detail: detail || {}, at: state.elapsed });
    if (state.events.length > 80) state.events.splice(0, state.events.length - 80);
  }
  function actorById(state, id) {
    if (state.body.id === id) return state.body;
    if (state.companion && state.companion.id === id) return state.companion;
    return state.followers.find(f => f.id === id) || null;
  }
  function allFollowers(state) {
    return (state.companion ? [state.companion] : []).concat(state.followers);
  }
  function hostFollower(state, hostId) {
    return state.followers.find(f => f.hostId === hostId && f.alive) || null;
  }
  function removalSeconds(state, self = true) {
    if (!self) return CONFIG.allyRemovalSeconds;
    const eliminated = clamp(state.eliminatedCount, 0, 3);
    const base = [35, 25, 20, 15][eliminated];
    const parasitized = clamp(state.parasitizedCount, 0, 4);
    const reduction = [0, 0, 10, 15, 15][parasitized];
    return Math.max(5, base - reduction);
  }
  function addFollower(state, hostId, x, y, gauge, companion = false) {
    if (!companion && state.followers.length >= CONFIG.maxFollowers) return null;
    const id = 'idora-follower-' + state.nextId++;
    const follower = makeActor(id, companion ? 'companion' : 'parasite', x, y, clamp(gauge, 0, 100));
    follower.hostId = hostId || null;
    follower.createdAt = state.elapsed;
    follower.spawnStartedAt = state.elapsed;
    follower.spawnDuration = companion ? 0.82 : 1.05;
    if (companion) state.companion = follower;
    else state.followers.push(follower);
    return follower;
  }

  function start(state, x, y) {
    Object.assign(state, createState());
    state.active = true;
    state.body.x = Number(x) || 0;
    state.body.y = Number(y) || 0;
    // Before the first soul separation, the soul anchor is the body's spawn point.
    state.body.soulX = state.body.x;
    state.body.soulY = state.body.y;
    state.body.createdAt = state.elapsed;
    // Spawn the original follower beside Idora, not on the same coordinates.
    // It stays independently positioned until it actually leaves its control radius.
    state.companion = addFollower(state, null, state.body.x + 42, state.body.y + 18, state.body.gauge, true);
    state.controlledId = state.body.id;
    state.body.controlled = true;
    emit(state, 'started');
    return state;
  }

  function setPresence(state, level) {
    state.presence = clamp(Math.floor(level), 0, 2);
    emit(state, 'presence', { level: state.presence });
  }

  function createParasite(state, survivor, now = state.elapsed, hostId = survivor && survivor.id) {
    if (!state.active || !survivor || state.parasiteCooldown > 0) return null;
    const resolvedHostId = hostId == null ? survivor.id : hostId;
    if (hostFollower(state, resolvedHostId)) return null;
    if (state.followers.length >= CONFIG.maxFollowers) return null;
    const retainedGauge = Number(state.retainedHostGauges[resolvedHostId]);
    const f = addFollower(state, resolvedHostId, survivor.x, survivor.y, Number.isFinite(retainedGauge) ? retainedGauge : 25, false);
    if (!f) return null;
    state.parasiteCooldown = CONFIG.parasiteCooldown;
    state.parasitizedCount = Math.min(CONFIG.maxFollowers, state.parasitizedCount + 1);
    state.marks.push({ id: 'idora-mark-' + f.id, hostId: resolvedHostId, x: survivor.x, y: survivor.y, followerId: f.id, active: true, createdAt: now });
    emit(state, 'parasite-created', { followerId: f.id, hostId: survivor.id });
    root.SoulHuntIdoraFX?.play('follower');
    return f;
  }

  function removeFollower(state, followerId, reason = 'symbol') {
    const f = state.followers.find(q => q.id === followerId);
    if (!f) return false;
    f.alive = false;
    state.followers = state.followers.filter(q => q.id !== followerId);
    state.parasitizedCount = state.followers.length;
    if (reason === 'symbol') state.marks.forEach(m => { if (m.followerId === followerId) m.active = false; });
    if (state.controlledId === followerId) state.controlledId = state.companion?.id || null;
    emit(state, 'follower-removed', { followerId, reason });
    return true;
  }

  function onHostDamaged(state, hostId) {
    const follower = hostFollower(state, hostId);
    if (!follower) return false;
    state.retainedHostGauges[hostId] = follower.gauge;
    return removeFollower(state, follower.id, 'host-damaged');
  }

  function beginRemoval(state, followerId, removerId, self = false) {
    const f = state.followers.find(q => q.id === followerId && q.alive);
    if (!f) return null;
    return { followerId, removerId, requiredSeconds: removalSeconds(state, self), elapsed: 0, self };
  }
  function advanceRemoval(state, task, dt) {
    if (!task || !Number.isFinite(dt) || dt <= 0) return false;
    task.elapsed = Math.min(task.requiredSeconds, task.elapsed + dt);
    if (task.elapsed >= task.requiredSeconds) return removeFollower(state, task.followerId, 'symbol');
    return false;
  }

  function toggleSoul(state, actorId) {
    const a = actorById(state, actorId);
    if (!state.active || !a || !a.alive) return false;
    if (!a.soulActive) {
      if (!a.soulInitialized) { a.soulX = a.x; a.soulY = a.y; a.soulInitialized = true; }
      a.soulActive = true;
      emit(state, 'soul-separated', { actorId: a.id, x: a.soulX, y: a.soulY });
      return true;
    }
    // The soul returns to the actor's unchanged body position; the body never teleports.
    a.soulActive = false;
    // Keep the separated soul coordinates: the next soul-form activation resumes here.
    emit(state, 'soul-returned', { actorId: a.id, x: a.soulX, y: a.soulY });
    return true;
  }

  function returnSoulToBody(state, actorId) {
    const a = actorById(state, actorId);
    if (!state.active || !a || !a.alive || !a.soulActive) return false;
    // Explicit return is different from merely toggling soul mode off:
    // move the separated spirit back to its own body before merging it.
    a.soulX = a.x;
    a.soulY = a.y;
    a.soulInitialized = true;
    a.soulActive = false;
    emit(state, 'soul-returned-to-body', { actorId: a.id, x: a.x, y: a.y });
    return true;
  }

  function switchControl(state, followerId) {
    const f = actorById(state, followerId);
    if (!state.active || !f || !f.alive || state.controlSwitchCooldown > 0) return false;
    const current = actorById(state, state.controlledId);
    if (current && (current.hitStun > 0 || current._usingSkill)) return false;
    if (f.kind !== 'body' && f.movementState === 'returning') return false;
    state.controlledId = followerId;
    state.controlSwitchCooldown = CONFIG.controlSwitchCooldown;
    if (current) current.controlled = false;
    f.controlled = true;
    f.movementState = 'controlled';
    f.rangeOutsideTime = 0;
    allFollowers(state).forEach(q => { if (q.id !== followerId) q.controlled = false; });
    state.body.controlled = state.body.id === followerId;
    emit(state, 'control-changed', { followerId, cooldown: CONFIG.controlSwitchCooldown });
    return true;
  }

  function attack(state, followerId, target, applyDamage, targetId = target && target.id, rangeOverride = CONFIG.attackRange) {
    const f = actorById(state, followerId);
    if (!state.active || !f || !f.alive || f.kind === 'body' || !target ||
        f.attackCooldown > 0 || Number(f.hitStun) > 0) return false;
    const allowedRange = Number.isFinite(Number(rangeOverride)) ? Math.max(0, Number(rangeOverride)) : CONFIG.attackRange;
    if (distance(f, target) > allowedRange) return false;
    f.attackCooldown = CONFIG.attackCooldown;
    f.hitStun = CONFIG.attackHitStun;
    f.lastAttackAt = state.elapsed;
    f.gauge = clamp(f.gauge + CONFIG.hitGaugeGain, 0, 100);
    if (f.kind === 'companion') { state.body.gauge = f.gauge; }
    if (typeof applyDamage === 'function' && applyDamage(target, f) === false) {
      f.gauge = clamp(f.gauge - CONFIG.hitGaugeGain, 0, 100);
      if (f.kind === 'companion') state.body.gauge = f.gauge;
      f.attackCooldown = 0;
      f.hitStun = 0;
      return false;
    }
    state.walls.forEach(w => { w.expiresAt = Math.min(w.expiresAt, state.elapsed + 1); });
    const resolvedTargetId = targetId == null ? target.id : targetId;
    if (f.kind === 'parasite') {
      const targetOwnFollower = hostFollower(state, resolvedTargetId);
      if (targetOwnFollower && targetOwnFollower.id !== f.id) {
        state.parasiteCooldown = Math.max(0, state.parasiteCooldown - CONFIG.parasiteCooldown * 0.4);
      }
    }
    emit(state, 'follower-hit', { followerId, targetId: resolvedTargetId, gauge: f.gauge });
    return true;
  }

  function createWall(state, ownerId, x, y, angle, now = state.elapsed) {
    const owner = actorById(state, ownerId);
    if (!state.active || !owner) return null;
    const isBody = owner.kind === 'body';
    const cost = isBody ? CONFIG.idoraWallCost : (state.presence >= 1 ? CONFIG.presence1FollowerWallCost : CONFIG.followerWallCost);
    const sharedGauge = owner.kind === 'companion' || owner.kind === 'body';
    const availableGauge = sharedGauge ? state.body.gauge : owner.gauge;
    if (availableGauge < cost) return null;
    if (sharedGauge) { state.body.gauge = clamp(state.body.gauge - cost, 0, 100); if (state.companion) state.companion.gauge = state.body.gauge; }
    else owner.gauge = clamp(owner.gauge - cost, 0, 100);
    const duration = isBody
      ? (state.presence >= 2 ? CONFIG.presence2IdoraWallDuration : CONFIG.idoraWallDuration)
      : (state.presence >= 1 ? CONFIG.presence1FollowerWallDuration : CONFIG.followerWallDuration);
    owner._usingSkill = true; owner._skillLock = Math.max(Number(owner._skillLock) || 0, 0.35);
    const wall = { id: 'idora-wall-' + state.nextId++, ownerId, x, y, angle: Number(angle) || 0, width: 112, thickness: 22, formedAt: now, formDuration: 0.78, expiresAt: now + duration, solidFor: ['survivor', 'hunter'] };
    state.walls.push(wall);
    emit(state, 'wall-created', { wallId: wall.id, ownerId, duration });
    root.SoulHuntIdoraFX?.play('wall');
    return wall;
  }

  function useSupportSkill(state, followerId, skillName, cooldownSeconds) {
    const f = actorById(state, followerId);
    if (!f || !f.alive || f.kind === 'body' || f.supportCooldown > 0) return false;
    const cd = Math.max(0, Number(cooldownSeconds) || 0);
    f.supportCooldown = cd;
    f._usingSkill = true; f._skillLock = Math.max(Number(f._skillLock) || 0, 0.35);
    allFollowers(state).forEach(other => {
      if (other.id !== f.id) other.supportCooldown += 20;
    });
    emit(state, 'support-skill-used', { followerId, skillName: String(skillName || 'support'), cooldown: cd });
    return true;
  }

  function wallBlocksPoint(state, x, y, actorType = 'survivor', radius = 0) {
    return state.walls.some(w => {
      if (!w.solidFor.includes(actorType)) return false;
      const dx = x - w.x, dy = y - w.y, c = Math.cos(w.angle), sn = Math.sin(w.angle);
      const along = dx * c + dy * sn, across = -dx * sn + dy * c;
      return Math.abs(along) <= w.width / 2 + radius && Math.abs(across) <= w.thickness / 2 + radius;
    });
  }

  function transferGauge(state, fromId, toId) {
    const from = actorById(state, fromId), to = actorById(state, toId);
    if (!from || !to || from === to) return false;
    const sourceGauge = (from.kind === 'companion' || from.kind === 'body') ? state.body.gauge : from.gauge;
    if (sourceGauge < CONFIG.transferGauge || to.kind === 'body' || to.kind === 'companion' || to.gauge > 100 - CONFIG.transferGauge) return false;
    if (from.kind === 'companion' || from.kind === 'body') { state.body.gauge -= CONFIG.transferGauge; if (state.companion) state.companion.gauge = state.body.gauge; }
    else from.gauge -= CONFIG.transferGauge;
    to.gauge = clamp(to.gauge + CONFIG.transferGauge, 0, 100);
    emit(state, 'gauge-transferred', { fromId, toId, amount: CONFIG.transferGauge });
    return true;
  }

  function tick(state, dt) {
    if (!state.active || !Number.isFinite(dt) || dt <= 0) return;
    state.elapsed += dt;
    state.parasiteCooldown = Math.max(0, state.parasiteCooldown - dt);
    state.controlSwitchCooldown = Math.max(0, (Number(state.controlSwitchCooldown) || 0) - dt);
    Object.keys(state.controlCooldowns).forEach(k => state.controlCooldowns[k] = Math.max(0, state.controlCooldowns[k] - dt));
    [state.body].concat(allFollowers(state)).forEach(a => {
      a.attackCooldown = Math.max(0, (Number(a.attackCooldown) || 0) - dt);
      a.hitStun = Math.max(0, (Number(a.hitStun) || 0) - dt);
      a.supportCooldown = Math.max(0, a.supportCooldown - dt);
      a._skillLock = Math.max(0, (Number(a._skillLock) || 0) - dt);
      a._usingSkill = a._skillLock > 0;
    });
    state.walls = state.walls.filter(w => w.expiresAt > state.elapsed);
    while (state.elapsed >= state.nextPassiveAt) {
      state.body.gauge = clamp(state.body.gauge + CONFIG.idoraGaugeGain, 0, 100);
      if (state.companion) state.companion.gauge = state.body.gauge;
      allFollowers(state).forEach(f => { if (f.kind === 'parasite') f.gauge = clamp(f.gauge + CONFIG.followerGaugeGain, 0, 100); });
      state.nextPassiveAt += CONFIG.idoraGaugeInterval;
    }
  }

  const api = Object.freeze({
    CONFIG, createState, start, tick, setPresence, createParasite, removeFollower,
    beginRemoval, advanceRemoval, onHostDamaged, switchControl, toggleSoul, returnSoulToBody, attack, createWall, transferGauge, useSupportSkill,
    actorById, allFollowers, hostFollower, removalSeconds, wallBlocksPoint
  });
  root.SoulHuntIdora = api;
  root.__shIdoraSubsystemLoaded = true;
})(window);
