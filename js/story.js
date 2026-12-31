/* ---------- Turning points into a story: stops, legs, timing ---------- */
const cityGrid=new Map;let CITIES=[];
function loadCities(s){
  CITIES=s.split('\n').map(r=>{const[a,cc,lat,lng,p]=r.split('|');return{name:a,cc,lat:+lat,lng:+lng,pop:+p,v:vec(+lat,+lng)}});
  CITIES.forEach(c=>{const k=Math.floor(c.lat)+','+Math.floor(c.lng);(cityGrid.get(k)||cityGrid.set(k,[]).get(k)).push(c)});
}
let regions;try{regions=new Intl.DisplayNames(['en'],{type:'region'})}catch{}
function nearest(lat,lng,r=0){
  const v=vec(lat,lng);let best,bs=1e9;const w=Math.min(6,Math.ceil(1/Math.max(.15,Math.cos(lat*RAD))));
  for(let i=-1;i<2;i++)for(let j=-w;j<=w;j++){
    const x=(Math.floor(lng)+j+540)%360-180;
    for(const c of cityGrid.get((Math.floor(lat)+i)+','+x)||[]){
      const d=ang(v,c.v)*KM;if(d>110)continue;
      const s=(d+2+r*.2)/Math.pow(c.pop,.36);if(s<bs){bs=s;best=c}
    }
  }
  return best;
}
const ptAng=(p,q)=>ang(p.v,q.v)*KM;

// Where in a group of points the time was actually spent: the busiest small cell, weighted by how long
// each point lasted. The plain average drifts towards the roads in and out, or towards a side trip,
// and then names the wrong town.
function anchor(c,r){
  if(c.n<3)return c.v;
  const g=clamp(r/6,.25,12)/KM,cell=new Map;let best=null;
  for(const p of c.pts){
    const lat=Math.asin(clamp(p.v[2],-1,1)),k=Math.round(lat/g)+','+Math.round(Math.atan2(p.v[1],p.v[0])*Math.cos(lat)/g);
    let e=cell.get(k);if(!e)cell.set(k,e={w:0,s:[0,0,0]});const w=p.dw||1;e.w+=w;for(let i=0;i<3;i++)e.s[i]+=p.v[i]*w;
    if(!best||e.w>best.w)best=e;
  }
  return norm(best.s);
}
// Arrival and departure: the first and last time near the spot itself, not the ends of the road in and out
// (those can be minutes apart with the spots 150 km apart, which looked like a flight)
function stayTimes(c,r){const k=clamp(r/3,1,30)/KM;let a=null,b=null;for(const p of c.pts)if(ang(p.v,c.v)<=k){a??=p.t;b=p.t}c.t0=a??c.pts[0].t;c.t1=b??c.pts[c.n-1].t}
function cluster(pts,r,timed){
  const minStay=r<3?25*6e4:r<30?2*36e5:4*36e5,cl=[];let c=null;
  for(const p of pts){
    // the running centre follows the points, so also stay near where the group began: otherwise a dense
    // GPS track keeps being "near" and a whole drive becomes one place
    if(c&&ang(c.v,p.v)*KM<=r&&ang(c.seed,p.v)*KM<=r*1.5){
      c.pts.push(p);c.n++;
      const w=1/Math.min(c.n,40);c.v=norm([lerp(c.v[0],p.v[0],w),lerp(c.v[1],p.v[1],w),lerp(c.v[2],p.v[2],w)]);
    }else cl.push(c={v:p.v,seed:p.v,pts:[p],n:1});
  }
  cl.forEach((c,i)=>{
    c.v=anchor(c,r);stayTimes(c,r);
    c.name=c.pts.find(p=>p.name)?.name;
    c.stop=i===0||i===cl.length-1||(timed?c.t1-c.t0>=minStay:!!c.name||cl.length<=60);
  });
  if(timed){
    const go=(a,b)=>{const km=ang(a.v,b.v)*KM;return km>400?3+km/700:km/45}; // hours
    cl.forEach((c,i)=>{const n=cl[i+1],p=cl[i-1];if(c.stop||!n)return; // sparse data: a long unexplained gap means a stay
      if((n.t0-c.t1)/36e5-go(c,n)>10&&p)c.stop=true});
    const st=cl.filter(c=>c.stop); // airports on the way are not destinations
    cl.forEach((c,i)=>{if(!c.stop||c.name||!i||i===cl.length-1||c.t1-c.t0>10*36e5)return;const k=st.indexOf(c);
      if(Math.max(ang(cl[i-1].v,c.v),ang(cl[i+1].v,c.v))*KM>200&&[st[k-1],st[k+1]].some(s=>s&&ang(s.v,c.v)*KM<70))c.stop=false});
  }
  // Rejoin stays separated only by wandering inside the same radius
  const out=[];
  for(const c of cl){
    let k=out.length-1;while(k>=0&&!out[k].stop)k--;
    if(c.stop&&k>=0&&ang(out[k].v,c.v)*KM<r*1.2&&out.slice(k+1).every(w=>ang(w.v,c.v)*KM<r*2)){
      const m=out[k];for(const w of out.slice(k+1).concat(c))for(const p of w.pts)m.pts.push(p);
      out.length=k+1;m.n=m.pts.length;m.name=m.name||c.name;m.joined=true;
    }
    else out.push(c);
  }
  for(const c of out)if(c.joined){c.v=anchor(c,r);stayTimes(c,r)}
  return out;
}
function extent(pts){
  let s=[0,0,0];const step=Math.max(1,pts.length/4000|0);
  for(let i=0;i<pts.length;i+=step)for(let k=0;k<3;k++)s[k]+=pts[i].v[k];
  const c=Math.hypot(...s)<1e-6?pts[0].v:norm(s);let a=0;for(let i=0;i<pts.length;i+=step)a=Math.max(a,ang(c,pts[i].v));
  return{c,a};
}
/* Places inside a town. A town is one stop on the map of a whole trip; this finds where time was spent inside it
   (25 minutes or more, 800 m or more from the main spot and from each other) and turns the best of them into stops
   of their own, in the order they were visited. Homes and workplaces marked by Google are left out. */
