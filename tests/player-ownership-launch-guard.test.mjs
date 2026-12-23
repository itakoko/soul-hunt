import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const cloudSource=fs.readFileSync(new URL('../ai-cloud-sync.js',import.meta.url),'utf8');
const scriptStart=html.indexOf('<script id="soul-hunt-production-ownership-launch-guard-v1">');
const scriptBodyStart=html.indexOf('>',scriptStart)+1;
const scriptEnd=html.indexOf('</script>',scriptBodyStart);
const script=html.slice(scriptBodyStart,scriptEnd);
assert.ok(scriptStart>=0 && scriptEnd>scriptBodyStart,'production ownership guard is installed');
assert.match(cloudSource,/async function getPlayerOwnership\(\)/);
assert.match(cloudSource,/\.from\('soul_hunt_player_accounts'\)/);
assert.match(cloudSource,/owned_survivor_characters,owned_hunter_characters/);

async function setup({role='hunter',hunter='nurse',survivor='itako',owned={survivor:['itako'],hunter:['flab']}}={}){
 const msg={textContent:'',style:{}};let starts=0;
 const window={SoulHuntAICloud:{getPlayerOwnership:async()=>owned},startMatch(){starts++;return 'started';}};
 const context={window,document:{getElementById:id=>id==='msg'?msg:null},playerRole:role,hunterVisual:hunter,survivorVisual:survivor,say:s=>{msg.textContent=s;},console,Promise};
 vm.runInNewContext(script,context);
 return {window,msg,get starts(){return starts;},async start(){const result=window.startMatch(hunter);await new Promise(resolve=>setTimeout(resolve,0));return result;}};
}

test('unowned production hunter is blocked with purchase message',async()=>{
 const e=await setup({owned:{survivor:['itako'],hunter:['flab','ivy']}});
 assert.equal(await e.start(),false);assert.equal(e.starts,0);
 assert.match(e.msg.textContent,/所持していません/);assert.match(e.msg.textContent,/購入してください/);
});
test('owned production hunter starts normally',async()=>{
 const e=await setup({owned:{survivor:['itako'],hunter:['flab','nurse']}});
 await e.start();assert.equal(e.starts,1);
});
test('unowned selected survivor is blocked',async()=>{
 const e=await setup({role:'survivor',survivor:'farmer',owned:{survivor:['itako'],hunter:['flab']}});
 await e.start();assert.equal(e.starts,0);assert.match(e.msg.textContent,/購入してください/);
});
test('ownership lookup failure fails closed and does not start a match',async()=>{
 const e=await setup();e.window.SoulHuntAICloud.getPlayerOwnership=async()=>{throw new Error('offline');};
 await e.start();assert.equal(e.starts,0);assert.match(e.msg.textContent,/所持情報を確認できません/);
});
