import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../multiplayer-runtime.js', import.meta.url), 'utf8');
const knightSource = fs.readFileSync(new URL('../knight.js', import.meta.url), 'utf8');

function makeBus() {
  const topics = new Map();
  let storedState = null;
  let authority = 'hunter';
  const makeClient = id => ({
    calls: [],
    channel(topic) {
      const channel = {
        topic, handlers: [],
        on(type, filter, callback) { this.handlers.push({ type, event: filter?.event, callback }); return this; },
        subscribe(callback) {
          const list = topics.get(topic) || [];
          list.push(this); topics.set(topic, list);
          callback?.('SUBSCRIBED'); return this;
        },
        async send(message) {
          for (const subscriber of topics.get(topic) || []) {
            for (const handler of subscriber.handlers) {
              if (handler.type === message.type && (!handler.event || handler.event === message.event)) {
                handler.callback({ payload: message.payload });
              }
            }
          }
          return 'ok';
        }
      };
      return channel;
    },
    async removeChannel(channel) {
      const list = topics.get(channel.topic) || [];
      topics.set(channel.topic, list.filter(x => x !== channel));
      return 'ok';
    },
    async rpc(name, args) {
      this.calls.push({ name, args });
      if (name === 'sh_match_start_game') return { data: { authority_user_id: authority }, error: null };
      if (name === 'sh_match_game_ping') return { data: { authority_user_id: authority, sequence: storedState?.sequence || 0, game_state: storedState || {} }, error: null };
      if (name === 'sh_match_store_game_state') { storedState = args.p_state; return { data: true, error: null }; }
      if (name === 'sh_match_finish_game') return { data: true, error: null };
      return { data: true, error: null };
    }
  });
  return { makeClient, setAuthority(id) { authority = id; }, get storedState() { return storedState; } };
}

function makePlayer(id, team, slot, client, members) {
  const actor = name => ({ id: name, role: 'itako', x: 100 + slot, y: 100, sx: 100, sy: 100, hp: 2, alive: true, soul: false, ai: { profile: { traits: {} } } });
  const intervals = new Map();
  let nextInterval = 1;
  const clickListeners = [];
  const keyListeners = [];
  const invoked = [];
  const sandbox = {
    window: null,
    document: { addEventListener: (name, fn) => { if (name === 'click') clickListeners.push(fn); }, getElementById: () => null },
    addEventListener: (name, fn) => { if (name === 'keydown') keyListeners.push(fn); },
    dispatchEvent: event => { sandbox.events.push(event); return true; },
    events: [], clickListeners, keyListeners, invoked,
    setInterval(fn, ms) { const n = nextInterval++; intervals.set(n, { fn, ms }); return n; },
    clearInterval(n) { intervals.delete(n); },
    setTimeout(fn, ms) { const n = nextInterval++; intervals.set(n, { fn, ms, timeout: true }); return n; },
    clearTimeout(n) { intervals.delete(n); },
    timers: intervals,
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options?.detail; } },
    Date, Math, JSON, Number, String, Object, Array, Map, Set,
    S: actor('s1'), ALLY2: actor('s2'), ALLY3: actor('s3'), ALLY4: actor('s4'),
    HN: { x: 900, y: 900, type: 'flab', attackState: { phase: 'idle' } },
    cps: [{ x: 500, y: 500, p: 0, done: false }], boards: [],
    input: { x: 0, y: 0 }, time: 300, presence: 0, state: 'play',
    playerRole: team, hunterVisual: 'flab', survivorVisual: 'itako',
    startMatch() { sandbox.state = 'play'; },
    moveSmart(a, dx, dy, speed, dt) { a.x += dx * speed * dt; a.y += dy * speed * dt; },
    updateSecondSurvivorAI(dt, a) { a.aiTicks = (a.aiTicks || 0) + 1; },
    SoulHuntCharacterRuntime: { invokeFor(side, character, control, actor, context) { invoked.push({ side, character, control, actor, context }); return true; } },
    soulHuntTeamState: { getMultiplayerState: () => ({ chairs: [{ id: 1, occupantId: null }], gates: [{ id: 1, p: 0, open: false }], carriedId: null, gateWork: false }), applyMultiplayerState: data => { sandbox.teamState = data; return true; } }
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: 'multiplayer-runtime.js' });
  const mine = members.find(x => x.user_id === id);
  return { sandbox, client, mine, run: async ms => { for (const timer of intervals.values()) if (timer.ms === ms) await timer.fn(); } };
}

