/* Soul Hunt per-character runtime registry.
 * Every character owns isolated state, actor state, controls and lifecycle hooks.
 * Legacy gameplay can migrate one character at a time without sharing mutable data.
 */
(function(root){
  'use strict';
  const scopes=new Map();
  const activeScopes=new Map();
  let lastActive=null;
  const makeKey=(side,id)=>side+':'+id;
  function scope(side,id){
    if(!['hunter','survivor'].includes(side)||typeof id!=='string'||!id.trim())throw new TypeError('Invalid character scope');
    const key=makeKey(side,id);
    if(!scopes.has(key)){
      scopes.set(key,{
        side,id,state:Object.create(null),actors:new Map(),controls:new Map(),
        hooks:{update:new Set(),render:new Set(),collision:new Set(),aiPrepare:new Set(),aiPostUpdate:new Set(),specialUpdate:new Set(),aiDecision:new Set(),aiCombat:new Set(),enter:new Set(),leave:new Set()}
      });
    }
    return scopes.get(key);
  }
  function activate(side,id){
    const next=scope(side,id);
    const previous=activeScopes.get(side)||null;
    if(previous===next){lastActive=next;return next;}
    if(previous)previous.hooks.leave.forEach(fn=>fn({scope:previous,next}));
    activeScopes.set(side,next);
    lastActive=next;
    next.hooks.enter.forEach(fn=>fn({scope:next,previous}));
    return next;
  }
  function deactivate(side){
    if(side){
      const previous=activeScopes.get(side)||null;
      if(!previous)return null;
      previous.hooks.leave.forEach(fn=>fn({scope:previous,next:null}));
      activeScopes.delete(side);
      if(lastActive===previous)lastActive=Array.from(activeScopes.values()).slice(-1)[0]||null;
      return previous;
    }
    const previous=Array.from(activeScopes.values());
    previous.forEach(s=>s.hooks.leave.forEach(fn=>fn({scope:s,next:null})));
    activeScopes.clear();lastActive=null;
    return previous.length?previous[previous.length-1]:null;
  }
  function register(side,id,kind,fn){
    const s=scope(side,id);
    if(!s.hooks[kind]||typeof fn!=='function')throw new TypeError('Invalid character hook');
    s.hooks[kind].add(fn);
    return()=>s.hooks[kind].delete(fn);
  }
  function registerControl(side,id,name,fn){
    if(typeof name!=='string'||!name||typeof fn!=='function')throw new TypeError('Invalid character control');
    const s=scope(side,id);
    s.controls.set(name,fn);
    return()=>{if(s.controls.get(name)===fn)s.controls.delete(name);};
  }
  function invokeFor(side,id,name,...args){
    const fn=scope(side,id).controls.get(name);
    if(!fn)return false;
    fn(...args);
    return true;
  }
  function invokeControl(name,...args){
    return !!lastActive&&invokeFor(lastActive.side,lastActive.id,name,...args);
  }
  function dispatchFor(side,id,kind,dt,context){
    const s=scope(side,id),hooks=s.hooks[kind];
    if(!hooks)return false;
    Array.from(hooks).forEach(fn=>fn({scope:s,dt,context}));
    return true;
  }
  function dispatch(kind,dt,context){
    return !!lastActive&&dispatchFor(lastActive.side,lastActive.id,kind,dt,context);
  }
  function dispatchActive(kind,dt,context){
    const current=Array.from(activeScopes.values());
    current.forEach(s=>dispatchFor(s.side,s.id,kind,dt,context));
    return current.length;
  }
  function cloneState(value,seen=new WeakMap()){
    if(value===null||typeof value!=='object')return value;
    if(seen.has(value))return seen.get(value);
    if(Array.isArray(value)){
      const copy=[];seen.set(value,copy);
      value.forEach(item=>copy.push(cloneState(item,seen)));
      return copy;
    }
    const proto=Object.getPrototypeOf(value);
    const isPlainObject=proto===null||(Object.prototype.toString.call(value)==='[object Object]'&&Object.getPrototypeOf(proto)===null);
    if(!isPlainObject)return value;
    const copy=Object.create(proto);seen.set(value,copy);
    Object.keys(value).forEach(key=>{copy[key]=cloneState(value[key],seen);});
    return copy;
  }
  function actorState(side,id,actorId,initial){
    const s=scope(side,id);
    const key=String(actorId);
    if(!s.actors.has(key))s.actors.set(key,cloneState(initial||{}));
    return s.actors.get(key);
  }
  const actorBindings=new WeakMap();
  const actorBaseValues=new WeakMap();
  function bindActorState(side,id,actor,fields,actorId,initialState){
    if(!actor||typeof actor!=='object'||!Array.isArray(fields))return null;
    const key=actorId==null?(actor.id==null?'actor':String(actor.id)):String(actorId);
    const state=actorState(side,id,key+':bound-fields',{});
    let bindings=actorBindings.get(actor);
    if(!bindings){bindings=new Map();actorBindings.set(actor,bindings);}
    let baseValues=actorBaseValues.get(actor);
    if(!baseValues){baseValues=new Map();actorBaseValues.set(actor,baseValues);}
    fields.forEach(field=>{
      if(typeof field!=='string'||!field)return;
      const descriptor=Object.getOwnPropertyDescriptor(actor,field);
      if(descriptor&&!descriptor.configurable)return;
      const previous=bindings.get(field);
      if(previous&&previous.state===state)return;
      const current=actor[field];
      // Capture the actor's pre-binding value once. Re-scoping a reused legacy
      // object must not seed a new character from the previous character's getter.
      if(!baseValues.has(field))baseValues.set(field,cloneState(current));
      if(!Object.prototype.hasOwnProperty.call(state,field)){
        const seed=initialState&&Object.prototype.hasOwnProperty.call(initialState,field)
          ?initialState[field]
          :baseValues.get(field);
        state[field]=cloneState(seed);
      }
      try{
        Object.defineProperty(actor,field,{
          configurable:true,
          enumerable:descriptor?descriptor.enumerable:true,
          get(){return state[field];},
          set(value){state[field]=value;}
        });
        bindings.set(field,{state,side,id,key});
      }catch(_error){ /* A legacy non-configurable property remains on its original actor. */ }
    });
    return state;
  }
  function getSoulPosition(character){
    if(!character||character.soul!==true||!Number.isFinite(character.sx)||!Number.isFinite(character.sy))return null;
    return{x:character.sx,y:character.sy};
  }
  function queryActive(kind,context){
    const current=Array.from(activeScopes.values());
    for(const s of current){
      const hooks=s.hooks[kind];
      if(!hooks)continue;
      for(const fn of Array.from(hooks)){
        if(fn({scope:s,dt:0,context})===true)return true;
      }
    }
    return false;
  }
  function list(){
    return Array.from(scopes.values(),s=>({side:s.side,id:s.id,actorCount:s.actors.size,controlNames:Array.from(s.controls.keys())}));
  }
  root.SoulHuntCharacterRuntime=Object.freeze({
    scope,activate,deactivate,register,registerControl,invokeFor,invokeControl,
    invokeActiveControl:(side,name,...args)=>{const s=activeScopes.get(side);return !!s&&invokeFor(side,s.id,name,...args);},
    invokeActiveCharacterControl:(side,id,name,...args)=>{const s=activeScopes.get(side);return !!s&&s.id===id&&invokeFor(side,id,name,...args);},
    dispatchFor,dispatch,dispatchActive,queryActive,actorState,bindActorState,getSoulPosition,
    getActive:(side)=>side?activeScopes.get(side)||null:lastActive,
    getActiveScopes:()=>Array.from(activeScopes.values()),
    getScope:scope,list
  });
})(window);
