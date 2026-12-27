import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const js=fs.readFileSync('cosmetics.js','utf8');
const css=fs.readFileSync('cosmetics.css','utf8');
const html=fs.readFileSync('index.html','utf8');
const art=fs.readFileSync('outfit-art.js','utf8');

test('production wardrobe exposes direct touch-friendly character selection',()=>{
  for(const id of ['gambler','doctor','mercenary']) assert.match(js,new RegExp("\\['"+id+"',"));
  assert.match(js,/id="sh-cosmetics-character-buttons"/);
  assert.match(js,/CHARACTERS\.forEach\(\(\[id,name\]\)=>\{const b=document\.createElement\('button'\)/);
  assert.match(js,/select\.value=id;render\(\)/);
  assert.match(js,/Array\.from\(select\.options\)\.forEach\(o=>\{o\.disabled=false;\}\)/);
  assert.match(css,/#sh-cosmetics-character-buttons button\[aria-pressed=true\]/);
  assert.match(html,/cosmetics\.js\?v=20261227-wardrobe-character-picker-3/);
  assert.match(html,/outfit-art\.js\?v=20261227-wardrobe-preview-fix-1/);
  assert.match(art,/function drawPreview\(canvas,id,item\)/);
  assert.match(art,/if\(!canvas\)return false;const ctx=canvas\.getContext\('2d'\);if\(!ctx\)return false;/);
  assert.match(art,/if\(!isDefault\)recolorIdoraRobe\(ctx,bodyX,bodyFoot,bodyScale,colorFor\(id,item\)\);\s*return true;/);
  assert.match(art,/既存の立ち絵を読み込めません[\s\S]*?return false;/);
});
