import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../nurse.js', import.meta.url), 'utf8');
const indexSource = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

function setup({survivors=[],presence=0}={}){
  let clock=1000;
  const HN={x:0,y:0,dirX:1,dirY:0,stun:0,hitCount:0,attackState:{phase:'idle',recovery:0}};
  const runtime={hooks:{},controls:{},
    register(side,id,kind,fn){this.hooks[kind]=fn;},
    registerControl(side,id,name,fn){this.controls[name]=fn;}
  };
  const events=[];
  let currentPresence=presence;
  const bridge={
    state:()=> 'play',playerRole:()=> 'hunter',hunterId:()=> 'nurse',hunter:()=>HN,
    survivors:()=>survivors,presence:()=>currentPresence,setPresence:v=>{currentPresence=v;},
    map:()=>({w:1000,h:800}),wallBlocked:()=>false,
    damage:(v,amount)=>{events.push({type:'damage',id:v.id,amount});v.hp=Math.max(0,v.hp-amount);return true;},
    returnSoul:v=>{v.soul=false;v.sx=v.x;v.sy=v.y;events.push({type:'returnSoul',id:v.id});},
    say:message=>events.push({type:'say',message}),attack:()=>true
  };
  const root={__SH_NURSE_BRIDGE__:bridge,SoulHuntCharacterRuntime:runtime,devicePixelRatio:1};
  const context={window:root,performance:{now:()=>clock},Math,Number,String,Object,Array,Boolean,Map,Set};
  vm.runInNewContext(source,context,{filename:'nurse.js'});
  return {api:root.SoulHuntNurse,root,runtime,HN,events,survivors,
    advance(ms){clock+=ms;},setPresence(v){currentPresence=v;}};
}


test('Nurse blink attack uses 1.5 damage and 3.2 second hit recovery',()=>{
  assert.match(indexSource,/resolveHunterAttack\(targetId,originX,originY,dirX,dirY,isNurseBlinkAttack=false\)/);
  assert.match(indexSource,/applyHunterDamage\(target,1\.5\)/);
  assert.match(indexSource,/a\.nurseBlinkAttack&&a\.hitConfirmed\)a\.recovery=3\.2/);
  assert.match(indexSource,/HN\._shNurseBlinkDashing\)return false/);
});

test('registers an isolated hunter runtime without replacing shared input or movement',()=>{
  const env=setup();
  assert.equal(env.api.CONFIG.price,4508);
  assert.equal(env.api.CONFIG.testServerPrice,0);
  assert.equal(env.api.CONFIG.blinkChargeSeconds,2.8);
  assert.equal(env.api.CONFIG.blinkChainWindow,1.5);
  assert.deepEqual(Array.from(env.api.CONFIG.blinkChainStuns),[1.4,1.9,2.3]);
  assert.equal(env.api.CONFIG.ampuleRange,456);
  assert.equal(env.api.CONFIG.adrenalineDuration,12);
  assert.equal(typeof env.runtime.hooks.update,'function');
  assert.equal(typeof env.runtime.hooks.render,'function');
  assert.equal(typeof env.runtime.hooks.aiDecision,'function');
  assert.equal(typeof env.runtime.hooks.aiCombat,'function');
  assert.deepEqual(Object.keys(env.runtime.controls).sort(),
    ['hAttack','nurseAdrenaline','nurseAmpule','nurseBlinkRelease','nurseBlinkStart','nurseMist','nurseSilence'].sort());
});

test('blink damages each survivor it crosses by exactly 0.5 HP per blink',()=>{
  const survivor={id:'s1',x:120,y:0,hp:2,alive:true};
  const env=setup({survivors:[survivor]});
  assert.equal(env.api.blinkTo(1,0,1),true);
  assert.equal(survivor.hp,2,'damage is applied as the dash crosses the survivor');
  assert.equal(env.HN.x,0,'blink should not teleport immediately');
  env.runtime.hooks.update({dt:.34});
  assert.equal(survivor.hp,1.5);
  assert.equal(env.events.filter(e=>e.type==='damage').length,1);
  assert.equal(env.events[0].amount,.5);
  assert.equal(env.HN.x,300);
  assert.equal(env.api.getState().blinkCharges,1);
  env.HN.stun=0;
  survivor.x=400;
  assert.equal(env.api.blinkTo(1,0,1),true);
  env.runtime.hooks.update({dt:.34});
  assert.equal(survivor.hp,1);
  assert.equal(env.api.getState().blinkCharges,0);
  assert.ok(Math.abs(env.api.getState().blinkCd-(7-.34))<.001);
});

