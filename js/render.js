/* ---------- Drawing one frame ---------- */
// Route colour "multi": each journey gets the next colour, so neighbouring journeys always differ
const MULTI=['#ff4b2e','#ffc21a','#17b978','#1e90ff','#f0308f','#ff8a1f','#22c7d6','#a066ff'];
const tint=(o,i)=>o.color==='multi'?MULTI[Math.max(0,i)%MULTI.length]:o.color;
const STYLES={
  satellite:{img:'day',ocean:'#0a2747',land:'#55663f',border:'rgba(255,255,255,.42)',fg:'#fff',sh:'4,10,20',sky:['#04070f','#0a1424'],glow:'120,180,255',grid:'rgba(255,255,255,.05)',tiles:'voyager',dim:0},
  night:{img:'night',ocean:'#07101f',land:'#16243a',border:'rgba(150,190,240,.4)',fg:'#fff',sh:'2,5,12',sky:['#020308','#070d1b'],glow:'90,140,255',grid:'rgba(255,255,255,.04)',tiles:'dark_all',dim:0},
  atlas:{img:null,ocean:'#8fcbd9',land:'#fbfaf5',border:'rgba(40,70,85,.35)',fg:'#0e2630',sh:'255,255,255',sky:['#e6f3f5','#cfe7ec'],glow:'255,255,255',grid:'rgba(255,255,255,.35)',tiles:'voyager',dim:0}
};
const GEO={}; // filled by loadGeo
function loadGeo(w110,w50){
  const mk=w=>{
    const lands=[],o=w.objects.countries;
    for(const f of topojson.feature(w,o).features){
      const ps=!f.geometry?[]:f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
      for(const p of ps)for(const r of p)lands.push(pack(r));
    }
    return{rings:lands,lines:topojson.mesh(w,o,(a,b)=>a!==b).coordinates.map(pack),coast:topojson.mesh(w,o,(a,b)=>a===b).coordinates.map(pack)};
  };
  const pack=r=>{const a=new Float64Array(r.length*3);let s=[0,0,0];r.forEach((p,i)=>{const v=vec(p[1],p[0]);a.set(v,i*3);for(let k=0;k<3;k++)s[k]+=v[k]});const c=norm(s);let m=0;for(let i=0;i<a.length;i+=3)m=Math.max(m,ang(c,[a[i],a[i+1],a[i+2]]));
    const seam=new Uint8Array(r.length);r.forEach((p,i)=>{if(Math.abs(p[0])>179.99||p[1]<-89.9)seam[i]=1});return{a,c,m,seam}};
  GEO.lo=mk(w110);GEO.hi=mk(w50);
}
const stars=[];{let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<900;i++){const z=r()*2-1,a=r()*6.283,q=Math.sqrt(1-z*z);stars.push([q*Math.cos(a),q*Math.sin(a),z,Math.pow(r(),4)*1.7+.5,r()*.7+.25])}}

/* The photographed Earth: a sphere traced per pixel, lit with real relief */
class Globe{
  constructor(){
    const c=this.c=document.createElement('canvas'),g=this.g=c.getContext('webgl2',{premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:false});
    if(!g)return;
    const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));g.attachShader(p,x)},p=this.p=g.createProgram();
    sh(g.VERTEX_SHADER,`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`);
    sh(g.FRAGMENT_SHADER,`#version 300 es
precision highp float;uniform vec3 X,Y,Z;uniform vec2 o;uniform float R,near,night;uniform sampler2D tex,topo;out vec4 col;
const float PI=3.14159265;
vec2 uvOf(vec3 p){return vec2(atan(p.y,p.x)/(2.*PI)+.5,.5-asin(clamp(p.z,-1.,1.))/PI);}
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
 vec2 q=(gl_FragCoord.xy-o)/R;float r2=dot(q,q),edge=1.-smoothstep(1.-2./R,1.,sqrt(r2));if(edge<=0.){col=vec4(0);return;}
 float z=sqrt(max(0.,1.-r2));vec3 P=normalize(q.x*X+q.y*Y+z*Z);
 vec2 uv=uvOf(P);vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
 vec3 c=textureGrad(tex,uv,dx,dy).rgb;
 float e=1./2048.,k=max(.25,cos(asin(P.z)));
 float hx=textureGrad(topo,uv+vec2(e,0),dx,dy).r-textureGrad(topo,uv-vec2(e,0),dx,dy).r;
 float hy=textureGrad(topo,uv-vec2(0,e*2.),dx,dy).r-textureGrad(topo,uv+vec2(0,e*2.),dx,dy).r;
 vec3 E=normalize(vec3(-P.y,P.x,1e-5)),N=cross(P,E);
 vec3 n=normalize(P-(E*hx/k+N*hy)*1.5);
 vec3 L=normalize(-.55*X+.6*Y+.72*Z);
 float dif=max(0.,dot(n,L)),sph=max(0.,dot(P,L));
 float sea=smoothstep(.0,.07,c.b-c.r-.03);
 if(night>.5){float lum=dot(c,vec3(.33));float lit=smoothstep(.02,.4,c.r-c.b*.55);vec3 base=mix(vec3(.014,.034,.085),vec3(.17,.25,.40),smoothstep(.04,.5,lum));c=base*(.6+1.1*dif)+lit*vec3(1.9,1.35,.72)+max(c.r-.55,0.)*vec3(.8,.7,.5);}
 else{float d=(ns(P*420.)-.5)*.6+(ns(P*1300.)-.5)*.5+(ns(P*3700.)-.5)*.35*step(1.,near);c*=1.+d*near*.55*(1.-sea);c+=(1.-sea)*near*d*vec3(-.02,.035,-.02);
  c=pow(c,vec3(.86))*1.12;c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.12);
  c*=.34+.86*dif;c+=sea*vec3(.55,.7,.85)*pow(max(0.,dot(reflect(-L,P),Z)),26.)*.38;}
 float rim=pow(1.-z,2.6);c=mix(c,night>.5?vec3(.16,.3,.62):vec3(.42,.66,1.),rim*.72);
 col=vec4(c*edge,edge);
}`);
    g.linkProgram(p);g.useProgram(p);
    const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const a=g.getAttribLocation(p,'a');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
    this.u=n=>g.getUniformLocation(p,n);this.loc={};for(const n of['X','Y','Z','o','R','near','night','tex','topo'])this.loc[n]=this.u(n);
    this.t={};for(const k of['day','night','topo'])if(IMG[k])this.t[k]=this.up(IMG[k]);
    this.ok=!!this.t.day;
  }
  up(im){const g=this.g,t=g.createTexture(),mx=g.getParameter(g.MAX_TEXTURE_SIZE);let s=im;if(im.width>mx){s=document.createElement('canvas');s.width=mx;s.height=mx/2;s.getContext('2d').drawImage(im,0,0,mx,mx/2)}
    g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,s);g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.REPEAT);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
    const x=g.getExtension('EXT_texture_filter_anisotropic');if(x)g.texParameteri(g.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,8);return t}
  draw(cam,which){
    const g=this.g,l=this.loc,{W,H}=cam;if(this.c.width!==W||this.c.height!==H){this.c.width=W;this.c.height=H}
    g.viewport(0,0,W,H);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
    g.uniform3fv(l.X,cam.right);g.uniform3fv(l.Y,cam.up);g.uniform3fv(l.Z,cam.view);
    g.uniform2f(l.o,cam.cx,H-(cam.cy+cam.R*Math.sin(cam.tilt)));g.uniform1f(l.R,cam.R);g.uniform1f(l.near,smooth(0,1.6,cam.z));g.uniform1f(l.night,which==='night'?1:0);
    g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.t[which]||this.t.day);g.uniform1i(l.tex,0);
    g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.t.topo);g.uniform1i(l.topo,1);
    g.drawArrays(g.TRIANGLES,0,3);return this.c;
  }
  free(){this.g?.getExtension('WEBGL_lose_context')?.loseContext()}
}