test('five participants exchange survivor movement and skill intent through the authority', async () => {
  const bus = makeBus();
  const members = [
    { user_id: 'hunter', team: 'hunter', slot: 1, character_id: 'flab', persona: {} },
    ...[1,2,3,4].map(slot => ({ user_id: 'survivor'+slot, team: 'survivor', slot, character_id: 'itako', persona: { points: { left_0: 1 } } }))
  ];
  const clients = members.map(m => makePlayer(m.user_id, m.team, m.slot, bus.makeClient(m.user_id), members));
  for (const player of clients) {
    await player.sandbox.SoulHuntMultiplayerRuntime.start({
      client: player.client, me: player.mine.user_id, roomId: 'room-1',
      team: player.mine.team, slot: player.mine.slot, mine: player.mine,
      members, hunter: members[0]
    });
  }
  const host = clients[0].sandbox;
  const survivor2 = clients[2];
  survivor2.sandbox.input.x = 1;
  await survivor2.run(50);
  const before = host.ALLY2.x;
  host.updateSecondSurvivorAI(0.1, host.ALLY2);
  assert.ok(host.ALLY2.x > before, 'authority should apply the remote survivor movement');

  const click = survivor2.sandbox.clickListeners[0];
  assert.ok(click, 'survivor action capture should be installed');
  let prevented = false;
  click({ target: { closest: selector => selector === '[id]' ? ({ id: 'skill' }) : null }, preventDefault(){ prevented = true; }, stopPropagation(){}, stopImmediatePropagation(){} });
  assert.equal(prevented, true);
  await survivor2.run(50);
  host.updateSecondSurvivorAI(0.016, host.ALLY2);
  assert.ok(host.invoked.some(x => x.control === 'skill' && x.actor === host.S), 'authority should execute the remote character skill intent');
});

test('authority snapshots restore all four survivors, ciphers, chair state and match results', async () => {
  const bus = makeBus();
  const members = [
    { user_id: 'hunter', team: 'hunter', slot: 1, character_id: 'flab', persona: {} },
    ...[1,2,3,4].map(slot => ({ user_id: 'survivor'+slot, team: 'survivor', slot, character_id: 'itako', persona: {} }))
  ];
  const clients = members.map(m => makePlayer(m.user_id, m.team, m.slot, bus.makeClient(m.user_id), members));
  for (const player of clients) {
    await player.sandbox.SoulHuntMultiplayerRuntime.start({
      client: player.client, me: player.mine.user_id, roomId: 'room-2',
      team: player.mine.team, slot: player.mine.slot, mine: player.mine,
      members, hunter: members[0]
    });
  }
  const host = clients[0].sandbox, replica = clients[2].sandbox;
  host.ALLY2.x = 777; host.cps[0].p = 41;
  const snapshotTimer = [...host.timers.values()].find(x => x.ms === 100);
  assert.ok(snapshotTimer);
  await snapshotTimer.fn();
  assert.equal(replica.S.x, 777);
  assert.equal(replica.cps[0].p, 41);
  assert.equal(replica.teamState?.chairs?.length, 1);

  for (let i=0;i<8;i++)host.SoulHuntMultiplayerRuntime.serialize();
  await snapshotTimer.fn();
  assert.equal(bus.storedState?.protocol, 1);
  await replica.SoulHuntMultiplayerRuntime.stop();
  await replica.SoulHuntMultiplayerRuntime.start({
    client: clients[2].client, me: 'survivor2', roomId: 'room-2',
    team: 'survivor', slot: 2, mine: members[2], members, hunter: members[0]
  });
  assert.equal(replica.S.x, 777, 'reconnected client should restore the persisted authority snapshot');

  host.state = 'win';
  host.__shMatchResult = { winner: 'hunter', playerWon: true, escaped: 0, eliminated: 4, remaining: 0 };
  await snapshotTimer.fn();
  assert.ok(clients[0].client.calls.some(x => x.name === 'sh_match_finish_game'));
  assert.equal(replica.state, 'win');
});

