'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'..','character-runtime.js'),'utf8');
const window={};
vm.runInNewContext(source,{window});
const R=window.SoulHuntCharacterRuntime;

test('each character has independent state and controls',()=>{
 const ivy=R.getScope('hunter','ivy'),flab=R.getScope('hunter','flab');
 ivy.state.soul=true;
 assert.equal(flab.state.soul,undefined);
 let calls=0;
 R.registerControl('hunter','ivy','soul',()=>calls++);
 R.activate('hunter','flab');
 assert.equal(R.invokeControl('soul'),false);
 R.activate('hunter','ivy');
 assert.equal(R.invokeControl('soul'),true);
 assert.equal(calls,1);
});

test('only active character update hooks execute',()=>{
 const seen=[];
 R.register('survivor','doctor','update',()=>seen.push('doctor'));
 R.register('survivor','mercenary','update',()=>seen.push('mercenary'));
 R.activate('survivor','doctor');
 R.dispatch('update',.016);
 R.activate('survivor','mercenary');
 R.dispatch('update',.016);
 assert.deepEqual(seen,['doctor','mercenary']);
});

test('switching character calls leave and enter lifecycle hooks',()=>{
 const seen=[];
 R.register('hunter','ivy','leave',()=>seen.push('leave'));
 R.register('hunter','flab','enter',()=>seen.push('enter'));
 R.activate('hunter','ivy');
 R.activate('hunter','flab');
 R.activate('hunter','flab');
 assert.deepEqual(seen,['leave','enter']);
});

test('survivor soul marker requires that survivor to be actively soulified',()=>{
 assert.equal(R.getSoulPosition({soul:false,sx:100,sy:200}),null);
 const pos=R.getSoulPosition({soul:true,sx:100,sy:200});
 assert.equal(pos.x,100);
 assert.equal(pos.y,200);
 assert.equal(R.getSoulPosition({soul:true,x:100,y:200}),null);
});

test('actor state is isolated by character and actor identity',()=>{
 const survivorIds=['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense'];
 const states=survivorIds.map((id,index)=>R.actorState('survivor',id,'ai-'+index,{hp:2}));
 states[0].hp=1;
 assert.equal(states[1].hp,2);
 assert.equal(R.actorState('survivor','itako','ai-0').hp,1);
 const idoraBody=R.actorState('hunter','idora','body',{soul:false});
 const idoraFollower=R.actorState('hunter','idora','follower-1',{soul:true});
 assert.equal(idoraBody.soul,false);
 assert.equal(idoraFollower.soul,true);
 assert.notEqual(idoraBody,idoraFollower);
});

test('nested actor state is deeply isolated between character scopes',()=>{
 const shared={profile:{traits:['decode']},cooldowns:[1,2],flags:{soul:false}};
 const a=R.actorState('survivor','itako','ai-shared',shared);
 const b=R.actorState('survivor','doctor','ai-shared',shared);
 a.profile.traits.push('rescue');a.cooldowns[0]=99;a.flags.soul=true;
 assert.deepEqual(Array.from(b.profile.traits),['decode']);
 assert.deepEqual(Array.from(b.cooldowns),[1,2]);
 assert.equal(b.flags.soul,false);
 assert.equal(shared.profile.traits.length,1);
});

test('actor state cloning preserves ordinary object prototypes',()=>{
 const initial={nested:{value:1}};
 const copy=R.actorState('survivor','helper','prototype',initial);
 assert.equal(Object.getPrototypeOf(copy.nested),Object.prototype);
 assert.equal(typeof copy.nested.hasOwnProperty,'function');
});

test('actor state cloning preserves cycles without sharing the original object',()=>{
 const initial={value:1};initial.self=initial;
 const copy=R.actorState('hunter','idora','cyclic',initial);
 assert.equal(copy.self,copy);
 assert.notEqual(copy,initial);
 copy.value=2;
 assert.equal(initial.value,1);
});

test('legacy actor fields bind to isolated state for all nine survivors',()=>{
 const ids=['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense'];
 const actors=ids.map(id=>({id:'shared-ai',soul:false,ai:{mode:'decode'},special:{charges:2}}));
 const states=ids.map((id,i)=>R.bindActorState('survivor',id,actors[i],['soul','ai','special'],'shared-ai'));
 actors[0].soul=true;actors[0].ai.mode='rescue';actors[0].special.charges=0;
 assert.equal(actors[1].soul,false);
 assert.equal(actors[1].ai.mode,'decode');
 assert.equal(actors[1].special.charges,2);
 assert.notEqual(states[0],states[1]);
 assert.equal(states[0].ai,actors[0].ai);
});

test('legacy field bindings do not overwrite the separately scoped AI brain',()=>{
 const actor={soul:false,ai:{mode:'decode',profile:{traits:['teamwork']}}};
 const fields=R.bindActorState('survivor','itako',actor,['soul','ai'],'s2');
 const brain=R.actorState('survivor','itako','s2',actor.ai);
 assert.notEqual(fields,brain);
 actor.ai=brain;
 assert.equal(R.actorState('survivor','itako','s2'),actor.ai);
 assert.equal(fields.ai,brain);
 brain.mode='rescue';
 assert.equal(actor.ai.mode,'rescue');
 assert.equal(fields.soul,false);
});

test('actor field binding can re-scope a reused legacy player object',()=>{
 const player={soul:false,skillState:{charges:3}};
 const first=R.bindActorState('survivor','itako',player,['soul','skillState'],'player');
 player.soul=true;
 const second=R.bindActorState('survivor','doctor',player,['soul','skillState'],'player');
 player.skillState.charges=1;
 assert.equal(first.soul,true);
 assert.equal(second.soul,false);
 assert.equal(first.skillState.charges,3);
 assert.equal(second.skillState.charges,1);
});