const rounds=new WeakMap,round=im=>{let c=rounds.get(im);if(!c){c=document.createElement('canvas');c.width=c.height=256;const s=Math.min(im.width,im.height),g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,256,256);rounds.set(im,c)}return c}; // the middle of a photo, small enough to draw quickly
const seenPlace=new Map; // one object per suburb, so its label can fade in and out
function placeOf(p){const k=p.n+Math.round(p.v[0]*3e3)+','+Math.round(p.v[1]*3e3);let c=seenPlace.get(k);if(!c)seenPlace.set(k,c={name:p.n,v:p.v,pop:({city:5e4,town:2e4,suburb:9e3,village:6e3,quarter:4e3}[p.c]||2e3)/p.r});return c}
class Painter{
  constructor(canvas,W,H){this.c=canvas;canvas.width=W;canvas.height=H;this.W=W;this.H=H;this.x=canvas.getContext('2d',{alpha:false});try{this.g=new Globe}catch(e){console.warn(e)}this.lab=new Map;this.last=0}
  free(){this.g?.free?.()}
  frame(S,cam,T,o){
    const{x,W,H}=this,st=STYLES[o.style],m=cam.m,u=m/1080,R=cam.R,c=cam.c,X=cam.right,Y=cam.up,Z=cam.view;
    const jump=Math.abs(T-this.last)>.5,dt=clamp(T-this.last,0,.1);this.last=T;
    const sy=cam.cy+R*Math.sin(cam.tilt),sx=cam.cx;
    x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.lineJoin=x.lineCap='round';
    // sky, stars, atmosphere
    const far=Math.hypot(W,H)*.75,limb=R*Math.cos(cam.tilt)<far*1.3||R<far*2;
    if(limb){
      const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,st.sky[0]);g.addColorStop(1,st.sky[1]);x.fillStyle=g;x.fillRect(0,0,W,H);
      if(o.style!=='atlas'){x.fillStyle='#fff';const F=Math.max(W,H)*.9;for(const s of stars){const d=dot(s,Z);if(d>-.1)continue;const px=W/2+dot(s,X)/-d*F*.7,py=H/2-dot(s,Y)/-d*F*.7;if(px<0||py<0||px>W||py>H)continue;x.globalAlpha=s[4];x.fillRect(px,py,s[3]*u*1.7,s[3]*u*1.7)}x.globalAlpha=1}
      const a=x.createRadialGradient(sx,sy,R*.985,sx,sy,R*1.13);a.addColorStop(0,`rgba(${st.glow},.62)`);a.addColorStop(.22,`rgba(${st.glow},.24)`);a.addColorStop(1,`rgba(${st.glow},0)`);x.fillStyle=a;x.beginPath();x.arc(sx,sy,R*1.13,0,7);x.fill();
    }
    // Earth
    const useImg=st.img&&this.g?.ok,imgA=useImg?1-smooth(4.2,5.2,cam.z):0,flat=useImg?smooth(.6,1.8,cam.z):1;
    if(!limb){x.fillStyle=st.ocean;x.fillRect(0,0,W,H)}else if(imgA<1){x.fillStyle=st.ocean;x.beginPath();x.arc(sx,sy,R,0,7);x.fill()}
    if(imgA>0){x.globalAlpha=imgA<1?imgA:1;x.drawImage(this.g.draw(cam,st.img),0,0);x.globalAlpha=1}
    const tilesOn=o.streets&&Tiles.ok,plan=tilesOn?Tiles.plan(cam,o):[],cover=plan.reduce((a,p)=>Math.max(a,p.k==='photo'?0:p.a),0),photo=plan.some(p=>p.k==='photo'&&p.a>.9);
    const geo=R>m*1.1?GEO.hi:GEO.lo,vr=Math.min(Math.PI/2,Math.asin(Math.min(1,Math.hypot(W,H)*.62/Math.cos(cam.tilt)/R)))+.02;
    if(flat>0&&!(cover>=1&&Tiles.full)&&!(photo&&Tiles.full)){
      x.globalAlpha=useImg?Math.max(flat*(o.style==='night'?.5:.28),1-imgA):1;x.fillStyle=st.land;x.beginPath();for(const r of geo.rings)this.ring(r,cam,sx,sy,vr,true);x.fill('evenodd');
      x.globalAlpha=flat*.6;x.strokeStyle=o.style==='atlas'?'#5da3b5':o.style==='night'?'#3d5f92':'#b9cf98';x.lineWidth=1.6*u;x.beginPath();for(const r of geo.coast)this.ring(r,cam,sx,sy,vr);x.stroke();x.globalAlpha=1;
    }
    if(tilesOn)Tiles.draw(x,cam,o);else{Tiles.used=0;Tiles.places=[];Tiles.named=false}
    if(o.borders&&cover<.6){x.strokeStyle=st.border;x.lineWidth=(1.1+smooth(0,2,cam.z)*.9)*u;x.globalAlpha=1-cover;x.beginPath();for(const r of geo.lines)this.ring(r,cam,sx,sy,vr);x.stroke();x.globalAlpha=1}
    if(limb&&o.style==='atlas'){const g=x.createRadialGradient(sx-R*.3,sy-R*.35,R*.2,sx,sy,R);g.addColorStop(0,'rgba(255,255,255,.12)');g.addColorStop(.7,'rgba(20,70,90,0)');g.addColorStop(1,'rgba(20,70,90,.28)');x.fillStyle=g;x.beginPath();x.arc(sx,sy,R,0,7);x.fill()}
    const s=stateAt(S,T),intro=T<S.intro,out=smooth(S.bodyEnd+.6,S.bodyEnd+2.2,T);
    if(o.labels)this.cities(cam,st,u,dt,jump,(1-out)*smooth(.3,1,T/S.intro),S,s);
    // route
    const near=smooth(0,2.5,cam.z);
    for(let i=0;i<s.done;i++)this.leg(S.legs[i],1,cam,o,u,false,out,null,tint(o,i));
    if(s.leg!=null)this.leg(S.legs[s.leg],s.p,cam,o,u,true,0,s,tint(o,s.leg));
    // stops
    const seen=intro?0:s.leg!=null?s.leg:s.stop;
    const boxes=[];
    S.stops.forEach((q,i)=>{
      if(!q.real||i>seen||(intro&&T<S.intro*.6))return;const p=cam.P(q.v);if(!p.vis)return;
      const age=T-(i?q.a:S.intro*.6),pop=age<.5?1+.8*Math.sin(Math.PI*Math.min(1,age/.5)):1,r=(6+2*near)*u*pop*(1-out*.25),c=tint(o,i-1); // the colour of the journey that arrived here
      if(age<1.5){const f=age/1.5;x.globalAlpha=(1-f)*.8;x.strokeStyle=c;x.lineWidth=4*u;x.beginPath();x.ellipse(p.x,p.y,(8+70*f)*u,(8+70*f)*u*Math.cos(cam.tilt),0,0,7);x.stroke();x.globalAlpha=1}
      x.fillStyle='#fff';x.beginPath();x.arc(p.x,p.y,r+3*u,0,7);x.fill();x.fillStyle=c;x.beginPath();x.arc(p.x,p.y,r,0,7);x.fill();
    });
    const pins=this.photos(S,s,cam,T,o,u,seen);for(const k of pins.values())if(k.on>.5)boxes.push([k.x-k.r,k.y-k.r,k.r*2,k.r*2]);
    // stop names: newest first, skipped when they would collide
    x.textBaseline='middle';x.textAlign='left';const named=new Set;
    for(let i=Math.min(seen,S.stops.length-1);i>=0;i--){
      const q=S.stops[i];if(!q.real||!q.place||named.has(q.place)||(intro&&T<S.intro*.7))continue;const p=cam.P(q.v);if(!p.vis||p.x<0||p.x>W||p.y<0||p.y>H)continue;
      const cur=i===seen&&!out,fs=(cur?34:25)*u;x.font=`600 ${fs}px Archivo,system-ui,sans-serif`;const w=x.measureText(q.place).width,pin=pins.get(i),gap=d=>pin?.on>.5?Math.max(16*u,(pin.x-p.x)*d+pin.r+18*u):16*u,b=[p.x+gap(1),p.y-fs*.62,w,fs*1.24];
      if(b[0]+w>W-20*u)b[0]=p.x-gap(-1)-w;if(b[0]<10*u||boxes.some(k=>b[0]<k[0]+k[2]+8*u&&k[0]<b[0]+b[2]+8*u&&b[1]<k[1]+k[3]&&k[1]<b[1]+b[3]))continue;
      boxes.push(b);named.add(q.place);x.globalAlpha=smooth(0,.35,T-(i?q.a:S.intro*.7));this.text(q.place,b[0],p.y,st,u);x.globalAlpha=1;
    }
    if(s.leg!=null&&!(o.face&&o.faceOnly))this.vehicle(S.legs[s.leg],s,cam,o,u,tint(o,s.leg));
    if(o.face)this.head(S,s,cam,T,o,u);
    this.hud(S,s,cam,T,o,st,u,out);
    this.moment(S,s,cam,T,u);
  }
  text(t,a,b,st,u){const x=this.x;x.strokeStyle=`rgba(${st.sh},.72)`;x.lineWidth=5*u;x.strokeText(t,a,b);x.fillStyle=st.fg;x.fillText(t,a,b)}
  ring(r,cam,sx,sy,vr,fill){
    const{x}=this,{c,right:X,up:Y,view:Z,R,cx,cy}=cam,d=ang(c,r.c);if(d>vr+r.m)return;
    const a=r.a,n=a.length;let pen=false,lx=1e9,ly=1e9,any=false;
    if(fill&&dot(r.c,Z)<-Math.sin(Math.min(1.57,r.m)))return;
    for(let i=0,j=0;i<n;i+=3,j++){
      const p=a[i],q=a[i+1],s=a[i+2],z=p*Z[0]+q*Z[1]+s*Z[2],e=p-c[0],f=q-c[1],g=s-c[2];
      let px=cx+R*(e*X[0]+f*X[1]+g*X[2]),py=cy-R*(e*Y[0]+f*Y[1]+g*Y[2]);
      if(z<0){if(!fill){pen=false;continue}const h=Math.hypot(px-sx,py-sy)||1;px=sx+(px-sx)*R/h;py=sy+(py-sy)*R/h}
      if(!fill&&r.seam[j]&&j&&r.seam[j-1]){pen=false}
      if(!pen){x.moveTo(px,py);pen=true;lx=px;ly=py}
      else if(Math.abs(px-lx)+Math.abs(py-ly)>1.1||i===n-3){x.lineTo(px,py);lx=px;ly=py}
    }
    if(fill)x.closePath();
  }
  cities(cam,st,u,dt,jump,alpha,S,s){
    const{x,W,H,lab}=this,min=cam.z<-.2?4e6:cam.z<.6?15e5:cam.z<1.4?5e5:cam.z<2.2?15e4:cam.z<3?4e4:0;
    const vr=Math.min(1.2,Math.hypot(W,H)/2/Math.cos(cam.tilt)/cam.R),cand=[],on=new Set,boxes=[],mine=new Set(S.stops.map(q=>q.place));
    if(vr<.22){const la=cam.lat/RAD,lo=Math.atan2(cam.c[1],cam.c[0])/RAD,d=vr/RAD,w=Math.min(180,d/Math.max(.1,Math.cos(cam.lat)));
      for(let i=Math.floor(la-d);i<=la+d;i++)for(let j=Math.floor(lo-w);j<=lo+w;j++)for(const c of cityGrid.get(i+','+((j+540)%360-180))||[])if(c.pop>=min)cand.push(c)
    }else for(const c of BIG){if(c.pop<min)break;cand.push(c)}
    S.stops.forEach((q,i)=>{if(q.real&&i<=(s.leg??s.stop)){const p=cam.P(q.v);if(p.vis&&p.x>-200*u&&p.x<W+200*u)boxes.push([p.x-14*u,p.y-20*u,190*u,40*u])}});
    if(cam.z>5.2)for(const p of Tiles.places||[]){const c=placeOf(p);if(!cand.some(q=>q.name===c.name))cand.push(c)}
    cand.sort((a,b)=>b.pop-a.pop);x.font=`500 ${21*u}px Archivo,system-ui,sans-serif`;let n=0;
    for(const c of cand){
      if(n>=16)break;if(mine.has(c.name)||S.stops.some(q=>q.real&&ang(q.v,c.v)*cam.R<46*u))continue;if(dot(c.v,cam.view)<.25)continue;const p=cam.P(c.v);if(p.x<0||p.x>W||p.y<0||p.y>H*.86)continue;
      const w=(c.w??=x.measureText(c.name).width/u)*u,b=[p.x,p.y-20*u,w+22*u,40*u];
      if(boxes.some(k=>b[0]<k[0]+k[2]+14*u&&k[0]<b[0]+b[2]+14*u&&b[1]<k[1]+k[3]+14*u&&k[1]<b[1]+b[3]+14*u))continue;
      boxes.push(b);on.add(c);n++;if(!lab.has(c))lab.set(c,jump?1:0);
    }
    x.textAlign='left';x.textBaseline='middle';
    for(const[c,a]of lab){const k=clamp(a+(on.has(c)?dt:-dt)*3,0,1);if((k<=0||jump)&&!on.has(c)){lab.delete(c);continue}lab.set(c,k);const p=cam.P(c.v);if(!p.vis)continue;x.globalAlpha=k*alpha*.78;x.fillStyle=st.fg;x.beginPath();x.arc(p.x,p.y,3*u,0,7);x.fill();this.text(c.name,p.x+9*u,p.y,st,u*.7)}
    x.globalAlpha=1;
  }
  leg(l,p,cam,o,u,live,out,s,c){
    const{x}=this,n=l.vs.length,end=live?s.i:n-1;let pts=[];
    const at=(v,k)=>cam.P(v,l.lift?l.lift*Math.sin(Math.PI*k):0);
    let lx=1e9,ly=1e9;for(let i=0;i<=end;i++){const q=at(l.vs[i],l.s[i]/l.len);if(i&&i<end&&q.vis&&Math.abs(q.x-lx)+Math.abs(q.y-ly)<2)continue;lx=q.x;ly=q.y;pts.push(q)}
    if(live){const q=cam.P(s.v,s.h);pts.push(q)}
    if(!pts.some(q=>q.vis&&q.x>-200&&q.y>-200&&q.x<this.W+200&&q.y<this.H+200)&&pts.length<40&&!live)return;
    const path=a=>{x.beginPath();let pen=false;for(const q of a){if(!q.vis){pen=false;continue}pen?x.lineTo(q.x,q.y):x.moveTo(q.x,q.y);pen=true}};
    if(l.lift){ // shadow on the ground
      const g=[];for(let i=0;i<=end;i++)g.push(cam.P(l.vs[i]));if(live)g.push(cam.P(s.v));path(g);x.strokeStyle=`rgba(0,0,0,${live?.3:.16})`;x.lineWidth=5*u;x.stroke();
    }
    path(pts);
    x.strokeStyle=c;x.globalAlpha=live?.22:.13+.1*out;x.lineWidth=(live?22:15)*u;x.stroke();x.globalAlpha=live?.4:.22;x.lineWidth=(live?12:9)*u;x.stroke();
    x.globalAlpha=live?1:.86;x.lineWidth=(live?6:4.5)*u;x.stroke();x.globalAlpha=1;
    if(live&&pts.length>1){ // hot white tail behind the traveller
      let d=0,k=pts.length-1;const tail=190*u;
      while(k>0&&d<tail){const a=pts[k],b=pts[k-1],L=Math.hypot(a.x-b.x,a.y-b.y);if(a.vis&&b.vis){const m=Math.max(1,Math.ceil(L/(14*u)));for(let j=0;j<m;j++){const e=d+L*j/m;if(e>tail)break;x.globalAlpha=(1-e/tail)**1.5*.95;x.strokeStyle='#fff';x.lineWidth=(1.5+4*(1-e/tail))*u;x.beginPath();x.moveTo(lerp(a.x,b.x,j/m),lerp(a.y,b.y,j/m));x.lineTo(lerp(a.x,b.x,(j+1)/m),lerp(a.y,b.y,(j+1)/m));x.stroke()}}d+=L;k--}
      x.globalAlpha=1;
    }
  }
  vehicle(l,s,cam,o,u,c){
    const{x}=this,e=.012,q=along(l,Math.min(1,s.p+e)),b=along(l,Math.max(0,s.p-e)),h=k=>l.lift*Math.sin(Math.PI*clamp(k,0,1)),A=cam.P(q.v,h(s.p+e)),B=cam.P(b.v,h(s.p-e)),p=cam.P(s.v,s.h);if(!p.vis)return;
    let t=Math.atan2(A.y-B.y,A.x-B.x)+Math.PI/2,k=u*(l.mode==='plane'?1.25+.5*Math.sin(Math.PI*s.p):1.05)*smooth(0,.06,s.p)*smooth(0,.06,1-s.p);if(k<.02*u)return;
    const g0=cam.P(s.v),m3=MODELS[l.mode]?.[o[l.mode]]&&M3.init()&&M3.get(l.mode,o[l.mode]);
    if(m3){ // the chosen 3D model, turned to its heading on the ground and tilted with the camera
      const ct=Math.max(.2,Math.cos(cam.tilt)),yaw=Math.atan2(-(A.x-B.x),-(A.y-B.y)/ct),pitch=Math.min(1.05,cam.tilt+.32),air=l.mode==='plane';
      const sx=air?g0.x:p.x+3*k,sy=air?g0.y:p.y+4*k,f=air?.8:1,rx=m3.foot[0]*k*f*.55,ry=m3.foot[1]*k*f*.55*Math.cos(cam.tilt); // soft shadow on the ground
      x.save();x.translate(sx,sy);x.rotate(t);x.scale(1,ry/Math.max(rx,1e-3));const sg=x.createRadialGradient(0,0,0,0,0,rx);sg.addColorStop(0,`rgba(0,0,0,${air?.3:.45})`);sg.addColorStop(.6,`rgba(0,0,0,${air?.18:.28})`);sg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=sg;x.beginPath();x.arc(0,0,rx,0,7);x.fill();x.restore();
      const im=M3.draw(m3,yaw,pitch,k);x.drawImage(im.c,p.x-im.w/2,p.y-im.w/2);return;
    }
    const P=this.ic?.[l.mode]||((this.ic??={})[l.mode]=new Path2D(ICON[l.mode])),D=ICON[l.mode+'2'],fill='#fff';
    if(l.mode==='plane'){const g=cam.P(s.v);x.save();x.translate(g.x,g.y);x.rotate(t);x.scale(k*.8,k*.8);x.fillStyle='rgba(0,0,0,.35)';x.fill(P);x.restore()}
    const g=x.createRadialGradient(p.x,p.y,0,p.x,p.y,70*k);g.addColorStop(0,'rgba(255,255,255,.4)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.beginPath();x.arc(p.x,p.y,70*k,0,7);x.fill();
    x.save();x.translate(p.x,p.y);
    if(l.mode==='walk'){x.scale(k,k);x.fillStyle='#fff';x.beginPath();x.arc(0,0,21,0,7);x.fill();x.strokeStyle=c;x.lineWidth=5;x.stroke();x.fillStyle='#12202b';x.fill(P)}
    else{x.rotate(t);x.scale(k,k);x.lineWidth=5;x.strokeStyle='rgba(10,20,32,.85)';x.stroke(P);x.fillStyle=fill;x.fill(P);if(D){x.fillStyle='#12202b';x.fill(new Path2D(D))}}
    x.restore();
  }
  // Your photo at the head of the route: a round pin in the journey's colour, riding just above the vehicle (or in
  // its place), resting on each stop while you are there, and on the last one at the end
  head(S,s,cam,T,o,u){
    if(T<S.intro*.7)return;const{x}=this,live=s.leg!=null,k0=smooth(S.intro*.7,S.intro,T);
    const p=live?cam.P(s.v,s.h):cam.P(S.stops[s.stop].v);if(!p.vis)return;
    const since=T-(live?S.legs[s.leg].a:S.stops[s.stop].a),pop=!live&&s.stop>0&&since<.5?1+.16*Math.sin(Math.PI*since/.5):1;
    const solo=o.faceOnly,R=(solo?40:42)*u*pop*k0,lift=solo&&live?0:R+(live?50:22)*u,bob=live?Math.sin(T*3.2)*3*u:0,cx=p.x,cy=p.y-lift+bob,col=tint(o,live?s.leg:s.stop-1),ring=R+9*u;
    x.save();x.globalAlpha=k0;
    x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.ellipse(cx+3*u,cy+6*u,ring,ring,0,0,7);x.fill(); // soft shadow
    if(lift>0){x.fillStyle=col;x.beginPath();x.moveTo(cx-R*.45,cy+R*.75);x.lineTo(cx,cy+ring+14*u);x.lineTo(cx+R*.45,cy+R*.75);x.closePath();x.fill()} // points down at you
    x.fillStyle=col;x.beginPath();x.arc(cx,cy,ring,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(cx,cy,R+4.5*u,0,7);x.fill();
    x.beginPath();x.arc(cx,cy,R,0,7);x.clip();x.drawImage(o.face,cx-R,cy-R,R*2,R*2);x.restore();
  }
  moment(S,s,cam,T,u){ // a main character moment: a sunny card and sparkles around the stop
    const q=S.stops[s.stop];if(s.leg!=null||q?.moment==null||T<S.intro||T>S.bodyEnd)return;
    const{x,W,H}=this,a=T-q.a,f=smooth(.1,.45,a)*smooth(0,.3,q.b-T);if(f<=0)return;
    const star=(X,Y,r)=>{x.beginPath();for(let i=0;i<8;i++){const k=i%2?r*.36:r,t=i*Math.PI/4;x[i?'lineTo':'moveTo'](X+Math.sin(t)*k,Y-Math.cos(t)*k)}x.closePath();x.fill()},p=cam.P(q.v);
    for(let i=0;i<14;i++){const t=i*2.4+a*.25,e=1-Math.pow(1-clamp(a/.9,0,1),3),d=(60+(i*53%90))*u*(.3+e);x.globalAlpha=f*(.55+.45*Math.sin(a*5+i*1.7));x.fillStyle=i%3?'#ffd25e':'#fff';star(p.x+Math.cos(t)*d,p.y+Math.sin(t)*d,(9+i*7%11)*u)}
    const cap=q.moment.trim(),F=(w,z)=>`${w} ${z*u}px Archivo,system-ui,sans-serif`,max=Math.min(W*.8,860*u),lines=cap?wrap(x,cap,max-90*u,F(800,58)).slice(0,3):[];
    x.font=F(800,58);let w=Math.max(0,...lines.map(l=>x.measureText(l).width));const head='Main character moment';x.font=F(600,33);w=Math.min(max,Math.max(w,x.measureText(head).width+48*u)+90*u);
    const h=(lines.length?96+lines.length*66:84)*u,y0=H*(H>W?.56:.07)+(q.pics&&H>W?26*u:0),k=a<.5?.86+.14*smooth(.1,.5,a)+.05*Math.sin(Math.PI*clamp((a-.1)/.4,0,1)):1;
    x.save();x.globalAlpha=f;x.translate(W/2,y0+h/2);x.scale(k,k);x.fillStyle='rgba(20,34,46,.22)';x.beginPath();x.roundRect(-w/2,-h/2+8*u,w,h,36*u);x.fill();x.fillStyle='#ffd25e';x.beginPath();x.roundRect(-w/2,-h/2,w,h,36*u);x.fill();
    x.fillStyle='#22384a';x.textBaseline='middle';x.textAlign='left';x.font=F(600,33);const hw=x.measureText(head).width+48*u,hy=-h/2+44*u;star(-hw/2+16*u,hy,19*u);x.fillText(head,-hw/2+48*u,hy);
    x.textAlign='center';lines.forEach((l,i)=>{x.font=F(800,58);const m=x.measureText(l).width;if(m>w-60*u)x.font=F(800,58*(w-60*u)/m);x.fillText(l,0,hy+(66+i*66)*u)});x.restore();x.globalAlpha=1;
  }
  // The visitor's own photos: small round pins on the map. Larger while the film is at that stop, then they stay on the route.
  // Newest first, and an older one fades out where it would be covered. Returns the pins shown, by stop number.
  photos(S,s,cam,T,o,u,seen){
    const{x}=this,pins=new Map,intro=T<S.intro;
    for(let i=Math.min(seen,S.stops.length-1);i>=0;i--){
      const q=S.stops[i];if(!q.pics||intro)continue;const p=cam.P(q.v);if(!p.vis)continue;
      const t=T-Math.max(q.a,S.intro)-.2,f=smooth(0,.4,t);if(f<=0)continue;
      const here=1-smooth(q.b,q.b+.6,T),r=(42+26*here)*u*(f+.14*Math.sin(Math.PI*f)),px=p.x-(o.face?here*(r+42*u):0),y=p.y; // beside your face while it stands here
      let on=1;for(const k of pins.values())on=Math.min(on,smooth(.45,.8,Math.hypot(k.x-px,k.y-y)/(k.r+r)));
      if(on>.02)pins.set(i,{x:px,y,r,on:on*Math.min(1,f*2),q,col:tint(o,i-1)});
    }
    for(const k of[...pins.values()].reverse()){
      const disc=(R,c,dy=0)=>{x.fillStyle=c;x.beginPath();x.arc(k.x,k.y+dy,R,0,7);x.fill()},n=k.q.pics.length,m=n>1?smooth(-.2,.2,T-(k.q.a+k.q.b)/2):0; // the second photo follows halfway through the stop
      x.save();x.globalAlpha=k.on;disc(k.r+7*u,'rgba(0,0,0,.25)',5*u);disc(k.r+7*u,k.col);disc(k.r+3.5*u,'#fff');x.beginPath();x.arc(k.x,k.y,k.r,0,7);x.clip();
      k.q.pics.forEach((im,j)=>{const A=j?m:1;if(A<=0||(!j&&m>=1))return;x.globalAlpha=k.on*A;x.drawImage(round(im),k.x-k.r,k.y-k.r,k.r*2,k.r*2)});x.restore();
    }
    return pins;
  }
  // Text over the map. Tall videos (9:16, 4:5) keep everything in Instagram's safe zone: the caption, name and
  // buttons cover the bottom quarter and the lower right, so the card, numbers and title sit at the top.
  hud(S,s,cam,T,o,st,u,out){
    const{x,W,H}=this,pad=56*u,F=(w,z)=>`${w} ${z*u}px Archivo,system-ui,sans-serif`,mid=smooth(S.intro*.75,S.intro,T)*(1-smooth(S.bodyEnd,S.bodyEnd+.6,T)),tall=H>W;
    if(o.style!=='atlas'){ // soft cinematic vignette
      const v=x.createRadialGradient(W/2,H*.48,Math.min(W,H)*.42,W/2,H*.48,Math.hypot(W,H)*.62);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.38)');x.fillStyle=v;x.fillRect(0,0,W,H)}
    const shade=(y0,y1,k)=>{const g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,`rgba(${st.sh},${k})`);g.addColorStop(1,`rgba(${st.sh},0)`);x.fillStyle=g;x.fillRect(0,Math.min(y0,y1),W,Math.abs(y1-y0))};
    if(tall){x.globalAlpha=Math.max(mid,out);shade(0,H*.36,.82);x.globalAlpha=1;shade(H,H*.86,.45)}
    else{shade(H,H*.62,.86);if(out>0){x.globalAlpha=out;shade(0,H*.3,.8);x.globalAlpha=1}}
    const fit=(t,w,z,max)=>{x.font=F(w,z);const k=x.measureText(t).width;if(k>max)x.font=F(w,z*max/k)};
    x.fillStyle=st.fg;x.textBaseline='alphabetic';
    const D=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),un=o.miles?.621371:1,num=k=>Math.round(k*un).toLocaleString('en-US')+(o.miles?' mi':' km');
    if(mid>0){
      const arr=s.leg==null,q=S.stops[arr?s.stop:s.leg+1],k=arr?s.stop:s.leg,since=T-(arr?q.a:S.legs[s.leg].a),f=smooth(0,.4,since);
      const L=arr?null:S.legs[s.leg],verb={plane:'Flying to',car:'Driving to',train:'By train to',boat:'Sailing to',walk:'On foot to'};
      const dest=q.real?q:S.stops.slice(k+1).find(z=>z.real)||q,col=tint(o,arr?s.stop-1:s.leg);
      const name=dest.place||(dest.country||'On the way'),sub=arr?[dest.country,S.timed?D(s.t):q.when].filter(Boolean).join('  ·  '):S.timed?D(s.t):dest.when||dest.country;
      // tall: progress at the very top, then the card; wide: the card at the bottom, progress under it
      const top=H*.105,base=tall?top+214*u:H-pad,bar=tall?top:base+46*u,nameY=tall?top+150*u:base-34*u,verbY=tall?top+62*u:base-122*u,subY=tall?top+210*u:base+16*u;
      const right=W-pad;x.globalAlpha=mid;x.textAlign='right';x.font=F(700,46);const kmT=num(s.km),kw=x.measureText('88,888 km').width;x.fillText(kmT,right,nameY);
      x.textAlign='left';const dy=arr&&since<.4&&s.stop>0?0:(1-f)*14*u,pop=arr&&s.stop>0&&since<.5?1+.13*Math.sin(Math.PI*since/.5):1;
      x.save();x.translate(pad,nameY+dy);x.scale(pop,pop);x.globalAlpha=mid*(arr?1:.55+.45*f);fit(name,800,78,W-pad*2-kw-24*u);const nw=x.measureText(name).width;x.fillText(name,0,0);
      if(arr&&s.stop>0){x.fillStyle=col;x.globalAlpha=mid*(1-smooth(1.2,1.8,since));x.fillRect(0,12*u,nw*smooth(.05,.45,since),6*u)}x.restore(); // colour sweep on arrival
      x.fillStyle=st.fg;x.font=F(500,32);x.globalAlpha=mid*.9;if(!arr)x.fillText(dest.home?'Heading home to':L.A.place===dest.place?'Exploring':verb[L.mode],pad,verbY);x.fillText(sub,pad,subY);
      // progress: one segment per journey, like stories (a single bar when there are too many)
      const w=W-pad*2,n=S.legs.length,gap=6*u,seg=n>1&&n<=28&&tall;x.globalAlpha=mid;
      if(seg){const sw=(w-gap*(n-1))/n;S.legs.forEach((l,i)=>{const e=i+1<n?S.legs[i+1].a:S.bodyEnd,p=clamp((T-l.a)/(e-l.a),0,1);x.globalAlpha=mid*.3;x.fillStyle=st.fg;x.fillRect(pad+i*(sw+gap),bar,sw,6*u);x.globalAlpha=mid;x.fillStyle=tint(o,i);x.fillRect(pad+i*(sw+gap),bar,sw*p,6*u)})}
      else{const pr=clamp((T-S.intro)/(S.bodyEnd-S.intro),0,1);x.globalAlpha=mid*.3;x.fillRect(pad,bar,w,5*u);x.globalAlpha=mid;x.fillStyle=col;x.fillRect(pad,bar,w*pr,5*u)}
      x.fillStyle=st.fg;
    }
    const range=S.timed?(()=>{const a=new Date(S.stops[0].t0),b=new Date(S.stops.at(-1).t1),m=d=>d.toLocaleDateString('en-GB',{month:'long',year:'numeric'});return m(a)===m(b)?m(a):a.getFullYear()===b.getFullYear()?a.toLocaleDateString('en-GB',{month:'long'})+' to '+m(b):m(a)+' to '+m(b)})():(o.title||'').includes(S.label)?'':S.label;
    const title=1-smooth(S.intro*.62,S.intro*.85,T);
    if(title>0){ // opening title punches in
      const a=title,k=1+.1*(1-smooth(0,S.intro*.45,T));x.globalAlpha=a;x.fillStyle=`rgba(${st.sh},.34)`;x.fillRect(0,0,W,H);x.fillStyle=st.fg;x.textAlign='center';
      x.save();x.translate(W/2,H*.5);x.scale(k,k);x.translate(-W/2,-H*.5);
      const lines=wrap(x,o.title||'My travels',W-pad*2,F(800,tall?118:112)),lh=(tall?120:114)*u;let y=H*.5-(lines.length-1)*lh/2+(1-title)*-40*u;
      for(const t of lines){fit(t,800,tall?118:112,W-pad*2);x.fillText(t,W/2,y);y+=lh}
      x.font=F(500,40);x.fillText(range,W/2,y-lh*.38);x.restore();
    }
    if(out>0){
      const st2=S.stats,cells=[[st2.km*un,o.miles?'miles':'kilometres'],st2.countries>1&&[st2.countries,'countries'],st2.states>1&&[st2.states,'states'],[st2.places,st2.places===1?'place':'places'],...(f=>S.timed?f:f.reverse())([st2.flights&&[st2.flights,st2.flights===1?'flight':'flights'],st2.days>1&&[st2.days,'days']])].filter(Boolean).slice(0,tall?4:5);
      x.globalAlpha=out;x.textAlign='center';x.fillStyle=st.fg;
      const ty=tall?H*.135:pad+50*u;fit(o.title||'My travels',800,70,W-pad*2);x.fillText(o.title||'My travels',W/2,ty);x.font=F(500,32);x.fillText(range,W/2,ty+48*u);
      const cols=tall&&W<H*.8?2:cells.length,rows=Math.ceil(cells.length/cols),cw=Math.min(330*u,(W-pad*2)/cols),rh=140*u,y0=tall?ty+170*u:H-pad-(rows-1)*rh-40*u;
      cells.forEach(([n,t],i)=>{ // numbers count up from zero and land with a little pop
        const r=i/cols|0,inr=Math.min(cols,cells.length-r*cols),cx=W/2+((i%cols)-(inr-1)/2)*cw,y=y0+r*rh,t0=S.bodyEnd+.9+i*.16,f=smooth(t0,t0+.8,T),c=smooth(t0,t0+1.4,T),e=1-Math.pow(1-c,3);
        const v=Math.round(n*e).toLocaleString('en-US'),k=1+.12*Math.sin(Math.PI*smooth(t0+1.2,t0+1.7,T));
        x.globalAlpha=f;x.save();x.translate(cx,y+(1-f)*22*u);x.scale(k,k);fit(Math.round(n).toLocaleString('en-US'),800,74,cw-16*u);x.fillText(v,0,0);x.restore();x.font=F(500,30);x.fillText(t,cx,y+42*u+(1-f)*22*u)});
      const b0=S.bodyEnd+2.3,ca=T-b0; // confetti in the route colours, once the numbers have landed
      if(ca>0&&ca<3.2){for(let i=0;i<70;i++){const r1=Math.sin(i*12.9898)*43758.5453%1,r2=Math.sin(i*78.233)*12345.678%1,ang=-Math.PI/2+(Math.abs(r1)-.5)*2.4,sp=(900+Math.abs(r2)*900)*u,
        px=W/2+Math.cos(ang)*sp*ca,py=H*(tall?.62:.5)+Math.sin(ang)*sp*ca+1400*u*ca*ca;if(py>H+40*u)continue;
        x.globalAlpha=Math.min(1,(3.2-ca)/.8);x.fillStyle=i%5?MULTI[i%MULTI.length]:'#fff';x.save();x.translate(px,py);x.rotate(ca*(6+i%7)+i);x.fillRect(-7*u,-4*u,14*u,8*u);x.restore()}}
    }
    if(Tiles.used){x.globalAlpha=.75;x.textAlign='right';x.font=F(500,17);x.fillStyle=st.fg;x.fillText(Tiles.used===1?'OpenFreeMap © OpenMapTiles  Data from OpenStreetMap':'Imagery: Esri, Maxar, Earthstar Geographics'+(Tiles.named?'   Names: OpenFreeMap © OpenMapTiles, OpenStreetMap':''),W-14*u,H-12*u)}
    x.globalAlpha=1;
  }
}
function wrap(x,t,w,f){x.font=f;const o=[];let l='';for(const q of t.split(/\s+/)){const n=l?l+' '+q:q;if(l&&x.measureText(n).width>w){o.push(l);l=q}else l=n}o.push(l);return o.slice(0,4)}
const ICON={
  plane:'M0 -34C4 -34 5.5 -27 5.5 -20L5.5 -9L32 9L32 15L5.5 7L4.5 22L12 28L12 32L0 29L-12 32L-12 28L-4.5 22L-5.5 7L-32 15L-32 9L-5.5 -9L-5.5 -20C-5.5 -27 -4 -34 0 -34Z',
  car:'M-11 -17C-11 -25 -7 -27 0 -27C7 -27 11 -25 11 -17L12 20C12 26 8 27 0 27C-8 27 -12 26 -12 20Z',car2:'M-8.5 -11C-4 -14 4 -14 8.5 -11L7 -3L-7 -3ZM-7 14L7 14L8.5 21L-8.5 21Z',
  train:'M-10 -24C-10 -34 10 -34 10 -24L10 32L-10 32Z',train2:'M-7 -23C-5 -28 5 -28 7 -23L6 -18L-6 -18ZM-6 -10L6 -10L6 4L-6 4ZM-6 10L6 10L6 25L-6 25Z',
  boat:'M0 -34C10 -22 13 -8 12 10L10 28L-10 28L-12 10C-13 -8 -10 -22 0 -34Z',boat2:'M-6 -8L6 -8L6 14L-6 14Z',
  walk:'M2 -14A3.6 3.6 0 1 1 1.9 -14ZM-3 -4L4 -4L5 3L9 6L7 8L2 5L3 9L7 16L4 17L-1 10L-5 17L-8 16L-3 8L-3 2L-6 5L-8 3Z'
};
