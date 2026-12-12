/* Soul Hunt - Idora match-engine integration.
 * Loaded after the legacy match scripts so it can wrap, rather than rewrite,
 * the Flaballow/Ivy engine. All Idora state remains isolated in SoulHuntIdora.
 */
(function (root) {
  'use strict';
  if (root.__SH_IDORA_INTEGRATION__) return;
  const Idora = root.SoulHuntIdora;
  if (!Idora) throw new Error('Idora subsystem must load before its integration');

  const game = { state: null, removalTask: null, parasiteMode: false, wallAngle: 0, ui: null };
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
    HN.attack = 0; HN.attackRecovery = 0;
    HN.soul = !!a.soulActive; HN.sx = Number(a.soulX) || a.x; HN.sy = Number(a.soulY) || a.y;
    HN.fourControl = false;
    HN.attackState = { phase: 'idle', targetId: null, elapsed: 0, duration: 0, recovery: 0,
      originX: HN.x, originY: HN.y, hitConfirmed: false };
  }
  function syncActorFromHunter() {
    const a = actor();
    if (!a) return;
    if (HN.soul) { a.soulActive = true; a.soulX = Number(HN.sx) || a.soulX || a.x; a.soulY = Number(HN.sy) || a.soulY || a.y; }
    else { a.x = HN.x; a.y = HN.y; a.soulActive = false; a.soulX = a.x; a.soulY = a.y; }
    if (Math.hypot(input.x, input.y) > .08) {
      const len = Math.hypot(input.x, input.y);
      a.dirX = input.x / len; a.dirY = input.y / len;
    } else {
      a.dirX = HN.dirX || a.dirX; a.dirY = HN.dirY || a.dirY;
    }
  }
  function nearestSurvivor(origin, excludeId) {
    return survivors().filter(alive).filter(v => survivorId(v) !== excludeId)
      .map(v => ({ v, distance: Math.hypot(v.x - origin.x, v.y - origin.y) }))
      .sort((a, b) => a.distance - b.distance)[0] || null;
  }
  function moveActor(a, target, speed, dt) {
    if (!a || !target || !Number.isFinite(dt) || dt <= 0) return;
    const dx = target.x - a.x, dy = target.y - a.y, len = Math.hypot(dx, dy);
    if (len < 2) return;
    const nx = dx / len, ny = dy / len;
    a.dirX = nx; a.dirY = ny;
    const proxy = { x: a.x, y: a.y };
    moveSolid(proxy, nx, ny, speed, dt);
    a.x = proxy.x; a.y = proxy.y;
  }
  function followActors(dt) {
    const s = game.state, body = s.body;
    // The original follower is an independent actor. Never auto-pull or teleport it
    // onto Idora's body; it stays at its own coordinates until explicitly controlled.
    s.followers.slice().forEach(f => {
      const host = byId(f.hostId);
      if (!host || !alive(host)) { Idora.removeFollower(s, f.id, 'host-unavailable'); return; }
      // Only unselected followers follow their hosts. The selected follower moves independently.
      if (f.id === s.controlledId) return;
      const dist = Math.hypot(host.x - f.x, host.y - f.y);
      const maxRange = s.presence >= 2 ? 320 : 180;
      if (dist > 42) moveActor(f, host, Idora.CONFIG.followerSpeed * (s.presence >= 2 ? 1.07 : 1), dt);
      const nowDist = Math.hypot(host.x - f.x, host.y - f.y);
      if (nowDist > maxRange) { f.x = host.x - (host.faceX || 1) * 34; f.y = host.y - (host.faceY || 0) * 34; }
    });
  }
  function hitWithFollower(f, target) {
    if (!f || !target || !alive(target) || f.attackRecovery > 0) return false;
    const savedHunter = { x: HN.x, y: HN.y };
    const savedActor = { x: f.x, y: f.y };
    const pos = actorPosition(f);
    if (f.soulActive) { f.x = pos.x; f.y = pos.y; }
    HN.x = pos.x; HN.y = pos.y;
    let ok = false;
    try {
      ok = Idora.attack(game.state, f.id, target, victim => applyHunterDamage(victim, 1), survivorId(target));
    } finally {
      f.x = savedActor.x; f.y = savedActor.y;
      HN.x = savedHunter.x; HN.y = savedHunter.y;
    }
    if (!ok) return false;
    HN.hitCount = (Number(HN.hitCount) || 0) + 1;
    presence = HN.hitCount >= 5 ? 2 : (HN.hitCount >= 2 ? 1 : 0);
    Idora.setPresence(game.state, presence);
    if (Idora.hostFollower(game.state, survivorId(target))) Idora.onHostDamaged(game.state, survivorId(target));
    sayIdora('信者の攻撃が命中！ 創造ゲージ +' + Idora.CONFIG.hitGaugeGain + '%');
    return true;
  }
  function attackControlled() {
    if (!active() || playerRole !== 'hunter') return false;
    const a = actor();
    if (!a || a.kind === 'body') { sayIdora('イドーラ本体は攻撃できません。信者へ操作を切り替えてください'); return false; }
    if (a.attackRecovery > 0) return false;
    const target = nearestSurvivor(actorPosition(a), a.kind === 'parasite' ? a.hostId : null);
    if (!target || target.distance > Idora.CONFIG.attackRange) {
      sayIdora('攻撃範囲は60 unitsです。サバイバーに近づいてください'); return false;
    }
    return hitWithFollower(a, target.v);
  }
  function aiDecision(dt) {
    if (!active() || playerRole !== 'survivor') return;
    const s = game.state, body = s.body;
    const target = nearestSurvivor(body);
    if (!target) return;
    if (s.parasiteCooldown <= 0 && s.followers.length < Idora.CONFIG.maxFollowers) {
      const host = survivors().filter(alive).find(v => !Idora.hostFollower(s, survivorId(v)));
      if (host) Idora.createParasite(s, host, s.elapsed, survivorId(host));
    }
    const dist = Math.hypot(target.v.x - body.x, target.v.y - body.y);
    if (dist > 190) moveActor(body, target.v, Idora.CONFIG.bodySpeed, dt);
    followActors(dt);
    const all = Idora.allFollowers(s).filter(f => f.alive && f.kind !== 'body');
    const best = all.slice().sort((a, b) => {
      const da = nearestSurvivor(a, a.kind === 'parasite' ? a.hostId : null)?.distance ?? Infinity;
      const db = nearestSurvivor(b, b.kind === 'parasite' ? b.hostId : null)?.distance ?? Infinity;
      return da - db;
    })[0];
    if (best && best.id !== s.controlledId) Idora.switchControl(s, best.id);
    const controlled = actor();
    if (controlled && controlled.kind !== 'body' && controlled.attackRecovery <= 0) {
      const prey = nearestSurvivor(controlled, controlled.kind === 'parasite' ? controlled.hostId : null);
      if (prey && prey.distance <= Idora.CONFIG.attackRange) hitWithFollower(controlled, prey.v);
    }
    syncHunterFromActor();
  }
  function createButton(id, label, handler) {
    const b = document.createElement('button');
    b.type = 'button'; b.id = id; b.textContent = label;
    b.style.cssText = 'position:relative;flex:0 0 auto;max-width:100%;white-space:normal;min-height:38px;padding:7px 10px;border:1px solid #bba6e8;border-radius:9px;background:#211a35;color:#fff;font-weight:800;font-size:12px;touch-action:manipulation;';
    b.addEventListener('click', handler);
    return b;
  }
  function buildUI() {
    if (game.ui) game.ui.remove();
    const panel = document.createElement('div');
    panel.id = 'idoraControls';
    panel.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:80;display:none;flex-direction:column;gap:7px;width:min(300px,44vw);box-sizing:border-box;padding:9px;border-radius:12px;background:#090d18f2;border:1px solid #bba6e8;max-height:58vh;overflow:auto;';
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;width:100%;gap:5px;';
    const attack = createButton('idoraAttack', '攻撃', attackControlled);
    attack.style.cssText += 'width:100%;min-height:48px;background:#8f3048;border-color:#f0a4b8;font-size:15px;';
    panel.append(attack);
    row.append(
      createButton('idoraSoul', '魂化', toggleControlledSoul),
      createButton('idoraConvey', '操作対象', showFollowers),
      createButton('idoraParasite', '寄生', showHosts),
      createButton('idoraWall', '創造の壁', createCurrentWall),
      createButton('idoraWallAngle', '壁向き：横', toggleWallAngle),
      createButton('idoraTransfer', '創造ゲージ移譲', transferGauge)
    );
    const list = document.createElement('div');
    list.id = 'idoraSelectionList';
    list.style.cssText = 'display:none;flex-direction:column;gap:5px;';
    panel.append(row, list);
    document.body.append(panel);
    game.ui = panel;
    const previousSymbol = document.getElementById('idoraSymbolAction'); if (previousSymbol) previousSymbol.remove();
    const status = document.createElement('div'); status.id = 'idoraStatus';
    status.style.cssText = 'position:fixed;right:10px;top:10px;z-index:66;padding:7px 10px;border-radius:9px;background:#090d18eF;border:1px solid #bba6e8;color:#fff;font-size:12px;line-height:1.5;pointer-events:none;display:none;';
    document.body.append(status);
    const symbol = createButton('idoraSymbolAction', '原初の記号', symbolAction);
    symbol.style.cssText += 'position:fixed;right:12px;bottom:215px;z-index:66;display:none;';
    document.body.append(symbol);
  }
  function showPanel(items, label, onPick) {
    const list = document.getElementById('idoraSelectionList');
    if (!list) return;
    list.replaceChildren();
    const title = document.createElement('strong'); title.textContent = label; list.append(title);
    items.forEach(item => {
      const b = createButton('idoraPick-' + item.id, item.label, () => { onPick(item); list.style.display = 'none'; });
      list.append(b);
    });
    list.style.display = items.length ? 'flex' : 'none';
    if (!items.length) sayIdora('対象がいません');
  }
  function toggleControlledSoul() {
    if (!active() || playerRole !== 'hunter') return;
    const a = actor();
    if (!a) return;
    if (!Idora.toggleSoul(game.state, a.id)) return sayIdora('魂化を切り替えられません');
    if (a.soulActive) {
      HN.soul = true; HN.sx = a.soulX; HN.sy = a.soulY;
      sayIdora((a.kind === 'body' ? 'イドーラ' : '信者') + 'の魂を分離しました');
    } else {
      HN.soul = false; HN.x = a.x; HN.y = a.y;
      HN.sx = a.x; HN.sy = a.y;
      sayIdora((a.kind === 'body' ? 'イドーラ' : '信者') + 'が本体へ帰還しました');
    }
    refreshUI();
  }
  function showFollowers() {
    if (!active() || playerRole !== 'hunter') return;
    const items = Idora.allFollowers(game.state).filter(f => f.alive).map(f => ({
      id: f.id, label: (f.kind === 'companion' ? '同行信者' : '信者：' + (byId(f.hostId)?.name || f.hostId)) +
        (f.supportCooldown > 0 ? ' / CD ' + Math.ceil(f.supportCooldown) + '秒' : ''),
      actor: f
    }));
    items.unshift({ id: game.state.body.id, label: 'イドーラ本体（攻撃不可）', actor: game.state.body });
    showPanel(items, '操作する存在を選択', item => {
      if (!Idora.switchControl(game.state, item.id)) return sayIdora('現在の動作中は操作を切り替えられません');
      syncHunterFromActor(); refreshUI(); sayIdora('操作対象を切り替えました');
    });
  }
  function showHosts() {
    if (!active() || playerRole !== 'hunter') return;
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
  function createCurrentWall() {
    if (!active() || playerRole !== 'hunter') return;
    const a = actor();
    const pos = actorPosition(a);
    const wall = a && Idora.createWall(game.state, a.id, pos.x, pos.y, game.wallAngle);
    if (!wall) return sayIdora('創造ゲージが不足しています');
    sayIdora('創造の壁を生成しました'); refreshUI();
  }
  function toggleWallAngle() {
    game.wallAngle = game.wallAngle === 0 ? Math.PI / 2 : 0;
    const b = document.getElementById('idoraWallAngle');
    if (b) b.textContent = game.wallAngle === 0 ? '壁向き：横' : '壁向き：縦';
  }
  function transferGauge() {
    if (!active() || playerRole !== 'hunter') return;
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
        if (!follower || (threat && Math.hypot(threat.x-v.x,threat.y-v.y) < 220) || v.hitStun > 0) {
          v._idoraRemovalTask = null; v._idoraRemoving = false;
          return;
        }
        if (Idora.advanceRemoval(game.state, task, dt)) {
          v.idoraSymbol = false; v._idoraRemovalTask = null; v._idoraRemoving = false;
        }
        return;
      }
      if (!v.idoraSymbol || (threat && Math.hypot(threat.x-v.x,threat.y-v.y) < 320)) return;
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
  function refreshUI() {
    if (!game.ui) return;
    const show = active() && document.body.classList.contains('hunter-player');
    game.ui.style.display = show ? 'flex' : 'none';
    // Keep legacy hunter controls out of the Idora panel.
    ['hunterSkills','hSoul','hSoulReturn','hAttack','hSoulMove','hFormation','hPossess','hSoulDepend','hSoulStone','hTransfer','hTrack','hCarry','flabSoulSelect'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = show ? 'none' : el.style.display;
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
    const attackTarget = show && a && a.kind !== 'body'
      ? nearestSurvivor(actorPosition(a), a.kind === 'parasite' ? a.hostId : null)
      : null;
    const attackReady = !!(attackTarget && attackTarget.distance <= Idora.CONFIG.attackRange &&
      a.attackRecovery <= 0);
    const setButton = (id, visible, label) => {
      const el = document.getElementById(id);
      if (!el) return;
      // Unavailable skills are removed from the active form, not left as disabled clutter.
      el.style.display = show && visible ? 'inline-flex' : 'none';
      el.disabled = !(show && visible);
      if (label) el.textContent = label;
      el.setAttribute('aria-hidden', show && visible ? 'false' : 'true');
    };
    setButton('idoraAttack', attackReady);
    setButton('idoraSoul', !!a, a?.soulActive ? '本体へ帰還' : '魂化');
    setButton('idoraConvey', !!a && otherActors);
    setButton('idoraParasite', parasiteReady);
    setButton('idoraWall', wallReady);
    setButton('idoraWallAngle', wallReady, game.wallAngle === 0 ? '壁向き：横' : '壁向き：縦');
    setButton('idoraTransfer', transferReady);
    const symbol = document.getElementById('idoraSymbolAction');
    if (symbol) {
      const markNearby = active() && document.body.classList.contains('survivor-player') &&
        game.state.marks.some(m => m.active && Math.hypot(m.x-S.x,m.y-S.y) <= 65);
      symbol.style.display = active() && document.body.classList.contains('survivor-player') && (markNearby || S.idoraSymbol) ? 'block' : 'none';
      symbol.textContent = S.idoraSymbol ? '原初の記号：解除／中断' : '原初の記号を拾う';
    }
    const status = document.getElementById('idoraStatus');
    if (status) {
      status.style.display = active() ? 'block' : 'none';
      if (active()) {
        const current = actor();
        const form = current?.kind === 'body' ? 'イドーラ本体' :
          current?.kind === 'companion' ? '同行信者' : '寄生信者';
        status.textContent = '創造：' + Math.floor(game.state.body.gauge) + '% / 操作：' +
          form + (current?.soulActive ? '（魂化中）' : '') +
          ' / 信者：' + game.state.followers.length + '体';
      }
    }
  }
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
      document.body.classList.remove('flab-player', 'ivy-player');
      document.body.classList.add('idora-player');
    }
    if (args[0] !== 'idora') {
      game.state = null; game.removalTask = null; refreshUI(); return result;
    }
    game.state = Idora.createState();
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
    ['hSoul','hSoulReturn'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
    const attack = document.getElementById('hAttack'); if (attack) attack.style.display = playerRole === 'hunter' ? 'block' : 'none';
    syncHunterFromActor(); refreshUI(); return result;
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
  const oldAI = root.aiHunterDecision;
  if (typeof oldAI === 'function') root.aiHunterDecision = function (dt) {
    if (active()) return aiDecision(dt);
    return oldAI.apply(this, arguments);
  };
  const oldUpdate = root.update;
  if (typeof oldUpdate === 'function') root.update = function (dt) {
    if (!active()) return oldUpdate.apply(this, arguments);
    Idora.tick(game.state, dt);
    if (playerRole === 'hunter') syncHunterFromActor();
    if (game.state.presence >= 2 && HN.palletBreaking && HN.palletBreaking.breaking) {
      HN.palletBreaking.breakElapsed = (Number(HN.palletBreaking.breakElapsed) || 0) + dt * (Idora.CONFIG.followerPalletBreakBonusPresence2 / 100);
    }
    const oldX = input.x, oldY = input.y;
    if (playerRole === 'hunter') { input.x = 0; input.y = 0; }
    const result = oldUpdate.apply(this, arguments);
    trackEliminations();
    if (playerRole === 'hunter') {
      input.x = oldX; input.y = oldY;
      const a = actor();
      if (a && !HN.stun && Math.hypot(oldX, oldY) > .08) {
        const len = Math.hypot(oldX, oldY), speed = a.kind === 'body'
          ? Idora.CONFIG.bodySpeed
          : Idora.CONFIG.followerSpeed * (game.state.presence >= 2 ? 1.07 : 1);
        if (a.soulActive) {
          const spirit = { x: a.soulX, y: a.soulY };
          moveSolid(spirit, oldX/len, oldY/len, speed, dt);
          a.soulX = spirit.x; a.soulY = spirit.y;
          HN.soul = true; HN.sx = spirit.x; HN.sy = spirit.y;
        } else {
          moveSolid(HN, oldX/len, oldY/len, speed, dt);
        }
      }
      syncActorFromHunter();
    }
    followActors(dt);
    if (playerRole !== 'hunter') syncHunterFromActor();
    updateSymbol(dt);
    updateAISymbols(dt);
    if (playerRole === 'hunter') {
      const a = actor();
      if (a && a.kind !== 'body' && a.attackRecovery <= 0) {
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
    x.setTransform(camera.zoom, 0, 0, camera.zoom, -camera.cx*camera.zoom, -camera.cy*camera.zoom);
    const controlled = actor();
    if (playerRole === 'survivor' && controlled && controlled.kind !== 'body') {
      const radius = Number(window.__shIdentityVRangeUnits?.(32)) || 1066;
      x.beginPath(); x.arc(controlled.x, controlled.y, radius, 0, Math.PI * 2);
      x.strokeStyle = 'rgba(206, 170, 255, .22)'; x.lineWidth = 4 / camera.zoom;
      x.setLineDash([14 / camera.zoom, 12 / camera.zoom]); x.stroke(); x.setLineDash([]);
    }
    game.state.walls.forEach(w => {
      x.save(); x.translate(w.x,w.y); x.rotate(w.angle);
      x.fillStyle = '#a7a0bd'; x.strokeStyle = '#f1eaff'; x.lineWidth = 3;
      x.fillRect(-w.width/2,-w.thickness/2,w.width,w.thickness); x.strokeRect(-w.width/2,-w.thickness/2,w.width,w.thickness);
      x.restore();
    });
    game.state.marks.filter(m => m.active).forEach(m => {
      x.beginPath(); x.arc(m.x,m.y,13,0,Math.PI*2); x.fillStyle = '#e5d28a'; x.fill();
      x.strokeStyle = '#fff3c4'; x.lineWidth = 3; x.stroke();
    });
    function drawActorModel(a, isBody, spirit = false) {
      const px = spirit ? a.soulX : a.x, py = spirit ? a.soulY : a.y;
      const scale = isBody ? 1.28 : 1;
      x.save(); x.translate(px, py);
      x.rotate(Math.atan2(a.dirY || 0, a.dirX || 1) + Math.PI / 2);
      x.scale(scale, scale);
      x.globalAlpha = .26; x.fillStyle = '#05030b';
      x.beginPath(); x.ellipse(0, 8, 17, 8, 0, 0, Math.PI * 2); x.fill();
      x.globalAlpha = spirit ? .72 : (a.soulActive ? .52 : 1);
      // Long, layered mantle and trailing veils.
      const mantle = x.createLinearGradient(-13, -12, 14, 24);
      mantle.addColorStop(0, isBody ? '#d9c9ef' : '#c7b5e4');
      mantle.addColorStop(.28, isBody ? '#514064' : '#6f5a89');
      mantle.addColorStop(1, '#171020');
      x.fillStyle = mantle;
      x.beginPath(); x.moveTo(-9, -14); x.quadraticCurveTo(-18, 1, -15, 21);
      x.quadraticCurveTo(-7, 17, 0, 25); x.quadraticCurveTo(8, 17, 15, 21);
      x.quadraticCurveTo(18, 1, 9, -14); x.closePath(); x.fill();
      x.strokeStyle = isBody ? '#b9a2d6' : '#9d87ba'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(-7, -9); x.quadraticCurveTo(-20, 7, -22, 20);
      x.moveTo(7, -9); x.quadraticCurveTo(20, 7, 22, 20); x.stroke();
      // Arms and narrow lower body.
      x.strokeStyle = '#d9c9e8'; x.lineWidth = 4; x.lineCap = 'round';
      x.beginPath(); x.moveTo(-9, -8); x.lineTo(-15, 6); x.moveTo(9, -8); x.lineTo(15, 6); x.stroke();
      x.strokeStyle = '#241a30'; x.lineWidth = 5;
      x.beginPath(); x.moveTo(-5, 17); x.lineTo(-7, 27); x.moveTo(5, 17); x.lineTo(7, 27); x.stroke();
      // Head, face veil and crown-like tendrils.
      x.fillStyle = '#d8c9e5'; x.beginPath(); x.ellipse(0, -20, 7, 9, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#241a31'; x.beginPath(); x.arc(0, -23, 9, Math.PI, Math.PI * 2); x.fill();
      x.strokeStyle = '#cbb5e8'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(-5, -27); x.quadraticCurveTo(-18, -35, -17, -45);
      x.moveTo(5, -27); x.quadraticCurveTo(18, -35, 17, -45);
      x.moveTo(-2, -29); x.quadraticCurveTo(-8, -43, -3, -49);
      x.moveTo(2, -29); x.quadraticCurveTo(8, -43, 3, -49); x.stroke();
      x.fillStyle = '#f1e5ff'; x.fillRect(-4, -22, 2, 2); x.fillRect(2, -22, 2, 2);
      if (spirit) {
        x.strokeStyle = '#8feaff'; x.lineWidth = 2; x.setLineDash([4, 3]);
        x.beginPath(); x.ellipse(0, 0, 25, 35, 0, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
      } else if (a.id === game.state.controlledId) {
        x.strokeStyle = '#ffe58a'; x.lineWidth = 2.5;
        x.beginPath(); x.ellipse(0, 0, 23, 33, 0, 0, Math.PI * 2); x.stroke();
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
  const attackButton = document.getElementById('hAttack');
  if (attackButton) attackButton.addEventListener('click', event => {
    if (!active()) return;
    event.preventDefault(); event.stopImmediatePropagation(); attackControlled();
  }, true);
  installUI();
  root.__SH_IDORA_INTEGRATION__ = {
    getState: () => game.state,
    start: () => root.startMatch('idora'),
    attack: attackControlled,
    switchControl: id => { const ok = Idora.switchControl(game.state,id); if(ok)syncHunterFromActor(); return ok; },
    toggleSoul: () => { const a=actor(); return !!a && Idora.toggleSoul(game.state,a.id); },
    createParasite: id => { const v=byId(id); return v && Idora.createParasite(game.state,v,game.state.elapsed,survivorId(v)); },
    updateAISymbols,
    isActive: active,
    isTerrorRadiusActive: () => active() && playerRole === 'survivor' && !!actor() && actor().kind !== 'body',
    getDiagnostics: () => ({ active: active(), gameActive: !!game.state?.active, matchState: state, hunter: hunterVisual, playerRole, bodyClasses: document.body.className, controlsDisplay: game.ui?.style.display || null })
  };
})(window);
