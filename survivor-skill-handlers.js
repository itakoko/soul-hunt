/* Soul Hunt per-survivor skill routing.
 * Character-specific skills are registered independently while shared base skills
 * remain explicit dependencies. This module owns routing only; game state stays in
 * the legacy match model until each character is migrated in a separately tested step.
 */
(function(root){
 'use strict';
 if(root.SoulHuntSurvivorSkillHandlers)return;
 const IDS=Object.freeze(['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense']);
 function create(deps){
  if(!deps||typeof deps.ability!=='function')throw new TypeError('Missing base survivor ability handler');
  const handlers={
   itako:deps.ability,
   gambler:deps.gamblerBet,
   doctor:deps.doctorSedative,
   mercenary:deps.mercenaryElbow,
   traveler:deps.ability,
   helper:deps.ability,
   magician:deps.ability,
   collector:deps.ability,
   offense:deps.ability
  };
  const result={};
  IDS.forEach(id=>{
   const handler=typeof handlers[id]==='function'?handlers[id]:deps.ability;
   result[id]=(...args)=>handler(...args);
  });
  return Object.freeze(result);
 }
 root.SoulHuntSurvivorSkillHandlers=Object.freeze({ids:IDS,create});
})(window);
