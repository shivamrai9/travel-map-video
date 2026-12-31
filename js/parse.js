/* ---------- Reading exports ---------- */
const RAD=Math.PI/180, KM=6371;
const vec=(lat,lng)=>{const a=lat*RAD,b=lng*RAD,c=Math.cos(a);return[c*Math.cos(b),c*Math.sin(b),Math.sin(a)]};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]};
const ang=(a,b)=>2*Math.asin(Math.min(1,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/2));
const slerp=(a,b,t)=>{const w=ang(a,b);if(w<1e-9)return a;const s=Math.sin(w),p=Math.sin((1-t)*w)/s,q=Math.sin(t*w)/s;return[p*a[0]+q*b[0],p*a[1]+q*b[1],p*a[2]+q*b[2]]};
const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};

const MODES={FLYING:'plane',IN_PASSENGER_VEHICLE:'car',IN_VEHICLE:'car',DRIVING:'car',IN_TAXI:'car',MOTORCYCLING:'car',IN_BUS:'car',IN_TRAIN:'train',IN_SUBWAY:'train',IN_TRAM:'train',IN_RAIL_VEHICLE:'train',IN_FERRY:'boat',BOATING:'boat',SAILING:'boat',WALKING:'walk',RUNNING:'walk',HIKING:'walk',ON_FOOT:'walk',ON_BICYCLE:'walk',CYCLING:'walk'};
const modeOf=s=>s?MODES[String(s).toUpperCase().replace(/^.*\./,'').replace(/[ -]/g,'_')]:undefined;
const ms=v=>{if(v==null||v==='')return NaN;if(typeof v==='number'||/^\d{9,}(\.\d+)?$/.test(v)){v=+v;return v<1e11?v*1000:v}return Date.parse(v)};
function ll(v){ // "geo:12.9,77.6" | "12.9°, 77.6°" | objects
  if(!v)return null;
  if(typeof v==='string'){const m=v.match(/-?\d+(?:\.\d+)?/g);return m&&m.length>1?okll(+m[0],+m[1]):null}
  if(v.latLng)return ll(v.latLng);
  const e=v.latitudeE7??v.latE7,f=v.longitudeE7??v.lngE7;
  if(e!=null&&f!=null)return okll((e>9e8?e-2**32:e)/1e7,(f>18e8?f-2**32:f)/1e7);
  const a=v.latitude??v.lat??v.Latitude,b=v.longitude??v.lng??v.lon??v.long??v.Longitude;
  return a!=null&&b!=null&&a!==''&&b!==''?okll(+a,+b):null;
}
const okll=(a,b)=>isFinite(a)&&isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180&&(a||b)?[a,b]:null;

function parseAny(name,text,out){
  const t=text.replace(/^\uFEFF/,'').trimStart();
  if(t[0]==='{'||t[0]==='[')return parseJSON(JSON.parse(t),out);
  if(t[0]==='<')return parseXML(t,out);
  return parseCSV(t,out);
}
function newOut(){return{pts:[],acts:[],kinds:new Set}}
// a point: {t,lat,lng,name?}
function add(o,p,t,name,own){if(p)o.pts.push({t,lat:p[0],lng:p[1],name,own})} // own: marked as home or work, so never featured as a place inside a city
const goodName=s=>typeof s==='string'&&s.trim()&&!/^(unknown|home|work|inferred|searched|aliased|type_)/i.test(s)?s.trim().slice(0,60):undefined;

