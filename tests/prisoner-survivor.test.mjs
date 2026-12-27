import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const read = path => fs.readFileSync(new URL(path, root), "utf8");
const index = read("index.html");
const registry = read("survivor-characters-v1.js");
const moduleSource = read("prisoner-survivor.js");

test("Prisoner is registered as an independently scoped test-server survivor", () => {
  assert.match(registry, /ALL_IDS=\[[^\]]*'prisoner'/);
  assert.match(registry, /prisoner:\['x','y','prevX','prevY'[\s\S]*?'shPrisonerTotalDecode'/);
  assert.match(registry, /prisoner:\(\)=>window\.__shPrisoner\?\.openPanel/);
  assert.match(index, /const SURVIVOR_ROLES=\[[^\]]*'prisoner'/);
  assert.match(index, /const survivorIds=\[[^\]]*'prisoner'/);
  assert.match(index, /'knight','prisoner'\]\.includes\(id\)/);
  assert.match(index, /prisoner:1\}/);
  assert.match(index, /prisoner-survivor\.js\?v=/);
});

test("Prisoner supports independent simultaneous red and blue transmission fields", () => {
  assert.match(moduleSource, /redMachines:\[\],blueMachines:\[\]/);
  assert.match(moduleSource, /fieldState\[mode\+'Machines'\]=linked/);
  assert.match(moduleSource, /for\(const mode of \['red','blue'\]\)/);
  assert.match(moduleSource, /fieldState\.mode='yellow'/);
  assert.match(moduleSource, /fieldState\.redMachines=\[\];fieldState\.blueMachines=\[\]/);
});

