/* Soul Hunt - Idora match-engine integration.
 * Loaded after the legacy match scripts so it can wrap, rather than rewrite,
 * the Flaballow/Ivy engine. All Idora state remains isolated in SoulHuntIdora.
 */
(function (root) {
  'use strict';
  if (root.__SH_IDORA_INTEGRATION__) return;
  const Idora = root.SoulHuntIdora;
  if (!Idora) throw new Error('Idora subsystem must load before its integration');

  const game = { state: null, removalTask: null, parasiteMode: false, wallAngle: 0, wallPlacementActive: false, ui: null, conveyBlockedUntil: 0, attack: null, updateTicks: 0, lastUpdateDt: 0, attackAdvanceTicks: 0, lastAttackAdvance: null, lastUiRefreshAt: 0, pathSearchesThisTick: 0 };
  const legacyControlDisplay = new Map();
  const legacyCoreControlState = new Map();
  const legacyButtonLayout = new Map();
  const legacyPanelLayout = new Map();
  const active = () => !!game.state && game.state.active && state === 'play' && hunterVisual === 'idora';
  const alive = v => v && v.alive !== false && !v.escaped && !v.down && Number(v.hp) > 0;
  const actor = () => game.state && Idora.actorById(game.state, game.state.controlledId);
  const actorPosition = a => a && a.soulActive ? { x: a.soulX, y: a.soulY } : a;
  const survivors = () => SURVIVORS();
  const byId = id => survivors().find(v => survivorId(v) === id) || null;
  const sayIdora = message => { if (typeof say === 'function') say(message); };

  function syncHunterFromActor() {
    const a = actor();
    if (!a) return;
    HN.x = a.x; HN.y = a.y;
    HN.dirX = a.dirX || 1; HN.dirY = a.dirY || 0;
    HN.attack = 0;
    // Keep the shared hunter HUD's re-attack timer in sync with the actor's
    // normal cooldown; the separate 2.2s hit stun never feeds this timer.
    const attackCycleRemaining = game.attack?.actorId === a.id && game.attack.phase === 'recovery'
      ? Math.max(0, (Number(game.attack.duration) || 0) - (Number(game.attack.elapsed) || 0)) : 0;
    HN.attackRecovery = Math.max(0, Number(a.attackCooldown) || 0, attackCycleRemaining);
    HN.soul = !!a.soulActive; HN.sx = Number.isFinite(a.soulX) ? a.soulX : a.x; HN.sy = Number.isFinite(a.soulY) ? a.soulY : a.y;
    HN.fourControl = false;
    // Idora runs its own wind-up/recovery controller. Keep the legacy
    // hunter attack-state machine idle so the shared update loop cannot
    // advance or cancel Idora's independent attack a second time. The real
    // cooldown remains exposed through HN.attackRecovery and the Idora button.
    HN.attackState = {
      phase: 'idle', targetId: null, elapsed: 0, duration: 0, recovery: 0,
      originX: HN.x, originY: HN.y, hitConfirmed: false
    };
  }
  function syncActorFromHunter() {
    const a = actor();
    if (!a) return;
    if (HN.soul) {
      a.soulActive = true;
      a.soulX = Number.isFinite(HN.sx) ? HN.sx : a.soulX;
      a.soulY = Number.isFinite(HN.sy) ? HN.sy : a.soulY;
    }
    else { a.x = HN.x; a.y = HN.y; a.soulActive = false; /* retain a.soulX/a.soulY for the next activation */ }
    if (Math.hypot(input.x, input.y) > .08) {
      const len = Math.hypot(input.x, input.y);
      a.dirX = input.x / len; a.dirY = input.y / len;
    } else {
      a.dirX = HN.dirX || a.dirX; a.dirY = HN.dirY || a.dirY;
    }
  }
  function nearestSurvivor(origin, excludeId) {
    if (!origin) return null;
    const pos = actorPosition(origin) || origin;
    let nearest = null, nearestDistance = Infinity;
    for (const v of survivors()) {
      if (!alive(v) || survivorId(v) === excludeId) continue;
      const distance = Math.hypot(v.x - pos.x, v.y - pos.y);
      if (distance < nearestDistance) { nearest = v; nearestDistance = distance; }
    }
    return nearest ? { v: nearest, distance: nearestDistance } : null;
  }
  function followerMovementLocked(a) {
    if (!a) return true;
    if (followerTraversalLocked(a)) return true;
    if (Number(a.hitStun) > 0 || Number(a.attackCooldown) > 0) return true;
    const attack = game.attack;
    if (attack && attack.actorId === a.id &&
        (attack.phase === 'windup' || attack.phase === 'recovery')) return true;
    return false;
  }
  function moveActor(a, target, speed, dt) {
    if (!a || !target || !Number.isFinite(dt) || dt <= 0 || followerMovementLocked(a)) return;
    const pos = actorPosition(a);
    const dx = target.x - pos.x, dy = target.y - pos.y, len = Math.hypot(dx, dy);
    if (len < 2) return;
    const proxy = { x: pos.x, y: pos.y };
    const now = Number(game.state?.elapsed) || 0;
    const path = a._idoraPathState || (a._idoraPathState = {
      points: null, index: 0, targetX: NaN, targetY: NaN,
      repathAt: 0, stuckFor: 0, lastX: pos.x, lastY: pos.y
    });
    const targetShifted = !Number.isFinite(path.targetX) ||
      Math.hypot(target.x - path.targetX, target.y - path.targetY) > 84;
    const needsPath = !Array.isArray(path.points) || path.index >= path.points.length ||
      targetShifted || now >= path.repathAt || path.stuckFor > .45;
    // A* can be expensive on the large map. Spread follower/body replans
    // across frames instead of allowing every actor to search in one frame.
    // Existing waypoints remain active while this actor waits for its turn.
    if (needsPath && typeof root.aiFindPath === 'function' && game.pathSearchesThisTick < 2) {
      game.pathSearchesThisTick++;
      path.points = root.aiFindPath(proxy, target, proxy) || [];
      path.index = 0;
      path.targetX = target.x; path.targetY = target.y;
      path.repathAt = now + .85;
      path.stuckFor = 0;
    }
    let waypoint = path.points?.[path.index] || target;
    while (path.points?.[path.index] &&
      Math.hypot(proxy.x - path.points[path.index].x, proxy.y - path.points[path.index].y) < 20) {
      path.index++;
      waypoint = path.points[path.index] || target;
    }
    const mx = waypoint.x - proxy.x, my = waypoint.y - proxy.y;
    const ml = Math.hypot(mx, my);
    if (ml > 1) {
      a.dirX = mx / ml; a.dirY = my / ml;
      if (typeof moveSolid === 'function') moveSolid(proxy, mx / ml, my / ml, speed, dt);
      else if (typeof root.aiMoveSmart === 'function') root.aiMoveSmart(proxy, waypoint, speed, dt, path);
    }
    const moved = Math.hypot(proxy.x - pos.x, proxy.y - pos.y);
    path.stuckFor = moved < Math.max(.6, speed * dt * .08)
      ? path.stuckFor + dt : Math.max(0, path.stuckFor - dt * 2);
    path.lastX = proxy.x; path.lastY = proxy.y;
    if (a.soulActive) { a.soulX = proxy.x; a.soulY = proxy.y; }
    else { a.x = proxy.x; a.y = proxy.y; }
  }
  function controlRangeUnits(f) {
    const meters = game.state?.presence >= 2
      ? Idora.CONFIG.controlRangePresence2Meters
      : Idora.CONFIG.controlRangeBaseMeters;
    return Number(root.__shIdentityVRangeUnits?.(meters)) || meters * 29.6;
  }
  function followTarget(f) {
    if (f.kind === 'companion') return game.state.body;
    return byId(f.hostId);
  }
  function followActors(dt) {
    const s = game.state, body = s.body;
    Idora.allFollowers(s).slice().forEach(f => {
      if (!f.alive || f.id === s.controlledId) return;
      const target = followTarget(f);
      if (!target || (f.kind === 'parasite' && !alive(target))) {
        if (f.kind === 'parasite') Idora.removeFollower(s, f.id, 'host-unavailable');
        return;
      }
      const activePos = actorPosition(f);
      const distance = Math.hypot(target.x - activePos.x, target.y - activePos.y);
      const maxRange = controlRangeUnits(f);

      // A follower switched away while moving keeps that direction (automatic control).
      if (f.movementState === 'auto' && !followerMovementLocked(f)) {
        const intent = Math.hypot(f.moveIntentX || 0, f.moveIntentY || 0);
        if (intent > .01) {
          const active = actorPosition(f);
          const proxy = { x: active.x, y: active.y };
          moveSolid(proxy, f.moveIntentX, f.moveIntentY,
            Idora.CONFIG.followerSpeed * (s.presence >= 2 ? 1.07 : 1), dt);
          if (f.soulActive) { f.soulX = proxy.x; f.soulY = proxy.y; }
          else { f.x = proxy.x; f.y = proxy.y; }
        }
      }

      const currentPosition = actorPosition(f);
      const currentDistance = Math.hypot(target.x - currentPosition.x, target.y - currentPosition.y);
      const stopDistance = f.kind === 'companion' ? 24 : 18;
      // Parasite followers acquire a nearby host after a visible two-second
      // wind-up, then path toward that host instead of remaining idle.
      if (f.kind === 'parasite' && f.movementState === 'idle' &&
          currentDistance > stopDistance && currentDistance <= 260) {
        f.chaseCountdown = Number.isFinite(f.chaseCountdown) ? f.chaseCountdown : 2;
        f.chaseCountdown = Math.max(0, f.chaseCountdown - dt);
        if (f.chaseCountdown <= 0) {
          f.movementState = 'returning';
          f.chaseCountdown = null;
        }
      } else if (f.kind === 'parasite' && currentDistance > 260) {
        f.chaseCountdown = null;
      }
      if (currentDistance > maxRange) {
        f.rangeOutsideTime = (Number(f.rangeOutsideTime) || 0) + dt;
        f.returnCountdown = Math.max(0, Idora.CONFIG.controlRangeGraceSeconds - f.rangeOutsideTime);
        if (f.rangeOutsideTime >= Idora.CONFIG.controlRangeGraceSeconds) {
          f.movementState = 'returning';
          f.returnCountdown = 0;
        }
      } else {
        f.rangeOutsideTime = 0;
        f.returnCountdown = null;
      }

      if (f.movementState === 'returning' && !followerMovementLocked(f)) {
        // Original follower returns to Idora; leech followers return to their host.
        if (currentDistance > stopDistance) {
          moveActor(f, target, Idora.CONFIG.bodySpeed, dt);
        } else {
          f.movementState = 'idle';
          f.moveIntentX = 0; f.moveIntentY = 0; f.rangeOutsideTime = 0;
        }
      }
    });
  }
  function enforceControlledRange(dt) {
    const s = game.state, current = actor();
    if (!s || !current || current.kind === 'body') return;
    const target = followTarget(current);
    if (!target || (current.kind === 'parasite' && !alive(target))) {
      if (current.kind === 'parasite') Idora.removeFollower(s, current.id, 'host-unavailable');
      s.controlledId = s.body.id; s.body.controlled = true; syncHunterFromActor(); return;
    }
    const controlledPosition = actorPosition(current);
    const outside = Math.hypot(target.x - controlledPosition.x, target.y - controlledPosition.y) > controlRangeUnits(current);
    current.rangeOutsideTime = outside ? (Number(current.rangeOutsideTime) || 0) + dt : 0;
    if (current.rangeOutsideTime >= Idora.CONFIG.controlRangeGraceSeconds) {
      current.controlled = false;
      current.movementState = 'returning';
      current.rangeOutsideTime = 0;
      s.controlledId = s.body.id;
      s.body.controlled = true;
      s.controlSwitchCooldown = 0;
      syncHunterFromActor();
      sayIdora('操作範囲外：イドーラ本体へ自動的に操作を戻しました');
    }
  }
  function hitWithFollower(f, target) {
    if (!f || !target || !alive(target) || f.attackCooldown > 0 || Number(f.hitStun) > 0) return false;
    const savedHunter = { x: HN.x, y: HN.y };
    const savedActor = { x: f.x, y: f.y };
    const pos = actorPosition(f);
    if (f.soulActive) { f.x = pos.x; f.y = pos.y; }
    HN.x = pos.x; HN.y = pos.y;
    let ok = false;
    try {
      const sharedRange = typeof root.hunterNormalAttackRange === 'function'
        ? root.hunterNormalAttackRange() : Idora.CONFIG.attackRange;
      ok = Idora.attack(game.state, f.id, target,
        victim => applyHunterDamage(victim, 1), survivorId(target), sharedRange);
    } finally {
      f.x = savedActor.x; f.y = savedActor.y;
      HN.x = savedHunter.x; HN.y = savedHunter.y;
    }
    if (!ok) return false;
    f.attackCooldown = attackCooldownSeconds();
    HN.hitCount = (Number(HN.hitCount) || 0) + 1;
    presence = HN.hitCount >= 5 ? 2 : (HN.hitCount >= 2 ? 1 : 0);
    Idora.setPresence(game.state, presence);
    if (Idora.hostFollower(game.state, survivorId(target))) Idora.onHostDamaged(game.state, survivorId(target));
    sayIdora('信者の攻撃が命中！ 創造ゲージ +' + Idora.CONFIG.hitGaugeGain + '%');
    return true;
  }
  function attackCooldownSeconds() {
    const base = Number(root.SOUL_HUNT_BALANCE?.hunter?.recovery) || Idora.CONFIG.attackCooldown;
    return Math.max(.1, base * (Number(root.__shPersonaEffects?.recovery) || 1));
  }
  function attackControlled() {
    if (!active() || (playerRole !== 'hunter' && playerRole !== 'survivor')) return false;
    const a = actor();
    if (!a || a.kind === 'body') { sayIdora('イドーラ本体は攻撃できません。信者へ操作を切り替えてください'); return false; }
    if (a.attackCooldown > 0 || Number(a.hitStun) > 0 ||
        game.attack?.phase === 'windup' || game.attack?.phase === 'recovery') return false;
    const origin = actorPosition(a);
    const facingLength = Math.hypot(a.dirX || 0, a.dirY || 0) || 1;
    const facingX = (a.dirX || 1) / facingLength;
    const facingY = (a.dirY || 0) / facingLength;
    const range = typeof root.hunterNormalAttackRange === 'function'
      ? root.hunterNormalAttackRange() : Idora.CONFIG.attackRange;
    const candidates = survivors().filter(v => alive(v) &&
      !(a.kind === 'parasite' && survivorId(v) === a.hostId) &&
      (typeof root.hunterAttackGeometry === 'function'
        ? root.hunterAttackGeometry(v, origin.x, origin.y, facingX, facingY)
        : Math.hypot(v.x-origin.x, v.y-origin.y) <= range));
    const victim = candidates.sort((u, v) =>
      Math.hypot(u.x-origin.x,u.y-origin.y)-Math.hypot(v.x-origin.x,v.y-origin.y))[0] || null;
    // Identity V-style: input -> telegraph/wind-up -> hit resolution -> recovery.
    // The same fixed origin and facing are used for the preview and hit check.
    game.attack = {
      phase: 'windup', actorId: a.id, targetId: victim ? survivorId(victim) : null,
      originX: origin.x, originY: origin.y, dirX: facingX, dirY: facingY,
      elapsed: 0, duration: .22, range
    };
    sayIdora(victim ? '攻撃準備！' : '攻撃準備（空振り）');
    refreshUI(true);
    return true;
  }
  function advanceControlledAttack(dt) {
    game.attackAdvanceTicks++;
    game.lastAttackAdvance={dt:Number(dt)||0,phase:game.attack?.phase||null,actorId:actor()?.id||null,actorCooldown:Number(actor()?.attackCooldown)||0};
    const attack = game.attack;
    if (!attack) return;
    if (attack.phase === 'recovery') {
      attack.elapsed += Math.max(0, Number(dt) || 0);
      if (attack.elapsed >= attack.duration) { game.attack = null; refreshUI(true); }
      return;
    }
    if (attack.phase !== 'windup') return;
    attack.elapsed += Math.max(0, Number(dt) || 0);
    if (attack.elapsed < attack.duration) return;
    const a = actor();
    if (a && a.id === attack.actorId && attack.targetId) {
      const target = byId(attack.targetId);
      const stillInSector = target && alive(target) &&
        !(a.kind === 'parasite' && survivorId(target) === a.hostId) &&
        (typeof root.hunterAttackGeometry === 'function'
          ? root.hunterAttackGeometry(target, attack.originX, attack.originY, attack.dirX, attack.dirY)
          : Math.hypot(target.x - attack.originX, target.y - attack.originY) <= attack.range);
      if (stillInSector && hitWithFollower(a, target)) {
        attack.hit = true;
      } else {
        a.attackCooldown = attackCooldownSeconds();
      }
    } else if (a) {
      a.attackCooldown = attackCooldownSeconds();
    }
    attack.phase = 'recovery';
    attack.elapsed = 0;
    attack.duration = attackCooldownSeconds();
    refreshUI(true);
  }
  // Match the player's two wall orientations: horizontal (0) or vertical (90°).
  // The barrier is perpendicular to the hunter-to-survivor approach axis.
  function axisAlignedWallAngle(dx, dy) {
    return Math.abs(dx) >= Math.abs(dy) ? Math.PI / 2 : 0;
  }

  function maybeCreateAIWall(s, owner, prey) {
    if (!s || !owner || !prey || s.elapsed < (Number(s.aiWallCooldownUntil) || 0)) return false;
    if (game.attack || followerMovementLocked(owner)) return false;
    if (prey.distance < 105 || prey.distance > 235) return false;
    const availableGauge = owner.kind === 'body' || owner.kind === 'companion' ? s.body.gauge : owner.gauge;
    const cost = owner.kind === 'body' ? Idora.CONFIG.idoraWallCost :
      (s.presence >= 1 ? Idora.CONFIG.presence1FollowerWallCost : Idora.CONFIG.followerWallCost);
    if (Number(availableGauge) < cost) return false;
    const origin = actorPosition(owner), target = prey.v;
    const dx = target.x - origin.x, dy = target.y - origin.y;
    const length = Math.hypot(dx, dy);
    if (length < 1) return false;
    const ux = dx / length, uy = dy / length;
    // Place the barrier just beyond the survivor's current position, across
    // the likely escape direction, rather than between the hunter and target.
    const wallX = target.x + ux * 42, wallY = target.y + uy * 42;
    if (s.walls.some(w => Math.hypot(w.x - wallX, w.y - wallY) < 145)) return false;
    const wall = Idora.createWall(s, owner.id, wallX, wallY, axisAlignedWallAngle(dx, dy));
    if (!wall) return false;
    s.aiWallCooldownUntil = s.elapsed + 9;
    return true;
  }

  function followerTraversalLocked(f) { return !!(f && (f._idoraPalletBreakState || f._idoraPalletBreaking || f._idoraVaulting)); }
  function followerObstacleBoard(f, target) {
    if (!Array.isArray(boards) || !f || !target) return null;
    const p = actorPosition(f), dx = target.x-p.x, dy = target.y-p.y, len2=dx*dx+dy*dy;
    if (len2<1) return null;
    let best=null, score=Infinity;
    for (const b of boards) {
      if (!b || !b.down || b.broken || b.falling || b.breaking) continue;
      const cx=b.x+b.w/2, cy=b.y+b.h/2;
      const t=Math.max(0,Math.min(1,((cx-p.x)*dx+(cy-p.y)*dy)/len2));
      if(t<=.04||t>=.98)continue;
      const side=Math.hypot(cx-(p.x+dx*t),cy-(p.y+dy*t)), distance=Math.hypot(cx-p.x,cy-p.y);
      if(side<=34&&distance<190&&distance<score){best={board:b,x:cx,y:cy,distance};score=distance;}
    }
    return best;
  }
  function beginFollowerPalletBreak(f, board) {
    if(!f||!board||followerMovementLocked(f)||followerTraversalLocked(f))return false;
    const breakState={board,elapsed:0};
    f._idoraPalletBreakState=breakState;
    f._idoraPalletBreaking=board;
    board.down=true;board.falling=false;board.breaking=true;board.breakElapsed=0;
    f._idoraPathState=null;
    return true;
  }
  function beginFollowerWindowVault(f) {
    if(!f||followerMovementLocked(f)||followerTraversalLocked(f)||typeof root.windowVaultInfo!=='function')return false;
    const info=root.windowVaultInfo(f);if(!info)return false;
    const p=actorPosition(f);
    f._idoraVaulting={sx:p.x,sy:p.y,ex:info.dest.x,ey:info.dest.y,elapsed:0,duration:.92,window:info.window};
    f._idoraPathState=null;return true;
  }
  function updateFollowerTraversal(dt) {
    Idora.allFollowers(game.state).forEach(f=>{
      const breakState=f._idoraPalletBreakState;
      if(breakState){
        const b=breakState.board;
        if(!b||b.broken){
          f._idoraPalletBreakState=null;f._idoraPalletBreaking=null;
        }else{
          // This follower-owned timer is authoritative. Shared hunter pallet
          // handlers may update/reset board.breaking, so do not cancel a
          // follower break merely because those shared flags changed.
          breakState.elapsed=Math.min(1.65,(Number(breakState.elapsed)||0)+Math.max(0,Number(dt)||0));
          b.down=true;b.falling=false;b.breaking=true;b.breakElapsed=breakState.elapsed;
          if(breakState.elapsed>=1.65){
            b.broken=true;b.breaking=false;b.down=false;
            f._idoraPalletBreakState=null;f._idoraPalletBreaking=null;
            f._idoraPathState=null;
          }
        }
      }else if(f._idoraPalletBreaking){
        // Compatibility cleanup for an older in-flight state.
        f._idoraPalletBreaking=null;
      }
      const q=f._idoraVaulting;
      if(q){
        q.elapsed=Math.min(q.duration,q.elapsed+dt);const t=q.elapsed/q.duration,e=t*t*(3-2*t);
        const x=q.sx+(q.ex-q.sx)*e,y=q.sy+(q.ey-q.sy)*e;
        if(f.soulActive){f.soulX=x;f.soulY=y;}else{f.x=x;f.y=y;}
        if(t>=1){f._idoraVaulting=null;f._idoraPathState=null;}
      }
    });
  }
  function aiDecision(dt) {
    if (!active() || playerRole !== 'survivor') return;
    const s = game.state, body = s.body;
    const team = root.soulHuntTeamState;
    const current = actor();
    const carrying = !!team?.isHunterCarrying?.();
    if (carrying) {
      const chair = team?.getHunterChairTarget?.();
      if (chair && current) {
        if (current.soulActive) { Idora.returnSoulToBody(s, current.id); }
        const pos = actorPosition(current);
        if (Math.hypot(chair.x - pos.x, chair.y - pos.y) <= 92) {
          syncHunterFromActor();
          team?.tryHunterSeat?.();
        } else {
          moveActor(current, chair, Idora.CONFIG.bodySpeed, dt);
          syncHunterFromActor();
        }
      }
      return;
    }
    const objective = team?.getHunterObjective?.();
    if (objective?.kind === 'pickup' && current) {
      // A follower must finish its own hit-stun and attack recovery before
      // it can pick up the survivor it just downed. Do not bypass this gate
      // through the team-state pickup API.
      if (followerMovementLocked(current)) return;
      if (current.soulActive) Idora.returnSoulToBody(s, current.id);
      const pos = actorPosition(current);
      if (Math.hypot(objective.x - pos.x, objective.y - pos.y) <= 82) {
        syncHunterFromActor();
        team?.tryHunterPickup?.();
      } else {
        moveActor(current, objective, Idora.CONFIG.bodySpeed, dt);
        syncHunterFromActor();
      }
      return;
    }
    const target = nearestSurvivor(body);
    if (!target) return;
    if (s.parasiteCooldown <= 0 && s.followers.length < Idora.CONFIG.maxFollowers) {
      const host = survivors().filter(alive).find(v => !Idora.hostFollower(s, survivorId(v)));
      if (host) Idora.createParasite(s, host, s.elapsed, survivorId(host));
    }
    const dist = Math.hypot(target.v.x - body.x, target.v.y - body.y);
    if (dist > 190) moveActor(body, target.v, Idora.CONFIG.bodySpeed, dt);
    // The wrapped shared update advances follower following exactly once per frame.
    // Do not advance it here as well: the previous double tick made AI followers
    // move twice as fast and exhausted their range grace period twice as quickly.
    const all = Idora.allFollowers(s).filter(f => f.alive && f.kind !== 'body');
    // Evaluate each follower's nearest prey once. Sorting with a distance
    // callback repeated the full survivor scan several times per AI decision.
    let best = null, bestDistance = Infinity;
    for (const follower of all) {
      const nearest = nearestSurvivor(follower, follower.kind === 'parasite' ? follower.hostId : null);
      const distance = nearest?.distance ?? Infinity;
      if (distance < bestDistance) { best = follower; bestDistance = distance; }
    }
    if (best && best.id !== s.controlledId) Idora.switchControl(s, best.id);
    const controlled = actor();
    if (controlled) {
      const prey = nearestSurvivor(controlled, controlled.kind === 'parasite' ? controlled.hostId : null);
      if (prey) {
        // AI Idora uses the same wall ability as a player hunter. The wall is
        // placed beyond the survivor's position and has a per-match cooldown.
        maybeCreateAIWall(s, controlled, prey);
        if (controlled.kind !== 'body') {
          const obstacle = followerObstacleBoard(controlled, prey.v);
          if (followerTraversalLocked(controlled)) {
            // Finish the follower-owned traversal before resuming chase.
          } else if (obstacle && obstacle.distance <= 92) {
            beginFollowerPalletBreak(controlled, obstacle.board);
          } else if (obstacle && obstacle.distance <= 190) {
            const p=actorPosition(controlled),dx=prey.v.x-p.x,dy=prey.v.y-p.y,len=Math.hypot(dx,dy)||1;
            moveActor(controlled,{x:obstacle.x-dx/len*52,y:obstacle.y-dy/len*52},Idora.CONFIG.followerSpeed,dt);
          } else if ((controlled._idoraPathState?.stuckFor||0)>.35 && beginFollowerWindowVault(controlled)) {
            // The vault animation owns movement until landing.
          } else if (prey.distance > Idora.CONFIG.attackRange && !followerMovementLocked(controlled)) {
            moveActor(controlled, prey.v, Idora.CONFIG.followerSpeed, dt);
          } else if (controlled.attackCooldown <= 0 && prey.distance <= Idora.CONFIG.attackRange &&
                     (!game.attack || (game.attack.phase !== 'windup' && game.attack.phase !== 'recovery'))) {
            const dx = prey.v.x - actorPosition(controlled).x;
            const dy = prey.v.y - actorPosition(controlled).y;
            const len = Math.hypot(dx, dy) || 1;
            controlled.dirX = dx / len; controlled.dirY = dy / len;
            attackControlled();
          }
        }
      }
    }
    syncHunterFromActor();
  }
  function createButton(id, label, handler) {
    const b = document.createElement('button');
    b.type = 'button'; b.id = id; b.textContent = label;
    b.style.cssText = 'position:relative;box-sizing:border-box;width:100%;min-width:0;max-width:100%;white-space:normal;min-height:44px;padding:8px 9px;border:1px solid #bba6e8;border-radius:10px;background:#211a35;color:#fff;font-weight:800;font-size:12px;line-height:1.25;touch-action:manipulation;';
    b.addEventListener('click', handler);
    return b;
  }
  function buildUI() {
    // Idora uses the same hunterSkills panel and built-in core buttons as every
    // other hunter, so the normal button-layout editor can move/resize them.
    const panel = document.getElementById('hunterSkills');
    if (!panel) return;
    panel.querySelectorAll('[data-idora-control]').forEach(el => el.remove());
    const addControl = (id, label, handler) => {
      const runtime = root.SoulHuntCharacterRuntime;
      if (runtime) runtime.registerControl('hunter', 'idora', id, handler);
      const b = createButton(id, label, () => {
        if (runtime) runtime.invokeActiveCharacterControl('hunter', 'idora', id);
        else handler();
      });
      b.dataset.idoraControl = '1';
      b.style.cssText += 'position:static;display:block;width:100%;height:auto;min-height:44px;border-radius:12px;font-size:11px;';
      panel.append(b);
      return b;
    };
    addControl('idoraConvey', '伝道', showFollowers);
    addControl('idoraParasite', '寄生', showHosts);
    addControl('idoraWall', '壁設置モード', createCurrentWall);
    addControl('idoraWallAngle', '壁向き：横', toggleWallAngle);
    addControl('idoraWallCancel', '設置キャンセル', cancelWallPlacement);
    addControl('idoraTransfer', '創造ゲージ移譲', transferGauge);
    const list = document.createElement('div');
    list.id = 'idoraSelectionList';
    list.style.cssText = 'display:none;position:fixed;right:max(10px,env(safe-area-inset-right));top:50%;bottom:auto;transform:translateY(-50%);width:min(320px,calc(100vw - 20px));max-height:min(60vh,360px);overflow:auto;overscroll-behavior:contain;box-sizing:border-box;padding:10px;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;gap:7px;border-radius:14px;z-index:95;background:rgba(12,14,25,.98);border:1px solid #bba6e8;box-shadow:0 12px 38px #000b;pointer-events:auto;';
    document.body.append(list);
    game.ui = panel;
    const status = document.createElement('div'); status.id = 'idoraStatus';
    status.style.cssText = 'position:fixed;right:10px;top:10px;z-index:66;padding:7px 10px;border-radius:9px;background:#090d18eF;border:1px solid #bba6e8;color:#fff;font-size:12px;line-height:1.5;pointer-events:none;display:none;';
    document.body.append(status);
    const gauge = document.createElement('div');
    gauge.id = 'idoraGaugeHUD';
    gauge.style.cssText = 'position:fixed;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:75;width:min(420px,48vw);min-width:190px;pointer-events:none;display:none;';
    gauge.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin:0 2px 4px;color:#f1e9ff;font-size:11px;font-weight:900;text-shadow:0 2px 4px #000">創造ゲージ <span id="idoraGaugeText">0%</span></div><div style="height:13px;overflow:hidden;border:1px solid #e6d8ff99;border-radius:99px;background:#090712dd;box-shadow:0 2px 8px #0008"><div id="idoraGaugeFill" style="height:100%;width:0%;border-radius:99px;background:linear-gradient(90deg,#7050a9,#c8a5ff);transition:width .12s linear"></div></div>';
    document.body.append(gauge);
    const previousSymbol = document.getElementById('idoraSymbolAction'); if (previousSymbol) previousSymbol.remove();
    const symbol = createButton('idoraSymbolAction', '原初の記号', symbolAction);
    symbol.style.cssText += 'position:fixed;right:12px;bottom:215px;z-index:66;display:none;';
    document.body.append(symbol);
  }
  function showPanel(items, label, onPick) {
    const list = document.getElementById('idoraSelectionList');
    if (!list) return;
    list.replaceChildren();
    if (!items.length) { list.style.display = 'none'; sayIdora('操作可能な信者がいません'); return; }
    list.style.display = 'grid';
    const title = document.createElement('div');
    title.textContent = label;
    title.style.cssText = 'grid-column:1/-1;position:static;width:auto;padding:2px 4px 6px;text-align:center;font-size:13px;font-weight:900;line-height:1.45;color:#f3eaff;white-space:pre-line;';
    list.append(title);
    const close = createButton('idoraWheelClose', '閉じる', () => { list.style.display = 'none'; });
    close.style.cssText += 'grid-column:1/-1;position:relative;width:100%;height:auto;min-height:38px;transform:none;border-radius:9px;background:#45365f;font-size:11px;';
    list.append(close);
    items.forEach(item => {
      const b = createButton('idoraPick-' + item.id, item.label, () => {
        onPick(item); list.style.display = 'none';
      });
      const kind = item.actor?.kind;
      const bg = kind === 'body' ? '#59467c' : kind === 'companion' ? '#315e75' : '#563b55';
      b.style.cssText += 'position:relative;left:auto;top:auto;transform:none;width:100%;height:auto;min-height:58px;padding:8px 6px;border-radius:10px;font-size:11px;white-space:pre-line;overflow-wrap:anywhere;background:' + bg + ';';
      list.append(b);
    });
  }
  function toggleControlledSoul() {
    if (!active() || playerRole !== 'hunter') return;
    const a = actor();
    if (!a) return;
    if (a.hitStun > 0) return sayIdora('攻撃命中後の操作硬直中です');
    if (!Idora.toggleSoul(game.state, a.id)) return sayIdora('魂化を切り替えられません');
    if (a.soulActive) {
      HN.soul = true; HN.sx = a.soulX; HN.sy = a.soulY;
      sayIdora((a.kind === 'body' ? 'イドーラ' : '信者') + 'の魂を分離しました');
    } else {
      // A normal toggle preserves the separated soul's last coordinates.
      HN.soul = false; HN.x = a.x; HN.y = a.y;
      HN.sx = a.soulX; HN.sy = a.soulY;
      sayIdora((a.kind === 'body' ? 'イドーラ' : '信者') + 'の魂化を解除しました');
    }
    syncHunterFromActor();
    refreshUI();
  }
  function returnControlledSoul() {
    if (!active() || playerRole !== 'hunter') return false;
    const a = actor();
    if (!a || !a.soulActive || a.hitStun > 0) return false;
    if (!Idora.returnSoulToBody(game.state, a.id)) return false;
    game.conveyBlockedUntil = game.state.elapsed + 1;
    HN.soul = false;
    HN.x = a.x; HN.y = a.y;
    HN.sx = a.x; HN.sy = a.y;
    syncHunterFromActor();
    sayIdora((a.kind === 'body' ? 'イドーラ' : '信者') + 'の魂が本体へ戻りました');
    refreshUI();
    return true;
  }
  function showFollowers() {
    if (!active() || playerRole !== 'hunter' || game.attack?.phase === 'windup' || actor()?.hitStun > 0) return;
    const body = game.state.body;
    const range = controlRangeUnits;
    const items = Idora.allFollowers(game.state).filter(f => {
      if (!f.alive) return false;
      const origin = followTarget(f);
      const pos = actorPosition(f);
      return !!origin && f.movementState !== 'returning' && Math.hypot(origin.x - pos.x, origin.y - pos.y) <= range(f);
    }).map(f => ({
      id: f.id,
      label: f.kind === 'companion' ? '原生信者' : '寄生信者\n' + (byId(f.hostId)?.name || '宿主'),
      actor: f
    }));
    items.unshift({ id: body.id, label: 'イドーラ\n本体', actor: body });
    showPanel(items, '伝道\n操作する存在を選択', item => {
      const current = actor();
      if (current && current.kind !== 'body') {
        const len = Math.hypot(input.x, input.y);
        if (len > .08) {
          current.movementState = 'auto';
          current.moveIntentX = input.x / len;
          current.moveIntentY = input.y / len;
        } else if (current.movementState !== 'returning') {
          current.movementState = 'idle';
          current.moveIntentX = 0; current.moveIntentY = 0;
        }
      }
      if (!Idora.switchControl(game.state, item.id)) return sayIdora('攻撃硬直中・スキル動作中、または伝道クールタイム中です');
      syncHunterFromActor(); refreshUI(); sayIdora('伝道：操作対象を切り替えました');
    });
  }
  function showHosts() {
    if (!active() || playerRole !== 'hunter' || actor()?.hitStun > 0) return;
    const items = survivors().filter(alive).filter(v => !Idora.hostFollower(game.state, survivorId(v)))
      .map(v => ({ id: survivorId(v), label: v.name || v.role || survivorId(v), host: v }));
    game.parasiteMode = true;
    showPanel(items, '寄生するサバイバーを選択（45秒CD）', item => {
      const f = Idora.createParasite(game.state, item.host, game.state.elapsed, survivorId(item.host));
      game.parasiteMode = false;
      if (!f) return sayIdora('寄生できません。クールタイムまたは信者数を確認してください');
      sayIdora('信者を生成しました。原初の記号が残されました');
      refreshUI();
    });
  }
  function wallPlacementFor(a = actor()) {
    if (!a) return null;
    // Walls are anchored to this actor's separated soul coordinates,
    // including while the body is the currently controlled form.
    const pos = a.soulInitialized && Number.isFinite(a.soulX) && Number.isFinite(a.soulY)
      ? { x: a.soulX, y: a.soulY }
      : { x: a.x, y: a.y };
    const gauge = (a.kind === 'body' || a.kind === 'companion') ? game.state.body.gauge : a.gauge;
    const cost = a.kind === 'body' ? Idora.CONFIG.idoraWallCost :
      (game.state.presence >= 1 ? Idora.CONFIG.presence1FollowerWallCost : Idora.CONFIG.followerWallCost);
    const duration = a.kind === 'body'
      ? (game.state.presence >= 2 ? Idora.CONFIG.presence2IdoraWallDuration : Idora.CONFIG.idoraWallDuration)
      : (game.state.presence >= 1 ? Idora.CONFIG.presence1FollowerWallDuration : Idora.CONFIG.followerWallDuration);
    return { x: pos.x, y: pos.y, angle: game.wallAngle, width: 112, thickness: 22,
      cost, duration, gauge: Number(gauge) || 0, ready: Number(gauge) >= cost };
  }
  function createCurrentWall() {
    if (!active() || playerRole !== 'hunter') return;
    const a = actor();
    if (a?.hitStun > 0) return sayIdora('攻撃命中後の操作硬直中です');
    if (!game.wallPlacementActive) {
      game.wallPlacementActive = true;
      game.wallAngle = 0;
      sayIdora('壁の設置位置を表示しました。魂の位置を確認し、向きを調整して「壁を設置」を押してください');
      refreshUI(true);
      return;
    }
    const preview = wallPlacementFor(a);
    if (!preview || !preview.ready) return sayIdora('創造ゲージが不足しています。必要量を確認してください');
    const wall = Idora.createWall(game.state, a.id, preview.x, preview.y, preview.angle);
    if (!wall) return sayIdora('創造ゲージが不足しています');
    game.wallPlacementActive = false;
    sayIdora('魂の位置に創造の壁を設置しました'); refreshUI();
  }
  function toggleWallAngle() {
    if (!game.wallPlacementActive || actor()?.hitStun > 0) return;
    game.wallAngle = game.wallAngle === 0 ? Math.PI / 2 : 0;
    refreshUI(true);
  }
  function cancelWallPlacement() {
    if (!game.wallPlacementActive) return;
    game.wallPlacementActive = false;
    sayIdora('壁の設置をキャンセルしました');
    refreshUI();
  }
  function transferGauge() {
    if (!active() || playerRole !== 'hunter' || actor()?.hitStun > 0) return;
    const items = Idora.allFollowers(game.state)
      .filter(f => f.alive && f.id !== game.state.controlledId && f.kind === 'parasite')
      .map(f => ({ id: f.id, label: '信者：' + (byId(f.hostId)?.name || f.hostId) + '（ゲージ ' + Math.floor(f.gauge) + '%）' }));
    if (!items.length) return sayIdora('移譲できる信者がいません');
    showPanel(items, '創造ゲージ25%を移譲する信者を選択', item => {
      if (!Idora.transferGauge(game.state, game.state.controlledId, item.id))
        return sayIdora('創造ゲージが25%未満のため移譲できません');
      sayIdora('選択した信者へ創造ゲージ25%を移譲しました');
      refreshUI();
    });
  }
  function symbolAction() {
    if (!active() || playerRole !== 'survivor') return;
    const selfFollower = Idora.hostFollower(game.state, survivorId(S));
    const ally = survivors().filter(v => v !== S && Idora.hostFollower(game.state, survivorId(v)))
      .sort((a, b) => Math.hypot(a.x-S.x,a.y-S.y)-Math.hypot(b.x-S.x,b.y-S.y))[0];
    if (!S.idoraSymbol) {
      const mark = game.state.marks.find(m => m.active && Math.hypot(m.x-S.x,m.y-S.y) <= 65);
      if (!mark) return sayIdora('原初の記号が近くにありません');
      mark.active = false; S.idoraSymbol = true; sayIdora('原初の記号を拾いました'); refreshUI(); return;
    }
    const target = selfFollower ? S : ally;
    const f = target && Idora.hostFollower(game.state, survivorId(target));
    if (!f) return sayIdora('解除できる信者がいません');
    if (!game.removalTask) {
      game.removalTask = Idora.beginRemoval(game.state, f.id, survivorId(S), target !== S);
      game.removalTask.targetSurvivorId = survivorId(target);
      sayIdora((target === S ? '自身の寄生を解除中' : '味方の寄生を解除中') + '：移動せずに待ってください');
    } else {
      game.removalTask = null; sayIdora('解除を中断しました');
    }
    refreshUI();
  }
  function trackEliminations() {
    survivors().forEach(v => {
      if (v && v.alive === false && v.escaped !== true && !v._idoraEliminationCounted) {
        v._idoraEliminationCounted = true;
        game.state.eliminatedCount = Math.min(4, game.state.eliminatedCount + 1);
      }
    });
  }
  function updateSymbol(dt) {
    if (!game.removalTask) return;
    const task = game.removalTask;
    const target = byId(task.targetSurvivorId);
    if (!target || !Idora.hostFollower(game.state, survivorId(target))) { game.removalTask = null; return; }
    if (Math.hypot(input.x, input.y) > .08) { game.removalTask = null; return; }
    if (Idora.advanceRemoval(game.state, task, dt)) {
      const host = task.targetSurvivorId;
      if (host === survivorId(S)) S.idoraSymbol = false;
      else S.idoraSymbol = false;
      sayIdora('原初の記号：信者を解除しました'); game.removalTask = null;
    }
  }
  function updateAISymbols(dt) {
    if (!game.state) return;
    const threat = actor();
    // A separated soul is the active threat position; checking only the body's
    // coordinates lets survivor AI begin removal while the hunter is beside it.
    const threatPosition = threat ? actorPosition(threat) : null;
    survivors().filter(v => playerRole !== 'survivor' || v !== S).forEach(v => {
      if (!alive(v)) { v._idoraRemoving = false; v._idoraRemovalTask = null; return; }
      if (!v.idoraSymbol) {
        const mark = game.state.marks.find(m => m.active && Math.hypot(m.x-v.x,m.y-v.y) <= 60);
        if (mark) { mark.active = false; v.idoraSymbol = true; }
      }
      const task = v._idoraRemovalTask;
      if (task) {
        const target = byId(task.targetSurvivorId);
        const follower = target && Idora.hostFollower(game.state, survivorId(target));
        if (!follower || (threatPosition && Math.hypot(threatPosition.x-v.x,threatPosition.y-v.y) < 220) || v.hitStun > 0) {
          v._idoraRemovalTask = null; v._idoraRemoving = false;
          return;
        }
        if (Idora.advanceRemoval(game.state, task, dt)) {
          v.idoraSymbol = false; v._idoraRemovalTask = null; v._idoraRemoving = false;
        }
        return;
      }
      if (!v.idoraSymbol || (threatPosition && Math.hypot(threatPosition.x-v.x,threatPosition.y-v.y) < 320)) return;
      const own = Idora.hostFollower(game.state, survivorId(v));
      const ally = survivors().filter(q => q !== v && Idora.hostFollower(game.state, survivorId(q)))
        .sort((a,b) => Math.hypot(a.x-v.x,a.y-v.y)-Math.hypot(b.x-v.x,b.y-v.y))[0];
      const target = own ? v : ally;
      if (!target) return;
      const follower = Idora.hostFollower(game.state, survivorId(target));
      if (!follower) return;
      const removal = Idora.beginRemoval(game.state, follower.id, survivorId(v), target === v);
      if (removal) {
        removal.targetSurvivorId = survivorId(target);
        v._idoraRemovalTask = removal;
        v._idoraRemoving = true;
      }
    });
  }
  function captureLegacyCoreControls() {
    ['hAttack','hSoul','hSoulReturn'].forEach(id => {
      const el = document.getElementById(id);
      if (!el || legacyCoreControlState.has(id)) return;
      legacyCoreControlState.set(id, {
        disabled: el.disabled,
        textContent: el.textContent,
        hidden: el.hidden,
        ariaHidden: el.getAttribute('aria-hidden'),
        display: el.style.getPropertyValue('display'),
        displayPriority: el.style.getPropertyPriority('display'),
        visibility: el.style.getPropertyValue('visibility'),
        visibilityPriority: el.style.getPropertyPriority('visibility'),
        pointerEvents: el.style.getPropertyValue('pointer-events'),
        pointerEventsPriority: el.style.getPropertyPriority('pointer-events')
      });
    });
  }
  function restoreLegacyCoreControls() {
    for (const [id, saved] of legacyCoreControlState) {
      const el = document.getElementById(id);
      if (!el) continue;
      el.disabled = saved.disabled;
      el.textContent = saved.textContent;
      el.hidden = saved.hidden;
      if (saved.ariaHidden == null) el.removeAttribute('aria-hidden');
      else el.setAttribute('aria-hidden', saved.ariaHidden);
      [['display',saved.display,saved.displayPriority],
       ['visibility',saved.visibility,saved.visibilityPriority],
       ['pointer-events',saved.pointerEvents,saved.pointerEventsPriority]].forEach(([property,value,priority]) => {
        if (value) el.style.setProperty(property,value,priority);
        else el.style.removeProperty(property);
      });
    }
    legacyCoreControlState.clear();
  }

  function setImportantStyle(el, property, value) {
    if (el.style.getPropertyValue(property) !== value || el.style.getPropertyPriority(property) !== 'important')
      el.style.setProperty(property, value, 'important');
  }
  function refreshUI(force = false) {
    if (!game.ui) return;
    // Match logic and AI continue at full frame rate; only DOM presentation is
    // sampled at 10Hz to avoid repeating layout/style/text mutations every RAF.
    if (active()) {
      const now = performance.now();
      if (!force && now - game.lastUiRefreshAt < 100) return;
      game.lastUiRefreshAt = now;
    }
    const show = active() && playerRole === 'hunter';
    // Idora may only control the shared panel while an Idora match is active.
    // Outside Idora, leave the panel display state to the original Flaballow/Ivy
    // startMatch flow; forcing `none` here hides every legacy hunter skill button.
    if (active()) game.ui.style.setProperty('display', show ? 'grid' : 'none', 'important');
    // Idora's controls use one authoritative single-column layout. Saved absolute
    // positions from the layout editor must not make Attack overlap Convey.
    const panelProps = ['grid-template-columns','grid-auto-flow','grid-auto-rows','align-content','justify-items','position','right','bottom','left','top','width','height','min-height','max-height','overflow-y','overflow-x','gap','padding','box-sizing','overscroll-behavior','touch-action'];
    if (show) {
      panelProps.forEach(prop => {
        if (!legacyPanelLayout.has(prop)) legacyPanelLayout.set(prop, {
          value: game.ui.style.getPropertyValue(prop),
          priority: game.ui.style.getPropertyPriority(prop)
        });
      });
      setImportantStyle(game.ui, 'position', 'fixed');
      setImportantStyle(game.ui, 'z-index', '80');
      setImportantStyle(game.ui, 'right', 'max(12px, env(safe-area-inset-right))');
      setImportantStyle(game.ui, 'left', 'auto');
      setImportantStyle(game.ui, 'top', 'auto');
      // Keep the Idora dock clear of the bottom-center creation gauge and
      // Android navigation area. Use a narrower single-column dock so labels
      // remain readable on tablet landscape and phone landscape alike.
      setImportantStyle(game.ui, 'bottom', 'calc(max(12px, env(safe-area-inset-bottom)) + 76px)');
      setImportantStyle(game.ui, 'width', 'min(270px, calc(100vw - 24px))');
      setImportantStyle(game.ui, 'max-height', 'calc(100dvh - 112px - env(safe-area-inset-bottom))');
      setImportantStyle(game.ui, 'height', 'auto');
      setImportantStyle(game.ui, 'min-height', '0');
      setImportantStyle(game.ui, 'box-sizing', 'border-box');
      setImportantStyle(game.ui, 'overscroll-behavior', 'contain');
      setImportantStyle(game.ui, 'touch-action', 'pan-y');
      setImportantStyle(game.ui, 'overflow-y', 'auto');
      setImportantStyle(game.ui, 'overflow-x', 'hidden');
      setImportantStyle(game.ui, 'grid-auto-rows', 'minmax(40px, auto)');
      setImportantStyle(game.ui, 'align-content', 'start');
      setImportantStyle(game.ui, 'justify-items', 'stretch');
      // A single column prevents the core attack control and skill controls
      // from splitting into competing columns on short landscape viewports.
      setImportantStyle(game.ui, 'grid-template-columns', 'minmax(0, 1fr)');
      setImportantStyle(game.ui, 'grid-auto-flow', 'row');
      setImportantStyle(game.ui, 'gap', '6px');
      setImportantStyle(game.ui, 'padding', '8px');
      game.ui.querySelectorAll('button').forEach(el => {
        const props = ['position','left','right','top','bottom','inset','transform','grid-area','width','height','min-width','max-width','z-index'];
        if (!legacyButtonLayout.has(el)) {
          const saved = {};
          props.forEach(prop => saved[prop] = {
            value: el.style.getPropertyValue(prop),
            priority: el.style.getPropertyPriority(prop)
          });
          legacyButtonLayout.set(el, saved);
        }
        ['position','left','right','top','bottom','inset','transform','grid-area'].forEach(prop => {
          setImportantStyle(el, prop, prop === 'position' ? 'static' : 'auto');
        });
        setImportantStyle(el, 'width', '100%');
        setImportantStyle(el, 'height', 'auto');
        setImportantStyle(el, 'min-width', '0');
        setImportantStyle(el, 'max-width', '100%');
        setImportantStyle(el, 'z-index', '1');
      });
    } else if (!active()) {
      for (const [prop, saved] of legacyPanelLayout) {
        if (saved.value) game.ui.style.setProperty(prop, saved.value, saved.priority);
        else game.ui.style.removeProperty(prop);
      }
      legacyPanelLayout.clear();
      for (const [el, saved] of legacyButtonLayout) {
        if (!el?.isConnected) continue;
        for (const [prop, value] of Object.entries(saved)) {
          if (value.value) el.style.setProperty(prop, value.value, value.priority);
          else el.style.removeProperty(prop);
        }
      }
      legacyButtonLayout.clear();
    }
    // Keep only the shared core controls plus Idora's registered skills.
    ['hSoulMove','hFormation','hPossess','hSoulDepend','hSoulStone','hTransfer','hTrack','hCarry','flabSoulSelect'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      if (show) {
        if (!legacyControlDisplay.has(id)) legacyControlDisplay.set(id, {
          value: el.style.getPropertyValue('display'),
          priority: el.style.getPropertyPriority('display')
        });
        el.style.setProperty('display', 'none', 'important');
      } else if (legacyControlDisplay.has(id)) {
        // Restore the exact previous inline display even when switching directly
        // from Idora to another hunter while the match state remains "play".
        const saved = legacyControlDisplay.get(id);
        if (saved.value) el.style.setProperty('display', saved.value, saved.priority);
        else el.style.removeProperty('display');
        legacyControlDisplay.delete(id);
      }
    });
    const a = actor();
    const followers = game.state ? Idora.allFollowers(game.state).filter(f => f.alive) : [];
    const otherActors = followers.some(f => f.id !== a?.id) || (!!game.state?.body && game.state.body.id !== a?.id);
    const eligibleHosts = show && a?.kind === 'body'
      ? survivors().filter(v => alive(v) && !Idora.hostFollower(game.state, survivorId(v)))
      : [];
    const parasiteReady = !!(show && a?.kind === 'body' && game.state.parasiteCooldown <= 0 &&
      game.state.followers.length < Idora.CONFIG.maxFollowers && eligibleHosts.length > 0);
    const gauge = a ? ((a.kind === 'body' || a.kind === 'companion') ? game.state.body.gauge : a.gauge) : 0;
    const wallCost = !a || a.kind === 'body' ? Idora.CONFIG.idoraWallCost :
      (game.state.presence >= 1 ? Idora.CONFIG.presence1FollowerWallCost : Idora.CONFIG.followerWallCost);
    const wallReady = !!(show && a && gauge >= wallCost);
    const transferTargets = show && a && gauge >= Idora.CONFIG.transferGauge
      ? followers.filter(f => f.id !== a.id && f.kind === 'parasite' &&
          f.gauge <= 100 - Idora.CONFIG.transferGauge)
      : [];
    const transferReady = transferTargets.length > 0;
    const attackVisible = !!(show && a && a.kind !== 'body');
    const hitStunned = !!(a && Number(a.hitStun) > 0);
    const attackCooldown = Math.max(0, Number(a?.attackCooldown) || 0);
    const hitStunRemaining = Math.max(0, Number(a?.hitStun) || 0);
    const attackReady = !!(attackVisible && !hitStunned && attackCooldown <= 0 &&
      game.attack?.phase !== 'windup' && game.attack?.phase !== 'recovery');
    const attackLabel = hitStunned
      ? '操作硬直 ' + hitStunRemaining.toFixed(1) + '秒'
      : game.attack?.phase === 'windup' && game.attack.actorId === a?.id
        ? '攻撃予備動作'
        : attackCooldown > 0
          ? '再攻撃まで ' + attackCooldown.toFixed(1) + '秒'
          : '攻撃';
    const conveyRemaining = Math.max(0, (Number(game.conveyBlockedUntil) || 0) - (Number(game.state?.elapsed) || 0));
    const setButton = (id, visible, label, enabled = visible) => {
      const el = document.getElementById(id);
      if (!el) return;
      // Marie's HUD hides shared controls with the HTML hidden attribute.
      // Reclaim ownership explicitly when Idora becomes active; display styles
      // alone cannot override [hidden], so restore the attribute as well.
      const isVisible = show && visible;
      el.hidden = !isVisible;
      setImportantStyle(el, 'display', isVisible ? 'inline-flex' : 'none');
      const disabled = !(isVisible && enabled);
      if (el.disabled !== disabled) el.disabled = disabled;
      setImportantStyle(el, 'visibility', isVisible ? 'visible' : 'hidden');
      setImportantStyle(el, 'pointer-events', isVisible ? 'auto' : 'none');
      if (label && el.textContent !== label) el.textContent = label;
      const ariaHidden = isVisible ? 'false' : 'true';
      if (el.getAttribute('aria-hidden') !== ariaHidden) el.setAttribute('aria-hidden', ariaHidden);
    };
    // These three controls are shared with Flaballow/Ivy. Only Idora may
    // rewrite them while Idora is active; restore their exact legacy state
    // when leaving Idora, and never disable them from an inactive refresh.
    if (show) {
      captureLegacyCoreControls();
      setButton('hAttack', attackVisible, attackLabel, attackReady);
      setButton('hSoul', !!a, a?.soulActive ? '魂化解除' : '魂化', !hitStunned);
      setButton('hSoulReturn', !!(a && a.soulActive), '魂を本体へ戻す', !hitStunned);
    } else {
      restoreLegacyCoreControls();
    }
    // Keep the adjacent skill inert while the return control is active so a
    // narrow touch target cannot accidentally trigger both actions.
    setButton('idoraConvey', !!a && otherActors && !a.soulActive,
      conveyRemaining > 0 ? '伝道 ' + Math.ceil(conveyRemaining) + '秒' :
        game.state?.controlSwitchCooldown > 0 ? '伝道 ' + Math.ceil(game.state.controlSwitchCooldown) + '秒' : '伝道',
      conveyRemaining <= 0 && (Number(game.state?.controlSwitchCooldown) || 0) <= 0 && game.attack?.phase !== 'windup' && !hitStunned);
    setButton('idoraParasite', parasiteReady && !hitStunned);
    setButton('idoraWall', !!a, game.wallPlacementActive ? '壁を設置' : '壁の設置位置を確認', !hitStunned && (!game.wallPlacementActive || wallReady));
    setButton('idoraWallAngle', !!a && game.wallPlacementActive,
      game.wallAngle === 0 ? '向きを90°回転（横→縦）' : '向きを90°回転（縦→横）', !hitStunned);
    setButton('idoraWallCancel', !!a && game.wallPlacementActive, '設置キャンセル');
    setButton('idoraTransfer', transferReady && !hitStunned);
    const symbol = document.getElementById('idoraSymbolAction');
    if (symbol) {
      const markNearby = active() && document.body.classList.contains('survivor-player') &&
        game.state.marks.some(m => m.active && Math.hypot(m.x-S.x,m.y-S.y) <= 65);
      symbol.style.display = active() && document.body.classList.contains('survivor-player') && (markNearby || S.idoraSymbol) ? 'block' : 'none';
      symbol.textContent = S.idoraSymbol ? '原初の記号：解除／中断' : '原初の記号を拾う';
    }
    const status = document.getElementById('idoraStatus');
    if (status) {
      // The Idora management/status HUD is hunter-only. Survivor vitals and state HUDs
      // are separate elements and must remain visible while this panel is hidden.
      const statusDisplay = show ? 'block' : 'none';
      if (status.style.display !== statusDisplay) status.style.display = statusDisplay;
      if (show) {
        const current = actor();
        const form = current?.kind === 'body' ? 'イドーラ本体' :
          current?.kind === 'companion' ? '原生信者' : '寄生信者';
        const cooldown = Math.ceil(Math.max(Number(game.state.controlSwitchCooldown) || 0, conveyRemaining));
        const hitStunRemaining = Math.max(0, Number(current?.hitStun) || 0);
        const chasing = followers.filter(f => Number.isFinite(f.chaseCountdown) && f.chaseCountdown > 0)
          .map(f => '宿主追尾 ' + (Math.ceil(f.chaseCountdown * 10) / 10) + '秒').join('・');
        const returning = followers.filter(f => Number.isFinite(f.returnCountdown) && f.returnCountdown > 0)
          .map(f => '帰還 ' + (Math.ceil(f.returnCountdown * 10) / 10) + '秒').join('・');
        const timers = [chasing, returning].filter(Boolean).join(' / ');
        const statusText = '操作：' + form + (current?.soulActive ? '（魂化中）' : '') +
          ' / 伝道：' + (cooldown > 0 ? cooldown + '秒' : '可能') +
          ' / 信者：' + game.state.followers.length + '体' +
          (hitStunRemaining > 0 ? ' / 操作硬直 ' + hitStunRemaining.toFixed(1) + '秒' : '') +
          (timers ? ' / ' + timers : '');
        if (status.textContent !== statusText) status.textContent = statusText;
      }
    }
    const gaugeHUD = document.getElementById('idoraGaugeHUD');
    const gaugeFill = document.getElementById('idoraGaugeFill');
    const gaugeText = document.getElementById('idoraGaugeText');
    const gaugeValue = game.state ? Math.max(0, Math.min(100, Number(game.state.body.gauge) || 0)) : 0;
    if (gaugeHUD && gaugeHUD.style.display !== (show ? 'block' : 'none')) gaugeHUD.style.display = show ? 'block' : 'none';
    if (gaugeFill && gaugeFill.style.width !== gaugeValue + '%') gaugeFill.style.width = gaugeValue + '%';
    if (gaugeText) gaugeText.textContent = Math.floor(gaugeValue) + '%';
  }
  // Lightweight synthesized one-shot sounds: no external audio assets or per-frame nodes.
  const idoraAudio = { context: null, lastAt: 0 };
  function playIdoraSpawnSound(kind) {
    try {
      const Audio = root.AudioContext || root.webkitAudioContext;
      if (!Audio) return;
      const nowMs = Date.now();
      if (nowMs - idoraAudio.lastAt < 90) return;
      idoraAudio.lastAt = nowMs;
      const ctx = idoraAudio.context || (idoraAudio.context = new Audio());
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const master = ctx.createGain(); master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(kind === 'wall' ? 0.11 : 0.075, now + 0.035);
      master.gain.exponentialRampToValueAtTime(0.0001, now + (kind === 'wall' ? 0.52 : 0.42));
      master.connect(ctx.destination);
      const osc = ctx.createOscillator();
      osc.type = kind === 'wall' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(kind === 'wall' ? 118 : 185, now);
      osc.frequency.exponentialRampToValueAtTime(kind === 'wall' ? 48 : 72, now + (kind === 'wall' ? 0.46 : 0.36));
      const toneGain = ctx.createGain(); toneGain.gain.value = 0.72;
      osc.connect(toneGain); toneGain.connect(master); osc.start(now); osc.stop(now + 0.55);
      if (kind === 'follower') {
        const shimmer = ctx.createOscillator(), shimmerGain = ctx.createGain();
        shimmer.type = 'sine'; shimmer.frequency.setValueAtTime(620, now);
        shimmer.frequency.exponentialRampToValueAtTime(240, now + 0.32);
        shimmerGain.gain.setValueAtTime(0.0001, now);
        shimmerGain.gain.exponentialRampToValueAtTime(0.025, now + 0.04);
        shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        shimmer.connect(shimmerGain); shimmerGain.connect(master); shimmer.start(now); shimmer.stop(now + 0.36);
      }
      master.gain.setValueAtTime(master.gain.value, now);
    } catch (_) { /* Audio may be unavailable until the player interacts with the page. */ }
  }
  root.SoulHuntIdoraFX = { play: playIdoraSpawnSound };
  function installUI() {
    const choices = document.querySelector('.hunterChoices');
    if (choices && !document.getElementById('pickIdora')) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hunterChoice'; b.id = 'pickIdora';
      b.innerHTML = '<div class="mini">🌑</div><strong>原初の母 イドーラ</strong><span>本体と信者を切り替えて戦う</span>';
      b.addEventListener('click', () => root.startMatch('idora'));
      choices.append(b);
    }
    buildUI();
  }
  function beginMatch(args, original) {
    const result = original.apply(this, args);
    if (args[0] === 'idora') {
      // Legacy startMatch wrappers normalize unknown hunters to Flaballow.
      // Re-assert Idora after the legacy chain returns so the isolated mode stays active.
      hunterVisual = 'idora';
      state = 'play';
      // Legacy startMatch wrappers may normalize the unknown Idora ID to Flaballow.
      // Re-activate the correct scope after those wrappers return so Idora's shared
      // buttons can never dispatch into Flaballow's handlers.
      root.SoulHuntCharacterRuntime?.activate('hunter', 'idora');
      document.body.classList.remove('flab-player', 'ivy-player');
      document.body.classList.add('idora-player');
    }
    if (args[0] !== 'idora') {
      game.state = null; game.removalTask = null; game.attack = null; game.wallPlacementActive = false; refreshUI(); return result;
    }
    game.attack = null; game.conveyBlockedUntil = 0; game.wallPlacementActive = false;
    game.state = Idora.createState();
    const characterScope = root.SoulHuntCharacterRuntime?.getScope('hunter', 'idora');
    if (characterScope) characterScope.state.engine = game.state;
    Idora.start(game.state, HN.x, HN.y);
    game.state.body.x = HN.x; game.state.body.y = HN.y;
    game.removalTask = null;
    survivors().forEach(v => { v.idoraSymbol = false; v._idoraRemoving = false; v._idoraRemovalTask = null; v._idoraEliminationCounted = false; });
    HN.soul = false; HN.fourControl = false; HN.hitCount = 0; HN.attackRecovery = 0;
    presence = 0; game.removalTask = null; game.wallAngle = 0; game.parasiteMode = false;
    const label = document.getElementById('hunterPortraitLabel');
    if (label) label.textContent = '🌑 原初の母 イドーラ';
    const role = document.getElementById('role');
    if (role) role.textContent = '操作：' + (playerRole === 'hunter' ? '原初の母 イドーラ' : 'サバイバー');
    const curse = document.getElementById('curseUI'); if (curse) curse.style.display = 'none';
    const hide = ['hSoulMove','hFormation','hPossess','hSoulDepend','hSoulStone','hTransfer','hTrack','hCarry'];
    hide.forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
    syncHunterFromActor(); refreshUI();
    // The legacy UI refresh can run shared-character setup hooks. Reassert the
    // selected Idora scope only after all legacy setup has completed.
    root.SoulHuntCharacterRuntime?.activate('hunter', 'idora');
    return result;
  }

  const oldStart = root.startMatch;
  if (typeof oldStart === 'function') {
    const wrapped = function () { return beginMatch(arguments, oldStart); };
    wrapped.__shIdoraWrapped = true; root.startMatch = wrapped;
  }
  const oldMoveSolid = root.moveSolid;
  if (typeof oldMoveSolid === 'function') root.moveSolid = function (o) {
    if (active() && o && o._idoraRemoving) return;
    return oldMoveSolid.apply(this, arguments);
  };
  const oldBlock = root.block;
  if (typeof oldBlock === 'function') {
    root.block = function (px, py, who) {
      // Idora's separated soul must pass through solid barriers, including her own walls.
      if (active() && who === HN && HN.soul) return false;
      if (oldBlock.apply(this, arguments)) return true;
      if (!active()) return false;
      return Idora.wallBlocksPoint(game.state, px, py, who === HN ? 'hunter' : 'survivor', 16);
    };
  }
  const oldHunterAttack = root.hunterAttack;
  if (typeof oldHunterAttack === 'function') root.hunterAttack = function () {
    if (active()) return attackControlled();
    return oldHunterAttack.apply(this, arguments);
  };
  const oldRange = root.hunterNormalAttackRange;
  if (typeof oldRange === 'function') root.hunterNormalAttackRange = function () {
    return active() ? Idora.CONFIG.attackRange : oldRange.apply(this, arguments);
  };
  const oldDrawIvyStanding = root.drawIvyStanding;
  if (typeof oldDrawIvyStanding === 'function') root.drawIvyStanding = function (px, py, scale, alpha) {
    if (active() && Math.abs(px-HN.x)<.01 && Math.abs(py-HN.y)<.01) return;
    return oldDrawIvyStanding.apply(this, arguments);
  };
  const oldDrawStanding = root.drawFlabStanding;
  if (typeof oldDrawStanding === 'function') root.drawFlabStanding = function (px, py, scale, alpha) {
    if (active() && Math.abs(px-HN.x)<.01 && Math.abs(py-HN.y)<.01) return;
    return oldDrawStanding.apply(this, arguments);
  };
  const idoraAIRuntime = root.SoulHuntCharacterRuntime;
  if (idoraAIRuntime) idoraAIRuntime.register('hunter','idora','aiDecision',({dt,context})=>{
    aiDecision(dt);
    if(context)context.handled=true;
  });
  const oldAI = root.aiHunterDecision;
  if (typeof oldAI === 'function') root.aiHunterDecision = function (dt) {
    if (active()) {
      const context={handled:false};
      if(idoraAIRuntime)idoraAIRuntime.dispatchFor('hunter','idora','aiDecision',dt,context);
      else aiDecision(dt);
      return context.handled;
    }
    return oldAI.apply(this, arguments);
  };
  const oldUpdate = root.update;
  if (typeof oldUpdate === 'function') root.update = function (dt) {
    if (!active()) {
      // Also clean up the dedicated panel when a match ends or another hunter is selected.
      refreshUI();
      return oldUpdate.apply(this, arguments);
    }
    game.updateTicks++;
    game.pathSearchesThisTick = 0;
    game.lastUpdateDt=Number(dt)||0;
    Idora.tick(game.state, dt);
    if (playerRole === 'hunter') syncHunterFromActor();
    if (game.state.presence >= 2 && HN.palletBreaking && HN.palletBreaking.breaking) {
      HN.palletBreaking.breakElapsed = (Number(HN.palletBreaking.breakElapsed) || 0) + dt * (Idora.CONFIG.followerPalletBreakBonusPresence2 / 100);
    }
    const oldX = input.x, oldY = input.y;
    if (playerRole === 'hunter') {
      input.x = 0; input.y = 0;
      // The legacy update has an unconditional HN.soul auto-steering block
      // (Ivy's scout behavior). Idora uses the same camera flag but must not
      // inherit that AI movement: temporarily mask it during the shared tick.
      HN.soul = false;
    }
    const result = oldUpdate.apply(this, arguments);
    updateFollowerTraversal(Math.max(0, Number(dt) || 0));
    trackEliminations();
    if (playerRole === 'hunter') {
      input.x = oldX; input.y = oldY;
      const a = actor();
      HN.soul = !!(a && a.soulActive);
      if (a && !HN.stun && !followerMovementLocked(a) && game.attack?.phase !== 'windup' && game.attack?.phase !== 'recovery' && Math.hypot(oldX, oldY) > .08) {
        const len = Math.hypot(oldX, oldY), speed = a.kind === 'body'
          ? Idora.CONFIG.bodySpeed
          : Idora.CONFIG.followerSpeed * (game.state.presence >= 2 ? 1.07 : 1);
        if (a.soulActive) {
          // Use the shared hunter-soul mover (the same movement path used by Ivy).
          // A soul is a separated spirit, so solid wall/pallet collision must not
          // pull it back onto the actor's body or make it appear stuck at obstacles.
          HN.soul = true;
          HN.sx = Number.isFinite(a.soulX) ? a.soulX : a.x;
          HN.sy = Number.isFinite(a.soulY) ? a.soulY : a.y;
          if (typeof root.moveHunterSoul === 'function') {
            root.moveHunterSoul(oldX, oldY, speed, dt);
          } else {
            HN.sx = Math.max(18, Math.min(M.w - 18, HN.sx + oldX / len * speed * dt));
            HN.sy = Math.max(18, Math.min(M.h - 18, HN.sy + oldY / len * speed * dt));
          }
          a.soulX = HN.sx; a.soulY = HN.sy;
        } else {
          moveSolid(HN, oldX/len, oldY/len, speed, dt);
        }
      }
      syncActorFromHunter();
      // Resolve the character-owned attack only after the shared legacy update
      // has completed. The legacy tick can still reconcile HN/actor positions;
      // resolving before it allowed the shared hunter pass to overwrite the
      // controlled follower state before hit/cooldown were committed.
    }
    advanceOffenseTackle(dt);
    // Both human Idora and AI Idora use the same visible wind-up / hit / recovery cycle.
    advanceControlledAttack(dt);
    if (game.attack?.phase === 'recovery' && (!actor() || actor().attackRecovery <= 0)) game.attack = null;
    followActors(dt);
    if (playerRole === 'hunter') enforceControlledRange(dt);
    if (playerRole !== 'hunter') syncHunterFromActor();
    updateSymbol(dt);
    updateAISymbols(dt);
    if (playerRole === 'hunter') {
      const a = actor();
      if (a && a.kind !== 'body' && a.attackCooldown <= 0 && a.hitStun <= 0) {
        const target = nearestSurvivor(a);
        if (target && target.distance <= Idora.CONFIG.attackRange) { /* manual attack only */ }
      }
    }
    refreshUI();
    return result;
  };
  const oldDraw = root.draw;
  if (typeof oldDraw === 'function') root.draw = function () {
    const result = oldDraw.apply(this, arguments);
    if (!active()) return result;
    const camera = root.soulHuntCameraState;
    if (!camera) return result;
    x.save();
    // The canvas is resized to DPR-scaled backing-store pixels and its
    // world renderer uses DPR * zoom. Restore that exact transform here;
    // omitting DPR shifts/scales overlays incorrectly on high-DPI tablets.
    const dpr = Math.min(2, Number(root.devicePixelRatio) || 1);
    x.setTransform(dpr * camera.zoom, 0, 0, dpr * camera.zoom,
      -dpr * camera.cx * camera.zoom,
      -dpr * camera.cy * camera.zoom);
    const controlled = actor();
    if (playerRole === 'survivor' && controlled && controlled.kind !== 'body') {
      const radius = controlRangeUnits(controlled);
      const origin = followTarget(controlled);
      if (origin) {
        x.beginPath(); x.arc(origin.x, origin.y, radius, 0, Math.PI * 2);
        x.strokeStyle = 'rgba(206, 170, 255, .22)'; x.lineWidth = 4 / camera.zoom;
        x.setLineDash([14 / camera.zoom, 12 / camera.zoom]); x.stroke(); x.setLineDash([]);
      }
    } else if (playerRole === 'hunter' && controlled && controlled.kind !== 'body') {
      const radius = controlRangeUnits(controlled);
      const origin = followTarget(controlled);
      if (origin) {
        x.beginPath(); x.arc(origin.x, origin.y, radius, 0, Math.PI * 2);
        x.strokeStyle = 'rgba(255, 105, 125, .42)'; x.lineWidth = 3 / camera.zoom;
        x.setLineDash([12 / camera.zoom, 9 / camera.zoom]); x.stroke(); x.setLineDash([]);
      }
    }
    // Always show the real forward attack area for every living doll
    // (the original companion and every parasitic follower), not only the
    // currently selected one. The filled wedge communicates facing; the
    // complete ring makes the 60-unit reach continuously visible.
    if (playerRole === 'hunter' && game.state) {
      const attackRange = Number(root.hunterNormalAttackRange?.()) || Idora.CONFIG.attackRange;
      const halfAngle = typeof root.hunterAttackHalfAngle === 'function'
        ? root.hunterAttackHalfAngle() : Math.PI / 4;
      Idora.allFollowers(game.state).filter(f => f.alive).forEach(f => {
        const origin = actorPosition(f);
        if (!origin) return;
        const facing = Math.atan2(Number(f.dirY) || 0, Number(f.dirX) || 1);
        x.save();
        x.beginPath();
        x.moveTo(origin.x, origin.y);
        x.arc(origin.x, origin.y, attackRange, facing - halfAngle, facing + halfAngle);
        x.closePath();
        x.fillStyle = f.id === controlled?.id ? 'rgba(255, 105, 125, .18)' : 'rgba(255, 190, 112, .10)';
        x.fill();
        x.strokeStyle = f.id === controlled?.id ? 'rgba(255, 120, 145, .88)' : 'rgba(255, 205, 135, .62)';
        x.lineWidth = 2.5 / camera.zoom;
        x.stroke();
        x.beginPath();
        x.arc(origin.x, origin.y, attackRange, 0, Math.PI * 2);
        x.setLineDash([7 / camera.zoom, 6 / camera.zoom]);
        x.strokeStyle = 'rgba(255, 220, 170, .48)';
        x.lineWidth = 1.5 / camera.zoom;
        x.stroke();
        x.setLineDash([]);
        x.restore();
      });
    }
    if (playerRole === 'hunter' && controlled) {
      const preview = game.wallPlacementActive ? wallPlacementFor(controlled) : null;
      if (preview) {
        x.save();
        x.strokeStyle = preview.ready ? '#fff4a8' : '#ff8c8c';
        x.fillStyle = preview.ready ? 'rgba(255,226,112,.22)' : 'rgba(255,90,90,.14)';
        x.lineWidth = 4 / camera.zoom;
        x.setLineDash([]);
        x.beginPath(); x.arc(preview.x, preview.y, 27 / camera.zoom, 0, Math.PI * 2);
        x.strokeStyle = preview.ready ? 'rgba(255,244,168,.95)' : 'rgba(255,130,130,.95)';
        x.lineWidth = 3 / camera.zoom; x.stroke();
        x.translate(preview.x, preview.y); x.rotate(preview.angle);
        x.shadowColor = preview.ready ? '#ffe88a' : '#ff5555'; x.shadowBlur = 14 / camera.zoom;
        x.fillRect(-preview.width/2, -preview.thickness/2, preview.width, preview.thickness);
        x.shadowBlur = 0; x.strokeRect(-preview.width/2, -preview.thickness/2, preview.width, preview.thickness);
        [-1,1].forEach(sign => { x.beginPath(); x.arc(sign * preview.width/2, 0, 5 / camera.zoom, 0, Math.PI * 2); x.fill(); });
        x.beginPath(); x.moveTo(-preview.width/2, 0); x.lineTo(preview.width/2, 0);
        x.strokeStyle = '#fff'; x.lineWidth = 2 / camera.zoom; x.stroke();
        x.restore();
        x.save(); x.fillStyle = preview.ready ? '#fff4a8' : '#ffb0b0'; x.font = 'bold 15px sans-serif';
        x.textAlign = 'center'; x.shadowColor = '#000'; x.shadowBlur = 5;
        x.fillText(preview.ready ? '魂の位置に壁を設置' : 'ゲージ不足：' + Math.ceil(preview.cost - preview.gauge) + '%必要', preview.x, preview.y - 34);
        x.fillText('消費 ' + preview.cost + '% / 持続 ' + preview.duration + '秒', preview.x, preview.y + 42);
        x.restore();
      }
    }
    const telegraph = game.attack?.phase === 'windup' && game.attack.actorId === controlled?.id
      ? game.attack : null;
    if (telegraph) {
      const angle = Math.atan2(telegraph.dirY, telegraph.dirX);
      const halfAngle = typeof root.hunterAttackHalfAngle === 'function'
        ? root.hunterAttackHalfAngle() : Math.PI / 4;
      x.save(); x.beginPath(); x.moveTo(telegraph.originX, telegraph.originY);
      x.arc(telegraph.originX, telegraph.originY, telegraph.range, angle-halfAngle, angle+halfAngle);
      x.closePath(); x.fillStyle = 'rgba(255,190,112,.22)'; x.fill();
      x.strokeStyle = '#ffbd70'; x.lineWidth = 3 / camera.zoom; x.stroke();
      const charge = Math.max(0, Math.min(1, telegraph.elapsed / telegraph.duration));
      x.beginPath(); x.arc(telegraph.originX, telegraph.originY,
        (25 + charge * 24) / camera.zoom, 0, Math.PI * 2);
      x.strokeStyle = 'rgba(255,225,170,' + (0.45 + charge * 0.5) + ')';
      x.lineWidth = (2 + charge * 3) / camera.zoom; x.stroke();
      x.restore();
    }
    game.state.walls.forEach(w => {
      const age = Math.max(0, (Number(game.state.elapsed) || 0) - (Number(w.formedAt) || 0));
      const progress = Math.max(0, Math.min(1, age / (Number(w.formDuration) || 0.78)));
      const rise = 1 - Math.pow(1 - progress, 3);
      x.save(); x.translate(w.x,w.y); x.rotate(w.angle);
      // A low ground seal appears first; the stone barrier rises out of it.
      if (progress < 1) {
        x.save(); x.scale(1 + progress * 0.12, 1);
        x.beginPath(); x.ellipse(0, 0, w.width * (0.24 + progress * 0.34), 12 + progress * 7, 0, 0, Math.PI * 2);
        x.strokeStyle = 'rgba(211,190,255,' + (0.72 * (1-progress) + 0.12) + ')'; x.lineWidth = 3; x.stroke();
        x.restore();
      }
      x.translate(0, 10 * (1-rise)); x.scale(1, Math.max(0.025, rise));
      x.fillStyle = '#a7a0bd'; x.strokeStyle = '#f1eaff'; x.lineWidth = 3;
      x.shadowColor = progress < 1 ? '#c7a9ff' : 'transparent'; x.shadowBlur = progress < 1 ? 18 * (1-progress) : 0;
      x.fillRect(-w.width/2,-w.thickness/2,w.width,w.thickness); x.strokeRect(-w.width/2,-w.thickness/2,w.width,w.thickness);
      x.shadowBlur = 0; x.restore();
    });
    // Ground marks are gameplay markers only; do not render the confusing
    // floating circles around Idora/followers. Their underlying state remains.

    function drawActorModel(a, isBody, spirit = false) {
      const p = spirit ? { x: a.soulX, y: a.soulY } : { x: a.x, y: a.y };
      const spawnAge = Math.max(0, (Number(game.state.elapsed) || 0) - (Number(a.spawnStartedAt) || -999));
      const spawnProgress = spirit || !(a.spawnDuration > 0) ? 1 : Math.max(0, Math.min(1, spawnAge / a.spawnDuration));
      const easedSpawn = 1 - Math.pow(1 - spawnProgress, 3);
      const scale = (isBody ? 1.24 : 0.96) * (spirit ? 1 : (0.24 + 0.76 * easedSpawn));
      // Keep the portrait-facing sprite fixed like the other hunters.
      // Movement direction is used for aiming and controls, not to rotate the artwork.
      x.save();
      x.translate(p.x, p.y);
      x.scale(scale, scale);
      x.globalAlpha = spirit ? 0.78 : (a.soulActive ? 0.38 : (0.25 + 0.75 * spawnProgress));
      if (!spirit && spawnProgress < 1) x.translate(0, 30 * (1 - easedSpawn));

      // Grounding and aura are kept separate from the silhouette so each actor
      // remains readable at phone scale and never merges with another actor.
      x.save();
      const aura = x.createRadialGradient(0, 4, 3, 0, 4, isBody ? 54 : 37);
      aura.addColorStop(0, spirit ? 'rgba(205,174,255,.26)' : 'rgba(151,108,204,.18)');
      aura.addColorStop(1, 'rgba(44,25,69,0)');
      x.fillStyle = aura;
      x.beginPath(); x.ellipse(0, 2, isBody ? 43 : 30, isBody ? 51 : 38, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(0,0,0,.48)';
      x.beginPath(); x.ellipse(0, 15, isBody ? 21 : 14, 6, 0, 0, Math.PI * 2); x.fill();
      x.restore();

      if (isBody) {
        // Long, layered mother-robes: broad cloth shapes, not attached tentacles.
        const rear = x.createLinearGradient(-28, -18, 28, 44);
        rear.addColorStop(0, '#d8c7e6'); rear.addColorStop(.28, '#766082');
        rear.addColorStop(.68, '#34253f'); rear.addColorStop(1, '#171321');
        x.fillStyle = rear;
        x.beginPath();
        x.moveTo(-11, -12); x.quadraticCurveTo(-28, 4, -30, 39);
        x.quadraticCurveTo(-17, 47, -4, 37); x.lineTo(0, 18);
        x.lineTo(5, 39); x.quadraticCurveTo(21, 49, 31, 37);
        x.quadraticCurveTo(26, 5, 11, -12); x.closePath(); x.fill();

        // Main dress and separated front panels.
        const dress = x.createLinearGradient(-18, -8, 18, 43);
        dress.addColorStop(0, '#d9cbe2'); dress.addColorStop(.22, '#92789e');
        dress.addColorStop(.58, '#4c365b'); dress.addColorStop(1, '#21182e');
        x.fillStyle = dress;
        x.beginPath();
        x.moveTo(-10, -12); x.quadraticCurveTo(-17, 2, -22, 34);
        x.quadraticCurveTo(-12, 43, 0, 40);
        x.quadraticCurveTo(12, 43, 22, 34);
        x.quadraticCurveTo(17, 2, 10, -12); x.closePath(); x.fill();
        x.fillStyle = '#c7b1d4';
        x.beginPath(); x.moveTo(-3, -7); x.lineTo(0, 38); x.lineTo(7, 39); x.lineTo(4, -8); x.closePath(); x.fill();
        x.fillStyle = '#382541';
        x.beginPath(); x.moveTo(-13, 2); x.quadraticCurveTo(-7, 19, -12, 39);
        x.lineTo(-19, 34); x.closePath(); x.fill();
        x.beginPath(); x.moveTo(13, 2); x.quadraticCurveTo(7, 19, 12, 39);
        x.lineTo(19, 34); x.closePath(); x.fill();

        // High collar, shoulders and long sleeves.
        x.fillStyle = '#24192f';
        x.beginPath(); x.moveTo(-9, -13); x.lineTo(-13, -4); x.lineTo(0, 4);
        x.lineTo(13, -4); x.lineTo(9, -13); x.closePath(); x.fill();
        x.strokeStyle = '#cbb7d9'; x.lineWidth = 3.2; x.lineCap = 'round';
        x.beginPath();
        x.moveTo(-10, -7); x.quadraticCurveTo(-24, -2, -25, 20);
        x.moveTo(10, -7); x.quadraticCurveTo(24, -2, 25, 20);
        x.stroke();
        x.fillStyle = '#d7c8df';
        x.beginPath(); x.ellipse(-25, 21, 4, 5, -.2, 0, Math.PI * 2); x.fill();
        x.beginPath(); x.ellipse(25, 21, 4, 5, .2, 0, Math.PI * 2); x.fill();

        // Neck and face.
        x.fillStyle = '#c9b7d0';
        x.beginPath(); x.roundRect(-4, -20, 8, 10, 3); x.fill();
        x.fillStyle = '#eadfeb';
        x.beginPath(); x.ellipse(0, -29, 10, 12, 0, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#30233a';
        x.beginPath(); x.ellipse(0, -33, 11, 10, 0, Math.PI, Math.PI * 2); x.fill();

        // Flowing silver hair frames the face and fully covers the eyes.
        const hair = x.createLinearGradient(-13, -43, 13, 2);
        hair.addColorStop(0, '#fff5ff'); hair.addColorStop(.42, '#c7b7d5'); hair.addColorStop(1, '#756783');
        x.fillStyle = hair;
        x.beginPath();
        x.moveTo(-9, -39); x.quadraticCurveTo(-20, -31, -16, -10);
        x.lineTo(-12, 8); x.quadraticCurveTo(-7, -2, -7, -20);
        x.lineTo(0, -29); x.quadraticCurveTo(8, -19, 9, -7);
        x.lineTo(15, 8); x.quadraticCurveTo(20, -18, 9, -40);
        x.quadraticCurveTo(0, -48, -9, -39); x.fill();
        x.fillStyle = '#eee4f2';
        x.beginPath(); x.moveTo(-8, -40); x.quadraticCurveTo(0, -47, 9, -39);
        x.quadraticCurveTo(5, -29, 1, -25); x.quadraticCurveTo(-4, -30, -8, -40); x.fill();
        x.strokeStyle = '#f7efff'; x.lineWidth = 1.6;
        x.beginPath(); x.moveTo(-13, -28); x.quadraticCurveTo(-18, -6, -11, 3);
        x.moveTo(12, -28); x.quadraticCurveTo(18, -5, 13, 5); x.stroke();

        // Thorn halo and small crown ornaments.
        x.strokeStyle = '#c9a8e7'; x.lineWidth = 2.5;
        x.beginPath(); x.ellipse(0, -35, 17, 19, 0, Math.PI * 1.04, Math.PI * 1.96); x.stroke();
        for (let i = 0; i < 9; i++) {
          const a0 = Math.PI * 1.08 + i * (Math.PI * .84 / 8);
          const sx = Math.cos(a0) * 17, sy = -35 + Math.sin(a0) * 19;
          x.beginPath(); x.moveTo(sx, sy);
          x.lineTo(sx + Math.cos(a0) * 7, sy + Math.sin(a0) * 7);
          x.stroke();
        }
        x.fillStyle = '#ead8ff';
        x.beginPath(); x.arc(0, -53, 3.2, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#a77bd0';
        x.beginPath(); x.arc(0, -53, 1.4, 0, Math.PI * 2); x.fill();

        // Detached ribbon-like cloth panels trail behind her as costume fabric.
        x.strokeStyle = 'rgba(171,132,210,.9)'; x.lineWidth = 4; x.lineCap = 'round';
        x.beginPath();
        x.moveTo(-14, 5); x.bezierCurveTo(-34, 10, -38, 27, -28, 42);
        x.moveTo(14, 5); x.bezierCurveTo(34, 10, 38, 27, 28, 42);
        x.stroke();
        x.strokeStyle = 'rgba(226,210,242,.72)'; x.lineWidth = 1.5;
        x.beginPath(); x.moveTo(-14, 8); x.quadraticCurveTo(-29, 22, -26, 39);
        x.moveTo(14, 8); x.quadraticCurveTo(29, 22, 26, 39); x.stroke();

        // Fine couture details: layered embroidery, jeweled clasp and pearl accents.
        x.save();
        x.strokeStyle = 'rgba(239,220,250,.82)'; x.lineWidth = 1.05;
        x.beginPath();
        x.moveTo(-15, 24); x.quadraticCurveTo(-8, 31, -5, 38);
        x.moveTo(15, 24); x.quadraticCurveTo(8, 31, 5, 38);
        x.moveTo(-8, 4); x.quadraticCurveTo(-4, 19, -7, 34);
        x.moveTo(8, 4); x.quadraticCurveTo(4, 19, 7, 34);
        x.stroke();
        x.strokeStyle = 'rgba(183,145,211,.95)'; x.lineWidth = 1.5;
        x.beginPath(); x.moveTo(-17, 35); x.quadraticCurveTo(0, 43, 17, 35); x.stroke();
        x.fillStyle = '#f0d9ff'; x.shadowColor = '#c58cff'; x.shadowBlur = 7;
        x.beginPath(); x.arc(0, 3, 3.1, 0, Math.PI * 2); x.fill();
        x.shadowBlur = 0; x.fillStyle = '#8e62ad';
        x.beginPath(); x.arc(0, 3, 1.25, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#ead8f4';
        x.beginPath(); x.arc(-19, -4, 2, 0, Math.PI * 2); x.fill();
        x.beginPath(); x.arc(19, -4, 2, 0, Math.PI * 2); x.fill();
        x.restore();
      } else {
        // Followers are separate, smaller humanoid dolls with their own outline,
        // hair, robe and shadow. They never touch or merge with Idora's model.
        const coat = x.createLinearGradient(-13, -8, 13, 31);
        coat.addColorStop(0, '#d8c9e2'); coat.addColorStop(.35, '#78617f');
        coat.addColorStop(1, '#211927');
        x.fillStyle = coat;
        x.beginPath(); x.moveTo(-7, -11); x.lineTo(-12, 2); x.lineTo(-14, 27);
        x.quadraticCurveTo(0, 34, 14, 27); x.lineTo(12, 2); x.lineTo(7, -11); x.closePath(); x.fill();
        x.fillStyle = '#cdb9d9';
        x.beginPath(); x.moveTo(-8, -5); x.lineTo(-14, 13); x.lineTo(-9, 26);
        x.lineTo(-3, 19); x.closePath(); x.fill();
        x.fillStyle = '#392840';
        x.beginPath(); x.moveTo(8, -5); x.lineTo(14, 13); x.lineTo(9, 26);
        x.lineTo(3, 19); x.closePath(); x.fill();
        x.fillStyle = '#d9c9e0';
        x.beginPath(); x.ellipse(0, -20, 8.5, 10, 0, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#28202f';
        x.beginPath(); x.arc(0, -24, 9, Math.PI, Math.PI * 2); x.fill();
        const followerHair = x.createLinearGradient(-10, -32, 10, -4);
        followerHair.addColorStop(0, '#fff7ff'); followerHair.addColorStop(1, '#8c7b9d');
        x.fillStyle = followerHair;
        x.beginPath(); x.moveTo(-8, -29); x.quadraticCurveTo(-16, -18, -11, -5);
        x.lineTo(-5, -12); x.lineTo(0, -22); x.lineTo(6, -10);
        x.lineTo(12, -4); x.quadraticCurveTo(16, -24, 7, -31); x.closePath(); x.fill();
        x.fillStyle = '#241a2d';
        x.fillRect(-5, -21, 10, 4);
        x.strokeStyle = '#d9c4ec'; x.lineWidth = 2;
        x.beginPath(); x.ellipse(0, -25, 12, 13, 0, Math.PI * 1.08, Math.PI * 1.92); x.stroke();
        x.fillStyle = '#e9dcf2';
        x.beginPath(); x.arc(0, -38, 2.2, 0, Math.PI * 2); x.fill();
        x.strokeStyle = '#bda8ca'; x.lineWidth = 2.2; x.lineCap = 'round';
        x.beginPath(); x.moveTo(-7, -5); x.lineTo(-13, 15); x.moveTo(7, -5); x.lineTo(13, 15); x.stroke();

        // Distinct individual clothing details keep each follower readable at a glance.
        x.save();
        x.strokeStyle = 'rgba(245,228,255,.78)'; x.lineWidth = 1;
        x.beginPath();
        x.moveTo(-9, 2); x.quadraticCurveTo(-3, 10, -6, 25);
        x.moveTo(9, 2); x.quadraticCurveTo(3, 10, 6, 25);
        x.moveTo(-11, 26); x.quadraticCurveTo(0, 31, 11, 26);
        x.stroke();
        x.fillStyle = '#e8d5f5'; x.shadowColor = '#c58cff'; x.shadowBlur = 5;
        x.beginPath(); x.arc(0, 1, 2.1, 0, Math.PI * 2); x.fill();
        x.shadowBlur = 0;
        x.fillStyle = '#f3e9fa';
        x.beginPath(); x.arc(-3.2, -20, 1, 0, Math.PI * 2); x.fill();
        x.beginPath(); x.arc(3.2, -20, 1, 0, Math.PI * 2); x.fill();
        x.restore();
      }

      const attackAge = Number.isFinite(a.lastAttackAt) && a.lastAttackAt > 0
        ? game.state.elapsed - a.lastAttackAt : 99;
      const attackOnThisForm = a.soulActive ? spirit : !spirit;
      if (attackOnThisForm && attackAge >= 0 && attackAge < 0.34) {
        const fade = 1 - attackAge / 0.34;
        x.save();
        x.globalAlpha *= fade;
        x.strokeStyle = '#f3d7ff'; x.lineWidth = 4.2;
        x.shadowColor = '#c58cff'; x.shadowBlur = 12;
        x.beginPath(); x.arc(0, -13, isBody ? 35 : 27, -Math.PI * .92, -Math.PI * .08);
        x.stroke();
        x.strokeStyle = '#ffffff'; x.lineWidth = 1.5; x.shadowBlur = 0;
        x.beginPath(); x.arc(0, -13, isBody ? 27 : 21, -Math.PI * .82, -Math.PI * .18);
        x.stroke();
        x.restore();
      }

      if (spirit) {
        x.strokeStyle = '#d6b8ff'; x.lineWidth = 2.4;
        x.setLineDash([5, 4]);
        x.beginPath(); x.ellipse(0, 2, isBody ? 30 : 22, isBody ? 48 : 35, 0, 0, Math.PI * 2); x.stroke();
        x.setLineDash([]);
        x.fillStyle = 'rgba(190,150,255,.10)';
        x.beginPath(); x.ellipse(0, 2, isBody ? 25 : 18, isBody ? 42 : 30, 0, 0, Math.PI * 2); x.fill();
      }
      x.restore();
    }
    // Idora herself is rendered only on the hunter's own client; survivors never see her.
    if (playerRole === 'hunter') {
      drawActorModel(game.state.body, true, false);
      if (game.state.body.soulActive) drawActorModel(game.state.body, true, true);
    }
    Idora.allFollowers(game.state).filter(f => f.alive).forEach(f => {
      drawActorModel(f, false, false);
      if (f.soulActive) drawActorModel(f, false, true);
    });
    x.restore();
    return result;
  };
  const palletBreakButton = document.getElementById('sh-hunter-break-pallet');
  if (palletBreakButton) {
    palletBreakButton.addEventListener('click', event => {
      if (active() && actor()?.kind === 'body') {
        event.preventDefault(); event.stopImmediatePropagation();
        sayIdora('イドーラ本体はマップオブジェクトを操作できません。信者へ切り替えてください');
      }
    }, true);
    const oldContextButtons = root.updateContextButtons;
    if (typeof oldContextButtons === 'function') root.updateContextButtons = function () {
      const result = oldContextButtons.apply(this, arguments);
      if (active() && actor()?.kind === 'body') palletBreakButton.style.display = 'none';
      return result;
    };
  }
  const mapInteractButtons = [document.getElementById('sh-action'), document.getElementById('interact'), document.getElementById('sh-hunter-break-pallet')].filter(Boolean);
  const hunterVaultButton = document.getElementById('sh-hunter-vault-action');
  mapInteractButtons.concat(hunterVaultButton ? [hunterVaultButton] : []).forEach(button => {
    button.addEventListener('click', event => {
      if (active() && playerRole === 'hunter' && actor()?.kind === 'body') {
        event.preventDefault(); event.stopImmediatePropagation();
        sayIdora('イドーラ本体はマップオブジェクトを操作できません。信者へ切り替えてください');
      }
    }, true);
  });
  const contextButtons = root.updateContextButtons;
  if (typeof contextButtons === 'function') root.updateContextButtons = function () {
    const result = contextButtons.apply(this, arguments);
    if (active() && playerRole === 'hunter' && actor()?.kind === 'body') {
      mapInteractButtons.forEach(button => { button.style.display = 'none'; });
      if (hunterVaultButton) hunterVaultButton.style.display = 'none';
    }
    return result;
  };
  const runtime = root.SoulHuntCharacterRuntime;
  runtime?.registerControl('hunter', 'idora', 'hAttack', attackControlled);
  runtime?.registerControl('hunter', 'idora', 'hSoul', toggleControlledSoul);
  runtime?.registerControl('hunter', 'idora', 'hSoulReturn', returnControlledSoul);
  const invokeIdoraControl = (id, fallback) => {
    if (runtime) {
      const activeScope = runtime.getActive('hunter');
      if (activeScope?.side !== 'hunter') return false;
      if (activeScope.id === 'idora') return runtime.invokeActiveCharacterControl('hunter', 'idora', id);
      if (activeScope.id === 'flab' || activeScope.id === 'ivy') return runtime.invokeActiveControl('hunter', id);
      return false;
    }
    if (typeof fallback === 'function') { fallback(); return true; }
    return false;
  };
  const attackButton = document.getElementById('hAttack');
  if (attackButton) attackButton.addEventListener('click', event => {
    if (!active()) return;
    event.preventDefault(); event.stopImmediatePropagation(); invokeIdoraControl('hAttack', attackControlled);
  }, true);
  const soulButton = document.getElementById('hSoul');
  if (soulButton) soulButton.addEventListener('click', event => {
    if (active()) {
      event.preventDefault(); event.stopImmediatePropagation();
      // The shared runtime registry can be between character-scope transitions
      // while the match UI is already live. Never let that transient registry
      // state swallow the primary soul toggle: the active Idora integration is
      // the authoritative owner of this control.
      if (!invokeIdoraControl('hSoul', toggleControlledSoul)) toggleControlledSoul();
      return;
    }
    // Capture the click before other shared-panel handlers. This keeps the
    // legacy Flaballow/Ivy soul action alive after the Idora wrapper is loaded.
    if (playerRole === 'hunter' && state === 'play' &&
        (hunterVisual === 'flab' || hunterVisual === 'ivy')) {
      event.preventDefault(); event.stopImmediatePropagation();
      invokeIdoraControl('hSoul', hunterSoulToggle);
    }
  }, true);
  const soulReturnButton = document.getElementById('hSoulReturn');
  if (soulReturnButton) {
    soulReturnButton.style.position = 'relative';
    soulReturnButton.style.zIndex = '12';
    soulReturnButton.style.touchAction = 'none';
    soulReturnButton.addEventListener('pointerdown', event => {
      if (!active()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      returnControlledSoul();
    }, true);
    soulReturnButton.addEventListener('click', event => {
      if (active()) {
        event.preventDefault(); event.stopImmediatePropagation(); invokeIdoraControl('hSoulReturn', returnControlledSoul);
        return;
      }
      if (playerRole === 'hunter' && state === 'play' &&
          (hunterVisual === 'flab' || hunterVisual === 'ivy')) {
        event.preventDefault(); event.stopImmediatePropagation();
        invokeIdoraControl('hSoulReturn', returnHunterSoulToBody);
      }
    }, true);
  }
  function applyOffenseTackle(push, dirX, dirY) {
    if (!active()) return null;
    const a = actor();
    if (!a || !a.alive) return null;
    const pos = actorPosition(a);
    const length = Math.hypot(dirX, dirY) || 1;
    const dx = dirX / length, dy = dirY / length;
    const distance = Math.max(0, Math.min(300, Number(push) || 0));
    let allowed = 0, blocked = false;
    const proxy = { x: pos.x, y: pos.y };
    for (let d = 3; d <= distance; d += 3) {
      const test = { x: pos.x + dx*d, y: pos.y + dy*d };
      if (test.x < 20 || test.x > M.w-20 || test.y < 20 || test.y > M.h-20 ||
          (typeof root.circleBlocked === 'function' && root.circleBlocked(test.x,test.y,18, HN))) {
        blocked = true; break;
      }
      allowed = d;
    }
    a.knockback = { startX:pos.x, startY:pos.y, targetX:pos.x+dx*allowed,
      targetY:pos.y+dy*allowed, elapsed:0, duration:Math.max(.28,Math.min(.68,.24+allowed/650)),
      soul:!!a.soulActive };
    const obstacleBlocked = blocked || allowed < distance-.5;
     // Idora本体・信者も通常ハンターと同じく、障害物に押し当てた時だけスタン。
     if (obstacleBlocked) a.hitStun = Math.max(Number(a.hitStun)||0, Math.max(1.2,Math.min(4.0,1.2+allowed/95)));
     return { blocked: obstacleBlocked, distance: allowed };
  }
  function advanceOffenseTackle(dt) {
    const a = actor(), k = a?.knockback;
    if (!k) return;
    k.elapsed = Math.min(k.duration, k.elapsed + Math.max(0,Number(dt)||0));
    const t = k.duration > 0 ? k.elapsed/k.duration : 1;
    const eased = 1 - Math.pow(1-t,3);
    const desired = {x:k.startX+(k.targetX-k.startX)*eased,y:k.startY+(k.targetY-k.startY)*eased};
    const pos = actorPosition(a), proxy = {x:pos.x,y:pos.y};
    const dx=desired.x-pos.x,dy=desired.y-pos.y,len=Math.hypot(dx,dy);
    if (len > .1) {
      if (a.soulActive) {
        proxy.x += dx; proxy.y += dy;
        a.soulX = Math.max(18,Math.min(M.w-18,proxy.x));
        a.soulY = Math.max(18,Math.min(M.h-18,proxy.y));
      } else {
        moveSolid(proxy,dx/len,dy/len,Math.max(1,len/Math.max(.016,Number(dt)||.016)),dt);
        a.x=proxy.x; a.y=proxy.y;
      }
    }
    if (k.elapsed >= k.duration) a.knockback = null;
    syncHunterFromActor();
  }

  installUI();
  root.__SH_IDORA_INTEGRATION__ = {
    getState: () => game.state,
    start: () => root.startMatch('idora'),
    attack: attackControlled,
    applyOffenseTackle,
    switchControl: id => { const ok = Idora.switchControl(game.state,id); if(ok)syncHunterFromActor(); return ok; },
    toggleSoul: () => { const a=actor(); return !!a && Idora.toggleSoul(game.state,a.id); },
    createParasite: id => { const v=byId(id); return v && Idora.createParasite(game.state,v,game.state.elapsed,survivorId(v)); },
    updateAISymbols,
    isActive: active,
    isTerrorRadiusActive: () => active() && playerRole === 'survivor' && !!actor() && actor().kind !== 'body',
    getDiagnostics: () => ({ active: active(), gameActive: !!game.state?.active, matchState: state, hunter: hunterVisual, playerRole, controlledId: game.state?.controlledId || null, attackPhase: game.attack?.phase || null, activeScopeId: runtime?.getActive('hunter')?.id || null, updateTicks:game.updateTicks,lastUpdateDt:game.lastUpdateDt,attackAdvanceTicks:game.attackAdvanceTicks,lastAttackAdvance:game.lastAttackAdvance,actor:actor()?{id:actor().id,kind:actor().kind,x:actor().x,y:actor().y,soulActive:actor().soulActive,soulX:actor().soulX,soulY:actor().soulY,hitStun:actor().hitStun,attackCooldown:actor().attackCooldown}:null,bodyClasses: document.body.className, controlsDisplay: game.ui?.style.display || null })
  };
})(window);