test('live authority failover promotes a survivor and remaps remote survivor slots', async () => {
  const bus = makeBus();
  const members = [
    { user_id: 'hunter', team: 'hunter', slot: 1, character_id: 'flab', persona: {} },
    ...[1,2,3,4].map(slot => ({ user_id: 'survivor'+slot, team: 'survivor', slot, character_id: 'itako', persona: {} }))
  ];
  const clients = members.map(m => makePlayer(m.user_id, m.team, m.slot, bus.makeClient(m.user_id), members));
  for (const player of clients) {
    await player.sandbox.SoulHuntMultiplayerRuntime.start({
      client: player.client, me: player.mine.user_id, roomId: 'room-3',
      team: player.mine.team, slot: player.mine.slot, mine: player.mine,
      members, hunter: members[0]
    });
  }
  const promoted = clients[2], remote = clients[1];
  bus.setAuthority('survivor2');
  await promoted.run(4000);
  assert.equal(promoted.sandbox.__SH_MULTIPLAYER_REPLICA, false);
  assert.equal(promoted.sandbox.SoulHuntMultiplayerRuntime.status.isAuthority, true);
  remote.sandbox.input.x = 1;
  await remote.run(50);
  const before = promoted.sandbox.ALLY2.x;
  promoted.sandbox.updateSecondSurvivorAI(0.1, promoted.sandbox.ALLY2);
  assert.ok(promoted.sandbox.ALLY2.x > before, 'promoted survivor authority should map slot 1 to its remote ally actor');
  assert.ok([...promoted.sandbox.timers.values()].some(x => x.ms === 100), 'new authority should begin broadcasting snapshots');
});

test('Knight multiplayer actions invoke actor-aware sword and special skill methods',()=>{
 assert.match(knightSource,/function useMainSkillFor\(v\)/);
 assert.match(knightSource,/function useExtraFor\(v,k\)/);
 assert.match(knightSource,/function swipeFor\(v,dir\)/);
 assert.match(source,/knight-direction:/);
 assert.match(source,/useExtraFor\?\.\(actor/);
 assert.match(source,/document\.addEventListener\('pointerup'/);
 assert.match(knightSource,/__shKnightGuideMoved/);
});

test('authority reconnect fetches and applies the persisted snapshot before publishing a fresh one',()=>{
 assert.match(source,/const \{data:initialState,error:initialStateError\}=await client\.rpc\('sh_match_game_ping'/);
 assert.match(source,/if\(initialState\?\.game_state\?\.protocol===1\)applySnapshot\(initialState\.game_state\)/);
 assert.match(source,/snapshotTimer=setInterval\(publishSnapshot,100\)/);
});
test('multiplayer snapshots are persisted at least twice per second',()=>{
 assert.match(source,/snap\.sequence%5===0/);
});
test('selected survivor character is set before startMatch activates character runtime scopes',()=>{
 assert.match(source,/survivorVisual=c\.team==='survivor'\?c\.mine\.character_id[\s\S]{0,220}startMatch\(hunterId\)/);
 assert.doesNotMatch(source,/startMatch\(hunterVisual\);\s*survivorVisual=/);
});
test('multiplayer mobile action capture supports pointerup as well as click',()=>{
 assert.match(source,/document\.addEventListener\('pointerup',[\s\S]*?pendingActions\.push\(map\[el\.id\]\)/);
 assert.match(source,/__shMpPointerActionAt/);
});

test('remote actions use actor-aware skill, decode, soul and soul-return handlers',()=>{
 assert.match(source,/\['traveler','helper','magician','collector','offense','farmer','dopagagi','knight','prisoner'\]\.includes\(id\)/);
 assert.match(source,/rt\?\.invokeFor\('survivor',id,'newSkill',S\)/);
 assert.match(source,/actor\.ai\.mode='decode'/);
 assert.match(source,/remote\.mode='decode';remote\.forceAI=true/);
 assert.match(source,/actor\.shSoulReturnCD=15/);
 assert.match(source,/const keys=new Set\(\[\.\.\.Object\.keys\(target\),\.\.\.Object\.keys\(source\)\]\)/);
 assert.doesNotMatch(source,/delete target\[k\]/);
 assert.match(source,/remoteInputs\.set\(member\.slot,current\);if\(Array\.isArray\(p\.actions\)\)/);
});
test('spectating clients cannot send movement or ability input',()=>{
 assert.match(source,/window\.__shSpectating\?0:/);
 assert.match(source,/if\(window\.__shSpectating\)\{e\.preventDefault\(\);e\.stopPropagation\(\);e\.stopImmediatePropagation\(\);return;\}/);
});
