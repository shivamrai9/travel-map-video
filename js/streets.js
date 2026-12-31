/* Draws one OpenStreetMap vector tile in the look of the chosen map style. Line widths are in units of S/1024: a tile covers about 1000 px of a 1080p frame (see Tiles.plan). Runs in a worker, or on the page if workers are blocked. */
globalThis.PAL={
  satellite:{land:'#4b5a3f',town:'#5b6350',green:'#3d5634',sand:'#8a8060',ice:'#dfe6e6',water:'#143c66',build:'#717867',rail:'#8f957f',minor:'#8d927c',mid:'#c9c5a6',major:'#f0dfa6',way:'#ffd27a',edge:'#36422d'},
  night:{land:'#0e1829',town:'#121f35',green:'#0f2130',sand:'#172338',ice:'#1d2c46',water:'#060d1a',build:'#1a2943',rail:'#2b3b58',minor:'#2c3f60',mid:'#54688f',major:'#c9954d',way:'#ffbf66',edge:'#0a1220'},
  atlas:{land:'#fbfaf5',town:'#f3f0e8',green:'#d2e8c4',sand:'#f3e8c8',ice:'#eef6f8',water:'#8fcbd9',build:'#e5dfd2',rail:'#b9b9b9',minor:'#ffffff',mid:'#ffffff',major:'#ffe19a',way:'#ffc46b',edge:'#cfc9bb'}
};
globalThis.paintTile=(buf,style,z,S,mk)=>{
  const t=new MVT.VectorTile(new MVT.Pbf(new Uint8Array(buf))),places=[];
  const each=(n,f)=>{const l=t.layers[n];if(l)for(let i=0;i<l.length;i++)f(l.feature(i),S/l.extent)};
  const names=()=>each('place',(q,k)=>{const p=q.properties;if(q.type!==1||!/city|town|village|suburb|quarter|neighbourhood/.test(p.class))return;const g=q.loadGeometry()[0]?.[0],n=p['name:en']||p['name:latin']||p.name;if(g&&n&&g.x>=0&&g.y>=0&&g.x*k<S&&g.y*k<S)places.push({n:String(n),x:g.x*k/S,y:g.y*k/S,c:p.class,r:+p.rank||20})});
  if(style==='names'){names();return{c:null,places}} // satellite photos only need the area names
  const c=mk(S),x=c.getContext('2d'),C=PAL[style];
  x.fillStyle=C.land;x.fillRect(0,0,S,S);x.lineJoin='round';x.lineCap='round';
  const trace=(f,k)=>{for(const r of f.loadGeometry()){r.forEach((p,i)=>i?x.lineTo(p.x*k,p.y*k):x.moveTo(p.x*k,p.y*k));if(f.type===3)x.closePath()}};
  const area=(n,col)=>{const g={};each(n,(f,k)=>{if(f.type!==3)return;const q=col(f.properties);if(q)(g[q]??=[]).push([f,k])});for(const q in g){x.fillStyle=q;x.beginPath();for(const[f,k]of g[q])trace(f,k);x.fill()}};
  area('landcover',p=>({wood:C.green,grass:C.green,farmland:null,sand:C.sand,ice:C.ice,wetland:C.green})[p.class]);
  area('landuse',p=>/residential|suburb|neighbourhood|commercial|industrial|retail/.test(p.class)?C.town:/cemetery|pitch|park|zoo/.test(p.class)?C.green:null);
  area('park',()=>C.green);area('water',()=>C.water);
  x.strokeStyle=C.water;x.lineWidth=S/1024*(z>11?2.2:1.2);x.beginPath();each('waterway',(f,k)=>{if(f.type===2)trace(f,k)});x.stroke();
  area('aeroway',p=>/aerodrome|apron/.test(p.class)?C.town:null);
  if(z>12)area('building',()=>C.build);
  const kinds={rail:[],minor:[],mid:[],major:[],way:[]};
  each('transportation',(f,k)=>{if(f.type!==2)return;const p=f.properties,c=p.class;const g=/motorway|trunk/.test(c)?'way':/primary/.test(c)?'major':/secondary|tertiary/.test(c)?'mid':/minor|service|busway/.test(c)?'minor':/rail|transit/.test(c)&&p.brunnel!=='tunnel'?'rail':null;if(g)kinds[g].push([f,k])});
  const u=S/1024,W={rail:[.8,1],minor:[.7,2.4],mid:[1.2,4.2],major:[1.6,5.4],way:[2,6.2]},f=Math.max(0,Math.min(1,(z-8)/6));
  const go=(g,w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();for(const[q,k]of kinds[g])trace(q,k);x.stroke()};
  const wd=g=>(W[g][0]+(W[g][1]-W[g][0])*f)*u;
  if(z>10)for(const g of['minor','mid','major','way'])go(g,wd(g)+1.6*u,C.edge);
  for(const g of['rail','minor','mid','major','way'])go(g,wd(g),C[g]);
  names();
  return{c,places};
};
if(typeof document==='undefined')onmessage=async e=>{
  const{id,url,style,z,S}=e.data;
  try{const r=await fetch(url);if(r.status!==204&&!r.ok)throw Error('HTTP '+r.status);const b=r.status===204?new ArrayBuffer(0):await r.arrayBuffer(),o=paintTile(b,style,z,S,s=>new OffscreenCanvas(s,s)),im=o.c?o.c.transferToImageBitmap():null;postMessage({id,im,places:o.places},im?[im]:[])}
  catch(x){postMessage({id,err:x.message||'failed'})}
};
