/* Soul Hunt per-survivor legacy skill routing.
 * The four original survivors keep their original ability handlers.
 * The five newer survivors use the dedicated newSkill route and must never
 * fall through to the legacy Itako ability.
 */
(function(root){
 'use strict';
 if(root.SoulHuntSurvivorSkillHandlers)return;
 const IDS=Object.freeze(['itako','gambler','doctor','mercenary','traveler','helper','magician','collector','offense','dopagagi']);
 const LEGACY_IDS=Object.freeze(['itako','gambler','doctor','mercenary']);
 function create(deps){
  if(!deps||typeof deps.ability!=='function')throw new TypeError('Missing Itako ability handler');
  const handlers={
   itako:deps.ability,
   gambler:typeof deps.gamblerBet==='function'?deps.gamblerBet:null,
   doctor:typeof deps.doctorSedative==='function'?deps.doctorSedative:null,
   mercenary:typeof deps.mercenaryElbow==='function'?deps.mercenaryElbow:null
  };
  const result={};
  IDS.forEach(id=>{
   const handler=handlers[id];
   result[id]=typeof handler==='function'?(...args)=>handler(...args):()=>false;
  });
  return Object.freeze(result);
 }
 root.SoulHuntSurvivorSkillHandlers=Object.freeze({ids:IDS,legacyIds:LEGACY_IDS,create});
})(window);
