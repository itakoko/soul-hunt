import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const characters = [
  'itako','gambler','doctor','mercenary','traveler','helper','magician','collector',
  'offense','farmer','dopagagi','knight','prisoner','flab','ivy','marie','idora','nurse'
];

function makeContext(){
  const calls=[];
  const ctx={
    calls,canvas:{width:180,height:210},
    getTransform(){return {a:1,d:1,e:0,f:0};},
    getImageData(_x,_y,w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(){calls.push('putImageData');},
    save(){calls.push('save');},restore(){calls.push('restore');},
    translate(){},scale(){},clearRect(){},fillRect(){},beginPath(){},
    ellipse(){},fill(){},stroke(){},moveTo(){},lineTo(){},closePath(){},arc(){},quadraticCurveTo(){},bezierCurveTo(){},fillText(){},
    createLinearGradient(){return {addColorStop(){}}}
  };
  return ctx;
}

test('all 17 characters have renderable initial and redesigned R outfit previews',async()=>{
  const source=await readFile(new URL('../outfit-art.js',import.meta.url),'utf8');
  const basePreviewCalls=[];
  const sandbox={window:{SoulHuntBaseCharacterPreview:{draw(_ctx,id){basePreviewCalls.push(id);return true;}}}};
  vm.runInNewContext(source,sandbox);
  const art=sandbox.window.SoulHuntOutfitArt;
  assert.ok(art);
  assert.deepEqual(Array.from(art.characters).sort(),[...characters].sort());
  for(const id of characters){
    const ctx=makeContext();
    const canvas={width:180,height:210,getContext:()=>ctx};
    assert.equal(art.drawPreview(canvas,id,{id:'default_'+id,is_default:true}),true,id+' initial preview must report success');
    assert.equal(art.drawPreview(canvas,id,{id:'mist_'+id,is_default:false,style:{color:'#26384b',accent:'#e8d49b',motif:'star'}}),true,id+' R outfit preview must report success');
    art.drawMatch(ctx,90,200,.52,id,{id:'mist_'+id,is_default:false,style:{color:'#26384b',accent:'#e8d49b',motif:'star',design:'unique-r'}});
    if(id!=='itako'&&id!=='idora')assert.ok(!ctx.calls.includes('putImageData'),id+' must leave unrelated/background pixels untouched when no original garment pixels are present');
  }
  assert.deepEqual(basePreviewCalls,characters.filter(id=>id!=='idora').flatMap(id=>[id,id]),'every non-Idora preview reuses the original in-game renderer');
  const idoraCtx=makeContext();art.drawPreview({width:180,height:210,getContext:()=>idoraCtx},'idora',{id:'r_idora',is_default:false,style:{color:'#7063a2',accent:'#ddd4ff'}});
  assert.ok(idoraCtx.calls.filter(x=>x==='save').length>=2,'Idora preview must draw both Idora and a follower');
  assert.match(source,/function drawIdoraFigure\(ctx,cx,foot,scale,isBody\)/,'Idora preview must use the same robe, silver hair and follower design as the in-game renderer');
  assert.match(source,/recolorIdoraRobe\(ctx,bodyX,bodyFoot,bodyScale,colorFor\(id,item\)\)/);
  assert.ok(source.includes("['traveler','helper','magician','collector','offense','farmer','dopagagi','knight'].includes(id)"),'characters routed through the Itako base renderer must use a compatible R recolor fallback in both preview and match');
  assert.ok(source.includes('recolorItakoHakama(ctx,x,y,colorFor(id,item))'),'fallback match recoloring must use the equipped outfit palette');
  assert.ok(source.includes('recolorItakoPreview(ctx,w,h,colorFor(id,item))'),'fallback preview recoloring must use the equipped outfit palette');
  const noRendererSandbox={window:{}};vm.runInNewContext(source,noRendererSandbox);
  assert.equal(noRendererSandbox.window.SoulHuntOutfitArt.drawPreview({width:180,height:210,getContext:()=>makeContext()},'gambler',{id:'r_gambler',is_default:false}),false,'missing original character renderer must be reported as a preview failure');
  assert.ok(source.includes('const GARMENT_MASKS='),'R recolors must be restricted to character-specific garment silhouettes');
  assert.ok(source.includes('function nearGarmentColor('),'only original garment colors may be recolored');
  assert.ok(source.includes('insidePolygon((userX-cx)/scale,(userY-cy)/scale,polygon)'),'recoloring must stay inside the garment mask');
  assert.ok(source.includes("if(id==='idora'){recolorIdoraRobe(ctx,x,y,scale,colorFor(id,item));return;}"),'Idora R robe must also be applied to the in-match model');
  const defaultIdora=makeContext();art.drawPreview({width:180,height:210,getContext:()=>defaultIdora},'idora',{id:'default_idora',is_default:true});
  assert.ok(!defaultIdora.calls.includes('putImageData'),'Idora initial costume must not be recolored or receive an R mark');
});


test('production wardrobe preview can temporarily switch the shared drawing context', async () => {
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  assert.match(html,/const c=document\.getElementById\('c'\);let x=c\.getContext\('2d'\);let W,H;/,'the main drawing context must be mutable so the wardrobe can render existing character art onto its preview canvas');
});
