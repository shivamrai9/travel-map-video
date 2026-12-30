/* Online maps, no key needed: street maps drawn from OpenFreeMap vector tiles, and satellite photos from Esri World Imagery */
// Version from this script's URL (?v=…), passed on to the worker so a new release never mixes with cached old files
const RELEASE=(document.currentScript?.src.match(/\?v=[^&#]*/)||[''])[0];
const Tiles={
  m:new Map,ok:null,err:'',used:0,act:0,q:[],seq:0,jobs:new Map,workers:null,S:768,bytes:0,
  // memory for tile pictures: a 1024 px street tile is 4 MB, a photo tile 256 KB. Sized to the device so phones don't run out.
  cap:Math.min(400,Math.max(160,(navigator.deviceMemory||4)*40))*1048576,
  start(){
    if(this.workers)return;this.workers=[];
    try{for(let i=0;i<Math.min(4,Math.max(2,(navigator.hardwareConcurrency||4)>>1));i++){const w=new Worker('js/streets-worker.js'+RELEASE);w.onmessage=e=>this.jobs.get(e.data.id)?.(e.data);w.onerror=()=>{this.workers=[];for(const[,f]of this.jobs)f({retry:1})};this.workers.push(w)}
      if(typeof OffscreenCanvas==='undefined')this.workers=[]}catch{this.workers=[]}
  },
  async load(t){
    const S=t.S;
    if(t.k==='photo'){ // decoded off the drawing path, so showing it later never stalls a frame
      const r=await fetch(this.photoUrl(t.z,t.x,t.y));if(!r.ok)throw Error('no imagery');
      return{im:await createImageBitmap(await r.blob()),places:[]};
    }
    const url=this.url(t.z,t.x,t.y);this.start();
    if(this.workers.length){
      const id=++this.seq,d=await new Promise(r=>{this.jobs.set(id,r);this.workers[id%this.workers.length].postMessage({id,url,style:t.k,z:t.z,S})});this.jobs.delete(id);
      if(d.err)throw Error(d.err);if(!d.retry)return d;
    }
    const r=await fetch(url);if(r.status!==204&&!r.ok)throw Error('HTTP '+r.status);
    const o=paintTile(r.status===204?new ArrayBuffer(0):await r.arrayBuffer(),t.k,t.z,S,s=>{const c=document.createElement('canvas');c.width=c.height=s;return c});return{im:o.c,places:o.places};
  },
  pump(){
    while(this.act<16&&this.q.length){const t=this.q.pop();this.act++;
      this.load(t).then(d=>{t.im=d.im;t.places=d.places;t.ready=true;t.bytes=(d.im.width*d.im.height*4)||0;this.bytes+=t.bytes;if(this.m.get(t.id)!==t)this.drop(t);this.live(true)},e=>{t.bad=performance.now();if(t.k!=='photo')this.live(false,e.message)}).finally(()=>{this.act--;t.go();this.pump()})}
    if(this.q.length>90)for(const t of this.q.splice(0,this.q.length-90)){this.m.delete(t.id);t.bad=1;t.go()} // forget what the camera has passed
  },
  drop(t){this.bytes-=t.bytes||0;t.bytes=0;t.im?.close?.();t.im=null},
  live(ok,why=''){if(ok)this.err='';else this.err=why;if(ok&&!this.ok){this.ok=true;this.changed?.()}else if(!ok&&!this.ok){this.ok=false;this.changed?.()}},
  get(k,z,x,y,want=true){
    const S=this.S,id=k+z+'/'+x+'/'+y+'@'+S;let t=this.m.get(id);
    if(t?.bad&&want&&performance.now()-t.bad>4000){this.m.delete(id);t=null}
    if(!t){
      if(!want)return null;t={id,k,z,x,y,S,ready:false};t.p=new Promise(r=>t.go=r);this.m.set(id,t);this.q.push(t);this.pump();
      if(this.bytes>this.cap||this.m.size>600)for(const[i,o]of this.m){if(o.ready||o.bad){this.m.delete(i);this.drop(o)}if(this.bytes<=this.cap*.75&&this.m.size<=450)break} // oldest-used first
    }else if(t.ready){this.m.delete(id);this.m.set(id,t)}
    return t;
  },
  async probe(){for(const[i,o]of this.m)if(o.bad)this.m.delete(i);const t=this.get('atlas',8,183,118);await Promise.race([t.p,new Promise(r=>setTimeout(r,20000))]);if(t.ready)this.live(true);else if(!t.bad)this.live(false,'timed out');return this.ok},
  plan(cam,o){
    const eq=2*Math.PI*cam.R*Math.cos(cam.lat)*1080/cam.m,zr=Math.log2(eq/480),out=[];this.S=cam.m>=900?1024:512; // the preview is half as wide: 512 px street tiles look the same there for under half the work
    if(Math.hypot(cam.W,cam.H)/2/Math.cos(cam.tilt)/cam.R>.42||Math.abs(cam.lat)>1.4)return out;
    if(o.style==='satellite'){ // real photos at every zoom: 256 px tiles shown 180 to 360 px wide in the video.
      // The preview is about half as wide, so it uses the level that matches its own pixels: each level is 4x the tiles.
      const a=smooth(3.2,4.3,zr),zz=zr+(cam.m>=900?1.4:Math.log2(cam.m/1080)+1.2),b=clamp(Math.floor(zz),3,18),n=b<18?smooth(b+.55,b+.9,zz):0;
      if(a>0){if(n<1)out.push({k:'photo',z:b,a});if(n>0)out.push({k:'photo',z:b+1,a:a*n})}
      return out;
    }
    // Street tiles are shown 730 to 1460 px wide (at 1080p) and drawn at 1024 px, one zoom level at a time:
    // about a third of the downloads of smaller tiles, and sharper
    const lo=5.6,a=smooth(lo,lo+1,zr),zf=zr-1;
    if(a>0){const b=clamp(Math.floor(zf+.4),6,14),n=b<14?smooth(b+.35,b+.6,zf):0;if(n<1)out.push({k:o.style,z:b,a});if(n>0)out.push({k:o.style,z:b+1,a:a*n})}
    return out;
  },
  list(cam,z){
    const n=2**z,cx=(Math.atan2(cam.c[1],cam.c[0])/(2*Math.PI)+.5)*n,cy=(.5-Math.log(Math.tan(Math.PI/4+cam.lat/2))/(2*Math.PI))*n,sz=2*Math.PI*cam.R*Math.cos(cam.lat)/n;
    const r=Math.min(8,Math.ceil(Math.hypot(cam.W,cam.H/Math.cos(cam.tilt))/2/sz)+1),o=[];
    for(let y=Math.floor(cy)-r;y<=cy+r;y++)for(let x=Math.floor(cx)-r;x<=cx+r;x++)if(y>=0&&y<n){
      const A=cam.P(tileVec(x,y,n)),B=cam.P(tileVec(x+1,y,n)),C=cam.P(tileVec(x,y+1,n)),D=cam.P(tileVec(x+1,y+1,n));
      if(Math.max(A.x,B.x,C.x,D.x)<0||Math.min(A.x,B.x,C.x,D.x)>cam.W||Math.max(A.y,B.y,C.y,D.y)<0||Math.min(A.y,B.y,C.y,D.y)>cam.H)continue;
      o.push({x:(x%n+n)%n,y,A,B,C,d:Math.hypot(x+.5-cx,y+.5-cy),px:Math.max(Math.hypot(B.x-A.x,B.y-A.y),Math.hypot(C.x-A.x,C.y-A.y))});
    }
    return o.sort((a,b)=>b.d-a.d); // nearest last: the queue serves the newest request first
  },
  // A tile that looks small on screen (towards the horizon, or in the small preview) is drawn from a parent
  // 2 or 4 levels up, which covers 16 or 256 of them: far fewer downloads for the same picture
  lod(t,z,k){const s=k==='photo'?230:this.S*.9,lo=k==='photo'?3:6;return t.px<s/16&&z-4>=lo?4:t.px<s/4&&z-2>=lo?2:0},
  need(cam,o,f){for(const L of this.plan(cam,o))if(L.a>0)for(const t of this.list(cam,L.z)){const u=this.lod(t,L.z,L.k);f(L.k,L.z-u,t.x>>u,t.y>>u)}},
  want(cam,o){this.need(cam,o,(k,z,x,y)=>this.get(k,z,x,y))},
  async ready(cam,o){const w=[];this.need(cam,o,(k,z,x,y)=>{const q=this.get(k,z,x,y);if(!q.ready&&!q.bad)w.push(q.p)});if(w.length)await Promise.race([Promise.all(w),new Promise(r=>setTimeout(r,12000))])},
  url:(z,x,y)=>`https://tiles.openfreemap.org/planet/latest/${z}/${x}/${y}.pbf`,
  photoUrl:(z,x,y)=>`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,
  /* Look ahead: download the tiles the camera will need over the next seconds into the browser's cache, nearest
     in time first, so drawing them later is quick. Only the raw tiles are kept, by the browser, not pictures. */
  wq:[],wset:new Set,wact:0,wplan:null,
  ahead(S,cam,o,T,secs=12){
    if(!this.ok||!o.streets)return;
    const key=S.total+'|'+o.style+'|'+cam(0).W+'x'+cam(0).H;if(this.wplan?.key!==key||this.wplan.S!==S)this.wplan={key,S,at:[]};
    const P=this.wplan.at,step=.2,i0=Math.floor(T/step),i1=Math.min(Math.ceil((T+secs)/step),Math.floor(S.total/step));
    for(const u of this.wq)this.wset.delete(u);this.wq=[]; // re-order from the current time
    for(let i=i0;i<=i1;i++){
      // each tile, plus its coarse stand-in 3 levels up (so a late tile shows blurred, never blank)
      if(!P[i]){const ids=[],u=(k,z,x,y)=>k==='photo'?this.photoUrl(z,x,y):this.url(z,x,y);this.need(cam(i*step),o,(k,z,x,y)=>{if(!this.m.get(k+z+'/'+x+'/'+y+'@'+this.S)?.ready)ids.push(u(k,z,x,y));if(z-3>=3)ids.push(u(k,z-3,x>>3,y>>3))});P[i]=ids}
      for(const u of P[i])if(!this.wset.has(u)){this.wset.add(u);this.wq.push(u)}
    }
    if(this.wset.size>6000)this.wset.clear();this.wpump();
  },
  wpump(){
    while(this.wact<12&&this.wq.length){const u=this.wq.shift();this.wact++;fetch(u).then(r=>r.arrayBuffer()).catch(()=>this.wset.delete(u)).finally(()=>{this.wact--;this.wpump()})}
  },
  draw(x,cam,o){
    this.used=0;this.places=[];this.full=true;if(!this.ok)return;
    for(const L of this.plan(cam,o)){
      if(L.a<=0)continue;let hit=0;const N=2**L.z;
      // A tile is curved on the globe but drawn as a flat parallelogram, so neighbours leave wedge-shaped gaps.
      // Big tiles (zoomed out) are cut into pieces, each placed on its own corners, until the error is under a pixel.
      const put=(im,sx,sy,s,t)=>{
        const D=cam.P(tileVec(t.x+1,t.y+1,N)),err=Math.hypot(D.x-(t.B.x+t.C.x-t.A.x),D.y-(t.B.y+t.C.y-t.A.y)),n=err<.6?1:Math.min(8,Math.ceil(Math.sqrt(err/.6)));
        const P=n>1?[]:null;if(P)for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)P.push(i===0&&j===0?t.A:i===n&&j===0?t.B:i===0&&j===n?t.C:i===n&&j===n?D:cam.P(tileVec(t.x+i/n,t.y+j/n,N)));
        for(let j=0;j<n;j++)for(let i=0;i<n;i++){
          const A=P?P[j*(n+1)+i]:t.A,B=P?P[j*(n+1)+i+1]:t.B,C=P?P[(j+1)*(n+1)+i]:t.C,S=256,px=Math.max(1,Math.hypot(B.x-A.x,B.y-A.y),Math.hypot(C.x-A.x,C.y-A.y)),o=S*1.2/px; // about 1 px of overlap
          x.setTransform((B.x-A.x)/S,(B.y-A.y)/S,(C.x-A.x)/S,(C.y-A.y)/S,A.x,A.y);x.drawImage(im,sx+i*s/n,sy+j*s/n,s/n,s/n,0,0,S+o,S+o);
        }
      };
      x.globalAlpha=L.a;
      for(const t of this.list(cam,L.z)){
        const v=this.lod(t,L.z,L.k),q=this.get(L.k,L.z-v,t.x>>v,t.y>>v);
        if(q.ready&&v){hit=1;const s=q.im.width/2**v;put(q.im,(t.x-(t.x>>v<<v))*s,(t.y-(t.y>>v<<v))*s,s,t)}
        else if(q.ready){hit=1;put(q.im,0,0,q.im.width,t);if(L.a>.5)for(const p of q.places)this.places.push(p.v?p:Object.assign(p,{v:tileVec(t.x+p.x,t.y+p.y,2**L.z)}))}
        else{this.full=false;let got=false;for(let u=v+1;u<7&&L.z-u>2;u++){const p=this.get(L.k,L.z-u,t.x>>u,t.y>>u,false);if(p?.ready){const s=p.im.width/2**u;hit=1;got=true;put(p.im,(t.x-(t.x>>u<<u))*s,(t.y-(t.y>>u<<u))*s,s,t);break}}
          // nothing to stand in yet: ask for the tile 3 levels up (one covers 64), so the gap fills in coarse at once
          const u=Math.min(v+3,L.z-3);if(!got&&u>v)this.get(L.k,L.z-u,t.x>>u,t.y>>u)}
      }
      if(hit)this.used=Math.max(this.used,L.k==='photo'?2:1);
    }
    x.globalAlpha=1;x.setTransform(1,0,0,1,0,0);
  }
};
const tileVec=(a,b,n)=>vec(Math.atan(Math.sinh(Math.PI*(1-2*b/n)))/RAD,a/n*360-180);