function parseJSON(d,o){
  if(d.type==='FeatureCollection'||d.type==='Feature'||d.type==='LineString')return geojson(d,o);
  const segs=Array.isArray(d)?d:d.semanticSegments;
  if(Array.isArray(segs)&&segs.some(s=>s&&(s.visit||s.activity||s.timelinePath))){
    o.kinds.add('Google Timeline');
    for(const s of segs){
      const a=ms(s.startTime),b=ms(s.endTime);
      if(s.visit){const c=s.visit.topCandidate||{},p=ll(c.placeLocation);if(p){const n=goodName(c.name),own=/HOME|WORK/i.test(c.semanticType||'')||undefined;add(o,p,a,n,own);if(b>a)add(o,p,b,n,own)}}
      if(s.activity){const c=s.activity;add(o,ll(c.start),a);add(o,ll(c.end),b);const m=modeOf(c.topCandidate?.type);if(m)o.acts.push({a,b,m})}
      if(s.timelinePath)for(const q of s.timelinePath){const t=q.time?ms(q.time):a+(+q.durationMinutesOffsetFromStartTime||0)*6e4;add(o,ll(q.point),t)}
    }
    return;
  }
  if(d.timelineObjects){
    o.kinds.add('Google Takeout');
    for(const x of d.timelineObjects){
      const v=x.placeVisit,g=x.activitySegment,u=(v||g)?.duration||{};
      const a=ms(u.startTimestamp??u.startTimestampMs),b=ms(u.endTimestamp??u.endTimestampMs);
      if(v){const p=ll(v.location)||(v.centerLatE7!=null?ll({latE7:v.centerLatE7,lngE7:v.centerLngE7}):null),n=goodName(v.location?.name),own=/HOME|WORK/i.test(v.location?.semanticType||'')||undefined;add(o,p,a,n,own);if(b>a)add(o,p,b,n,own)}
      if(g){
        add(o,ll(g.startLocation),a);
        const raw=g.simplifiedRawPath?.points,w=raw||g.waypointPath?.waypoints||[];
        w.forEach((q,i)=>{const t=ms(q.timestamp??q.timestampMs);add(o,ll(q),isFinite(t)?t:a+(b-a)*(i+1)/(w.length+1))});
        add(o,ll(g.endLocation),b);const m=modeOf(g.activityType);if(m)o.acts.push({a,b,m});
      }
    }
    return;
  }
  if(Array.isArray(d.locations)&&d.locations.some(l=>l&&l.latitudeE7!=null)){
    o.kinds.add('Google Records');
    for(const l of d.locations)if(!(l.accuracy>1500))add(o,ll(l),ms(l.timestamp??l.timestampMs));
    return;
  }
  // Anything else: every object that carries a latitude and longitude
  const n=o.pts.length,stack=[[d,NaN]];
  const buf=[];
  while(stack.length){
    const[x,pt]=stack.pop();
    if(Array.isArray(x)){for(let i=x.length-1;i>=0;i--)if(x[i]&&typeof x[i]==='object')stack.push([x[i],pt]);continue}
    const T=ms(x.timestamp??x.time??x.date??x.datetime??x.startTime??x.start??x.createdAt??x.arrival??x.timestampMs),t=isFinite(T)?T:pt;
    const p=ll(x);
    if(p){const e=ms(x.endTime??x.end??x.departure);buf.push([p,t,goodName(x.name??x.title??x.place??x.city)]);if(e>t)buf.push([p,e,buf[buf.length-1][2]])}
    else{const k=Object.values(x);for(let i=k.length-1;i>=0;i--)if(k[i]&&typeof k[i]==='object')stack.push([k[i],t])}
  }
  for(const b of buf)add(o,...b);
  if(o.pts.length>n)o.kinds.add('JSON');
}
function geojson(d,o){
  o.kinds.add('GeoJSON');
  for(const f of d.features||[d]){
    const g=f.geometry||f,p=f.properties||{},T=ms(p.time??p.timestamp??p.date??p.startTime??p.Published),n=goodName(p.name??p.title??p.Name??p.location?.name);
    const ct=p.coordTimes||p.coordinateProperties?.times||p.times;
    const line=(c,tt)=>c.forEach((q,i)=>add(o,okll(q[1],q[0]),tt?ms(tt[i]):T));
    if(!g||!g.coordinates)continue;
    if(g.type==='Point')add(o,okll(g.coordinates[1],g.coordinates[0]),T,n);
    else if(g.type==='LineString'||g.type==='MultiPoint')line(g.coordinates,ct);
    else if(g.type==='MultiLineString')g.coordinates.forEach((c,i)=>line(c,ct?.[i]));
  }
}
function parseXML(t,o){
  const x=new DOMParser().parseFromString(t,'text/xml');
  const all=(e,n)=>[...e.getElementsByTagNameNS('*',n)],one=(e,n)=>all(e,n)[0]?.textContent.trim();
  const tr=[...all(x,'trkpt'),...all(x,'rtept')],wp=all(x,'wpt');
  if(tr.length||wp.length){
    o.kinds.add('GPX');
    for(const e of tr.length?tr:wp)add(o,okll(+e.getAttribute('lat'),+e.getAttribute('lon')),ms(one(e,'time')),tr.length?undefined:goodName(one(e,'name')));
    return;
  }
  for(const k of all(x,'Track')){o.kinds.add('KML');const w=all(k,'when');all(k,'coord').forEach((c,i)=>{const q=c.textContent.trim().split(/\s+/);add(o,okll(+q[1],+q[0]),ms(w[i]?.textContent))})}
  for(const p of all(x,'Placemark')){
    const c=one(p,'coordinates');if(!c)continue;o.kinds.add('KML');
    const a=ms(one(p,'begin')||one(p,'when')),b=ms(one(p,'end')),q=c.split(/\s+/).map(s=>s.split(',')),n=q.length===1?goodName(one(p,'name')):undefined;
    q.forEach((s,i)=>add(o,okll(+s[1],+s[0]),q.length>1&&b>a?a+(b-a)*i/(q.length-1):a,n));
    if(q.length===1&&b>a)add(o,okll(+q[0][1],+q[0][0]),b,n);
  }
}
function parseCSV(t,o){
  const rows=t.split(/\r?\n/).filter(Boolean),sep=[',',';','\t'].sort((a,b)=>rows[0].split(b).length-rows[0].split(a).length)[0];
  const cut=r=>{const a=[];let c='',q=0;for(const h of r){if(h==='"')q^=1;else if(h===sep&&!q){a.push(c);c=''}else c+=h}a.push(c);return a.map(s=>s.trim())};
  const h=cut(rows[0]).map(s=>s.toLowerCase()),f=re=>h.findIndex(s=>re.test(s));
  const A=f(/^lat/),B=f(/^(lon|lng|long)/),T=f(/time|date|arriv/),N=f(/name|place|city|title/);
  if(A<0||B<0)return;
  o.kinds.add('CSV');
  for(const r of rows.slice(1)){const c=cut(r);if(c[A]&&c[B])add(o,okll(+c[A],+c[B]),T<0?NaN:ms(c[T]),N<0?undefined:goodName(c[N]))}
}
// Minimal ZIP reader (Google Takeout and Apple Health both arrive zipped)
async function unzip(file){
  const tail=new DataView(await file.slice(Math.max(0,file.size-66000)).arrayBuffer());let e=tail.byteLength-22;
  while(e>=0&&tail.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw Error('This ZIP file looks incomplete. Try downloading it again.');
  const n=tail.getUint16(e+10,true),sz=tail.getUint32(e+12,true),off=tail.getUint32(e+16,true);
  if(off===0xffffffff)throw Error('This ZIP is too large to open here. Unzip it first, then choose the files inside.');
  const cd=new DataView(await file.slice(off,off+sz).arrayBuffer()),out=[];let p=0;
  for(let i=0;i<n;i++){
    const m=cd.getUint16(p+10,true),cs=cd.getUint32(p+20,true),nl=cd.getUint16(p+28,true),xl=cd.getUint16(p+30,true),cl=cd.getUint16(p+32,true),lo=cd.getUint32(p+42,true);
    const name=new TextDecoder().decode(new Uint8Array(cd.buffer,p+46,nl));p+=46+nl+xl+cl;
    if(!/\.(json|geojson|gpx|kml|csv)$/i.test(name)||/settings\.json|timeline edits|tombstones/i.test(name))continue;
    out.push({name,text:async()=>{
      const h=new DataView(await file.slice(lo,lo+30).arrayBuffer()),s=lo+30+h.getUint16(26,true)+h.getUint16(28,true),b=file.slice(s,s+cs);
      return m===0?b.text():new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    }});
  }
  // Prefer the monthly semantic files over the raw pings when both are present
  return out.some(f=>/semantic/i.test(f.name))?out.filter(f=>!/records\.json/i.test(f.name)):out;
}
async function readFiles(files,say){
  const o=newOut();let bad=0,list=[];
  for(const f of files)/\.zip$/i.test(f.name)?list.push(...await unzip(f)):list.push(f);
  for(let i=0;i<list.length;i++){
    say(`Reading ${list[i].name.split('/').pop()}${list.length>1?` (${i+1} of ${list.length})`:''}`);
    await new Promise(r=>setTimeout(r));
    if(list[i].size>480e6)throw Error('That file is over 480 MB, which is more than a browser can read at once. Export a shorter period.');
    try{parseAny(list[i].name,await list[i].text(),o)}catch(e){bad++}
  }
  if(!o.pts.length)throw Error(bad?'That file could not be read. It may be cut short or not a location export.':'No locations were found in that file. Choose a Timeline JSON, GPX, KML, GeoJSON or CSV file.');
  return tidy(o);
}
function tidy(o){
  const timed=o.pts.filter(p=>isFinite(p.t));
  o.timed=timed.length>=o.pts.length*.5&&timed.length>1;
  if(o.timed){o.pts=timed;o.pts.sort((a,b)=>a.t-b.t)}else o.pts.forEach((p,i)=>p.t=i*36e5);
  for(const p of o.pts)p.v=vec(p.lat,p.lng);
  if(o.timed)o.pts=o.pts.filter((p,i,a)=>{ // drop single-ping GPS spikes
    const q=a[i-1],r=a[i+1];if(!q||!r||p.name)return true;
    const d1=ang(q.v,p.v)*KM,d2=ang(p.v,r.v)*KM,d=ang(q.v,r.v)*KM;
    return!(d1>5&&d2>5&&d<Math.min(d1,d2)*.3&&Math.min(d1/((p.t-q.t)/36e5+.01),d2/((r.t-p.t)/36e5+.01))>300);
  });
  o.acts.sort((a,b)=>a.a-b.a);
  return o;
}
