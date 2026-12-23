import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const match=html.match(/<script id="soul-hunt-unowned-character-guard-v1">([\s\S]*?)<\/script>/);
assert.ok(match,'ownership guard script is installed');
function setup({role='hunter',hunter='nurse',survivor='itako',ownedHunters=[],ownedSurvivors=['itako'],ready=true,error=null,testServer=false}={}){
 const msg={textContent:'',style:{}};let starts=0;
 const window={__shBeginnerOwnedHunters:ownedHunters,__shBeginnerOwnedSurvivors:ownedSurvivors,__shBeginnerOwnershipReady:ready,__shBeginnerOwnershipError:error,__SH_TEST_SERVER__:testServer,startMatch(){starts++;return 'started';}};
 vm.runInNewContext(match[1],{playerRole:role,hunterVisual:hunter,survivorVisual:survivor,window,document:{getElementById:id=>id==='msg'?msg:null},console});
 return {window,msg,get starts(){return starts;}};
}
test('unowned hunter is blocked and purchase message is shown',()=>{const e=setup({ownedHunters:['flab','ivy']});assert.equal(e.window.startMatch('nurse'),false);assert.equal(e.starts,0);assert.match(e.msg.textContent,/所持していません/);assert.match(e.msg.textContent,/購入してください/);});
test('owned hunter can start a match',()=>{const e=setup({ownedHunters:['flab','nurse']});assert.equal(e.window.startMatch('nurse'),'started');assert.equal(e.starts,1);});
test('unowned survivor is blocked when playing survivor',()=>{const e=setup({role:'survivor',survivor:'farmer',ownedSurvivors:['itako']});assert.equal(e.window.startMatch('ivy'),false);assert.equal(e.starts,0);assert.match(e.msg.textContent,/購入してください/);});
test('owned survivor can start a match',()=>{const e=setup({role:'survivor',survivor:'itako',ownedSurvivors:['itako']});assert.equal(e.window.startMatch('ivy'),'started');assert.equal(e.starts,1);});
test('known starter survivor remains playable while ownership data loads',()=>{const e=setup({role:'survivor',survivor:'itako',ready:false});assert.equal(e.window.startMatch('ivy'),'started');assert.equal(e.starts,1);});
test('match start waits until ownership data has loaded',()=>{const e=setup({ready:false});assert.equal(e.window.startMatch('nurse'),false);assert.equal(e.starts,0);assert.match(e.msg.textContent,/確認中/);});
test('ownership read failure does not silently allow an unverified character',()=>{const e=setup({ready:false,error:'network error'});assert.equal(e.window.startMatch('nurse'),false);assert.equal(e.starts,0);assert.match(e.msg.textContent,/確認できませんでした/);});
test('test server bypasses ownership checks because all characters are unlocked',()=>{const e=setup({ownedHunters:[],testServer:true,ready:false});assert.equal(e.window.startMatch('nurse'),'started');assert.equal(e.starts,1);});
