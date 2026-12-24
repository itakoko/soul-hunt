/* Soul Hunt AI Humanization v1
 * Personality-aware local navigation and non-teleporting stuck recovery.
 * This layer wraps the existing character-specific AI and keeps its movement
 * API intact. It never changes player input or character ability handlers.
 */
(function(root){
 'use strict';
 if(root.__shAIHumanizationV1)return;
 root.__shAIHumanizationV1=true;
 const baseMove=root.aiMoveSmart;
 if(typeof baseMove!=='function')return;
 let nextDetourScanAt=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const now=()=>performance.now()/1000;
 const safeTraits=(actor,state)=>{
  const t=state?.profile?.traits||actor?.profile?.traits||actor?.ai?.profile?.traits||{};
  const n=(key,fallback=.5)=>clamp(Number.isFinite(Number(t[key]))?Number(t[key]):fallback,0,1);
  return {route:n('routeSense'),adapt:n('adaptability'),patience:n('patience'),caution:n('caution'),bold:n('boldness')};
 };
 function blocked(x,y,actor){
  try{return typeof root.circleBlocked==='function'&&root.circleBlocked(x,y,16,actor);}
  catch(e){return true;}
 }
 function clearLine(from,to,actor){
  const length=dist(from,to),steps=Math.max(2,Math.ceil(length/14));
  for(let i=2;i<=steps;i++){
   const t=i/steps;
   if(blocked(from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t,actor))return false;
  }
  return true;
 }
 function clearance(p,actor){
  let open=0;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]]){
   if(!blocked(p.x+dx*42,p.y+dy*42,actor))open++;
  }
  return open;
 }
 function recentPenalty(state,p){
  const recent=Array.isArray(state._shHumanRecentPoints)?state._shHumanRecentPoints:[];
  let penalty=0;
  for(const q of recent){
   const gap=dist(q,p);
   if(gap<92)penalty+=150*(1-gap/92);
  }
  return penalty;
 }
 function remember(state,p){
  const list=Array.isArray(state._shHumanRecentPoints)?state._shHumanRecentPoints:[];
  list.push({x:p.x,y:p.y,at:now()});
  state._shHumanRecentPoints=list.filter(q=>now()-q.at<5).slice(-7);
 }
 function chooseDetour(actor,target,state,traits){
  const heading=Math.atan2(target.y-actor.y,target.x-actor.x);
  const offsets=[0,.34,-.34,.72,-.72,1.12,-1.12,1.57,-1.57,2.05,-2.05,Math.PI];
  const radii=[76,126,184];
  const current=dist(actor,target);
  let best=null,bestScore=Infinity;
  for(const radius of radii){
   for(const offset of offsets){
    const angle=heading+offset;
    const p={x:clamp(actor.x+Math.cos(angle)*radius,22,root.M.w-22),y:clamp(actor.y+Math.sin(angle)*radius,22,root.M.h-22)};
    if(blocked(p.x,p.y,actor)||!clearLine(actor,p,actor))continue;
    const remaining=dist(p,target),progress=current-remaining;
    if(progress < -Math.max(18,radius*.28))continue;
    const visible=clearLine(p,target,actor);
    const room=clearance(p,actor);
    const turn=Math.abs(offset);
    const score=remaining+(visible?0:112)-room*(10+traits.route*8)+turn*(18+traits.caution*12)+recentPenalty(state,p)-progress*traits.adapt*0.08;
    if(score<bestScore){bestScore=score;best=p;}
   }
  }
  return best;
 }
 function wrappedMove(actor,target,speed,dt,state){
  if(!actor)return;
  if(!target||!state||!Number.isFinite(actor.x)||!Number.isFinite(actor.y)||!Number.isFinite(target.x)||!Number.isFinite(target.y)){
   return baseMove.apply(this,arguments);
  }
  const time=now(),traits=safeTraits(actor,state);
  const goal={x:clamp(target.x,22,root.M.w-22),y:clamp(target.y,22,root.M.h-22)};
  const checkedFrom=state._shHumanDirectFrom||{x:actor.x,y:actor.y};
  const checkedTarget=state._shHumanDirectTarget;
  const directCheckDue=!Number.isFinite(state._shHumanDirectCheckAt)||time>=state._shHumanDirectCheckAt||
   dist(checkedFrom,actor)>18||!checkedTarget||dist(checkedTarget,goal)>28;
  if(directCheckDue){
   state._shHumanDirect=clearLine(actor,goal,actor);
   state._shHumanDirectCheckAt=time+.12;
   state._shHumanDirectFrom={x:actor.x,y:actor.y};
   state._shHumanDirectTarget={x:goal.x,y:goal.y};
  }
  const direct=!!state._shHumanDirect;
  const previous=state._shHumanLastPosition||{x:actor.x,y:actor.y};
  const moved=dist(actor,previous);
  const expected=Math.max(0,Number(speed)||0)*Math.max(0,Number(dt)||0);
  const noProgress=moved<Math.max(.35,expected*.10);
  state._shHumanStuckTime=noProgress?(Number(state._shHumanStuckTime)||0)+Math.max(0,Number(dt)||0):Math.max(0,(Number(state._shHumanStuckTime)||0)-Math.max(0,Number(dt)||0)*1.8);
  state._shHumanLastPosition={x:actor.x,y:actor.y};
  const oldTarget=state._shHumanTarget;
  const targetChanged=!oldTarget||dist(oldTarget,goal)>68;
  const reached=state._shHumanWaypoint&&dist(actor,state._shHumanWaypoint)<24;
  const stuck=state._shHumanStuckTime>.42;
  if(direct&&!stuck){
   state._shHumanWaypoint=null;
   state._shHumanTarget={x:goal.x,y:goal.y};
   state._shHumanAvoidUntil=0;
   return baseMove.call(this,actor,goal,speed,dt,state);
  }
  const refresh=!state._shHumanWaypoint||targetChanged||reached||stuck||time>Number(state._shHumanAvoidUntil||0);
  if(refresh){
   // Share a small detour-search budget across all AI actors. Waiting actors keep
   // their current safe waypoint instead of starting simultaneous expensive scans.
   if(time<nextDetourScanAt&&state._shHumanWaypoint)return;
   if(time<nextDetourScanAt&&!state._shHumanWaypoint){
    // A throttled detour scan must not freeze an actor that has no waypoint.
    // Let the original collision-aware navigator make progress until the next scan.
    state._shHumanTarget={x:goal.x,y:goal.y};
    return baseMove.call(this,actor,goal,speed,dt,state);
   }
   nextDetourScanAt=time+.12;
   if(state._shHumanWaypoint)remember(state,state._shHumanWaypoint);
   const detour=chooseDetour(actor,goal,state,traits);
   state._shHumanTarget={x:goal.x,y:goal.y};
   state._shHumanWaypoint=detour;
   const hold=0.42+traits.patience*.38+traits.adapt*.16;
   state._shHumanAvoidUntil=time+hold;
   if(stuck){state._shHumanStuckTime=0;state._shHumanRecentFailure=(Number(state._shHumanRecentFailure)||0)+1;}
   else state._shHumanRecentFailure=Math.max(0,(Number(state._shHumanRecentFailure)||0)-.25);
  }
  const waypoint=state._shHumanWaypoint;
  if(!waypoint){
   // If detour search finds no candidate, do not leave the AI idle.
   // Fall back to the original navigator, which retains its collision and stuck recovery.
   state._shHumanAvoidUntil=time+.22;
   return baseMove.call(this,actor,goal,speed,dt,state);
  }
  // The selected detour is locally reachable. Existing movement/collision code
  // remains authoritative; no coordinate teleport or collision bypass is used.
  baseMove.call(this,actor,waypoint,speed,dt,state);
  if(dist(actor,waypoint)<24)state._shHumanWaypoint=null;
 }
 root.aiMoveSmart=wrappedMove;
 function chooseFleeTarget(actor,hunter,side){
  if(!actor||!hunter||!Number.isFinite(actor.x)||!Number.isFinite(actor.y)||!Number.isFinite(hunter.x)||!Number.isFinite(hunter.y))return null;
  let dx=actor.x-hunter.x,dy=actor.y-hunter.y,len=Math.hypot(dx,dy);
  if(len<1){const seed=String(actor.id||'ai').split('').reduce((n,ch)=>n+ch.charCodeAt(0),0);const angle=(seed%8)*Math.PI/4;dx=Math.cos(angle);dy=Math.sin(angle);len=1;}
  const heading=Math.atan2(dy/len,dx/len),preferredSide=Number(side)<0?-1:1;
  const offsets=[0,preferredSide*.38,-preferredSide*.38,preferredSide*.78,-preferredSide*.78,preferredSide*1.18,-preferredSide*1.18,preferredSide*1.55,-preferredSide*1.55,preferredSide*2.05,-preferredSide*2.05,preferredSide*2.55,-preferredSide*2.55];
  let best=null,bestScore=Infinity;
  for(const offset of offsets){
   const angle=heading+offset,radius=310;
   const p={x:clamp(actor.x+Math.cos(angle)*radius,28,root.M.w-28),y:clamp(actor.y+Math.sin(angle)*radius,28,root.M.h-28)};
   if(blocked(p.x,p.y,actor)||!clearLine(actor,p,actor))continue;
   const room=clearance(p,actor),separation=dist(p,hunter);
   const edge=Math.min(p.x,p.y,root.M.w-p.x,root.M.h-p.y);
   const cornerPenalty=Math.max(0,105-edge)*2.2;
   const turn=Math.abs(offset);
   const score=-separation*.72-room*17+turn*13+cornerPenalty;
   if(score<bestScore){bestScore=score;best=p;}
  }
  return best;
 }
 // Rescue commitment is an explicit team objective. A nearby camping hunter is not
 // by itself a reason to abandon the chair; only an active attack wind-up triggers
 // a short dodge before the AI resumes its assigned rescue.
 root.__shShouldCommitRescue=(hasTarget,targetDistance,hunterAttack)=>!!hasTarget&&Number.isFinite(Number(targetDistance))&&Number(targetDistance)<520&&!(Number(hunterAttack)>0);
 root.__shRescueStopDistance=108;
 root.__shChooseFleeTarget=chooseFleeTarget; // tryRescue accepts <120; keep a 12px margin to avoid the old 120-125 dead zone.
 root.__shAIHumanization={version:1,baseMoveInstalled:true,stats:()=>({version:1,active:!!root.__shAIHumanizationV1})};
})(window);
