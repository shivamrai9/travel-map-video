/* ---------- 3D cars and planes ----------
   Each style is a small low-poly model built from boxes, cylinders, lofted bodies and slabs, in metres:
   x to the right, y forward (the nose), z up. V3 renders a model with WebGL at any heading and camera tilt,
   lit by a fixed sun, and the painter copies the picture onto the map. Add a style by adding an entry to VEHICLES. */
const V3D=(()=>{
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const nrm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
  // material: colour plus shine (0 matte, ~1 glossy, 2 = glows, for lights)
  const M=(h,s=.35)=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255,s];
  class Mesh{
    constructor(){this.t=[]}
    tri(a,b,c,m,ref){let n=nrm(crs(sub(b,a),sub(c,a)));const g=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,(a[2]+b[2]+c[2])/3];if(dt(n,sub(g,ref))<0)n=n.map(v=>-v);this.t.push([a,b,c,n,m])}
    quad(a,b,c,d,m,ref){this.tri(a,b,c,m,ref);this.tri(a,c,d,m,ref)}
    // box from z0 up by h; o.tw narrows the top, o.tf/o.tb pull the top back from the front/back (sloped glass)
    box(cx,cy,z0,w,l,h,m,o={}){
      const tw=o.tw??1,y0=cy-l/2,y1=cy+l/2,z1=z0+h,ref=[cx,cy,z0+h/2];
      const b=[[cx-w/2,y0,z0],[cx+w/2,y0,z0],[cx+w/2,y1,z0],[cx-w/2,y1,z0]];
      const t=[[cx-w/2*tw,y0+(o.tb||0),z1],[cx+w/2*tw,y0+(o.tb||0),z1],[cx+w/2*tw,y1-(o.tf||0),z1],[cx-w/2*tw,y1-(o.tf||0),z1]];
      const sd=o.side||m;
      this.quad(t[0],t[1],t[2],t[3],o.top||m,ref);this.quad(b[0],b[1],b[2],b[3],m,ref);
      this.quad(b[2],b[3],t[3],t[2],o.front||sd,ref);this.quad(b[0],b[1],t[1],t[0],o.back||sd,ref);
      this.quad(b[1],b[2],t[2],t[1],sd,ref);this.quad(b[3],b[0],t[0],t[3],sd,ref);
    }
    // cylinder along x (wheels) or y (engines); r1 at the back or left end, r2 at the other
    cyl(ax,c,r1,r2,len,m,cap,n=16){
      const P=(s,r,a)=>ax==='x'?[c[0]+s,c[1]+r*Math.cos(a),c[2]+r*Math.sin(a)]:[c[0]+r*Math.cos(a),c[1]+s,c[2]+r*Math.sin(a)];
      for(let i=0;i<n;i++){const a=i/n*2*Math.PI,b=(i+1)/n*2*Math.PI,h=len/2;
        this.quad(P(-h,r1,a),P(-h,r1,b),P(h,r2,b),P(h,r2,a),m,c);
        const e1=ax==='x'?[c[0]-h,c[1],c[2]]:[c[0],c[1]-h,c[2]],e2=ax==='x'?[c[0]+h,c[1],c[2]]:[c[0],c[1]+h,c[2]];
        this.tri(e1,P(-h,r1,a),P(-h,r1,b),cap||m,c);this.tri(e2,P(h,r2,a),P(h,r2,b),cap||m,c)}
    }
    // body lofted through elliptical rings along y: {y,z,rx,rz}; s.top paints the upper part of the next segment (windscreens)
    loft(S,m,n=18){
      const ring=s=>Array.from({length:n},(_,i)=>{const a=i/n*2*Math.PI;return[s.rx*Math.cos(a),s.y,s.z+s.rz*Math.sin(a)]});const R=S.map(ring);
      for(let k=0;k<S.length-1;k++){const ref=[0,(S[k].y+S[k+1].y)/2,(S[k].z+S[k+1].z)/2];
        for(let i=0;i<n;i++){const j=(i+1)%n,up=Math.sin((i+.5)/n*2*Math.PI)>.3;this.quad(R[k][i],R[k][j],R[k+1][j],R[k+1][i],up&&S[k].top||m,ref)}}
      for(const[k,d]of[[0,1],[S.length-1,-1]]){const s=S[k];if(s.rx<.02)continue;const c=[0,s.y,s.z],ref=[0,s.y-d,s.z];for(let i=0;i<n;i++)this.tri(c,R[k][i],R[k][(i+1)%n],m,ref)}
    }
    // flat convex plate given by its outline and a thickness vector (wings, fins)
    slab(p,off,m){
      const q=p.map(a=>[a[0]+off[0],a[1]+off[1],a[2]+off[2]]),all=p.concat(q),ref=[0,1,2].map(i=>all.reduce((s,a)=>s+a[i],0)/all.length);
      for(let i=1;i<p.length-1;i++){this.tri(p[0],p[i],p[i+1],m,ref);this.tri(q[0],q[i],q[i+1],m,ref)}
      for(let i=0;i<p.length;i++){const j=(i+1)%p.length;this.quad(p[i],p[j],q[j],q[i],m,ref)}
    }
    wing(y,cr,ct,span,sweep,z,t,m,dih=0){for(const s of[-1,1])this.slab([[0,y,z],[s*span/2,y-sweep,z+dih],[s*span/2,y-sweep-ct,z+dih],[0,y-cr,z]],[0,0,t],m)}
    fin(pts,t,m){this.slab(pts.map(([y,z])=>[-t/2,y,z]),[t,0,0],m)}
    wheels(wb,tr,r,w,y=0){for(const sx of[-1,1])for(const sy of[-1,1])this.cyl('x',[sx*tr/2,y+sy*wb/2,r],r,r,w,TYRE,HUB)}
  }
  const TYRE=M('#18191c',.05),HUB=M('#9aa1a9',.7),GLASS=M('#1a2838',1),BLACK=M('#232528',.15),HEAD=M('#fff4d6',2),TAIL=M('#e0242b',2),WHITE=M('#f3f5f7',.45),ENGINE=M('#c4cad1',.6),CHROME=M('#b8bec5',.9);
  const cabin=o=>({side:GLASS,front:GLASS,back:GLASS,...o});

  const cars={
    compact:{name:'Compact 4x4',hint:'Jimny style',build(m){const P=M('#d9b526',.45);
      m.wheels(2.25,1.42,.36,.26);
      m.box(0,0,.38,1.6,3.5,.62,P,{tf:.03});
      for(const sx of[-1,1])for(const sy of[-1,1])m.box(sx*.78,sy*1.125,.5,.12,.95,.3,BLACK);
      m.box(0,-.32,1,1.52,2.36,.72,P,cabin({top:BLACK,tw:.97,tf:.14}));
      for(const sx of[-1,1]){m.cyl('y',[sx*.56,1.76,.8],.13,.13,.05,HEAD);m.box(sx*.7,-1.77,.62,.12,.04,.22,TAIL)}
      m.box(0,1.76,.6,.66,.04,.32,BLACK);m.box(0,1.8,.33,1.62,.14,.2,BLACK);m.box(0,-1.8,.33,1.62,.14,.2,BLACK);
      m.cyl('y',[0,-1.86,.92],.34,.34,.22,TYRE,BLACK)}},
    offroad:{name:'Off-roader',hint:'Thar / Wrangler style',build(m){const P=M('#b01e1e',.45);
      m.wheels(2.45,1.56,.41,.3);
      m.box(0,0,.44,1.78,3.85,.64,P);
      for(const sx of[-1,1]){for(const sy of[-1,1])m.box(sx*.89,sy*1.225,.56,.16,1.05,.3,BLACK);m.box(sx*.9,0,.38,.12,1.3,.08,BLACK)}
      m.box(0,-.55,1.08,1.7,2.3,.78,BLACK,cabin({tf:.06}));
      for(const sx of[-1,1]){m.cyl('y',[sx*.62,1.93,.86],.14,.14,.05,HEAD);m.box(sx*.78,-1.93,.66,.12,.04,.24,TAIL)}
      m.box(0,1.93,.6,.78,.04,.38,BLACK);m.box(0,1.98,.36,1.8,.16,.22,BLACK);m.box(0,-1.98,.36,1.8,.16,.22,BLACK);
      m.cyl('y',[0,-2.04,.98],.38,.38,.24,TYRE,BLACK)}},
    suv:{name:'SUV',hint:'Fortuner style',build(m){const P=M('#eef0f2',.5);
      m.wheels(2.75,1.58,.38,.28);
      m.box(0,0,.42,1.84,4.7,.6,P,{tf:.2});
      m.box(0,0,.33,1.87,4.73,.17,BLACK);
      m.box(0,-.5,1.02,1.72,3.2,.68,P,cabin({tw:.92,tf:.5,tb:.12}));
      for(const sx of[-1,1]){m.box(sx*.7,-.62,1.7,.06,2.4,.06,CHROME);m.box(sx*.62,2.31,.86,.4,.06,.11,HEAD);m.box(sx*.7,-2.34,.86,.32,.05,.14,TAIL)}
      m.box(0,2.33,.62,.9,.05,.3,M('#3b3f45',.8))}},
    hatch:{name:'Hatchback',hint:'Swift style',build(m){const P=M('#1f5fbf',.55);
      m.wheels(2.45,1.5,.32,.24);
      m.box(0,0,.34,1.7,3.8,.58,P,{tf:.18,tb:.05});
      m.box(0,-.38,.92,1.58,2.36,.6,P,cabin({tw:.86,tf:.62,tb:.3}));
      for(const sx of[-1,1]){m.box(sx*.6,1.86,.72,.36,.06,.12,HEAD);m.box(sx*.72,-1.88,.8,.18,.05,.22,TAIL)}
      m.box(0,1.89,.52,.62,.04,.16,BLACK)}},
    sedan:{name:'Sedan',hint:'City style',build(m){const P=M('#a9afb6',.6);
      m.wheels(2.6,1.5,.32,.24);
      m.box(0,0,.34,1.74,4.5,.56,P,{tf:.14,tb:.06});
      m.box(0,-.2,.9,1.6,2.35,.56,P,cabin({tw:.86,tf:.72,tb:.55}));
      for(const sx of[-1,1]){m.box(sx*.62,2.21,.7,.4,.06,.1,HEAD);m.box(sx*.66,-2.23,.76,.36,.05,.12,TAIL)}
      m.box(0,2.24,.5,.7,.04,.16,M('#3b3f45',.8))}},
    sports:{name:'Supercar',hint:'Lamborghini style',build(m){const P=M('#ff6a13',.7);
      m.wheels(2.65,1.68,.34,.3);
      m.box(0,0,.24,1.96,4.45,.48,P,{tw:.94,tf:.7,tb:.1});
      m.box(0,-.4,.72,1.5,1.9,.4,P,cabin({tw:.76,tf:.8,tb:.55}));
      for(const sx of[-1,1]){m.box(sx*.99,-.7,.36,.04,.8,.24,BLACK);m.box(sx*.7,1.95,.56,.42,.12,.05,HEAD);m.box(sx*.55,-2.05,.74,.06,.12,.22,BLACK)}
      m.box(0,-2.05,.96,1.8,.34,.05,BLACK);m.box(0,-2.23,.56,1.6,.04,.07,TAIL)}}
  };
  const planes={
    airliner:{name:'Airliner',hint:'A320 / 737 style',build(m){const T=M('#1d4fa3',.4);
      m.loft([{y:18.8,z:-.3,rx:.05,rz:.05},{y:17.8,z:-.15,rx:1.2,rz:1.15,top:GLASS},{y:16.2,z:0,rx:1.85,rz:1.95},{y:14,z:0,rx:2,rz:2},{y:-10,z:0,rx:2,rz:2},{y:-15,z:.5,rx:1.4,rz:1.4},{y:-18.8,z:1.2,rx:.3,rz:.3}],WHITE);
      m.wing(2.5,6.5,1.6,34,6.5,-1.2,.45,WHITE,1.4);
      for(const s of[-1,1])m.cyl('y',[s*5.8,3.6,-2.3],.85,1.05,4.2,ENGINE,BLACK);
      m.wing(-13.5,3.6,1.3,12.5,3.2,.6,.3,WHITE,.5);
      m.fin([[-12,1.6],[-18.6,1.6],[-19.2,7.8],[-16.7,7.8]],.35,T)}},
    jumbo:{name:'Jumbo',hint:'747 style',size:1.15,build(m){const T=M('#c8102e',.4);
      m.loft([{y:35.3,z:-.6,rx:.1,rz:.1},{y:33.5,z:-.3,rx:2,rz:2},{y:30.5,z:0,rx:3.1,rz:3.2},{y:27,z:0,rx:3.25,rz:3.25},{y:-20,z:0,rx:3.25,rz:3.25},{y:-28,z:.8,rx:2,rz:2},{y:-35.3,z:2,rx:.4,rz:.4}],WHITE);
      m.loft([{y:33,z:1.4,rx:.1,rz:.1,top:GLASS},{y:31,z:2.2,rx:1.6,rz:1.2},{y:27,z:2.7,rx:2.2,rz:1.4},{y:12,z:2.5,rx:2.3,rz:1.3},{y:4,z:1.2,rx:2.4,rz:1.2}],WHITE);
      m.wing(6,14,4,64.4,15,-1.8,.7,WHITE,2.2);
      for(const s of[-1,1]){m.cyl('y',[s*12,2.5,-3.6],1.1,1.4,5,ENGINE,BLACK);m.cyl('y',[s*21,-1.8,-2.9],1.1,1.4,5,ENGINE,BLACK)}
      m.wing(-26.5,8,2.5,22,6,1.2,.4,WHITE,.6);
      m.fin([[-24,2.6],[-34.5,2.6],[-36,13],[-31,13]],.5,T)}},
    privatejet:{name:'Private jet',hint:'Gulfstream style',size:.85,build(m){const T=M('#1a2b4c',.45);
      m.loft([{y:14.5,z:-.2,rx:.05,rz:.05},{y:12.8,z:-.05,rx:.9,rz:.85,top:GLASS},{y:11,z:0,rx:1.3,rz:1.3},{y:-6,z:0,rx:1.3,rz:1.3},{y:-11,z:.4,rx:.8,rz:.8},{y:-14.5,z:.9,rx:.2,rz:.2}],WHITE);
      m.wing(-1,5,1.4,28.5,7,-.8,.35,WHITE,1);
      for(const s of[-1,1]){m.cyl('y',[s*2.05,-7.5,.75],.6,.75,4.2,ENGINE,BLACK);m.box(s*1.3,-7.5,.55,.8,1.6,.22,WHITE)}
      m.fin([[-9.5,1.1],[-14.3,1.1],[-15.6,5.6],[-13.2,5.6]],.3,T);
      m.wing(-12.8,2.6,1.2,10,2.2,5.6,.25,T,0)}},
    cessna:{name:'Light aircraft',hint:'Cessna style',size:.75,build(m){const T=M('#b3202a',.45);
      m.loft([{y:4.1,z:-.1,rx:.25,rz:.25},{y:3.6,z:0,rx:.55,rz:.6},{y:2.8,z:0,rx:.6,rz:.7,top:GLASS},{y:1.5,z:.15,rx:.6,rz:.85},{y:-.3,z:.15,rx:.55,rz:.8},{y:-4.1,z:.3,rx:.12,rz:.2}],WHITE);
      m.wing(1.5,1.5,1.2,11,0,1,.18,WHITE,.2);
      for(const s of[-1,1])m.box(s*5.35,.6,1.02,.3,1.3,.2,T);
      m.cyl('y',[0,4.25,-.1],.18,.05,.35,CHROME);m.box(0,4.35,-.18,2,.05,.16,BLACK);
      m.wing(-3.3,1.1,.8,3.4,.2,.25,.12,WHITE);
      m.fin([[-2.8,.6],[-4.1,.5],[-4.3,1.7],[-3.6,1.7]],.12,T)}},
    turboprop:{name:'Turboprop',hint:'ATR style',size:.9,build(m){const T=M('#1c3f94',.45);
      m.loft([{y:13.6,z:-.3,rx:.05,rz:.05},{y:12.3,z:-.1,rx:1.05,rz:1.05,top:GLASS},{y:10.8,z:0,rx:1.4,rz:1.45},{y:-6,z:0,rx:1.4,rz:1.45},{y:-10.5,z:.5,rx:.8,rz:.8},{y:-13.6,z:1.1,rx:.2,rz:.2}],WHITE);
      m.wing(1.5,2.6,1.4,27,.4,1.45,.35,WHITE,.2);
      for(const s of[-1,1]){m.cyl('y',[s*4.1,2.2,1.05],.4,.62,4.5,WHITE,BLACK);m.box(s*4.1,4.5,1,3.6,.06,.2,BLACK);m.box(s*4.1,4.5,-.75,.2,.06,3.6,BLACK)}
      m.fin([[-8,1.2],[-13.2,1.2],[-14.4,6.2],[-12,6.2]],.35,T);
      m.wing(-12.4,2.2,1.1,8,1,6.2,.25,T)}},
    fighter:{name:'Fighter jet',hint:'F-16 style',size:.85,build(m){const G=M('#8d98a3',.4);
      m.loft([{y:7.5,z:0,rx:.05,rz:.05},{y:5.5,z:.1,rx:.5,rz:.5},{y:3,z:.15,rx:.75,rz:.8},{y:-4,z:0,rx:.9,rz:.8},{y:-7,z:0,rx:.6,rz:.55}],G);
      m.loft([{y:4.6,z:.65,rx:.05,rz:.05},{y:3.6,z:.8,rx:.4,rz:.45},{y:2,z:.8,rx:.42,rz:.45},{y:.8,z:.55,rx:.1,rz:.1}],M('#3a3320',1));
      m.wing(1.2,5,1.2,9.5,4.2,-.1,.2,G);
      m.wing(-4.5,2.4,1,5.6,1.6,-.05,.15,G);
      m.fin([[-3.2,.7],[-6.6,.7],[-7.1,3.4],[-5.9,3.4]],.18,G)}}
  };

  /* WebGL renderer, shared by the preview, the video and the picker pictures */
  class Renderer{
    constructor(){
      const c=this.c=document.createElement('canvas');c.width=c.height=128;
      const g=this.g=c.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,preserveDrawingBuffer:true});if(!g)throw Error('no webgl2');
      const p=g.createProgram(),sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));g.attachShader(p,x)};
      sh(g.VERTEX_SHADER,`#version 300 es
in vec3 p;in vec3 n;in vec4 c;uniform vec3 R0,R1,R2;uniform float s,flatten;out vec3 vn;out vec4 vc;
void main(){vec3 q=p;q.z*=1.-flatten;vec3 v=vec3(dot(R0,q),dot(R1,q),dot(R2,q));vn=vec3(dot(R0,n),dot(R1,n),dot(R2,n));vc=c;gl_Position=vec4(v.x*s,v.y*s,-v.z*s*.5,1.);}`);
      sh(g.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec3 vn;in vec4 vc;uniform vec3 L;uniform float flatten;out vec4 o;
void main(){if(flatten>.5){o=vec4(0,0,0,1);return;}vec3 N=normalize(vn);float d=max(dot(N,L),0.);
vec3 col=vc.a>1.5?vc.rgb:vc.rgb*(.38+.78*d)+vc.a*pow(max(dot(reflect(-L,N),vec3(0,0,1)),0.),18.)*.75+(1.-abs(N.z))*.06;o=vec4(col,1);}`);
      g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.useProgram(p);this.p=p;
      this.u={};for(const k of['R0','R1','R2','s','flatten','L'])this.u[k]=g.getUniformLocation(p,k);
      g.enable(g.DEPTH_TEST);this.m=new Map;
    }
    mesh(mode,key){
      const id=mode+':'+key;let o=this.m.get(id);if(o)return o;
      const def=VEHICLES[mode][key],m=new Mesh;def.build(m);
      let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const t of m.t)for(const v of t.slice(0,3)){x0=Math.min(x0,v[0]);x1=Math.max(x1,v[0]);y0=Math.min(y0,v[1]);y1=Math.max(y1,v[1])}
      const k=mode==='plane'?72*(def.size||1)/Math.max(x1-x0,y1-y0):70/(y1-y0),cy=(y0+y1)/2,d=new Float32Array(m.t.length*30);let i=0,r=0; // cars ~70 units long, planes ~72 across, as the old icons
      for(const[a,b,c,n,mt]of m.t)for(const v of[a,b,c]){const q=[v[0]*k,(v[1]-cy)*k,v[2]*k];r=Math.max(r,Math.hypot(...q));d.set([...q,...n,...mt],i);i+=10}
      const g=this.g,vao=g.createVertexArray(),buf=g.createBuffer();g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,d,g.STATIC_DRAW);
      for(const[nm,sz,off]of[['p',3,0],['n',3,12],['c',4,24]]){const l=g.getAttribLocation(this.p,nm);g.enableVertexAttribArray(l);g.vertexAttribPointer(l,sz,g.FLOAT,false,40,off)}
      o={vao,n:m.t.length*3,r};this.m.set(id,o);return o;
    }
    // yaw: heading on the ground (0 = nose up the screen); pitch: 0 looks straight down; ppu: pixels per model unit
    draw(mode,key,yaw,pitch,ppu,shadow){
      const g=this.g,o=this.mesh(mode,key),need=Math.ceil(o.r*ppu*2.1)+4;if(this.c.width<need)this.c.width=this.c.height=Math.ceil(need/64)*64;
      const W=this.c.width,ca=Math.cos(yaw),sa=Math.sin(yaw),ct=Math.cos(pitch),st=Math.sin(pitch),u=this.u;
      g.viewport(0,0,W,W);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
      g.uniform3f(u.R0,ca,-sa,0);g.uniform3f(u.R1,ct*sa,ct*ca,st);g.uniform3f(u.R2,-st*sa,-st*ca,ct);
      const L=nrm([-.45,.55,.8]);g.uniform3fv(u.L,[L[0],ct*L[1]+st*L[2],-st*L[1]+ct*L[2]]);
      g.uniform1f(u.s,ppu*2/W);g.uniform1f(u.flatten,shadow?1:0);g.bindVertexArray(o.vao);g.drawArrays(g.TRIANGLES,0,o.n);
      return{c:this.c,w:W};
    }
    // a still picture for the style picker
    thumb(mode,key,size){
      const o=this.mesh(mode,key),im=this.draw(mode,key,-.75,.95,size*.46/o.r,false),c=document.createElement('canvas');c.width=c.height=size;
      c.getContext('2d').drawImage(im.c,(size-im.w)/2,(size-im.w)/2);return c.toDataURL();
    }
  }
  let R;
  return{cars,planes,get(){if(R===undefined){try{R=new Renderer}catch(e){console.warn('3D vehicles off:',e);R=null}}return R}};
})();
const VEHICLES={car:V3D.cars,plane:V3D.planes};
