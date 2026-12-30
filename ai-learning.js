/* Soul Hunt AI tactical learning telemetry.
 * Samples decisions/outcomes from the live simulation and keeps bounded,
 * per-account/per-character tactical summaries. No player input is altered.
 */
(function(root){
 'use strict';
 if(root.__SH_AI_TACTICAL_LEARNING_V1)return;
 root.__SH_AI_TACTICAL_LEARNING_V1=true;
 const api=()=>root.SoulHuntAIAccounts;
 const active=()=>api()?.getActive?.()||[];
 const idOf=v=>String(v?.role||v?.characterId||v?.charId||'');
 const now=()=>Date.now();
 const clamp=(n,max=999)=>Math.max(0,Math.min(max,Math.floor(Number(n)||0)));
 const getMem=(account,role,char)=>{
  account.behaviorMemory=account.behaviorMemory||{};
  const rootMem=account.behaviorMemory;
  rootMem.characters=rootMem.characters||{};
  rootMem.characters[role]=rootMem.characters[role]||{};
  rootMem.characters[role][char]=rootMem.characters[role][char]||{};
  const m=rootMem.characters[role][char];
  for(const k of ['rescueAttempts','rescueSuccesses','rescueAborts','chaseSeconds','chaseDowns','decodeSeconds','decodeInterruptions','decodeCompleted','healsStarted','healsCompleted','stuckEvents','skillUses'])m[k]=clamp(m[k]);
  m.recent=Array.isArray(m.recent)?m.recent.slice(-20):[];
  return m;
 };
 const push=(m,type,detail={})=>{
  m.recent.push({type,at:now(),...detail});
  if(m.recent.length>20)m.recent.splice(0,m.recent.length-20);
 };
 const snapshots=new Map();
 let lastSave=0;
 function sample(){
  const roster=active();if(!roster.length)return;
  let changed=false;
  for(const entry of roster){
   const actor=entry.entity,account=entry.account,role=entry.role;
   if(!actor||!account)continue;
   const char=role==='hunter'?(root.__shAIHunterCharacter||account.equipped?.hunterCharacter||'ivy'):(actor.role||account.equipped?.survivorCharacter||'itako');
   const key=account.id+':'+role+':'+char,m=getMem(account,role,char);
   const old=snapshots.get(key)||{};
   const mode=String(actor.ai?.mode||'idle');
   const machine=actor.decodeTarget||actor.ai?.decodeTarget||null;
   const progress=Number(machine?.p)||0;
   const down=!!actor.down;
   const healTarget=actor.healingTarget||(actor.beingHealed?actor:null);
   const healing=!!healTarget;
   const rescue=mode==='rescue'||!!actor.ai?.rescueTarget;
   const x=Number(actor.x)||0,y=Number(actor.y)||0;
   const moved=old.x==null?0:Math.hypot(x-old.x,y-old.y);
   const dt=old.at?Math.max(0,Math.min(2,(now()-old.at)/1000)):.4;
   const hunterActor=typeof HN!=='undefined'?HN:root.HN;
   const nearHunter=role==='survivor'&&hunterActor&&Math.hypot(x-(Number(hunterActor.x)||0),y-(Number(hunterActor.y)||0))<420;
   let stuck=false;
   if(rescue&&!old.rescue){m.rescueAttempts++;push(m,'rescue_attempt');changed=true;}
   if(old.rescue&&!rescue&&old.rescueTarget){
    const stillChaired=typeof chairOf==='function'?chairOf(old.rescueTarget):typeof root.chairOf==='function'&&root.chairOf(old.rescueTarget);
    if(!stillChaired){m.rescueSuccesses++;push(m,'rescue_success');}
    else{m.rescueAborts++;push(m,'rescue_aborted');}
    changed=true;
   }
   if(role==='survivor'&&nearHunter&&mode==='flee'){
    m.chaseSeconds+=dt;
    stuck=moved<Math.max(1,dt*10);if(stuck&&!old.stuck){m.stuckEvents++;changed=true;}
   }
   if(old.nearHunter&&!nearHunter&&old.mode==='flee'){push(m,'chase_escaped');changed=true;}
   if(old.nearHunter&&nearHunter&&down&&!old.down){m.chaseDowns++;push(m,'chase_down');changed=true;}
   if(role==='survivor'&&mode==='decode'&&machine){
    m.decodeSeconds+=dt;
    if(old.machineId===machine&&progress<old.progress-.01){m.decodeInterruptions++;push(m,'decode_progress_lost');changed=true;}
    if(old.machineId===machine&&progress>=100&&old.progress<100){m.decodeCompleted++;push(m,'decode_completed');changed=true;}
   }else if(old.mode==='decode'&&old.machineId){
    if(old.machineDone||old.progress>=99){m.decodeCompleted++;push(m,'decode_completed');}
    else{m.decodeInterruptions++;push(m,'decode_interrupted');}
    changed=true;
   }
   const healTargetHP=healTarget?Number(healTarget.hp)||0:0;
   if(healing&&!old.healing){m.healsStarted++;push(m,'heal_started');changed=true;}
   if(old.healing&&!healing){const completed=healTargetHP>old.healTargetHP||!!old.healTarget?.down===false;if(completed)m.healsCompleted++;push(m,completed?'heal_completed':'heal_interrupted');changed=true;}
   const rescueTarget=root.soulHuntTeamState?.getRescueTarget?.(actor)||actor.ai?.rescueTarget||null;
   const target=rescueTarget||actor.ai?.decodeTarget||null;
   snapshots.set(key,{at:now(),x,y,mode,rescue,rescueTarget:rescueTarget||(rescue?old.rescueTarget:null),nearHunter,down,healing,healTarget,healTargetHP,stuck,machineId:machine?.id||machine||null,progress,machineDone:!!machine?.done});
  }
  if(changed&&now()-lastSave>1200){lastSave=now();api()?.save?.();}
 }
 setInterval(sample,400);
 root.SoulHuntAITacticalLearning={
  version:1,
  reportFor(account,role){
   const char=role==='hunter'?(account.equipped?.hunterCharacter||'ivy'):(account.equipped?.survivorCharacter||'itako');
   const m=getMem(account,role,char);
   const hunterId=typeof hunterVisual!=='undefined'?hunterVisual:(typeof HN!=='undefined'?HN.type:'unknown');
   const opponentId=role==='survivor'?hunterId:'survivor_team';
   return {id:account.id,role,characterId:char,opponentId:String(opponentId).toLowerCase().replace(/[^a-z_]/g,'').slice(0,24)||'unknown',recentEvents:m.recent.slice(-20).map(event=>({type:String(event.type||'unknown'),at:Number(event.at)||now()})),counters:{
    rescueAttempts:clamp(m.rescueAttempts),rescueSuccesses:clamp(m.rescueSuccesses),rescueAborts:clamp(m.rescueAborts),
    chaseSeconds:clamp(m.chaseSeconds,36000),chaseDowns:clamp(m.chaseDowns),
    decodeSeconds:clamp(m.decodeSeconds,36000),decodeInterruptions:clamp(m.decodeInterruptions),decodeCompleted:clamp(m.decodeCompleted),
    healsStarted:clamp(m.healsStarted),healsCompleted:clamp(m.healsCompleted),stuckEvents:clamp(m.stuckEvents),skillUses:clamp(m.skillUses)
   }};
  },
  getSummary(account,role,char){return getMem(account,role,char);}
 };
})(window);