test("Prisoner transmission selection uses a clickable full-map canvas, not numbered cipher buttons", () => {
  assert.match(moduleSource, /id="sh-prisoner-map" width="960" height="600"/);
  assert.match(moduleSource, /マップ上の暗号機をタップして選択/);
  assert.match(moduleSource, /querySelector\('#sh-prisoner-map'\)\.addEventListener\('click'/);
  assert.match(moduleSource, /ctx\.lineWidth=8/);
  assert.match(moduleSource, /接続状態　/);
  assert.match(moduleSource, /position:sticky;bottom:0/);
  assert.match(moduleSource, /max-height:34dvh/);
  assert.match(moduleSource, /width:100%!important/);
  assert.match(index, /⚡ 囚人（ルカ・バルサー）/);
  assert.match(moduleSource, /rgba\(216,75,85,\.22\)/);
  assert.match(moduleSource, /rgba\(77,145,229,\.22\)/);
  assert.doesNotMatch(moduleSource, /暗号機 '\+\(i\+1\)/);
  assert.match(moduleSource, /x\.lineWidth=9;x\.setLineDash\(\[\]\)/);
});

test("triangle field, dwell tiers, in-field teammate transfer and cumulative decode work", () => {
  const S = {id:"s1",role:"prisoner",x:5,y:5,soul:false,shPrisonerTotalDecode:0};
  const HN = {id:"hunter",x:2,y:2,soul:false};
  const cps = [{x:0,y:0,p:0},{x:10,y:0,p:0},{x:0,y:10,p:0},{x:20,y:20,p:0}];
  const window = {};
  const context = {
    window, document:{readyState:"loading",addEventListener(){}},
    S,HN,cps,SURVIVORS:()=>[S],playerRole:"survivor",survivorVisual:"prisoner",
    state:"play",performance:{now:()=>0},W:800,H:600
  };
  vm.runInNewContext(moduleSource, context, {filename:"prisoner-survivor.js"});
  const api = window.__shPrisoner;
  assert.equal(api.pointInTriangle({x:2,y:2},cps.slice(0,3)),true);
  assert.equal(api.pointInTriangle({x:20,y:20},cps.slice(0,3)),false);
  api.state.mode=null;api.state.redMachines=cps.slice(0,3);
  api.trackProgress(S,cps[0],10);
  assert.equal(S.shPrisonerTotalDecode,10);
  assert.equal(cps[1].p,1.5);
  assert.equal(cps[2].p,1.5);
  const teammate={id:"s2",role:"gambler",x:4,y:4};
  api.trackProgress(teammate,cps[0],10);
  assert.equal(cps[1].p,3);
  assert.equal(cps[2].p,3);
  api.state.dwell.set("s1:red",{inside:true,seconds:12});
  assert.equal(api.speedMultiplier(S),1.13);
  api.state.blueMachines=cps.slice(0,3);
  api.state.dwell.set("hunter:blue",{inside:true,seconds:12});
  assert.equal(api.speedMultiplier(HN),0.82);
  assert.equal(api.state.redMachines.length,3);
  assert.equal(api.state.blueMachines.length,3);
  assert.equal(api.speedMultiplier(S),1.13);
  assert.equal(api.state.mode,null);
  api.state.mode="yellow";
  assert.equal(window.__shPrisonerYellowActive(),true);
});

test("Prisoner soul independently decodes another cipher at 85% base rate", () => {
  const S = {id:"s1",role:"prisoner",x:0,y:0,soul:true,sx:100,sy:100,decodeTarget:null,shPrisonerTotalDecode:0};
  const HN = {id:"hunter",x:900,y:900,soul:false};
  const cps = [{x:0,y:0,p:0},{x:100,y:100,p:0},{x:400,y:400,p:0}];
  const window = {SOUL_HUNT_BALANCE:{survivor:{decodeBaseSeconds:53}}};
  const context = {
    window,document:{readyState:"loading",addEventListener(){}},S,HN,cps,
    SURVIVORS:()=>[S],playerRole:"survivor",survivorVisual:"prisoner",
    state:"play",performance:{now:()=>0},W:800,H:600
  };
  vm.runInNewContext(moduleSource,context,{filename:"prisoner-survivor.js"});
  window.__shPrisoner.updateSoulDecode(1,S);
  assert.ok(Math.abs(cps[1].p-(100/53*.85))<0.00001);
  assert.ok(Math.abs(S.shPrisonerTotalDecode-(100/53*.85))<0.00001);
  assert.equal(S.shPrisonerSoulTarget,cps[1]);
});

test("Prisoner penalties and yellow transmission are wired into match rules", () => {
  assert.match(index, /rescuer\.rescueDuration=[^;]*prisoner[^;]*1\.8/);
  assert.match(index, /chairBase=60[^;]*prisoner[^;]*\.75/);
  assert.match(moduleSource, /duration\*=4\/3/);
  assert.match(moduleSource, /return 1\.10/);
  assert.match(index, /__shPrisonerYellowActive\?\.\(\)\?1\.1/);
  assert.match(moduleSource, /actor\.soul/);
});

test("Prisoner soul decoding uses shared decode checks and normal completion handling", () => {
  const S = {id:"s1",role:"prisoner",x:0,y:0,soul:true,sx:100,sy:100,decodeTarget:null,shPrisonerTotalDecode:0};
  const HN = {id:"hunter",x:900,y:900,soul:false};
  const cps = [{x:0,y:0,p:0},{x:100,y:100,p:99.9},{x:400,y:400,p:0}];
  const calls=[];
  const window = {SOUL_HUNT_BALANCE:{survivor:{decodeBaseSeconds:53}},__shDecodeProgress(actor,machine,amount,dt,isPlayer){calls.push({actor,machine,amount,dt,isPlayer});machine.p=Math.min(100,machine.p+amount);return machine.p;}};
  let completed=0,announced=0;
  const context = {window,document:{readyState:"loading",addEventListener(){}},S,HN,cps,
    SURVIVORS:()=>[S],playerRole:"survivor",survivorVisual:"prisoner",state:"play",
    performance:{now:()=>0},W:800,H:600,grantWellEarned:()=>completed++,say:()=>announced++};
  vm.runInNewContext(moduleSource,context,{filename:"prisoner-survivor.js"});
  window.__shPrisoner.updateSoulDecode(1,S);
  assert.equal(calls.length,1);
  assert.equal(calls[0].machine,cps[1]);
  assert.equal(calls[0].isPlayer,true);
  assert.ok(Math.abs(calls[0].amount-(100/53*.85))<0.00001);
  assert.equal(cps[1].done,true);
  assert.equal(S.shPrisonerSoulTarget,null);
  assert.equal(completed,1);
  assert.equal(announced,1);
});

test("Prisoner panel keeps action buttons visible in landscape and preserves the other field on activation", () => {
  assert.match(moduleSource,/position:sticky;bottom:0/);
  assert.match(moduleSource,/fieldState\[mode\+'Machines'\]=linked/);
  assert.doesNotMatch(moduleSource,/if\(fieldState\.machines\.length!==3\)return say\('暗号機の接続を確認できません'\)/);
  assert.match(moduleSource,/width:min\(340px,92vw\);max-height:min\(70vh,520px\)/);
  assert.match(moduleSource,/max-height:min\(70vh,520px\)!important/);
  assert.match(index,/⚡ 囚人（ルカ・バルサー）/);
  assert.match(index,/赤・青の伝送：それぞれ暗号機3台を接続し同時展開可能/);
});

test("Prisoner action progress HUD shows the soul gauge directly after the body gauge during split decoding", () => {
  assert.match(index,/name:'本体の解読'/);
  assert.match(index,/name:'魂の解読'/);
  assert.match(index,/entries\.push\(\{name:'本体の解読'/);
  assert.match(index,/entries\.push\(\{name:'魂の解読'/);
  assert.match(index,/prisonerSoulActive\|\|d\(S,S\.decodeTarget\)<75/);
  assert.match(index,/soulRate=\.85/);
});


test("Prisoner restores the original compact transmission panel and exposes a dedicated soul decode button", () => {
  assert.match(moduleSource,/top:calc\(72px \+ env\(safe-area-inset-top\)\);[^']*width:min\(340px,92vw\);max-height:min\(70vh,520px\)/);
  assert.match(moduleSource,/id='sh-prisoner-soul-decode'/);
  assert.match(moduleSource,/textContent='魂で解読'/);
  assert.match(moduleSource,/S\.shPrisonerSoulTarget=target/);
  assert.match(moduleSource,/soulDecodeButton\.style\.display=S\.soul\?'block':'none'/);
});