test('AI brain identity changes with character while preserving each character history',()=>{
 const itako=R.actorState('survivor','itako','s2',{mode:'decode',profile:{name:'itako'}});
 const doctor=R.actorState('survivor','doctor','s2',{mode:'rescue',profile:{name:'doctor'}});
 assert.notEqual(itako,doctor);
 itako.mode='flee';
 assert.equal(R.actorState('survivor','itako','s2').mode,'flee');
 assert.equal(R.actorState('survivor','doctor','s2').mode,'rescue');
});

test('hunter engine fields are isolated between Flaballow and Ivy scopes',()=>{
 const engine={stones:[{id:'stone'}],fourSouls:[{x:1,y:2}],soul:false};
 const defaults={stones:[],fourSouls:[{x:10,y:20}],soul:false};
 const flab=R.bindActorState('hunter','flab',engine,['stones','fourSouls','soul'],'hunter-main',defaults);
 engine.stones.push({id:'ivy-stone'});engine.fourSouls[0].x=99;engine.soul=true;
 const ivy=R.bindActorState('hunter','ivy',engine,['stones','fourSouls','soul'],'hunter-main',defaults);
 assert.equal(ivy.stones.length,0);
 assert.equal(ivy.fourSouls[0].x,10);
 assert.equal(ivy.soul,false);
 assert.equal(flab.stones.length,1);
 assert.equal(flab.fourSouls[0].x,99);
});

test('hunter positions, facing, attack state, and character resources never leak across scopes',()=>{
 const engine={x:10,y:20,sx:30,sy:40,dirX:1,dirY:0,attackState:{phase:'idle'},stones:[],fourSouls:[]};
 const defaults={x:10,y:20,sx:30,sy:40,dirX:1,dirY:0,attackState:{phase:'idle'},stones:[],fourSouls:[]};
 const fields=['x','y','sx','sy','dirX','dirY','attackState','stones','fourSouls'];
 const flab=R.bindActorState('hunter','flab',engine,fields,'hunter-main-position-isolation-test',defaults);
 engine.x=88;engine.attackState.phase='windup';engine.stones.push({id:'flab'});
 const ivy=R.bindActorState('hunter','ivy',engine,fields,'hunter-main-position-isolation-test',{...defaults,x:88});
 assert.equal(ivy.x,88);assert.equal(ivy.attackState.phase,'idle');assert.equal(ivy.stones.length,0);
 engine.x=144;engine.dirX=-1;
 const idora=R.bindActorState('hunter','idora',engine,fields,'hunter-main-position-isolation-test',{...defaults,x:144,dirX:-1});
 engine.x=200;engine.dirX=.5;engine.fourSouls.push({x:4,y:5});
 assert.equal(idora.x,200);assert.equal(idora.dirX,.5);assert.equal(idora.fourSouls.length,1);
 assert.equal(flab.x,88);assert.equal(flab.dirX,1);assert.equal(flab.attackState.phase,'windup');assert.equal(flab.stones.length,1);
 assert.equal(ivy.x,144);assert.equal(ivy.dirX,-1);assert.equal(ivy.fourSouls.length,0);
});