test('blink charge caps at 2.8 seconds and release uses the charged distance',()=>{
  const env=setup();
  const n=env.api.getState();
  n.blinkCharging=true;
  env.runtime.hooks.update({dt:2.8});
  assert.equal(n.blinkCharge,2.8);
  assert.equal(env.api.releaseBlink(),true);
  assert.equal(env.HN.x,0,'release starts a dash');
  assert.ok(n.blinkDash);
  env.runtime.hooks.update({dt:.34});
  assert.equal(env.HN.x,300);
  assert.equal(n.blinkDash,null);
  assert.equal(n.blinkCharging,false);
  assert.equal(n.blinkCharge,0);
});


test('blink chain applies one stun only after the chain ends, based on blinks used',()=>{
  const env=setup();
  const n=env.api.getState();
  assert.equal(env.api.blinkTo(1,0,1),true);
  env.runtime.hooks.update({dt:.34});
  assert.equal(n.blinkDash,null);
  assert.equal(env.HN.stun,0,'first blink does not cause an immediate stun');
  assert.equal(n.blinkCharges,1);
  env.advance(1501);
  env.runtime.hooks.update({dt:0});
  assert.equal(env.HN.stun,1.4,'one-blink chain ends with one 1.4 second stun');
  assert.equal(n.blinkStunUntil>0,true,'the end stun is tracked for its visual aura');
  assert.equal(n.blinkChainCount,0);
});

test('two chained blinks have no intermediate stun and one 1.9 second end stun',()=>{
  const env=setup();
  const n=env.api.getState();
  assert.equal(env.api.blinkTo(1,0,1),true);
  env.runtime.hooks.update({dt:.34});
  assert.equal(env.HN.stun,0);
  assert.equal(env.api.blinkTo(1,0,1),true);
  assert.equal(env.HN.stun,0,'second blink starts without an intermediate stun');
  env.runtime.hooks.update({dt:.34});
  assert.equal(env.HN.stun,0,'the attack/chain grace window remains open after the second dash');
  env.advance(1501);
  env.runtime.hooks.update({dt:0});
  assert.equal(env.HN.stun,1.9,'one 1.9 second stun is applied after the chain window closes');
  assert.equal(n.blinkChainCount,0);
});

test('three chained blinks have one 2.3 second end stun',()=>{
  const env=setup({presence:2});
  const n=env.api.getState();
  env.runtime.hooks.update({dt:0});
  for(let i=0;i<3;i++){
    assert.equal(env.api.blinkTo(1,0,1),true);
    env.runtime.hooks.update({dt:.5});
    if(i<2)assert.equal(env.HN.stun,0,'no stun between blinks');
    if(i<2)env.HN.x=0;
  }
  assert.equal(env.HN.stun,0,'the final blink keeps its attack grace window');
  env.advance(1501);
  env.runtime.hooks.update({dt:0});
  assert.equal(env.HN.stun,2.3);
  assert.equal(n.blinkChainCount,0);
});


test('blink attack window opens after dash completion and expires after one second',()=>{
  const env=setup();
  const n=env.api.getState();
  assert.equal(env.api.blinkTo(1,0,1),true);
  env.runtime.hooks.update({dt:.34});
  assert.ok(n.blinkAttackUntil>0,'blink attack window starts after the dash ends');
  env.advance(1001);
  env.runtime.hooks.update({dt:0});
  assert.equal(n.blinkAttackUntil,0,'blink attack window expires after one second');
});

test('signal ampule deals 0.5 damage, slows, and consumes one of three charges',()=>{
  const survivor={id:'s2',x:95,y:0,hp:2,alive:true};
  const env=setup({survivors:[survivor]});
  assert.equal(env.api.fireAmpule(1,0),true);
  assert.equal(env.api.getState().ampules,2);
  assert.equal(env.api.getState().ampuleCd,4);
  env.advance(250);
  env.runtime.hooks.update({dt:.25});
  assert.equal(survivor.hp,1.5);
  assert.ok(survivor._shNurseSlowUntil>0);
  assert.equal(env.events.filter(e=>e.type==='damage').length,1);
  assert.equal(env.events.find(e=>e.type==='damage').amount,.5);
});