const SITE={gap:.8,spread:.35,stay:25*6e4};
function sitesIn(c,pts){
  const far=(a,b)=>ang(a,b)*KM>=SITE.gap,runs=[];let q=null;
  for(const p of pts){
    if(q&&ang(q.v,p.v)*KM<=SITE.spread){q.t1=p.t;q.name=q.name||p.name;q.own=q.own||p.own}
    else runs.push(q={v:p.v,t0:p.t,t1:p.t,name:p.name,own:p.own});
  }
  const len=q=>q.t1-q.t0,own=runs.filter(q=>q.own),out=[],near=runs.filter(q=>!far(q.v,c.v)).sort((a,b)=>len(b)-len(a));
  for(const q of runs.filter(q=>!q.own&&len(q)>=(q.name?10*6e4:SITE.stay)).sort((a,b)=>Math.min(len(b),4*36e5)-Math.min(len(a),4*36e5)||a.t0-b.t0))
    if(far(q.v,c.v)&&out.every(o=>far(o.v,q.v))&&own.every(o=>ang(o.v,q.v)*KM>.3))out.push(q);
  // The main spot is a base (home, hotel, work) when someone slept or worked there. Otherwise it is one of the sights.
  return{out,main:near[0]&&!near.some(q=>q.own||len(q)>=6*36e5)&&len(near[0])>=SITE.stay?near[0]:null};
}
function expandTowns(cl,pts,detail,max){
  const extra=[0,0,8,14,24][detail-1],towns=cl.filter(c=>c.stop);if(!extra||!towns.length)return cl;
  // short visits between two stops belong to the nearer one, if it is the same town (within 40 km)
  const mine=new Map(towns.map(c=>[c,[c.pts]])),loose=new Set;let a=null,wait=[];
  const give=b=>{for(const w of wait){const d=[a,b].filter(Boolean).map(c=>[ang(c.v,w.v)*KM,c]).sort((p,q)=>p[0]-q[0])[0];if(d&&d[0]<40)mine.get(d[1]).push(w.pts)}wait=[]};
  for(const c of cl){if(c.stop){give(c);a=c}else{wait.push(c);for(const p of c.pts)loose.add(p)}}give(null);
  let left=Math.max(max-towns.length,extra);
  const cap=towns.length<=3?[0,0,14,24,40][detail-1]:[0,0,4,6,10][detail-1],taken=towns.map(c=>c.v);
  const list=towns.map(c=>{const {out,main}=sitesIn(c,mine.get(c).flat().sort((p,q)=>p.t-q.t));return{c,all:out,main,got:[]}});
  for(let i=0;i<cap&&left>0;i++)for(const L of list){ // every town gets its best place before any town gets a second one
    let s;while((s=L.all.shift())&&taken.some(v=>ang(v,s.v)*KM<SITE.gap));
    if(s&&left>0){L.got.push(s);taken.push(s.v);left--}
  }
  if(!list.some(L=>L.got.length))return cl;
  const stops=[];
  for(const{c,got,main}of list){
    if(got.length&&main)got.push({...main,v:c.v});else stops.push({...c,town0:c});
    for(const s of got)stops.push({v:s.v,pts:[{v:s.v,t:s.t0}],n:1,t0:s.t0,t1:s.t1,name:s.name,stop:true,town:c,town0:c});
  }
  stops.sort((p,q)=>p.t0-q.t0||p.t1-q.t1);
  // back into one list: the stops by time, with the recorded way between them
  const at=t=>{let a=0,b=pts.length;while(a<b){const m=a+b>>1;pts[m].t<=t?a=m+1:b=m}return a},out=[];
  stops.forEach((s,i)=>{
    const p=stops[i-1];
    // Travel between towns is timed from leaving one to reaching the next, not from the last sight to the first
    if(p&&p.town0!==s.town0){p.t1=Math.max(p.t1,p.town0.pts.at(-1).t);s.t0=clamp(s.town0.pts[0].t,Math.min(p.t1,s.t0),s.t0)}
    if(p){
      p.t1=Math.max(p.t0,Math.min(p.t1,s.t0));
      const same=p.town0===s.town0,w=same&&s.t0-p.t1>=3*36e5?[]:pts.slice(at(p.t1),at(s.t0-1)).filter(q=>same||loose.has(q));
      if(w.length)out.push({v:w[0].v,pts:w,n:w.length,t0:w[0].t,t1:w.at(-1).t,stop:false});
    }
    out.push(s);
  });
  return out;
}
const RADII=[.25,.6,1.5,4,10,25,60,140,300];
const GROUND_MAX={car:140,train:320,boat:80,walk:25}; // fastest believable average, km/h (high-speed rail for trains)
function makeStory(data,opt){
  let pts=data.pts;
  if(data.timed){if(opt.from)pts=pts.filter(p=>p.t>=opt.from);if(opt.to)pts=pts.filter(p=>p.t<opt.to)}
  if(pts.length<2)return null;
  const manual=!!data.manual; // places picked by hand: every one is a stop, in the order given
  // how long each point lasted (until the next one, at most 6 h): used to find where time was spent
  for(let i=0;i<pts.length;i++)pts[i].dw=data.timed&&pts[i+1]?clamp(pts[i+1].t-pts[i].t,6e4,6*36e5)/6e4:1;
  const max=[6,12,24,45,80][opt.detail-1],ext=extent(pts);
  let cl,r=4;
  if(manual)cl=[];else for(r of RADII){
    if(r*250<ext.a*KM&&r<4)continue; // skip street scale for world-size trips
    cl=cluster(pts,r,data.timed);if(cl.filter(c=>c.stop).length-1<=max)break;
  }
  if(!manual){ // back-to-back stops in the same town ("London, then London 2 km away") become one stay
    const lim=40,nm=c=>{if(c.nm===undefined){const lat=Math.asin(clamp(c.v[2],-1,1))/RAD,lng=Math.atan2(c.v[1],c.v[0])/RAD;c.nm=c.name||nearest(lat,lng,r)?.name||null}return c.nm};
    const out=[];let last=-1;
    for(const c of cl){
      const p=out[last];
      if(c.stop&&p&&nm(c)&&nm(c)===nm(p)&&ang(c.v,p.v)*KM<lim){
        for(const w of out.splice(last+1).concat(c))for(const q of w.pts)p.pts.push(q);
        p.n=p.pts.length;p.v=anchor(p,r);stayTimes(p,r);p.nm=undefined;continue;
      }
      out.push(c);if(c.stop)last=out.length-1;
    }
    cl=out;
  }
  if(cl.filter(c=>c.stop).length-1>max){ // still too many: keep the farthest-apart stops
    const s=cl.filter(c=>c.stop);s.map((c,i)=>[c,i?ang(c.v,s[i-1].v):9]).sort((a,b)=>b[1]-a[1]).slice(max).forEach(([c])=>{if(c!==cl[0]&&c!==cl[cl.length-1])c.stop=false});
  }
  if(!manual&&data.timed)cl=expandTowns(cl,pts,opt.detail,max);
  if(!manual&&cl.length<2){cl=[{v:pts[0].v,pts:[pts[0]],t0:pts[0].t,t1:pts[0].t,stop:1},...pts.slice(1,-1).map(p=>({v:p.v,pts:[p],t0:p.t,t1:p.t})),{v:pts.at(-1).v,pts:[pts.at(-1)],t0:pts.at(-1).t,t1:pts.at(-1).t,stop:1}]}
  const stops=[],legs=[];let way=[],totalKm=0;
  const mkStop=(c,real=true)=>{
    const lat=Math.asin(clamp(c.v[2],-1,1))/RAD,lng=Math.atan2(c.v[1],c.v[0])/RAD,n=nearest(lat,lng,r);
    if(c.town){const T=nearest(Math.asin(clamp(c.town.v[2],-1,1))/RAD,Math.atan2(c.town.v[1],c.town.v[0])/RAD,r),land=T?regions?.of(T.cc)||T.cc:'',town=c.town.name||T?.name||'';
      return{v:c.v,lat,lng,t0:c.t0,t1:c.t1,real,place:c.name||town,cc:T?.cc,country:[town,land].filter(Boolean).join(', '),site:true,named:!!c.name}}
    return{v:c.v,lat,lng,t0:c.t0,t1:c.t1,real,place:c.name||n?.name||'',cc:n?.cc,country:n?(regions?.of(n.cc)||n.cc):'',far:!n};
  };
  const modeFor=(a,b,km,h)=>{
    const tot={};for(const x of data.acts){if(x.a>=b)break;const o=Math.min(b,x.b)-Math.max(a,x.a);if(o>0)tot[x.m]=(tot[x.m]||0)+o*({plane:900,train:100,car:60,boat:30,walk:4}[x.m])}
    const m=Object.entries(tot).sort((p,q)=>q[1]-p[1])[0]?.[0];
    if(m&&m!=='plane'&&!(m==='walk'&&km>40))return m;
    return km<4&&(!data.timed||km/h<7)?'walk':'car';
  };
  function addLegs(A,B,ws){
    const line=[{v:A.v,t:A.t1},...ws,{v:B.v,t:B.t0}],fast=[];
    // Could this whole journey have been made on the ground? Then nothing on it flies, whatever odd jumps the
    // points make (exports often put a few points out of order). Only a recorded flight overrides this.
    const legKm=ang(A.v,B.v)*KM,legH=(B.t0-A.t1)/36e5,flown=data.acts.some(x=>x.m==='plane'&&x.a<B.t0&&x.b>A.t1);
    // (under 300 km a flight is rare, while exports that skip the journey and jump between places are common)
    const ground=!flown&&(legKm<300||(data.timed&&legH>0&&legKm/legH<80));
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],km=ang(a.v,b.v)*KM,h=Math.max((b.t-a.t)/36e5,.02);
      const act=data.acts.find(x=>x.a<b.t&&x.b>a.t&&Math.min(b.t,x.b)-Math.max(a.t,x.a)>.4*(b.t-a.t));
      totalKm+=km;
      // A ground label is believed only at speeds that vehicle can manage door to door. Apps often call a
      // flight "in passenger vehicle" (1,200 km in 8 h is no car trip).
      fast.push(ground?false:act&&act.m!=='plane'&&km/h<(GROUND_MAX[act.m]||140)?false:act?.m==='plane'?km>30:data.timed?(km>60&&km/h>230)||(km>400&&km/h>100):km>450);
    }
    const runs=[];for(let i=0;i<fast.length;i++){const L=runs.at(-1);if(L&&L.f===fast[i])L.j=i+1;else runs.push({f:fast[i],i,j:i+1})}
    for(const R of runs)R.km=ang(line[R.i].v,line[R.j].v)*KM;
    for(const R of runs)if(R.f&&R.km<120)R.f=false;
    const fl=runs.filter(R=>R.f);
    if(!fl.length)return push(A,B,line,false);
    // ground part, flight, ground part; short airport transfers fold into the flight
    let cur=A,ci=0;
    fl.forEach((R,k)=>{
      const a=line[R.i],b=line[R.j],last=k===fl.length-1;
      let S=cur;
      if(R.i>ci&&ang(cur.v,a.v)*KM>90){S=mkStop({v:a.v,t0:a.t,t1:a.t},false);push(cur,S,line.slice(ci,R.i+1),false);stops.push(S)}
      const near=last&&ang(b.v,B.v)*KM<=90;
      const E=near?B:mkStop({v:b.v,t0:b.t,t1:b.t},false);
      push(S,E,[{v:S.v},{v:E.v}],true);
      if(near)cur=null;else{stops.push(E);cur=E;ci=R.j}
    });
    if(cur)push(cur,B,line.slice(ci),false);
  }
  function push(A,B,line,fly,mode){
    let vs=line.map(p=>p.v);vs[0]=A.v;vs[vs.length-1]=B.v;
    const km0=ang(A.v,B.v)*KM;let km=0;for(let i=1;i<vs.length;i++)km+=ang(vs[i-1],vs[i])*KM;
    if(!fly){
      const e=Math.max(km/500,.004)/KM;let k=[vs[0]];for(const v of vs.slice(1,-1))if(ang(k.at(-1),v)>e)k.push(v);k.push(vs.at(-1));vs=k;
      for(let n=0;n<2&&vs.length>2;n++){k=[vs[0]];for(let i=1;i<vs.length;i++){const a=vs[i-1],b=vs[i];if(i>1)k.push(slerp(a,b,.25));if(i<vs.length-1)k.push(slerp(a,b,.75))}k.push(vs.at(-1));vs=k}
    }
    const f=[vs[0]];for(let i=1;i<vs.length;i++){const n=Math.min(120,Math.ceil(ang(vs[i-1],vs[i])/.012));for(let j=1;j<=n;j++)f.push(slerp(vs[i-1],vs[i],j/n))}
    const s=[0];for(let i=1;i<f.length;i++)s.push(s[i-1]+ang(f[i-1],f[i]));
    legs.push({A,B,vs:f,s,len:s.at(-1)||1e-9,km,d:Math.max(...f.map(v=>ang(A.v,v))),mode:fly?'plane':mode||modeFor(A.t1,B.t0,km,Math.max(.05,(B.t0-A.t1)/36e5)),lift:fly?clamp(ang(A.v,B.v)*.2,.004,.2):0,km0:Math.max(...f.map(v=>ang(A.v,v)))*KM});
  }
  let prev=null;
  for(const c of cl){
    if(!c.stop){const st=Math.max(1,Math.ceil(c.pts.length/12));for(let i=0;i<c.pts.length;i+=st)way.push(c.pts[i]);continue}
    const s=mkStop(c);if(!prev)stops.push(s);else{addLegs(prev,s,way);stops.push(s)}prev=s;way=[];
  }
  if(manual)for(const p of pts){
    const s={v:p.v,lat:p.lat,lng:p.lng,t0:p.t,t1:p.t,real:true,place:p.name,cc:p.cc,country:p.region||'',state:p.st,home:p.home,moment:p.moment,when:p.when,pics:p.pics?.length?p.pics:null};
    if(prev){totalKm+=ang(prev.v,s.v)*KM;push(prev,s,[{v:prev.v},{v:s.v}],p.via==='plane',p.via)}stops.push(s);prev=s;
  }
  if(!legs.length)return null;
  // A journey repeated between the same two places bends a little to one side (then the other), so every trip shows.
  // Only drawn lines (hand-built trips and flights): a recorded road keeps its real shape.
  const twice=new Map,id=v=>v.map(n=>n.toFixed(3)).join();
  for(const l of legs){
    if(!manual&&l.mode!=='plane')continue;
    const a=l.A.v,b=l.B.v,w=ang(a,b),key=[id(a),id(b)].sort().join('|'),n=twice.get(key)||0;twice.set(key,n+1);if(!n||w<1e-4)continue;
    const ax=norm(key.startsWith(id(a))?cross(a,b):cross(b,a)),side=(n%2?1:-1)*Math.ceil(n/2)*.17*w,N=Math.max(48,l.vs.length);
    l.vs=Array.from({length:N+1},(_,i)=>{const t=i/N,v=slerp(a,b,t),o=side*Math.sin(Math.PI*t);return norm([v[0]+ax[0]*o,v[1]+ax[1]*o,v[2]+ax[2]*o])});
    l.s=[0];for(let i=1;i<=N;i++)l.s.push(l.s[i-1]+ang(l.vs[i-1],l.vs[i]));l.len=l.s.at(-1)||1e-9;l.d=Math.max(...l.vs.map(v=>ang(a,v)));l.km0=l.d*KM;
  }
  // ---- timing
  const INTRO=3.4,OUTRO=5.2;let T=0;
  for(const l of legs)l.w=1.25+.55*Math.log10(1+l.km/4)+(l.mode==='plane'?.7:0)+Math.min(.8,l.vs.length/400);
  for(const s of stops)s.w=(s.moment!=null?2.6:s.real?.8:.12)+(s.pics?.8*s.pics.length:0); // main character moments and photos stay on screen longer
  const extra=Math.min(30,stops.reduce((a,s)=>a+(s.pics?.8*s.pics.length:0),0)); // photos may make a long film up to 30 seconds longer
  const sum=()=>legs.reduce((a,l)=>a+l.w,0)+stops.reduce((a,s)=>a+s.w,0),room=n=>opt.length?Math.max(6,opt.length-INTRO-OUTRO):clamp(n,8,111+extra);
  // Dive to street level at each stop, when the length leaves time for it
  const legAdd=1.1,stopAdd=1,more=legs.length*legAdd+stops.filter(s=>s.real).length*stopAdd,dive=!!opt.dive&&room(sum()+more)/(sum()+more)>.72;
  if(dive){for(const l of legs)l.w+=legAdd;for(const s of stops)if(s.real)s.w+=stopAdd}
  const nat=sum(),body=room(nat),k=body/nat;
  T=INTRO;stops.forEach((s,i)=>{s.a=T;T+=s.w*k;s.b=T;const l=legs[i];if(l){l.a=T;T+=l.w*k;l.b=T}});
  const bodyEnd=T;T+=OUTRO;
  const real=stops.filter(s=>s.real),seen=manual?real.filter(s=>!s.home):real,days=data.timed?Math.max(1,Math.round((stops.at(-1).t1-stops[0].t0)/864e5)):data.days||0;
  return{stops,legs,total:T,dive,intro:INTRO,outro:OUTRO,bodyEnd,ext:extent(stops.concat(legs.flatMap(l=>l.vs.filter((_,i)=>i%8===0).map(v=>({v}))))),timed:data.timed,label:data.label||'',
    stats:{km:totalKm,days,flights:legs.filter(l=>l.mode==='plane').length,states:manual?new Set(seen.map(s=>s.state).filter(Boolean)).size:0,countries:new Set(seen.map(s=>s.cc).filter(Boolean)).size,places:new Set(seen.map(s=>s.place).filter(Boolean)).size}};
}
const ease=p=>{const a=.32,v=1/(1-a);return p<a?v*p*p/(2*a):p>1-a?1-v*(1-p)*(1-p)/(2*a):v*(p-a/2)}; // gentle start and stop, constant cruise
function along(l,p){
  const x=clamp(p,0,1)*l.len;let a=0,b=l.s.length-1;while(b-a>1){const m=a+b>>1;l.s[m]<=x?a=m:b=m}
  const f=(x-l.s[a])/((l.s[b]-l.s[a])||1);return{i:a,v:norm([lerp(l.vs[a][0],l.vs[b][0],f),lerp(l.vs[a][1],l.vs[b][1],f),lerp(l.vs[a][2],l.vs[b][2],f)])};
}
function stateAt(S,T){
  const{stops,legs}=S;let k=0;while(k<legs.length&&T>=legs[k].a)k++; // k legs have begun
  if(!k)return{stop:0,v:stops[0].v,h:0,done:0,km:0,t:stops[0].t0};
  const l=legs[k-1];
  let km=0;for(let i=0;i<k-1;i++)km+=legs[i].km;
  if(T>=l.b){const s=stops[k],f=clamp((T-s.a)/(s.b-s.a),0,1);return{stop:k,v:s.v,h:0,done:k,km:km+l.km,t:lerp(s.t0,s.t1,f)}}
  const p=ease((T-l.a)/(l.b-l.a)),q=along(l,p);
  return{leg:k-1,p,i:q.i,v:q.v,h:l.lift*Math.sin(Math.PI*p),done:k-1,km:km+l.km*p,t:lerp(l.A.t1,l.B.t0,p)};
}
/* ---------- Camera: a keyframed path, smoothed both ways so it never jerks ---------- */
function makeCamera(S,W,H,close){
  const m=Math.min(W,H),{stops,legs,ext}=S,FPS=60,N=Math.ceil(S.total*FPS)+1,exKm=ext.a*KM*2;
  const floor=close?2.5:clamp(exKm*.6,4,450);
  const Rs=stops.map((s,i)=>{const d=Math.min(legs[i-1]?.km0||1e9,legs[i]?.km0||1e9);return Math.log(m*KM/(S.dive&&s.real?clamp(d*2,2.5,4.5):clamp(d*2,floor,2000)))});
  const globe=Math.log(m*.40),fit=Math.log(clamp(ext.a>1.2?m*.41:m*.36/Math.sin(Math.max(ext.a,2e-4)),m*.41,m*KM/floor));
  const spin=norm(cross([0,0,1],stops[0].v)),s0=stops[0].v,start=norm([0,1,2].map(i=>s0[i]*.35-spin[i]*.94+(i===2?.12:0)));
  const X=[0,1,2,3].map(()=>new Float64Array(N));
  for(let n=0;n<N;n++){
    const T=n/FPS,st=stateAt(S,T);let c=st.v,L;
    if(T<S.intro){const p=smooth(.25,1,T/S.intro);c=slerp(start,s0,smooth(0,.92,T/S.intro));L=lerp(globe,Rs[0],p*p)}
    else if(T>S.bodyEnd){const p=smooth(0,.62,(T-S.bodyEnd)/S.outro);c=slerp(st.v,ext.c,p);L=lerp(Rs.at(-1),fit,p)}
    else if(st.leg!=null){
      const l=legs[st.leg],t=(T-l.a)/(l.b-l.a);c=l.mode==='plane'?st.v:along(l,Math.min(1,st.p+.05)).v;
      const e=lerp(Rs[st.leg],Rs[st.leg+1],smooth(0,1,t)),mid=Math.max(m*.47,m*.72/(2*Math.sin(l.d/2)+1e-7));
      L=e+Math.pow(Math.sin(Math.PI*t),.85)*Math.min(0,Math.log(mid)-e);
    }else L=Rs[st.stop];
    X[0][n]=c[0];X[1][n]=c[1];X[2][n]=c[2];X[3][n]=L;
  }
  const blur=(a,sig)=>{const r=Math.max(1,Math.round(sig*FPS));for(let k=0;k<3;k++){const o=new Float64Array(N);let s=0;for(let i=-r;i<=r;i++)s+=a[clamp(i,0,N-1)];for(let i=0;i<N;i++){o[i]=s/(2*r+1);s+=a[Math.min(N-1,i+r+1)]-a[Math.max(0,i-r)]}a.set(o)}};
  blur(X[0],.13);blur(X[1],.13);blur(X[2],.13);blur(X[3],.3);
  return T=>{
    const x=clamp(T*FPS,0,N-1.001),i=x|0,f=x-i,g=k=>lerp(X[k][i],X[k][i+1],f);
    let c=norm([g(0),g(1),g(2)]);const R=Math.exp(g(3)),st=stateAt(S,T);
    if(T>=S.intro&&T<=S.bodyEnd){const d=ang(c,st.v),M=.2*m/R;if(d>M)c=slerp(c,st.v,(d-M)/d)} // never lose the traveller
    const z=Math.log(R/m),end=smooth(S.bodyEnd,S.bodyEnd+3,T);
    const tilt=lerp(.16,.78,smooth(-.9,1.6,z))*(1-end*.75),b=Math.sin(T*.16)*.2*(1-end);
    const lat=Math.asin(clamp(c[2],-1,1)),lon=Math.atan2(c[1],c[0]),e=[-Math.sin(lon),Math.cos(lon),0],n=cross(c,e);
    const cb=Math.cos(b),sb=Math.sin(b),ct=Math.cos(tilt),stt=Math.sin(tilt);
    const right=[0,1,2].map(i=>cb*e[i]+sb*n[i]),fw=[0,1,2].map(i=>cb*n[i]-sb*e[i]);
    const cam={c,R,tilt,z,lat,right,up:[0,1,2].map(i=>ct*fw[i]+stt*c[i]),view:[0,1,2].map(i=>ct*c[i]-stt*fw[i]),cx:W/2,cy:H*(H>W?lerp(.52,.67,end):.5),W,H,m};
    const U=cam.right,Y=cam.up,Z=cam.view,sx=cam.cx,sy=cam.cy+R*Math.sin(tilt);
    cam.P=(v,h=0)=>{const k=1+h,a=v[0]*k-c[0],b=v[1]*k-c[1],d=v[2]*k-c[2],x=cam.cx+R*(a*U[0]+b*U[1]+d*U[2]),y=cam.cy-R*(a*Y[0]+b*Y[1]+d*Y[2]);return{x,y,vis:v[0]*Z[0]+v[1]*Z[1]+v[2]*Z[2]>0||(h>0&&Math.hypot(x-sx,y-sy)>R)}};
    return cam;
  };
}