test('Idora AI decisions are registered in the Idora hunter runtime scope',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','idora-integration.js'),'utf8');
 assert.match(source,/idoraAIRuntime\.register\('hunter','idora','aiDecision'/);
 assert.match(source,/dispatchFor\('hunter','idora','aiDecision'/);
 assert.match(source,/if\s*\(active\(\)\)[\s\S]*dispatchFor\('hunter','idora','aiDecision'/);
});

test('every hunter property referenced by the game is included in isolated runtime state',()=>{
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 const survivor=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 const hunter=fs.readFileSync(path.join(__dirname,'..','hunter-characters-v1.js'),'utf8');
 const idora=fs.readFileSync(path.join(__dirname,'..','idora-integration.js'),'utf8');
 const initial=index.match(/const HN=\{([\s\S]*?)\};let input=/)?.[1]||'';
 const dynamic=hunter.match(/HUNTER_RUNTIME_DYNAMIC_DEFAULTS=Object\.freeze\(\{([\s\S]*?)\}\);/)?.[1]||'';
 assert.ok(initial.length>0,'HN initial state must be discoverable');
 assert.ok(dynamic.length>0,'dynamic hunter defaults must be discoverable');
 const keys=new Set([...initial.matchAll(/(?:^|,)([A-Za-z_$][\w$]*)\s*:/g)].map(match=>match[1]));
 for(const match of dynamic.matchAll(/([A-Za-z_$][\w$]*)\s*:/g))keys.add(match[1]);
 ['aiAccountName','supplementaryTrait','type'].forEach(key=>keys.add(key));
 const combined=[index,survivor,hunter,idora].join('\n');
 for(const match of combined.matchAll(/\bHN\.([A-Za-z_$][\w$]*)/g))assert.ok(keys.has(match[1]),'Unbound hunter state field: '+match[1]);
});

test('AI brain state for every hunter and survivor character is independent',()=>{
 const survivorDefaults={mode:'decode',soulTarget:null,decision:0};
 const itako=R.actorState('survivor','itako','survivor-1-ai',survivorDefaults);
 itako.mode='flee';itako.soulTarget={x:12,y:34};
 const doctor=R.actorState('survivor','doctor','survivor-1-ai',survivorDefaults);
 const traveler=R.actorState('survivor','traveler','survivor-1-ai',survivorDefaults);
 assert.equal(doctor.mode,'decode');assert.equal(doctor.soulTarget,null);
 assert.equal(traveler.mode,'decode');assert.equal(traveler.soulTarget,null);
 const hunterDefaults={mode:'approach',predicted:null,attackCD:0};
 const flab=R.actorState('hunter','flab','hunter-ai-main',hunterDefaults);
 flab.mode='pressure';flab.predicted={x:90,y:100};
 const ivy=R.actorState('hunter','ivy','hunter-ai-main',hunterDefaults);
 const idora=R.actorState('hunter','idora','hunter-ai-main',hunterDefaults);
 assert.equal(ivy.mode,'approach');assert.equal(ivy.predicted,null);
 assert.equal(idora.mode,'approach');assert.equal(idora.predicted,null);
});

test('survivor AI dynamic soul re-entry and path state has per-character defaults',()=>{
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(index,/AI_SURVIVOR_DYNAMIC_DEFAULTS=\{[^}]*soulReentryCD:0,soulRearm:true/);
 assert.match(index,/const ai=survivorAIState\(\);/);
 assert.doesNotMatch(index,/survivorAIState\(\)=\{\}/);
});

test('survivor and hunter AI decision brains are isolated by character runtime scope',()=>{
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 const hunter=fs.readFileSync(path.join(__dirname,'..','hunter-characters-v1.js'),'utf8');
 assert.match(index,/function survivorAIState\([\s\S]*actorState\('survivor',id,'survivor-1-ai'/);
 assert.match(index,/function hunterAIState\([\s\S]*actorState\('hunter',id,'hunter-ai-main'/);
 assert.match(index,/const a=survivorAIState\(\)/);
 assert.match(index,/const a=hunterAIState\(\)/);
 assert.match(index,/Object\.assign\(survivorAIState\(\),\{mode:'decode'/);
 assert.match(index,/Object\.assign\(hunterAIState\(\),\{mode:'approach'/);
 assert.doesNotMatch(hunter,/AI\.hunter/);
 const survivorDecision=index.slice(index.indexOf('function aiSurvivorDecision'),index.indexOf('function aiHunterDecision'));
 const hunterDecision=index.slice(index.indexOf('function aiHunterDecision'),index.indexOf('function update(dt)'));
 assert.doesNotMatch(survivorDecision,/AI\.survivor/);
 assert.doesNotMatch(hunterDecision,/AI\.hunter/);
});

test('AI profile, memory, and personality build objects are not reattached across character scopes',()=>{
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(index,/const AI_SURVIVOR_DEFAULTS=JSON\.parse\(JSON\.stringify\(AI\.survivor\)\)/);
 assert.match(index,/const AI_HUNTER_DEFAULTS=JSON\.parse\(JSON\.stringify\(AI\.hunter\)\)/);
 assert.doesNotMatch(index,/scoped\.(?:profile|memory|aiPersonalityBuild)=AI\.(?:survivor|hunter)\.(?:profile|memory|aiPersonalityBuild)/);
 const seed={profile:{traits:['teamwork']},memory:{lastTargetId:'s2'},aiPersonalityBuild:{points:{up:3}}};
 const survivorA=R.actorState('survivor','itako','survivor-2-ai',seed);
 const survivorB=R.actorState('survivor','doctor','survivor-2-ai',seed);
 survivorA.memory.lastTargetId='s3';
 survivorA.aiPersonalityBuild.points.up=9;
 assert.equal(survivorB.memory.lastTargetId,'s2');
 assert.equal(survivorB.aiPersonalityBuild.points.up,3);
 assert.notEqual(survivorA.profile,survivorB.profile);
 assert.notEqual(survivorA.memory,survivorB.memory);
 assert.notEqual(survivorA.aiPersonalityBuild,survivorB.aiPersonalityBuild);
});

test('hunter runtime scopes include dynamic traits, vault, carry, possession, and character state fields',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','hunter-characters-v1.js'),'utf8');
 assert.match(source,/HUNTER_RUNTIME_DYNAMIC_DEFAULTS=Object\.freeze\(/);
 for(const field of ['_shHuntUntil','_shAftereffectMultiplier','_shDetentionUntil','_shNostalgicUntil','fourMoveTargets','fourOffsets','hunterVaulting','ivySoulStoneFx','ivyTransferFx','palletBreaking','carryTarget','possessTarget','shOffenseKnockback','supplementaryImmunity','vaultLand']){
  assert.match(source,new RegExp(field+':'));
 }
 assert.match(source,/\[\.\.\.new Set\(\[\.\.\.Object\.keys\(HUNTER_RUNTIME_DEFAULTS\),\.\.\.Object\.keys\(HUNTER_RUNTIME_DYNAMIC_DEFAULTS\)/);
 assert.match(source,/HN\.type=id/);
});

test('Flaballow and Ivy CPU combat tactics are registered in their own runtime scopes',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','hunter-characters-v1.js'),'utf8');
 const runtime=fs.readFileSync(path.join(__dirname,'..','character-runtime.js'),'utf8');
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(runtime,/aiCombat:new Set\(\)/);
 assert.match(source,/runtime\.register\('hunter','flab','aiCombat'/);
 assert.match(source,/runtime\.register\('hunter','ivy','aiCombat'/);
 assert.match(index,/dispatchFor\('hunter',hunterVisual,'aiCombat'/);
 const combat=index.slice(index.indexOf('window.aiHunterDecision=function'),index.indexOf('window.playerFlabAIMove=function'));
 assert.doesNotMatch(combat,/if\(hunterVisual==='flab'\)/);
 assert.doesNotMatch(combat,/if\(hunterVisual==='ivy'\)/);
});

test('Flaballow and Ivy AI skill decisions are registered in their own runtime scopes',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','hunter-characters-v1.js'),'utf8');
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(source,/runtime\.register\('hunter','flab','aiDecision'/);
 assert.match(source,/runtime\.register\('hunter','ivy','aiDecision'/);
 assert.match(index,/dispatchFor\('hunter',hunterVisual,'aiDecision'/);
 const decision=index.slice(index.indexOf('function aiHunterDecision'),index.indexOf('function update(dt)'));
 assert.doesNotMatch(decision,/if\(hunterVisual==='flab'\)/);
 assert.doesNotMatch(decision,/if\(hunterVisual==='ivy'\)/);
});

test('Flaballow, Ivy, and Idora bind every mutable hunter engine field to separate scopes',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','hunter-characters-v1.js'),'utf8');
 assert.match(source,/HUNTER_RUNTIME_FIELDS=Object\.freeze\(\[\.\.\.new Set\(\[\.\.\.Object\.keys\(HUNTER_RUNTIME_DEFAULTS\),\.\.\.Object\.keys\(HUNTER_RUNTIME_DYNAMIC_DEFAULTS\)/);
 assert.match(source,/HUNTER_RUNTIME_POSITION_FIELDS=Object\.freeze/);
 assert.match(source,/HUNTER_RUNTIME_INITIAL_STATE=Object\.fromEntries/);
 assert.match(source,/const initialState=\{\.\.\.HUNTER_RUNTIME_INITIAL_STATE,x:HN\.x,y:HN\.y,sx:HN\.sx,sy:HN\.sy,dirX:HN\.dirX,dirY:HN\.dirY/);
 assert.match(source,/bindActorState\('hunter',id,HN,HUNTER_RUNTIME_FIELDS,'hunter-main',initialState\)/);
 assert.match(source,/\['flab','ivy','idora','marie','nurse'\]\.includes\(id\)/);
 assert.match(source,/HUNTER_RUNTIME_POSITION_FIELDS\.includes\(key\)/);
});

test('explicit dispatch and control invocation never depend on the active character',()=>{
 R.deactivate();
 let calls=0;
 R.registerControl('hunter','flab','attack',()=>calls++);
 R.activate('survivor','doctor');
 assert.equal(R.invokeFor('hunter','flab','attack'),true);
 assert.equal(R.invokeControl('attack'),false);
 assert.equal(calls,1);
});

test('player and opposing AI can keep separate active scopes at the same time',()=>{
 R.deactivate();
 const player=R.activate('hunter','idora');
 const ai=R.activate('survivor','doctor');
 assert.equal(R.getActive('hunter'),player);
 assert.equal(R.getActive('survivor'),ai);
 let hunterCalls=0,survivorCalls=0;
 R.registerControl('hunter','idora','attack',()=>hunterCalls++);
 R.registerControl('survivor','doctor','skill',()=>survivorCalls++);
 assert.equal(R.invokeActiveCharacterControl('hunter','idora','attack'),true);
 assert.equal(R.invokeActiveCharacterControl('survivor','doctor','skill'),true);
 assert.equal(hunterCalls,1);
 assert.equal(survivorCalls,1);
 R.deactivate();
 R.activate('hunter','idora');
 R.activate('survivor','doctor');
 const updates=[];
 R.register('hunter','idora','update',()=>updates.push('hunter:idora'));
 R.register('survivor','doctor','update',()=>updates.push('survivor:doctor'));
 assert.equal(R.dispatchActive('update',.016),2);
 assert.deepEqual(updates,['hunter:idora','survivor:doctor']);
});

test('deactivate runs leave hooks and clears active scope',()=>{
 let left=0;
 R.register('survivor','doctor','leave',()=>left++);
 R.activate('survivor','doctor');
 R.deactivate();
 assert.equal(R.getActive(),null);
 assert.equal(left,1);
});


test('active control routing refuses stale controls from another role or character',()=>{
 R.deactivate();
 let calls=0;
 R.registerControl('hunter','ivy','attack',()=>calls++);
 R.registerControl('hunter','flab','attack',()=>calls++);
 R.activate('hunter','ivy');
 assert.equal(R.invokeActiveControl('survivor','attack'),false);
 assert.equal(R.invokeActiveCharacterControl('hunter','flab','attack'),false);
 assert.equal(R.invokeActiveCharacterControl('hunter','ivy','attack'),true);
 assert.equal(calls,1);
 R.activate('survivor','doctor');
 // Activating the opposing AI must not deactivate the player's hunter scope.
 assert.equal(R.invokeActiveControl('hunter','attack'),true);
 assert.equal(calls,2);
});


test('survivor skill router gives every character its own guarded handler',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-skill-handlers.js'),'utf8');
 const isolatedWindow={};
 vm.runInNewContext(source,{window:isolatedWindow});
 const api=isolatedWindow.SoulHuntSurvivorSkillHandlers;
 const calls=[];
 const handlers=api.create({
  ability:(...args)=>calls.push(['base',...args]),
  gamblerBet:(...args)=>calls.push(['gambler',...args]),
  doctorSedative:(...args)=>calls.push(['doctor',...args]),
  mercenaryElbow:(...args)=>calls.push(['mercenary',...args])
 });
 assert.deepEqual(Array.from(api.ids),['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','dopagagi']);
 assert.equal(new Set(api.ids.map(id=>handlers[id])).size,api.ids.length);
 handlers.gambler('g'); handlers.doctor('d'); handlers.mercenary('m');
 assert.equal(handlers.traveler('t'),false);
 assert.equal(handlers.helper('h'),false);
 assert.equal(handlers.magician('m'),false);
 assert.equal(handlers.collector('c'),false);
 assert.equal(handlers.offense('o'),false);
 assert.deepEqual(calls,[['gambler','g'],['doctor','d'],['mercenary','m']]);
 assert.equal(Object.isFrozen(handlers),true);
});


test('in-match controls refuse legacy fallback when no character scope is active',()=>{
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 const router=index.split('\n').find(line=>line.includes('function invokeCharacterControl('));
 assert.ok(router);
 const guard="if(typeof state==='string'&&state==='play')return false;";
 const fallback="if(typeof fallback==='function')";
 assert.ok(router.includes(guard));
 assert.ok(router.indexOf(guard)<router.indexOf(fallback));
});

test('keyboard controls use the same active-character router as touch buttons',()=>{
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(index,/if\(e\.key===' '\)invokeCharacterControl\('survivor','soul',soul\)/);
 assert.match(index,/if\(e\.key==='r'\)invokeSurvivorSkill\(\)/);
 assert.match(index,/if\(e\.key==='z'\)invokeCharacterControl\('hunter','hAttack',hunterAttack\)/);
 assert.match(index,/if\(e\.key==='1'\)invokeCharacterControl\('hunter','hPossess',playerIvyPossess\)/);
});


test('new survivor skills register and invoke through their own character scope',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 assert.match(source,/registerControl\('survivor',id,'newSkill'/);
 assert.match(source,/runtime\.registerControl\('survivor',id,'newSkill',\(\)=>abilityNew\(id\)\)/);
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(index,/function invokeSurvivorSkill\(\)[\s\S]*invokeActiveCharacterControl\('survivor',id,'newSkill'\)/);
 assert.match(index,/if\(e\.key==='r'\)invokeSurvivorSkill\(\)/);
});


test('new survivor skill implementations are separated by character',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 for(const name of ['Traveler','Helper','Magician','Offense'])assert.match(source,new RegExp('function use'+name+'Skill\\('));
 assert.match(source,/const NEW_SKILL_HANDLERS=Object\.freeze\(/);
 for(const id of ['traveler','helper','magician','collector','offense'])assert.match(source,new RegExp(id+':(?:use[A-Za-z]+Skill|\\(\\)=>false)'));
 assert.match(source,/function abilityNew\(characterId=survivorVisual\)[\s\S]*NEW_SKILL_HANDLERS\[characterId\]/);
});


test('Flaballow and Ivy hunter controls have separate guarded implementations',()=>{
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 for(const fn of ['toggleFlabSoulControl','toggleIvySoulControl','returnFlabSoulToBody','returnIvySoulToBody','flabHunterAttack','ivyHunterAttack'])assert.match(index,new RegExp('function '+fn+'\\('));
 assert.match(index,/registerControl\('hunter','flab','hSoul',toggleFlabSoulControl\)/);
 assert.match(index,/registerControl\('hunter','ivy','hSoul',toggleIvySoulControl\)/);
 assert.match(index,/registerControl\('hunter','flab','hSoulReturn',returnFlabSoulToBody\)/);
 assert.match(index,/registerControl\('hunter','ivy','hSoulReturn',returnIvySoulToBody\)/);
 const hunter=fs.readFileSync(path.join(__dirname,'..','hunter-characters-v1.js'),'utf8');
 assert.match(hunter,/runtime\.register\('hunter','flab','update'/);
 assert.match(hunter,/runtime\.register\('hunter','ivy','update'/);
 assert.match(hunter,/if\(state!=='play'\|\|hunterVisual!=='ivy'\)return/);
 assert.equal((index.match(/ivyUpdateCooldowns\(dt\)/g)||[]).length,1); // declaration only; calls use the scoped step value
 assert.equal((index.match(/ivyUpdateCarry\(dt\)/g)||[]).length,1); // declaration only
 assert.doesNotMatch(index,/HN\.flabAI=Math\.max\(0,\(HN\.flabAI\|\|0\)-dt\)/);
});


test('survivor AI decode modifiers are defined per character and invoked by the AI core',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(source,/const AI_DECODE_HANDLERS=Object\.freeze\(/);
 assert.match(source,/registerControl\('survivor',id,'aiDecode'/);
 assert.match(index,/invokeFor\('survivor',characterId,'aiDecode',A,q,decodeContext\)/);
 assert.doesNotMatch(index,/if\(A\.role==='traveler'\)characterDecode/);
 assert.doesNotMatch(index,/if\(A\.role==='collector'\)characterDecode/);
});

test('Itako soul entry and Gambler soul energy are dispatched through individual runtime handlers',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(source,/const AI_SOUL_START_HANDLERS=Object\.freeze\(\{[\s\S]*itako:/);
 assert.match(source,/const AI_SOUL_MOVE_HANDLERS=Object\.freeze\(/);
 assert.match(source,/const AI_MOVEMENT_POST_HANDLERS=Object\.freeze\(/);
 assert.match(source,/registerControl\('survivor',id,'aiSoulStart'/);
 assert.match(source,/registerControl\('survivor',id,'aiSoulMove'/);
 assert.match(source,/registerControl\('survivor',id,'aiMovementPost'/);
 assert.match(index,/invokeFor\('survivor',characterId,'aiSoulStart',A/);
 assert.match(index,/invokeFor\('survivor',characterId,'aiSoulMove',A/);
 assert.match(index,/invokeFor\('survivor',characterId,'aiMovementPost',A/);
 assert.doesNotMatch(index,/if\(A\.role==='itako'&&unclaimedSpirit/);
 assert.doesNotMatch(index,/if\(A\.role==='gambler'&&A\._moving/);
});

test('shared survivor AI core contains no role-specific character branches',()=>{
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 const start=index.indexOf('function updateSecondSurvivorAI');
 const end=index.indexOf('window.__shUpdateSecondSurvivorAIImpl=updateSecondSurvivorAI',start);
 assert.ok(start>=0&&end>start,'shared survivor AI core must be present');
 const core=index.slice(start,end);
 assert.doesNotMatch(core,/if\s*\([^)]*\.role\s*===\s*['"](?:itako|gambler|doctor|mercenary|traveler|helper|magician|collector|offense)['"]\)/);
 assert.doesNotMatch(core,/\.gambler[A-Z]/);
 assert.doesNotMatch(core,/\.doctor[A-Z]/);
 assert.doesNotMatch(core,/\.elbow[A-Z]/);
 assert.doesNotMatch(core,/\.sh(?:Travel|Magic|Ball|Fragments|SoulSwap)/);
 assert.match(core,/invokeFor\('survivor',characterId,'aiMovement'/);
 assert.match(core,/allyUseSpiritSkillFor\(A,skillOptions\)/);
 assert.match(core,/invokeFor\('survivor',characterId,'aiDecode'/);
});

test('AI skill dispatcher forwards range, skill-use, and per-skill cooldown context',()=>{
assert.match(fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8'),/const near=Number\.isFinite\(Number\(ctx\.near\?\?ctx\.bodyDist\)\)/);
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(index,/near:Number\.isFinite\(Number\(options\.near\?\?options\.bodyDist\)\)/);
 assert.match(index,/skillUse:Number\.isFinite\(Number\(options\.skillUse\)\)/);
 assert.match(index,/useRangeChecks:!!options\.useRangeChecks/);
 assert.match(index,/cooldownBySkill:options\.cooldownBySkill\|\|\{\}/);
});

test('all survivor AI skill choices route through character-owned handlers',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(source,/const AI_SKILL_HANDLERS=Object\.freeze\(/);
 for(const id of ['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense'])assert.match(source,new RegExp(id+':'));
 assert.match(source,/registerControl\('survivor',id,'aiSkill'/);
 assert.match(index,/invokeFor\('survivor',id,'aiSkill',target,context\)/);
 const core=index.slice(index.indexOf('function updateSecondSurvivorAI'),index.indexOf('window.__shUpdateSecondSurvivorAIImpl=updateSecondSurvivorAI'));
 assert.doesNotMatch(core,/if\(A\.role==='gambler'\)\s*\{[\s\S]*allyGamblerBetFor/);
});

test('primary CPU survivor routes movement, soul movement, and skills through character handlers',()=>{
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 const start=index.indexOf('function survivorKeepMovingDuringAttack');
 const end=index.indexOf('function applyHunterDamage',start);
 const core=index.slice(start,end);
 assert.match(core,/invokeFor\('survivor',id,'aiMovement'/);
 assert.match(core,/invokeFor\('survivor',id,'aiSoulMove'/);
 assert.match(core,/invokeFor\('survivor',id,'aiMovementPost'/);
 assert.match(core,/invokeFor\('survivor',id,'aiSoulStart'/);
 const decisionStart=index.indexOf('function aiSurvivorDecision');
 const decisionEnd=index.indexOf('function aiHunterDecision',decisionStart);
 assert.match(index.slice(decisionStart,decisionEnd),/allyUseSpiritSkillFor\(S,skillOptions\)/);
 assert.doesNotMatch(core,/survivorVisual==='doctor'/);
 assert.doesNotMatch(core,/S\.elbowDash/);
 assert.match(source,/if\(!ctx\.soul\)v\.en=Math\.min\(100/);
});

test('Itako and Gambler AI timers plus Mercenary dash gating are character-owned',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(source,/const AI_TIMERS_HANDLERS=Object\.freeze\(/);
 assert.match(source,/registerControl\('survivor',id,'aiTimers'/);
 assert.match(source,/mercenary:\(v,ctx\)=>\{[^}]*ctx\.skipMovement=/);
 assert.match(index,/invokeFor\('survivor',characterId,'aiTimers',A,\{dt\}\)/);
 assert.match(index,/if\(aiMovement\.skipMovement\)/);
 assert.doesNotMatch(index,/A\.gamblerCD=Math\.max/);
 assert.doesNotMatch(index,/if\(A\.elbowDash>0\)/);
});

test('all nine survivor AI movement modifiers are isolated in character-owned handlers',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(source,/const AI_MOVEMENT_HANDLERS=Object\.freeze\(/);
 for(const id of ['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense']){
  assert.match(source,new RegExp(id+':'));
  assert.match(source,/registerControl\('survivor',id,'aiMovement'/);
 }
 assert.match(index,/invokeFor\('survivor',characterId,'aiMovement',A,aiMovement\)/);
 assert.doesNotMatch(index,/if\(A\.role==='doctor'\)speed\*=0\.95/);
 assert.doesNotMatch(index,/if\(A\.role==='mercenary'\)speed\*=/);
});

test('new survivor AI preparation and passive updates are owned by per-character handler maps',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 assert.match(source,/const AI_PREPARE_HANDLERS=Object\.freeze\(\{traveler:prepareTravelerAI,helper:prepareHelperAI,collector:prepareCollectorAI\}\)/);
 assert.match(source,/const AI_POST_UPDATE_HANDLERS=Object\.freeze\(/);
 for(const id of ['traveler','helper','magician','collector','offense']){
  assert.match(source,new RegExp(id+':'));
 }
 assert.match(source,/const handler=AI_PREPARE_HANDLERS\[roleOf\(v\)\]/);
 assert.match(source,/const handler=AI_POST_UPDATE_HANDLERS\[roleOf\(v\)\]/);
});

test('new survivor passive updates are split into per-character tick handlers',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 for(const name of ['Traveler','Helper','Magician','Collector','Offense'])assert.match(source,new RegExp('function tick'+name+'\\('));
 assert.match(source,/const NEW_CHARACTER_TICK_HANDLERS=Object\.freeze\(/);
 for(const id of ['traveler','helper','magician','collector','offense'])assert.match(source,new RegExp(id+':tick[A-Za-z]+'));
 assert.match(source,/runtime\.register\('survivor',id,'update'/);
 assert.match(source,/runtime\.register\('survivor',id,'aiPrepare'/);
 assert.match(source,/runtime\.register\('survivor',id,'aiPostUpdate'/);
 assert.match(source,/dispatchFor\('survivor',id,'aiPrepare'/);
 assert.match(source,/dispatchFor\('survivor',id,'aiPostUpdate'/);
 assert.match(source,/runtime\.register\('survivor',id,'update',\(\{dt\}\)=>/);
 assert.doesNotMatch(source,/function tick\(dt\)[\s\S]*NEW_CHARACTER_TICK_HANDLERS\[survivorVisual\]/);
});


test('all nine survivor scopes bind body position, facing, and soul position independently',()=>{
 const ids=['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense'];
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 const block=source.match(/SURVIVOR_RUNTIME_FIELDS=Object\.freeze\(\{([\s\S]*?)\n\}\);/)?.[1]||'';
 for(const id of ids){
  const line=block.split('\n').find(row=>row.trim().startsWith(id+':'));
  assert.ok(line,'Missing runtime fields for '+id);
  for(const field of ['x','y','prevX','prevY','faceX','faceY','sx','sy','soul','ai']){
   assert.ok(line.includes("'"+field+"'"),id+' does not bind '+field);
  }
 }
 const actor={x:10,y:20,prevX:9,prevY:19,faceX:1,faceY:0,sx:30,sy:40,soul:false,ai:{mode:'decode'}};
 const fields=['x','y','prevX','prevY','faceX','faceY','sx','sy','soul','ai'];
 const itako=R.bindActorState('survivor','itako',actor,fields,'player');
 actor.x=80;actor.y=90;actor.sx=100;actor.sy=110;actor.faceX=-1;actor.soul=true;
 const doctor=R.bindActorState('survivor','doctor',actor,fields,'player');
 assert.deepEqual([doctor.x,doctor.y,doctor.sx,doctor.sy,doctor.faceX,doctor.soul],[10,20,30,40,1,false]);
 assert.deepEqual([itako.x,itako.y,itako.sx,itako.sy,itako.faceX,itako.soul],[80,90,100,110,-1,true]);
});
 
test('all nine survivor scopes bind their character-specific legacy fields at match start',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 const start=source.indexOf('const SURVIVOR_RUNTIME_FIELDS=Object.freeze({');
 const end=source.indexOf('\n});',start);
 const block=source.slice(start,end);
 for(const id of ['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense']){
  const line=block.split('\n').find(row=>row.trim().startsWith(id+':'));
  assert.ok(line,'Missing runtime fields for '+id);
  for(const field of ['x','y','prevX','prevY','faceX','faceY','soul','sx','sy','en','range','soulTarget','soulInitialized','ai']){
   assert.ok(line.includes("'"+field+"'"),id+' does not bind '+field);
  }
 }
 assert.ok(block.includes("itako:['x','y','prevX','prevY','faceX','faceY','soul'"));
 assert.ok(block.includes("'have','eq','cd','decoy']"));
 assert.match(source,/function bindSurvivorRuntimeState\(v\)/);
 assert.match(source,/SURVIVORS\(\)\.forEach\(bindSurvivorRuntimeState\);bindSurvivorRuntimeState\(S\)/);
});

test('isolated runtime and character module cache keys are wired into the game page',()=>{
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(index,/character-runtime\.js\?v=20261215-5/);
 assert.match(index,/survivor-characters-v1\.js\?v=20261228-prisoner-hud-2/);
 assert.match(index,/survivor-skill-handlers\.js\?v=20261215-1/);
 assert.match(index,/hunter-characters-v1\.js\?v=20261228-prisoner-hud-2/);
 assert.match(index,/idora-integration\.js\?v=20261219-1/);
});


test('Doctor and Mercenary special updates dispatch through their own character scopes',()=>{
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 assert.match(index,/function updateMercenarySpecial\(/);
 assert.match(index,/function updateDoctorSpecial\(/);
 assert.match(index,/runtime\.dispatchFor\('survivor',id,'specialUpdate'/);
 assert.match(source,/runtime\.register\('survivor','doctor','specialUpdate'/);
 assert.match(source,/runtime\.register\('survivor','mercenary','specialUpdate'/);
 assert.match(source,/dispatchFor\('survivor',id,'specialUpdate',dt,\{actor:v,player:false\}\)/);
});


test('Mercenary dash update ignores actors without an active dash',()=>{
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(index,/if\(!\(v\.elbowDash>0\)\)return;/);
});

test('each survivor player skill button dispatches to its own character handler',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(source,/function abilityNew\(characterId=survivorVisual\)/);
 assert.match(source,/NEW_SKILL_HANDLERS\[characterId\]/);
 assert.match(source,/runtime\.registerControl\('survivor',id,'newSkill',\(\)=>abilityNew\(id\)\)/);
 assert.match(index,/function invokeSurvivorSkill\(\)[\s\S]*invokeActiveCharacterControl\('survivor',id,'newSkill'\)/);
 assert.match(index,/function invokeSurvivorSkill\(\)[\s\S]*invokeCharacterControl\('survivor','skill',ability\)/);
 assert.match(source,/skillButton\.addEventListener\('click',e=>\{[\s\S]*invokeSurvivorSkill\(\)/);
 assert.match(index,/registerControl\('survivor',id,'skill',[\s\S]*survivorSkillHandlers\?\.\[id\]/);
});

test('all nine survivor skill controls are invoked only inside their own active scope',()=>{
 const ids=['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense'];
 const seen=[];
 ids.forEach(id=>R.registerControl('survivor',id,'skill',()=>seen.push(id)));
 ids.forEach(id=>{
  R.activate('survivor',id);
  assert.equal(R.invokeActiveCharacterControl('survivor',id,'skill'),true);
  const other=ids.find(q=>q!==id);
  assert.equal(R.invokeActiveCharacterControl('survivor',other,'skill'),false);
 });
 assert.deepEqual(seen,ids);
});

test('every character-prefixed survivor skill field is included in its runtime binding inventory',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 const block=source.match(/SURVIVOR_RUNTIME_FIELDS=Object\.freeze\(\{([\s\S]*?)\n\}\);/)?.[1]||'';
 const bound=new Set(Array.from(block.matchAll(/'([A-Za-z_$][\w$]*)'/g),m=>m[1]));
 const referenced=new Set(Array.from(source.matchAll(/\b(?:S|v|target|a)\.((?:sh|gambler|doctor|elbow|adrenaline|spirit)[A-Za-z0-9_$]*)/g),m=>m[1]));
 const missing=Array.from(referenced).filter(key=>!bound.has(key));
 assert.deepEqual(missing,[]);
});


test('legacy survivor skill router only exposes the four original survivors',()=>{
 const handlerSource=fs.readFileSync(path.join(__dirname,'..','survivor-skill-handlers.js'),'utf8');
 const isolatedWindow={};
 vm.runInNewContext(handlerSource,{window:isolatedWindow});
 const router=isolatedWindow.SoulHuntSurvivorSkillHandlers;
 assert.deepEqual(Array.from(router.legacyIds),['itako','gambler','doctor','mercenary']);
 const calls=[];
 const handlers=router.create({
  ability:(...args)=>{calls.push(['itako',...args]);return 'itako-result';},
  gamblerBet:(...args)=>{calls.push(['gambler',...args]);return 'gambler-result';},
  doctorSedative:(...args)=>{calls.push(['doctor',...args]);return 'doctor-result';},
  mercenaryElbow:(...args)=>{calls.push(['mercenary',...args]);return 'mercenary-result';}
 });
 assert.equal(handlers.itako('a',1),'itako-result');
 assert.equal(handlers.gambler('b',2),'gambler-result');
 assert.equal(handlers.doctor('c',3),'doctor-result');
 assert.equal(handlers.mercenary('d',4),'mercenary-result');
 for(const id of ['traveler','helper','magician','collector','offense']){
  assert.equal(handlers[id](),false,id+' must use its dedicated newSkill route');
 }
 assert.deepEqual(calls,[
  ['itako','a',1],['gambler','b',2],['doctor','c',3],['mercenary','d',4]
 ]);
});

test('legacy survivor skill router fails closed when an original skill dependency is missing',()=>{
 const handlerSource=fs.readFileSync(path.join(__dirname,'..','survivor-skill-handlers.js'),'utf8');
 const isolatedWindow={};
 vm.runInNewContext(handlerSource,{window:isolatedWindow});
 const handlers=isolatedWindow.SoulHuntSurvivorSkillHandlers.create({ability:()=>true});
 assert.equal(handlers.gambler(),false);
 assert.equal(handlers.doctor(),false);
 assert.equal(handlers.mercenary(),false);
 assert.throws(()=>isolatedWindow.SoulHuntSurvivorSkillHandlers.create({}),/Missing Itako ability handler/);
});



test('Idora AI cannot pick up a downed survivor until the selected follower finishes hit-stun and attack recovery',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','idora-integration.js'),'utf8');
 const pickup=source.slice(source.indexOf("if (objective?.kind === 'pickup' && current)"),source.indexOf("const target = nearestSurvivor(body)"));
 assert.match(pickup,/if\s*\(followerMovementLocked\(current\)\)\s*return/);
 assert.match(source,/function followerMovementLocked\(a\)[\s\S]*Number\(a\.hitStun\)\s*>\s*0[\s\S]*Number\(a\.attackCooldown\)\s*>\s*0/);
});
test('Offense tackle is blocked while down, carried, or seated on a rocket chair, including an already-running dash',()=>{
 const source=fs.readFileSync(path.join(__dirname,'..','survivor-characters-v1.js'),'utf8');
 assert.match(source,/function offenseControlLocked\(v\)[\s\S]*v\.down[\s\S]*v\.carried[\s\S]*ch\.occupant===v/);
 assert.match(source,/function useOffenseSkill\(\)[\s\S]*offenseControlLocked\(S\)/);
 assert.match(source,/function stepOffenseDash\(v,dt\)[\s\S]*offenseControlLocked\(v\)/);
 assert.match(source,/b\.disabled=offenseControlLocked\(S\)/);
});

test('touch skill button uses the same per-character dispatcher as the keyboard',()=>{
 const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.match(index,/function invokeSurvivorSkill\(\)[\s\S]*return runtime\.invokeActiveCharacterControl\('survivor',id,'newSkill'\)/);
 assert.match(index,/document\.getElementById\('skill'\)\.addEventListener\('click',\(\)=>invokeSurvivorSkill\(\)\)/);
 assert.match(index,/if\(e\.key==='r'\)invokeSurvivorSkill\(\)/);
});