test('signal ampule returns a soul and reveals the body without applying body damage',()=>{
  const survivor={id:'s3',x:90,y:0,sx:90,sy:0,soul:true,hp:2,alive:true};
  const env=setup({survivors:[survivor]});
  env.api.fireAmpule(1,0);
  env.advance(250);
  env.runtime.hooks.update({dt:.25});
  assert.equal(survivor.soul,false);
  assert.equal(survivor.hp,2);
  assert.ok(survivor._shNurseBodyRevealUntil>0);
  assert.equal(env.events.filter(e=>e.type==='returnSoul').length,1);
});

test('presence unlocks adrenaline, mist, and silence with their own cooldown state',()=>{
  const survivor={id:'s4',x:100,y:0,hp:1,alive:true};
  const env=setup({survivors:[survivor],presence:2});
  assert.equal(env.api.useAdrenaline(),true);
  assert.equal(env.api.castMist(),true);
  assert.equal(env.api.silence(),true);
  assert.ok(survivor._shNurseSkillSealedUntil>0);
  assert.equal(env.api.getState().adrenalineCd,22);
  assert.equal(env.api.getState().mistCd,20);
  assert.equal(env.api.getState().silenceCd,24);
});


test('AI charges and uses blink when the target is outside ampule range',()=>{
  const survivor={id:'s6',x:280,y:0,hp:2,alive:true};
  const env=setup({survivors:[survivor]});
  env.root.__SH_NURSE_BRIDGE__.playerRole=()=> 'survivor';
  const context={target:survivor,near:280,a:{skillCD:0},handled:false};
  env.runtime.hooks.aiDecision({context});
  assert.equal(context.handled,true);
  assert.equal(env.api.getState().aiBlinkCharging,true);
  env.runtime.hooks.update({dt:2.8});
  assert.equal(env.api.getState().aiBlinkCharging,false);
  assert.equal(env.api.getState().blinkCharges,1);
  assert.equal(survivor.hp,2,'AI blink damage occurs during dash travel');
  env.runtime.hooks.update({dt:.34});
  assert.equal(survivor.hp,1.5);
});

test('blink damages every survivor crossed by exactly 0.5 HP and ignores survivors outside the path',()=>{
  const crossedA={id:'sA',x:100,y:0,hp:2,alive:true};
  const crossedB={id:'sB',x:220,y:0,hp:2,alive:true};
  const missed={id:'sC',x:140,y:70,hp:2,alive:true};
  const env=setup({survivors:[crossedA,crossedB,missed]});
  assert.equal(env.api.blinkTo(1,0,1),true);
  assert.equal(crossedA.hp,2);
  assert.equal(crossedB.hp,2);
  assert.equal(missed.hp,2);
  env.runtime.hooks.update({dt:.34});
  assert.equal(crossedA.hp,1.5);
  assert.equal(crossedB.hp,1.5);
  assert.equal(missed.hp,2);
  assert.equal(env.events.filter(e=>e.type==='damage').length,2);
  assert.ok(env.events.filter(e=>e.type==='damage').every(e=>e.amount===.5));
});

test('AI uses blink beyond the previous maximum target distance',()=>{
  const survivor={id:'longChase',x:900,y:0,hp:2,alive:true};
  const env=setup({survivors:[survivor]});
  env.root.__SH_NURSE_BRIDGE__.playerRole=()=> 'survivor';
  const context={target:survivor,near:900,a:{skillCD:0},handled:false};
  env.runtime.hooks.aiDecision({context});
  assert.equal(context.handled,true);
  assert.equal(env.api.getState().aiBlinkCharging,true);
});

test('Nurse bridge delegates rescue-threat checks to the team-state scope',()=>{
  assert.match(indexSource,/isRescueThreat:v=>!!window\.soulHuntTeamState\?\.isRescueThreat\?\.\(v\)/);
  assert.match(indexSource,/isRescueThreat\(v\)\{return !!v&&chairs\.some\(ch=>!!ch\.occupant&&d\(v,ch\)<320\);\}/);
});

