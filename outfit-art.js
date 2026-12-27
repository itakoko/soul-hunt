/* Soul Hunt wardrobe art: character-specific faceless R outfit previews and match overlays. */
(function(){
 'use strict';
 if(window.SoulHuntOutfitArt)return;
 const BASE={
  itako:{c:'#3978d4',a:'#9fcaff',skin:'#e8cbb8',kind:'shrine'},
  gambler:{c:'#527e8a',a:'#f1d88a',skin:'#e8cbb8',kind:'tailcoat'},
  doctor:{c:'#789b91',a:'#f3e3ce',skin:'#e8cbb8',kind:'coat'},
  mercenary:{c:'#586777',a:'#d5b18b',skin:'#dcbca5',kind:'armor'},
  traveler:{c:'#a77a51',a:'#e5c58a',skin:'#e8cbb8',kind:'cloak'},
  helper:{c:'#526c72',a:'#e8bd72',skin:'#e8cbb8',kind:'lantern'},
  magician:{c:'#765b91',a:'#e1c8f4',skin:'#e8cbb8',kind:'tailcoat'},
  collector:{c:'#8a715c',a:'#e3c9a3',skin:'#e8cbb8',kind:'patch'},
  offense:{c:'#a65d52',a:'#f1d38a',skin:'#e8cbb8',kind:'sport'},
  farmer:{c:'#708052',a:'#dfd09a',skin:'#dcb99a',kind:'farm'},
  dopagagi:{c:'#397b8a',a:'#b0e8f1',skin:'#e8cbb8',kind:'tech'},
  knight:{c:'#697792',a:'#e9dcb6',skin:'#e8cbb8',kind:'armor'},
  flab:{c:'#a16b58',a:'#f4d1b2',skin:'#e8cbb8',kind:'jester'},
  ivy:{c:'#5e754e',a:'#c4d99c',skin:'#e8cbb8',kind:'vine'},
  marie:{c:'#9a729a',a:'#f4ddec',skin:'#e8cbb8',kind:'royal'},
  idora:{c:'#7063a2',a:'#ddd4ff',skin:'#e8cbb8',kind:'hood'},
  nurse:{c:'#7b9fae',a:'#e7f4f8',skin:'#e8cbb8',kind:'nurse'},
  prisoner:{c:'#c58b55',a:'#e4c99c',skin:'#e8cbb8',kind:'prisoner'}
 };
 function path(ctx,pts,fill,stroke,lineWidth=1){ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lineWidth;ctx.stroke();}}
 function line(ctx,x1,y1,x2,y2,color,w=1){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();}
 function circle(ctx,x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
 function shade(hex,amt){const n=parseInt(String(hex).replace('#',''),16);if(!Number.isFinite(n))return hex;const r=Math.max(0,Math.min(255,(n>>16)+amt)),g=Math.max(0,Math.min(255,((n>>8)&255)+amt)),b=Math.max(0,Math.min(255,(n&255)+amt));return '#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('');}
 function drawModel(ctx,cx,foot,scale,id,item){
  const st=item?.style||{},alt=!(item?.is_default===true||String(item?.id||'').startsWith('default_'));
  const cfg=BASE[id]||BASE.itako;
  const base=alt?(st.color||cfg.c):cfg.c,accent=alt?(st.accent||cfg.a):cfg.a;
  const dark=shade(base,-25),light=shade(base,20),skin=cfg.skin;
  ctx.save();ctx.translate(cx,foot);ctx.scale(scale,scale);ctx.lineJoin='round';ctx.lineCap='round';
  ctx.globalAlpha=.18;ctx.beginPath();ctx.ellipse(0,1,22,4,0,0,Math.PI*2);ctx.fillStyle='#000';ctx.fill();ctx.globalAlpha=1;
  path(ctx,[[-12,-30],[-3,-30],[-4,-5],[-13,-5]],dark);path(ctx,[[3,-30],[12,-30],[13,-5],[4,-5]],dark);
  path(ctx,[[-15,-6],[-3,-6],[-2,-1],[-17,-1]],'#282633');path(ctx,[[3,-6],[15,-6],[17,-1],[2,-1]],'#282633');
  path(ctx,[[-17,-63],[-25,-56],[-21,-34],[-14,-35],[-12,-52]],light,dark,1.1);
  path(ctx,[[17,-63],[25,-56],[21,-34],[14,-35],[12,-52]],light,dark,1.1);
  circle(ctx,-18,-33,3.4,skin);circle(ctx,18,-33,3.4,skin);
  if(['royal','shrine','jester','vine'].includes(cfg.kind))path(ctx,[[-10,-68],[10,-68],[14,-48],[25,-8],[0,-4],[-25,-8],[-14,-48]],base,dark,1.4);
  else path(ctx,[[-10,-68],[10,-68],[15,-49],[22,-7],[0,-4],[-22,-7],[-15,-49]],base,dark,1.4);
  switch(cfg.kind){
   case 'shrine':
    path(ctx,[[-8,-62],[0,-55],[8,-62],[12,-45],[0,-39],[-12,-45]],'#f0e9e2',dark,1);
    path(ctx,[[-11,-43],[11,-43],[22,-8],[0,-5],[-22,-8]],base,dark,1);
    path(ctx,[[-4,-45],[4,-45],[2,-9],[-2,-9]],accent);line(ctx,-18,-18,18,-18,accent,2);break;
   case 'tailcoat':
    path(ctx,[[-9,-66],[0,-57],[9,-66],[13,-42],[0,-34],[-13,-42]],'#e8e4dc',dark,1);
    path(ctx,[[-12,-44],[-3,-39],[-7,-9],[-19,-7]],dark);path(ctx,[[12,-44],[3,-39],[7,-9],[19,-7]],dark);
    path(ctx,[[-3,-57],[0,-52],[3,-57],[1,-46],[-1,-46]],accent);circle(ctx,0,-30,1.5,accent);circle(ctx,0,-23,1.5,accent);break;
   case 'coat':case 'nurse':
    path(ctx,[[-9,-66],[0,-57],[9,-66],[12,-43],[0,-37],[-12,-43]],'#f4eee5',dark,1);
    path(ctx,[[-8,-55],[-2,-48],[-4,-9],[-17,-7]],light);path(ctx,[[8,-55],[2,-48],[4,-9],[17,-7]],light);
    if(cfg.kind==='nurse'){path(ctx,[[-3,-52],[3,-52],[3,-46],[-3,-46]],accent);line(ctx,0,-51,0,-44,base,1.5);line(ctx,-3,-48,3,-48,base,1.5);}
    else {circle(ctx,0,-30,1.8,accent);circle(ctx,0,-23,1.8,accent);}break;
   case 'armor':
    path(ctx,[[-11,-67],[-19,-60],[-11,-48],[0,-52],[11,-48],[19,-60],[11,-67]],light,dark,1.3);
    path(ctx,[[-12,-49],[0,-42],[12,-49],[10,-26],[-10,-26]],base,dark,1.2);
    path(ctx,[[-7,-47],[0,-39],[7,-47],[0,-30]],accent,dark,1);line(ctx,-10,-22,10,-22,accent,2);break;
   case 'prisoner':
    path(ctx,[[-10,-66],[0,-57],[10,-66],[13,-42],[0,-36],[-13,-42]],'#e8dfd0',dark,1);
    path(ctx,[[-12,-39],[12,-39],[16,-8],[-16,-8]],base,dark,1);
    line(ctx,-9,-34,9,-34,accent,2);line(ctx,-8,-25,8,-25,accent,2);
    path(ctx,[[-5,-55],[0,-49],[5,-55],[3,-44],[-3,-44]],'#d8c7aa',dark,1);
    line(ctx,-18,-47,-24,-30,accent,2);line(ctx,18,-47,24,-30,accent,2);circle(ctx,0,-17,2.5,accent);break;
   case 'cloak':
    path(ctx,[[-10,-67],[-19,-61],[-24,-8],[0,-3],[24,-8],[19,-61],[10,-67]],dark,accent,1.2);
    path(ctx,[[-7,-64],[0,-57],[7,-64],[3,-48],[-3,-48]],accent);circle(ctx,0,-45,3,light);break;
   case 'lantern':
    path(ctx,[[-10,-66],[-18,-58],[-20,-8],[0,-4],[20,-8],[18,-58],[10,-66]],dark,accent,1.2);
    path(ctx,[[-5,-51],[5,-51],[4,-35],[-4,-35]],accent);circle(ctx,0,-43,4,'#ffe6a2');break;
   case 'patch':
    path(ctx,[[-10,-65],[0,-57],[10,-65],[14,-42],[0,-36],[-14,-42]],light,dark,1);
    path(ctx,[[-12,-39],[-2,-34],[-6,-8],[-20,-7]],dark);path(ctx,[[12,-39],[2,-34],[6,-8],[20,-7]],base);
    path(ctx,[[-8,-56],[-1,-52],[-5,-45],[-11,-49]],accent);path(ctx,[[7,-29],[13,-26],[10,-19],[4,-22]],accent);break;
   case 'sport':
    path(ctx,[[-10,-66],[0,-58],[10,-66],[13,-42],[0,-36],[-13,-42]],'#eee8dd',dark,1);
    path(ctx,[[-12,-38],[12,-38],[14,-7],[2,-7],[0,-26],[-2,-7],[-14,-7]],base,dark,1);
    line(ctx,-10,-31,10,-31,accent,2);line(ctx,-9,-24,9,-24,accent,1.4);break;
   case 'farm':
    path(ctx,[[-11,-66],[0,-57],[11,-66],[14,-43],[0,-37],[-14,-43]],light,dark,1);
    path(ctx,[[-12,-42],[-6,-37],[-7,-9],[-19,-7]],base);path(ctx,[[12,-42],[6,-37],[7,-9],[19,-7]],base);
    path(ctx,[[-7,-54],[-7,-28],[7,-28],[7,-54]],dark,accent,1);line(ctx,-6,-46,6,-46,accent,1.5);line(ctx,-6,-36,6,-36,accent,1.5);break;
   case 'tech':
    path(ctx,[[-10,-66],[0,-57],[10,-66],[13,-42],[0,-36],[-13,-42]],'#273b4b',accent,1);
    path(ctx,[[-12,-39],[12,-39],[14,-8],[-14,-8]],base,dark,1);
    line(ctx,-8,-50,8,-50,accent,2);circle(ctx,0,-31,4,'#a7eff4');line(ctx,-18,-45,-23,-34,accent,2);line(ctx,18,-45,23,-34,accent,2);break;
   case 'jester':
    path(ctx,[[-12,-65],[-20,-58],[-11,-49],[0,-54],[11,-49],[20,-58],[12,-65]],accent,dark,1);
    path(ctx,[[-8,-57],[0,-49],[8,-57],[4,-43],[-4,-43]],'#f4e9df',dark,1);
    path(ctx,[[-20,-8],[0,-4],[20,-8],[12,-41],[-12,-41]],base,dark,1);
    path(ctx,[[-13,-31],[13,-19],[0,-8]],accent);path(ctx,[[13,-31],[-13,-19],[0,-8]],light);break;
   case 'vine':
    path(ctx,[[-10,-66],[0,-57],[10,-66],[15,-42],[0,-35],[-15,-42]],dark,accent,1);
    path(ctx,[[-20,-8],[-13,-43],[-6,-38],[0,-8],[7,-38],[14,-43],[20,-8],[0,-4]],base,accent,1);
    for(let i=0;i<4;i++){const yy=-50+i*10;circle(ctx,-12+(i%2)*3,yy,2.3,accent);circle(ctx,12-(i%2)*3,yy+4,2.3,light);}break;
   case 'royal':
    path(ctx,[[-10,-67],[0,-58],[10,-67],[13,-43],[0,-36],[-13,-43]],'#f5e8ec',dark,1);
    path(ctx,[[-21,-8],[-15,-44],[0,-37],[15,-44],[21,-8],[0,-4]],base,dark,1);
    path(ctx,[[-7,-43],[0,-37],[7,-43],[0,-27]],accent);for(let i=-1;i<=1;i++)circle(ctx,i*8,-14,1.8,accent);break;
   case 'hood':
    path(ctx,[[-12,-68],[-21,-57],[-18,-32],[0,-23],[18,-32],[21,-57],[12,-68],[0,-73]],dark,accent,1.2);
    path(ctx,[[-8,-62],[0,-54],[8,-62],[12,-44],[0,-37],[-12,-44]],base,dark,1);
    path(ctx,[[-18,-8],[-13,-43],[-6,-38],[0,-8],[6,-38],[13,-43],[18,-8],[0,-4]],base,accent,1);circle(ctx,0,-43,3,accent);break;
  }
  // Faceless head: retain the game's no-face art direction.
  circle(ctx,0,-81,10,skin);circle(ctx,-9,-80,2.5,skin);circle(ctx,9,-80,2.5,skin);
  if(cfg.kind==='armor'){path(ctx,[[-12,-82],[-10,-95],[0,-101],[10,-95],[12,-82],[0,-77]],light,dark,1.2);path(ctx,[[-12,-84],[12,-84],[10,-79],[-10,-79]],accent,dark,1);}
  else if(cfg.kind==='farm'){path(ctx,[[-17,-82],[-13,-94],[0,-98],[13,-94],[17,-82],[0,-86]],'#796343',dark,1);line(ctx,-18,-82,18,-82,accent,2);}
  else if(cfg.kind==='jester'){path(ctx,[[-10,-87],[-17,-101],[-5,-96],[0,-103],[5,-96],[17,-101],[10,-87]],base,accent,1.2);circle(ctx,-16,-101,2,accent);circle(ctx,16,-101,2,accent);}
  else if(cfg.kind==='nurse'){path(ctx,[[-12,-86],[-10,-95],[0,-99],[10,-95],[12,-86]],'#e8edf0',dark,1);path(ctx,[[-8,-95],[0,-100],[8,-95]],accent);}
  else if(cfg.kind==='hood'){path(ctx,[[-13,-82],[-15,-98],[0,-105],[15,-98],[13,-82]],dark,accent,1.2);}
  else if(cfg.kind==='royal'){path(ctx,[[-11,-88],[-13,-99],[-7,-94],[0,-104],[7,-94],[13,-99],[11,-88]],accent,dark,1);}
  else if(cfg.kind==='tailcoat'){path(ctx,[[-12,-88],[-11,-98],[0,-101],[11,-98],[12,-88]],dark,accent,1);if(id==='magician')path(ctx,[[-17,-98],[0,-104],[17,-98],[0,-96]],accent,dark,1);}
  else if(cfg.kind==='shrine'){path(ctx,[[-12,-87],[-12,-97],[0,-101],[12,-97],[12,-87]],'#292532',dark,1);path(ctx,[[-18,-95],[18,-95],[14,-92],[-14,-92]],accent,dark,1);}
  else path(ctx,[[-11,-87],[-12,-96],[0,-100],[12,-96],[11,-87]],dark,accent,1);
  if(st.motif==='cross'||cfg.kind==='nurse'||cfg.kind==='coat'){line(ctx,0,-34,0,-25,accent,2);line(ctx,-4,-30,4,-30,accent,2);}
  else if(st.motif==='leaf'||cfg.kind==='vine'||cfg.kind==='farm'){path(ctx,[[-2,-38],[4,-43],[7,-36],[1,-33]],accent,dark,.7);}
  else if(st.motif==='star'||cfg.kind==='royal'){circle(ctx,0,-43,2.6,accent);line(ctx,-5,-43,5,-43,accent,1);}
  else if(st.motif==='diamond'||cfg.kind==='tailcoat'){path(ctx,[[0,-40],[4,-35],[0,-30],[-4,-35]],accent,dark,.7);}
  else circle(ctx,0,-34,2.2,accent);
  if(alt){
   line(ctx,-18,-49,-13,-45,accent,1.8);line(ctx,18,-49,13,-45,accent,1.8);
   line(ctx,-17,-10,0,-7,accent,1.5);line(ctx,17,-10,0,-7,accent,1.5);
   circle(ctx,-7,-60,1.6,accent);circle(ctx,7,-60,1.6,accent);
   if(id==='knight'||id==='mercenary')path(ctx,[[0,-57],[4,-51],[0,-45],[-4,-51]],accent,dark,.7);
   if(id==='marie'||id==='idora'){line(ctx,-13,-16,-17,-24,accent,1.5);line(ctx,13,-16,17,-24,accent,1.5);}
   if(id==='farmer'||id==='ivy'){circle(ctx,-14,-27,2.2,accent);circle(ctx,14,-27,2.2,accent);}
  }
  ctx.restore();
 }
 function colorFor(id,item){return item?.style?.color||BASE[id]?.c||'#557da8';}
 // Each R outfit is confined to the original garment silhouette and original garment colors.
 // This prevents background pixels, hair, props and side ornaments from turning into cape-like shapes.
 const GARMENT_MASKS={
  gambler:[[-12,-7],[12,-7],[12,4],[7,49],[0,22],[-7,49],[-12,4]],
  doctor:[[-12,-8],[12,-8],[25,44],[-25,44]],
  mercenary:[[-13,-8],[13,-8],[27,45],[-27,45]],
  farmer:[[-14,-18],[14,-18],[14,-7],[18,39],[3,40],[0,15],[-4,40],[-18,39],[-14,-7]],
  traveler:[[-12,-10],[12,-10],[12,0],[24,42],[7,47],[0,24],[-7,47],[-24,42],[-12,0]],
  helper:[[-12,-10],[12,-10],[12,0],[24,42],[7,47],[0,24],[-7,47],[-24,42],[-12,0]],
  magician:[[-12,-10],[12,-10],[12,0],[24,42],[7,47],[0,24],[-7,47],[-24,42],[-12,0]],
  collector:[[-12,-10],[12,-10],[12,0],[24,42],[7,47],[0,24],[-7,47],[-24,42],[-12,0]],
  offense:[[-12,-10],[12,-10],[12,0],[24,42],[7,47],[0,24],[-7,47],[-24,42],[-12,0]],
  dopagagi:[[-13,-17],[13,-17],[23,-9],[17,18],[0,24],[-17,18],[-23,-9]],
  knight:[[-13,-19],[13,-19],[23,-9],[17,18],[0,24],[-17,18],[-23,-9],[-29,39],[-12,45],[0,22],[12,45],[29,39]],
  flab:[[-14,-8],[14,-8],[14,0],[28,44],[8,50],[0,20],[-7,50],[-28,44],[-14,0]],
  ivy:[[-11,-7],[11,-7],[30,45],[17,53],[0,48],[-17,53],[-30,45]],
  idora:[[-10,-12],[10,-12],[17,2],[22,34],[12,43],[0,40],[-12,43],[-22,34],[-17,2]],
  marie:[[-8,-8],[8,-8],[13,0],[24,24],[0,31],[-24,24],[-13,0]],
  nurse:[[-8,-10],[8,-10],[14,7],[10,14],[-10,14],[-14,7]],
  prisoner:[[-12,-18],[12,-18],[16,-8],[17,42],[0,46],[-17,42],[-16,-8]],
 };
 const GARMENT_SOURCE_COLORS={
  gambler:['#20242d','#9e3044','#8e2537'],
  doctor:['#e7edf0','#4d9a91'],
  mercenary:['#59634f','#303b32'],
  farmer:['#765b3e','#b8ad8e'],
  traveler:['#4e879f'],helper:['#b18ac9'],magician:['#493b76'],
  collector:['#4e9d8c'],offense:['#a66b3e'],
  dopagagi:['#397b8a','#273b4b'],
  knight:['#596570','#56616b','#eef1f1','#89949d','#424d57'],
  flab:['#4b334e','#8b5a9b'],
  ivy:['#f2ece7','#d8d0c9','#918a8d'],
  idora:['#d8c7e6','#766082','#34253f','#171321','#d9cbe2','#92789e','#4c365b','#21182e','#c7b1d4','#382541'],
  marie:['#3b263e','#e8d7cb','#873344','#9a3948'],
  nurse:['#e8e1da','#a94d55','#f5eee8','#ded6d0'],
  prisoner:['#c58b55','#e8dfd0','#b58b62','#d8c7aa'],
 };
 function insidePolygon(px,py,polygon){
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
   const xi=polygon[i][0],yi=polygon[i][1],xj=polygon[j][0],yj=polygon[j][1];
   const crosses=((yi>py)!==(yj>py))&&(px<(xj-xi)*(py-yi)/(yj-yi||1e-9)+xi);
   if(crosses)inside=!inside;
  }
  return inside;
 }
 function nearGarmentColor(r,g,b,colors){
  for(const hex of colors){
   const h=hex.slice(1),cr=parseInt(h.slice(0,2),16),cg=parseInt(h.slice(2,4),16),cb=parseInt(h.slice(4,6),16);
   const dr=r-cr,dg=g-cg,db=b-cb;
   if(Math.sqrt(dr*dr+dg*dg+db*db)<=68)return true;
  }
  return false;
 }
 function recolorRegion(ctx,cx,cy,scale,color,id){
  if(!ctx||typeof ctx.getImageData!=='function'||typeof ctx.putImageData!=='function')return false;
  const polygon=GARMENT_MASKS[id],sources=GARMENT_SOURCE_COLORS[id];
  if(!polygon||!sources||!Number.isFinite(scale)||scale<=0)return false;
  try{
   const t=ctx.getTransform?ctx.getTransform():null;
   const sx=Number(t?.a)||1,sy=Number(t?.d)||1,tx=Number(t?.e)||0,ty=Number(t?.f)||0;
   const xs=polygon.map(p=>(cx+p[0]*scale)*sx+tx),ys=polygon.map(p=>(cy+p[1]*scale)*sy+ty);
   const left=Math.max(0,Math.floor(Math.min(...xs))),top=Math.max(0,Math.floor(Math.min(...ys)));
   const right=Math.min(ctx.canvas.width,Math.ceil(Math.max(...xs))),bottom=Math.min(ctx.canvas.height,Math.ceil(Math.max(...ys)));
   if(right<=left||bottom<=top)return false;
   const image=ctx.getImageData(left,top,right-left,bottom-top),p=image.data;
   const hex=String(color||BASE[id]?.c||'#557da8').replace('#','');
   const target=[parseInt(hex.slice(0,2),16)||85,parseInt(hex.slice(2,4),16)||125,parseInt(hex.slice(4,6),16)||168];
   let changed=0;
   for(let y=0;y<bottom-top;y++)for(let x=0;x<right-left;x++){
    const userX=(left+x+.5-tx)/sx,userY=(top+y+.5-ty)/sy;
    if(!insidePolygon((userX-cx)/scale,(userY-cy)/scale,polygon))continue;
    const i=(y*(right-left)+x)*4,r=p[i],g=p[i+1],b=p[i+2];
    if(p[i+3]<24||!nearGarmentColor(r,g,b,sources))continue;
    const lum=(r*.30+g*.59+b*.11)/255,factor=.48+lum*.78;
    p[i]=Math.min(255,Math.round(target[0]*factor));
    p[i+1]=Math.min(255,Math.round(target[1]*factor));
    p[i+2]=Math.min(255,Math.round(target[2]*factor));changed++;
   }
   if(!changed)return false;
   ctx.putImageData(image,left,top);return true;
  }catch(_){return false;}
 }
 function recolorItakoPreview(ctx,w,h,color='#1e529b'){
  const hex=String(color||'#1e529b').replace('#','');const target=[parseInt(hex.slice(0,2),16)||30,parseInt(hex.slice(2,4),16)||82,parseInt(hex.slice(4,6),16)||155];
  if(typeof ctx.getImageData!=='function'||typeof ctx.putImageData!=='function')return false;
  try{
   const image=ctx.getImageData(0,0,w,h),p=image.data;let changed=0;
   for(let i=0;i<p.length;i+=4){
    const r=p[i],g=p[i+1],b=p[i+2];
    if(p[i+3]>0&&r>75&&r>g*1.22&&r>b*1.18){
     const lum=(r+g+b)/3;
     const factor=.48+(lum/255)*.78;
     p[i]=Math.min(255,Math.round(target[0]*factor));
     p[i+1]=Math.min(255,Math.round(target[1]*factor));
     p[i+2]=Math.min(255,Math.round(target[2]*factor));changed++;
    }
   }
   if(!changed)return false;
   ctx.putImageData(image,0,0);return true;
  }catch(_){return false;}
 }
 function recolorItakoHakama(ctx,x,y,color='#1e529b'){
  const hex=String(color||'#1e529b').replace('#','');const target=[parseInt(hex.slice(0,2),16)||30,parseInt(hex.slice(2,4),16)||82,parseInt(hex.slice(4,6),16)||155];
  if(typeof ctx.getImageData!=='function'||typeof ctx.putImageData!=='function')return false;
  try{
   const tr=ctx.getTransform?ctx.getTransform():null,sx=Math.abs(tr?.a||1),sy=Math.abs(tr?.d||1),tx=tr?.e||0,ty=tr?.f||0;
   const left=Math.max(0,Math.floor((x-17)*sx+tx)),top=Math.max(0,Math.floor((y+8)*sy+ty));
   const right=Math.min(ctx.canvas.width,Math.ceil((x+17)*sx+tx)),bottom=Math.min(ctx.canvas.height,Math.ceil((y+51)*sy+ty));
   if(right<=left||bottom<=top)return false;
   const image=ctx.getImageData(left,top,right-left,bottom-top),p=image.data;let changed=0;
   for(let i=0;i<p.length;i+=4){
    const r=p[i],g=p[i+1],b=p[i+2];
    if(p[i+3]>0&&r>75&&r>g*1.22&&r>b*1.18){
     const lum=(r+g+b)/3;
     const factor=.48+(lum/255)*.78;
     p[i]=Math.min(255,Math.round(target[0]*factor));
     p[i+1]=Math.min(255,Math.round(target[1]*factor));
     p[i+2]=Math.min(255,Math.round(target[2]*factor));changed++;
    }
   }
   if(!changed)return false;
   ctx.putImageData(image,left,top);return true;
  }catch(_){return false;}
 }
 function drawIdoraFigure(ctx,cx,foot,scale,isBody){
  ctx.save();ctx.translate(cx,foot);ctx.scale(scale,scale);ctx.lineJoin='round';ctx.lineCap='round';
  ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(0,14,isBody?21:14,5,0,0,Math.PI*2);ctx.fill();
  if(isBody){
   const rear=ctx.createLinearGradient(-28,-18,28,44);
   rear.addColorStop(0,'#d8c7e6');rear.addColorStop(.28,'#766082');rear.addColorStop(.68,'#34253f');rear.addColorStop(1,'#171321');
   ctx.fillStyle=rear;ctx.beginPath();ctx.moveTo(-11,-12);ctx.quadraticCurveTo(-28,4,-30,39);ctx.quadraticCurveTo(-17,47,-4,37);ctx.lineTo(0,18);ctx.lineTo(5,39);ctx.quadraticCurveTo(21,49,31,37);ctx.quadraticCurveTo(26,5,11,-12);ctx.closePath();ctx.fill();
   const dress=ctx.createLinearGradient(-18,-8,18,43);
   dress.addColorStop(0,'#d9cbe2');dress.addColorStop(.22,'#92789e');dress.addColorStop(.58,'#4c365b');dress.addColorStop(1,'#21182e');
   ctx.fillStyle=dress;ctx.beginPath();ctx.moveTo(-10,-12);ctx.quadraticCurveTo(-17,2,-22,34);ctx.quadraticCurveTo(-12,43,0,40);ctx.quadraticCurveTo(12,43,22,34);ctx.quadraticCurveTo(17,2,10,-12);ctx.closePath();ctx.fill();
   path(ctx,[[-3,-7],[0,38],[7,39],[4,-8]],'#c7b1d4');
   path(ctx,[[-13,2],[-7,19],[-12,39],[-19,34]],'#382541');path(ctx,[[13,2],[7,19],[12,39],[19,34]],'#382541');
   path(ctx,[[-9,-13],[-13,-4],[0,4],[13,-4],[9,-13]],'#24192f');
   ctx.strokeStyle='#cbb7d9';ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(-10,-7);ctx.quadraticCurveTo(-24,-2,-25,20);ctx.moveTo(10,-7);ctx.quadraticCurveTo(24,-2,25,20);ctx.stroke();
   circle(ctx,-25,21,4,'#d7c8df');circle(ctx,25,21,4,'#d7c8df');
   path(ctx,[[-4,-20],[4,-20],[4,-10],[-4,-10]],'#c9b7d0');
   ctx.fillStyle='#eadfeb';ctx.beginPath();ctx.ellipse(0,-29,10,12,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#30233a';ctx.beginPath();ctx.ellipse(0,-33,11,10,0,Math.PI,Math.PI*2);ctx.fill();
   const hair=ctx.createLinearGradient(-13,-43,13,2);hair.addColorStop(0,'#fff5ff');hair.addColorStop(.42,'#c7b7d5');hair.addColorStop(1,'#756783');
   ctx.fillStyle=hair;ctx.beginPath();ctx.moveTo(-9,-39);ctx.quadraticCurveTo(-20,-31,-16,-10);ctx.lineTo(-12,8);ctx.quadraticCurveTo(-7,-2,-7,-20);ctx.lineTo(0,-29);ctx.quadraticCurveTo(8,-19,9,-7);ctx.lineTo(15,8);ctx.quadraticCurveTo(20,-18,9,-40);ctx.quadraticCurveTo(0,-48,-9,-39);ctx.fill();
   path(ctx,[[-8,-40],[0,-47],[9,-39],[1,-25]],'#eee4f2');
   ctx.strokeStyle='#f7efff';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-13,-28);ctx.quadraticCurveTo(-18,-6,-11,3);ctx.moveTo(12,-28);ctx.quadraticCurveTo(18,-5,13,5);ctx.stroke();
   ctx.strokeStyle='#c9a8e7';ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(0,-35,17,19,0,Math.PI*1.04,Math.PI*1.96);ctx.stroke();
   for(let i=0;i<9;i++){const a=Math.PI*1.08+i*(Math.PI*.84/8),sx=Math.cos(a)*17,sy=-35+Math.sin(a)*19;line(ctx,sx,sy,sx+Math.cos(a)*7,sy+Math.sin(a)*7,'#c9a8e7',2.5);}
   circle(ctx,0,-53,3.2,'#ead8ff');circle(ctx,0,-53,1.4,'#a77bd0');
   ctx.strokeStyle='rgba(171,132,210,.9)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-14,5);ctx.bezierCurveTo(-34,10,-38,27,-28,42);ctx.moveTo(14,5);ctx.bezierCurveTo(34,10,38,27,28,42);ctx.stroke();
   ctx.strokeStyle='rgba(226,210,242,.72)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-14,8);ctx.quadraticCurveTo(-29,22,-26,39);ctx.moveTo(14,8);ctx.quadraticCurveTo(29,22,26,39);ctx.stroke();
   ctx.strokeStyle='rgba(239,220,250,.82)';ctx.lineWidth=1.05;ctx.beginPath();ctx.moveTo(-15,24);ctx.quadraticCurveTo(-8,31,-5,38);ctx.moveTo(15,24);ctx.quadraticCurveTo(8,31,5,38);ctx.moveTo(-8,4);ctx.quadraticCurveTo(-4,19,-7,34);ctx.moveTo(8,4);ctx.quadraticCurveTo(4,19,7,34);ctx.stroke();
   ctx.strokeStyle='rgba(183,145,211,.95)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-17,35);ctx.quadraticCurveTo(0,43,17,35);ctx.stroke();circle(ctx,0,3,3.1,'#f0d9ff');
  }else{
   const coat=ctx.createLinearGradient(-13,-8,13,31);coat.addColorStop(0,'#d8c9e2');coat.addColorStop(.35,'#78617f');coat.addColorStop(1,'#211927');
   ctx.fillStyle=coat;ctx.beginPath();ctx.moveTo(-7,-11);ctx.lineTo(-12,2);ctx.lineTo(-14,27);ctx.quadraticCurveTo(0,34,14,27);ctx.lineTo(12,2);ctx.lineTo(7,-11);ctx.closePath();ctx.fill();
   path(ctx,[[-8,-5],[-14,13],[-9,26],[-3,19]],'#cdb9d9');path(ctx,[[8,-5],[14,13],[9,26],[3,19]],'#392840');
   ctx.fillStyle='#d9c9e0';ctx.beginPath();ctx.ellipse(0,-20,8.5,10,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#28202f';ctx.beginPath();ctx.arc(0,-24,9,Math.PI,Math.PI*2);ctx.fill();
   const hair=ctx.createLinearGradient(-10,-32,10,-4);hair.addColorStop(0,'#fff7ff');hair.addColorStop(1,'#8c7b9d');ctx.fillStyle=hair;
   ctx.beginPath();ctx.moveTo(-8,-29);ctx.quadraticCurveTo(-16,-18,-11,-5);ctx.lineTo(-5,-12);ctx.lineTo(0,-22);ctx.lineTo(6,-10);ctx.lineTo(12,-4);ctx.quadraticCurveTo(16,-24,7,-31);ctx.closePath();ctx.fill();
   ctx.fillStyle='#241a2d';ctx.fillRect(-5,-21,10,4);
   ctx.strokeStyle='#d9c4ec';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-25,12,13,0,Math.PI*1.08,Math.PI*1.92);ctx.stroke();
   circle(ctx,0,-38,2.2,'#e9dcf2');
   ctx.strokeStyle='#bda8ca';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(-7,-5);ctx.lineTo(-13,15);ctx.moveTo(7,-5);ctx.lineTo(13,15);ctx.stroke();
   ctx.strokeStyle='rgba(245,228,255,.78)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-9,2);ctx.quadraticCurveTo(-3,10,-6,25);ctx.moveTo(9,2);ctx.quadraticCurveTo(3,10,6,25);ctx.moveTo(-11,26);ctx.quadraticCurveTo(0,31,11,26);ctx.stroke();
   circle(ctx,0,1,2.1,'#e8d5f5');
  }
  ctx.restore();
 }
 function recolorIdoraRobe(ctx,cx,foot,scale,color){
  return recolorRegion(ctx,cx,foot,scale,color,'idora');
 }
 function drawPreview(canvas,id,item){
  if(!canvas)return false;const ctx=canvas.getContext('2d');if(!ctx)return false;const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
  const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#24364b');g.addColorStop(1,'#101a29');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#ffffff16';ctx.lineWidth=1;for(let y=12;y<h;y+=18){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  const isDefault=item?.is_default===true||String(item?.id||'').startsWith('default_');
  // Idora has no visible match body; wardrobe still previews her established true-form
  // concept with one follower. Do not add a badge or extra ornament to either figure.
  if(id==='idora'){
   const bodyX=w*.39,bodyFoot=h*.91,bodyScale=1.05;
   drawIdoraFigure(ctx,bodyX,bodyFoot,bodyScale,true);
   drawIdoraFigure(ctx,w*.79,h*.88,.78,false);
   ctx.fillStyle='#e8dcff';ctx.textAlign='center';ctx.font='bold 9px sans-serif';ctx.fillText('イドーラ ＋ 信者',w/2,13);
   if(!isDefault)recolorIdoraRobe(ctx,bodyX,bodyFoot,bodyScale,colorFor(id,item));
   return true;
  }
  if(window.SoulHuntBaseCharacterPreview?.draw(ctx,id,w,h)){
   if(!isDefault){
    if(id==='itako')recolorItakoPreview(ctx,w,h);
    else if(['traveler','helper','magician','collector','offense','farmer','dopagagi','knight'].includes(id))recolorItakoPreview(ctx,w,h,colorFor(id,item));
    else recolorRegion(ctx,w/2,h*.66,1.42,colorFor(id,item),id);
   }
   return true;
  }
  // If a base renderer is unavailable, never substitute a generic costume.
  ctx.fillStyle='#f1d8a5';ctx.textAlign='center';ctx.font='bold 12px sans-serif';
  ctx.fillText('既存の立ち絵を読み込めません',w/2,h/2);
  return false;
 }
 function drawMatch(ctx,x,y,scale,id,item){
  if(!ctx||!item)return;
  const isDefault=item.is_default===true||String(item.id||'').startsWith('default_');
  if(isDefault)return;
  // Preserve the exact character silhouette and recolor existing garment pixels.
  // Itako uses a narrow hakama-only mask so the white shrine-maiden top stays intact.
  if(id==='itako'){recolorItakoHakama(ctx,x,y);return;}
  if(['traveler','helper','magician','collector','offense','farmer','dopagagi','knight'].includes(id)){recolorItakoHakama(ctx,x,y,colorFor(id,item));return;}
  if(id==='idora'){recolorIdoraRobe(ctx,x,y,scale,colorFor(id,item));return;}
  recolorRegion(ctx,x,y,scale,colorFor(id,item),id);
 }
 window.SoulHuntOutfitArt={drawPreview,drawMatch,characters:Object.keys(BASE)};
})();