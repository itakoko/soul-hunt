/* SOUL HUNT world-story exploration layer. Narrative-only: no combat, movement, AI or map collision changes. */
(function(){
 'use strict';
 if(window.__shWorldStoryInstalled)return;
 window.__shWorldStoryInstalled=true;
 const docs=[
  {id:'world:survey-ledger',x:340,y:220,name:'第零次測量記録',place:'廃工場跡',body:'施設建設より前の日付の測量記録。現在の地図にない第十区画が描かれ、担当者欄には「まだ到着していない調査員を待つこと」とある。'},
  {id:'world:sealed-letter',x:1450,y:560,name:'宛先のない手紙',place:'中央工場',body:'「ここで起きたことを、誰か一人の罪にしてはいけない。私たちは同じ出来事を違う時間に見ている」。差出人も日付もない。封筒には未来の署名欄が残る。'},
  {id:'world:medical-reel',x:2250,y:180,name:'未編集の診療録',place:'北東小屋',body:'既存名簿にない患者番号。診察室を出た人物が、別の場所でも同じ質問に答え続けたという。最後の音声は「私は一人目ではない」で途切れる。'},
  {id:'world:guard-report',x:2870,y:600,name:'警備交代表の裏面',place:'東倉庫',body:'警備記録の人数が合わない。増えたのではなく、最初から数えられていない人がいたらしい。署名はイドーラの資料の空欄と同じ筆圧。'},
  {id:'world:four-tone',x:1450,y:920,name:'四つの音の採集票',place:'中央交差点',body:'四つの異なる音の記録。「四つは分割されたのではない。ひとつを四つの方向から聞いている」と裏面にある。'},
  {id:'world:lost-route',x:160,y:700,name:'地図にない帰還路',place:'西廃材エリア',body:'古い避難図に、現在の地形にはない帰還路が描かれている。終点には施設名ではなく「次の舞台」と記され、作成日は未来の日付。'},
  {id:'world:voice-cylinder',x:1100,y:1450,name:'二人分の録音',place:'南中央廃墟',body:'同じ声が同じ瞬間に別々の場所から録音されている。片方は助けを求め、もう片方は「まだ助けを呼ばないで」と告げる。'},
  {id:'world:empty-chair',x:2200,y:1740,name:'空席の議事録',place:'南東倉庫',body:'出席者は七名なのに椅子は八脚。議題は「霧の発生源」ではなく「霧を必要とする理由」。最後のページには次回開催日「未到着」とある。'}
 ];
 const style=document.createElement('style');
 style.textContent=`
 #sh-world-markers{position:fixed;inset:0;z-index:24;pointer-events:none;overflow:hidden}
 .sh-world-marker{position:absolute;transform:translate(-50%,-50%);padding:3px 6px;border:1px solid #e8d6a5aa;border-radius:7px;background:#101b2ddd;color:#f6e8c2;font-size:10px;font-weight:900;white-space:nowrap;text-shadow:0 1px 3px #000;box-shadow:0 2px 8px #0008}
 #sh-world-investigate{position:fixed;left:50%;bottom:max(148px,calc(env(safe-area-inset-bottom) + 138px));transform:translateX(-50%);z-index:96;display:none;min-width:150px;min-height:44px;padding:9px 15px;border:1px solid #e8d6a5;border-radius:11px;background:linear-gradient(145deg,#6a5430,#2a2630);color:#fff;font-size:13px;font-weight:900;box-shadow:0 4px 18px #000b;touch-action:manipulation}
 #sh-world-modal{position:fixed;inset:0;z-index:1200;display:none;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;background:#050a12ed;color:#edf2fa}
 #sh-world-modal .sh-world-paper{width:min(620px,94vw);max-height:82dvh;overflow:auto;padding:20px;border:1px solid #bda36e;border-radius:16px;background:linear-gradient(145deg,#202b3b,#101722);box-shadow:0 18px 60px #000c}
 #sh-world-modal small{color:#e5c98b;font-weight:800;letter-spacing:.08em}
 #sh-world-modal h2{margin:8px 0;font-size:22px}
 #sh-world-modal p{font-size:14px;line-height:1.85;color:#e0e6ef;white-space:pre-wrap}
 #sh-world-modal button{position:static!important;display:block;width:100%;min-height:42px;margin-top:16px;border:1px solid #ffffff40;border-radius:9px;background:#344b68;color:white}
 @media(max-width:600px){.sh-world-marker{font-size:9px;padding:2px 4px}#sh-world-investigate{min-width:136px;min-height:40px;font-size:12px}#sh-world-modal .sh-world-paper{padding:16px}#sh-world-modal h2{font-size:19px}}
 `;
 document.head.appendChild(style);
 const markerLayer=document.createElement('div');markerLayer.id='sh-world-markers';document.body.appendChild(markerLayer);
 const investigate=document.createElement('button');investigate.id='sh-world-investigate';investigate.type='button';investigate.textContent='📜 資料を調べる';document.body.appendChild(investigate);
 const modal=document.createElement('section');modal.id='sh-world-modal';modal.innerHTML='<article class="sh-world-paper"><small id="sh-world-place">WORLD ARCHIVE</small><h2 id="sh-world-title"></h2><p id="sh-world-body"></p><button type="button" id="sh-world-close">記録を閉じる</button></article>';document.body.appendChild(modal);
 let activeDoc=null;
 const markerEls=docs.map(doc=>{const el=document.createElement('span');el.className='sh-world-marker';el.textContent='✦ 資料';markerLayer.appendChild(el);return el;});
 function playerPoint(){
  if(typeof playerRole!=='undefined'&&playerRole==='hunter'){
   if(typeof HN==='undefined'||!HN)return null;
   return HN.soul?{x:Number(HN.sx)||HN.x,y:Number(HN.sy)||HN.y}:HN;
  }
  if(typeof S==='undefined'||!S)return null;
  return S.soul?{x:Number(S.sx)||S.x,y:Number(S.sy)||S.y}:S;
 }
 function showDoc(doc){
  activeDoc=doc;
  document.getElementById('sh-world-place').textContent='現地資料 / '+doc.place;
  document.getElementById('sh-world-title').textContent=doc.name;
  document.getElementById('sh-world-body').textContent=doc.body;
  modal.style.display='flex';
  if(window.SoulHuntStory&&typeof window.SoulHuntStory.unlockRecord==='function')window.SoulHuntStory.unlockRecord(doc.id,false);
 }
 function closeDoc(){modal.style.display='none';activeDoc=null;}
 investigate.addEventListener('click',()=>{if(activeDoc)showDoc(activeDoc);});
 document.getElementById('sh-world-close').addEventListener('click',closeDoc);
 modal.addEventListener('click',e=>{if(e.target===modal)closeDoc();});
 function sync(){
  const playing=typeof state!=='undefined'&&state==='play';
  markerLayer.style.display=playing?'block':'none';
  const point=playing?playerPoint():null;
  const camera=window.soulHuntCameraState;
  let nearest=null,nearestDistance=Infinity;
  docs.forEach((doc,i)=>{
   const el=markerEls[i];
   if(!playing||!camera){el.style.display='none';return;}
   const sx=(doc.x-camera.cx)*camera.zoom,sy=(doc.y-camera.cy)*camera.zoom;
   const visible=sx>-35&&sx<innerWidth+35&&sy>-20&&sy<innerHeight+20;
   el.style.display=visible?'block':'none';
   if(visible){el.style.left=sx+'px';el.style.top=sy+'px';}
   if(point){const gap=Math.hypot(point.x-doc.x,point.y-doc.y);if(gap<105&&gap<nearestDistance){nearest=doc;nearestDistance=gap;}}
  });
  investigate.style.display=nearest&&!modal.style.display.includes('flex')?'block':'none';
  if(nearest)activeDoc=nearest;else if(modal.style.display!=='flex')activeDoc=null;
  if(!playing&&modal.style.display==='flex')closeDoc();
 }
 setInterval(sync,220);
 window.__shWorldStoryDocs=docs.map(({id,name,place,x,y})=>({id,name,place,x,y}));
})();