test('AI uses blink to intercept a survivor approaching a chaired teammate',()=>{
  const survivor={id:'rescuer',x:150,y:0,hp:2,alive:true};
  const env=setup({survivors:[survivor]});
  env.root.__SH_NURSE_BRIDGE__.playerRole=()=> 'survivor';
  env.root.__SH_NURSE_BRIDGE__.isRescueThreat=()=>true;
  const context={target:survivor,near:150,a:{skillCD:0},handled:false};
  env.runtime.hooks.aiDecision({context});
  assert.equal(context.handled,true);
  assert.equal(env.api.getState().aiBlinkCharging,true);
});

test('AI uses blink toward a chair while carrying instead of requiring a survivor target',()=>{
  const env=setup();
  env.root.__SH_NURSE_BRIDGE__.playerRole=()=> 'survivor';
  const chair={x:500,y:0};
  const context={target:chair,near:500,a:{skillCD:0},carrying:true,handled:false};
  env.runtime.hooks.aiDecision({context});
  assert.equal(context.handled,true);
  assert.equal(env.api.getState().aiBlinkCharging,true);
});

test('AI converts the post-blink window into a blink attack at close range',()=>{
  const survivor={id:'blinkAttackTarget',x:70,y:0,hp:2,alive:true};
  const env=setup({survivors:[survivor]});
  env.root.__SH_NURSE_BRIDGE__.playerRole=()=> 'survivor';
  const n=env.api.getState();n.blinkAttackUntil=2000;
  const context={target:survivor,near:70,a:{skillCD:0},handled:false};
  env.runtime.hooks.aiDecision({context});
  assert.equal(context.handled,true);
  assert.equal(n.blinkAttackUntil,0);
});

test('AI chooses blink during chase range before spending ampules',()=>{
  const survivor={id:'s7',x:220,y:0,hp:2,alive:true};
  const env=setup({survivors:[survivor]});
  env.root.__SH_NURSE_BRIDGE__.playerRole=()=> 'survivor';
  const context={target:survivor,near:220,a:{skillCD:0},handled:false};
  env.runtime.hooks.aiDecision({context});
  assert.equal(context.handled,true);
  assert.equal(env.api.getState().aiBlinkCharging,true);
  assert.equal(env.api.getState().ampules,3);
  env.runtime.hooks.update({dt:2.8});
  assert.equal(env.api.getState().aiBlinkCharging,false);
  assert.equal(env.api.getState().blinkCharges,1);
  env.runtime.hooks.update({dt:.34});
  assert.equal(survivor.hp,1.5);
});

test('AI uses the ampule through the same damage path',()=>{
  const survivor={id:'s5',x:120,y:0,hp:2,alive:true};
  const env=setup({survivors:[survivor]});
  env.root.__SH_NURSE_BRIDGE__.playerRole=()=> 'survivor';
  const context={target:survivor,near:120,a:{skillCD:0},handled:false};
  env.runtime.hooks.aiDecision({context});
  assert.equal(context.handled,true);
  assert.equal(env.api.getState().ampules,2);
  assert.equal(env.api.getState().projectiles.length,1);
});


test('ampule stock recovery countdown is tracked per consumed charge',()=>{
  const env=setup();
  const n=env.api.getState();
  assert.equal(env.api.fireAmpule(1,0),true);
  assert.equal(n.ampules,2);
  assert.equal(n.ampuleRecoveries[0],12);
  env.runtime.hooks.update({dt:3.5});
  assert.equal(n.ampuleRecoveries[0],8.5);
  assert.equal(n.ampules,2);
  env.runtime.hooks.update({dt:8.5});
  assert.equal(n.ampules,3);
  assert.equal(n.ampuleRecoveries.length,0);
});


test('blink starts only when ready and travels a distance proportional to held charge',()=>{
  const env=setup();
  const n=env.api.getState();
  assert.equal(env.api.startBlink(),true);
  assert.equal(n.blinkCharging,true);
  env.runtime.hooks.update({dt:.6});
  assert.equal(n.blinkCharge,.6);
  assert.equal(env.api.releaseBlink(),true);
  assert.equal(env.HN.x,0);
  env.runtime.hooks.update({dt:.23});
  assert.ok(Math.abs(env.HN.x-(300*(.35+.65*.6/2.8)))<.001);
  assert.equal(n.blinkCharging,false);
  env.HN.stun=1;
  assert.equal(env.api.startBlink(),false);
});

test('held time is measured even if the game update loop misses a frame',()=>{
  const env=setup();
  const n=env.api.getState();
  assert.equal(env.api.startBlink(),true);
  env.advance(600);
  assert.equal(env.api.releaseBlink(),true);
  assert.equal(env.HN.x,0);
  env.runtime.hooks.update({dt:.23});
  assert.ok(Math.abs(env.HN.x-(300*(.35+.65*.6/2.8)))<.001);
  assert.equal(n.blinkCharges,1);
  assert.equal(n.blinkCharging,false);
});

test('first and second blink both use the same long-press charge path',()=>{
  const env=setup();
  const n=env.api.getState();
  assert.equal(env.api.startBlink(),true);
  env.advance(2800);
  assert.equal(env.api.releaseBlink(),true);
  assert.equal(env.HN.x,0);
  env.runtime.hooks.update({dt:.34});
  assert.equal(env.HN.x,300);
  env.HN.stun=0;
  assert.equal(env.api.startBlink(),true);
  env.advance(600);
  assert.equal(env.api.releaseBlink(),true);
  assert.equal(env.HN.x,300);
  env.runtime.hooks.update({dt:.23});
  assert.ok(Math.abs(env.HN.x-(300+300*(.35+.65*.6/2.8)))<.001);
  assert.equal(n.blinkCharges,0);
});

test('cancelled blink charge does not move the hunter or consume a charge',()=>{
  const env=setup();
  const n=env.api.getState();
  assert.equal(env.api.startBlink(),true);
  env.runtime.hooks.update({dt:.8});
  assert.equal(env.api.cancelBlink(),true);
  assert.equal(env.HN.x,0);
  assert.equal(n.blinkCharges,2);
  assert.equal(n.blinkCharging,false);
});

test('blink dash moves continuously through walls and damages survivors along its path',()=>{
 const survivor={id:'wallTarget',x:140,y:0,hp:2,alive:true};
 const env=setup({survivors:[survivor]});
 env.root.__SH_NURSE_BRIDGE__.wallBlocked=()=>true;
 assert.equal(env.api.blinkTo(1,0,1),true);
 assert.equal(env.HN.x,0,'dash starts at its origin');
 env.runtime.hooks.update({dt:.16});
 assert.ok(env.HN.x>0&&env.HN.x<300,'dash advances over time');
 assert.equal(survivor.hp,1.5,'survivor takes 0.5 damage while crossed');
 env.runtime.hooks.update({dt:.2});
 assert.equal(env.HN.x,300,'dash passes through the wall and reaches destination');
 assert.equal(env.api.getState().blinkDash,null);
});


test('AI keeps a fully charged blink queued while hunter stun is active, then dashes',()=>{
  const survivor={id:'aiRetry',x:280,y:0,hp:2,alive:true};
  const env=setup({survivors:[survivor]});
  env.root.__SH_NURSE_BRIDGE__.playerRole=()=> 'survivor';
  env.HN.stun=1;
  const context={target:survivor,near:280,a:{skillCD:0},handled:false};
  env.runtime.hooks.aiDecision({context});
  assert.equal(env.api.getState().aiBlinkCharging,true);
  env.runtime.hooks.update({dt:2.8});
  assert.equal(env.api.getState().aiBlinkCharging,true,'AI retains the charged blink instead of discarding it');
  assert.equal(env.api.getState().blinkCharges,2);
  env.HN.stun=0;
  env.runtime.hooks.update({dt:.016});
  assert.equal(env.api.getState().aiBlinkCharging,false);
  assert.equal(env.api.getState().blinkCharges,1);
  assert.ok(env.api.getState().blinkDash,'AI begins the continuous dash');
});

test('Nurse player selection keeps the match HUD isolated and exposes the Nurse controls',()=>{
  assert.match(indexSource,/const nurseMatch=state==='play'&&hunterVisual==='nurse'/);
  assert.match(indexSource,/if\(nurseMatch\)\{[\s\S]*?return;[\s\S]*?const marieMatch=/);
  assert.match(indexSource,/if\(h==='nurse'\)\{document\.getElementById\('hSoul'\)\.style\.display='none';document\.getElementById\('hSoulReturn'\)\.style\.display='none';\}/);
  assert.match(indexSource,/h==='nurse'\?'ナース':'四魂師 フラバルー'/);
});
