/* ---------- The app ---------- */
const $=i=>document.getElementById(i),IMG={};let BIG=[];
const view=$('view'),state={data:null,S:null,cam:null,T:0,play:false,busy:false};let painter,raf=0,prev=0;
const SHAPES={'9:16':[9,16],'16:9':[16,9],'1:1':[1,1],'4:5':[4,5]};
/* Car, train and plane pickers, built from MODELS in models3d.js, with a picture of each model. The last choice is remembered on this device. */
const keep={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
for(const[mode,box]of[['car','cars'],['train','trains'],['plane','planes']]){
  const saved=keep.get('vehicle-'+mode),all=MODELS[mode],first=saved in all?saved:Object.keys(all)[0];
  $(box).innerHTML=Object.entries(all).map(([k,v])=>`<label title="${v.hint}"><input type="radio" name="${mode}" value="${k}"${k===first?' checked':''}><span><img src="models/thumbs/${v.file}.png" alt="" onerror="this.remove()">${v.name}<small>${v.hint}</small></span></label>`).join('');
  M3.load(mode,first);
}
$('credits').textContent=Object.values(MODELS).flatMap(Object.values).map(v=>`${v.name} (${v.hint}) by ${v.by}, ${v.lic}`).join('. ')+'. Models from Poly Pizza (poly.pizza) and the Khronos glTF Sample Assets. Drawn with three.js.';
const opt=()=>({car:pick('car'),train:pick('train'),plane:pick('plane'),face:FACE.c,faceOnly:!!FACE.c&&$('faceOnly').checked,style:pick('style'),color:pick('color'),title:$('title').value.trim(),borders:$('borders').checked,labels:$('labels').checked,streets:$('streets').checked,miles:$('miles').checked});
const pick=n=>document.querySelector(`input[name=${n}]:checked`).value;
const size=s=>{const[a,b]=SHAPES[pick('shape')],k=s/Math.min(a,b);return[a*k,b*k].map(n=>Math.round(n/2)*2)};
const say=(t,bad)=>{$('msg').textContent=t;$('msg').className=bad?'bad':''};
const localDay=(s,add=0)=>{if(!s)return 0;const[y,m,d]=s.split('-').map(Number);return+new Date(y,m-1,d+add)};
const iso=t=>{const d=new Date(t);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const clock=s=>{const t=Math.round(s*10)/10;return`${t/60|0}:${String(Math.floor(t%60)).padStart(2,"0")}`};

function rebuild(restart=true){
  const f=state.S?state.T/state.S.total:0;
  const S=makeStory(state.data,{from:localDay($('from').value),to:localDay($('to').value,1),detail:+$('detail').value,dive:$('dive').checked&&$('streets').checked&&Tiles.ok,length:+$('length').value});
  if(!S){say('There are not enough locations between those dates. Widen the range.',true);return false}
  state.S=S;nameSites(S);reframe();state.T=restart?0:f*S.total;
  $('sum').textContent=`${S.stops.filter(s=>s.real).length} stops, ${S.legs.length} ${S.legs.length===1?'journey':'journeys'}, ${clock(S.total)} long`;const D=$('dive').checked&&$('streets').checked&&Tiles.ok&&!S.dive;$('dnote').textContent=D?'Too many stops for this length. Show fewer stops or choose a longer video.':'Flies down to the streets of every place you stopped.';
  draw();return true;
}
/* Google's phone export has no place names. Stops inside a city get one from the list in places.js or, with street maps on, from the map. */
function nameSites(S){
  const todo=S.stops.filter(s=>s.site&&!s.named);
  const put=(s,n)=>{if(n){s.place=n;s.named=true}};
  for(const s of todo)put(s,SPOTS.map(p=>[Math.hypot(p.lat-s.lat,(p.lng-s.lng)*Math.cos(s.lat*RAD)),p.name]).filter(([d])=>d<.0035).sort((a,b)=>a[0]-b[0])[0]?.[1]);
  const count=()=>S.stats.places=new Set(S.stops.filter(s=>s.real&&!s.home).map(s=>s.place).filter(Boolean)).size;count();
  const rest=$('streets').checked&&Tiles.ok?todo.filter(s=>!s.named):[];
  S.naming=Promise.all(rest.map(s=>Tiles.spotName(s.lat,s.lng).then(n=>put(s,n),()=>{}))).then(()=>{count();if(rest.length&&state.S===S&&!state.busy&&!state.play)draw()});
}
function reframe(){
  const small=Math.min(720,Math.round(Math.min(view.parentElement.clientWidth,900)*Math.min(devicePixelRatio||1,2))),[W,H]=size(Math.max(360,small));
  if(!painter)painter=new Painter(view,W,H);else if(painter.W!==W||painter.H!==H){view.width=painter.W=W;view.height=painter.H=H}
  view.parentElement.style.setProperty('--ar',W/H);state.cam=makeCamera(state.S,W,H,$('streets').checked&&Tiles.ok);
}
function draw(){
  if(!state.S||state.busy)return;painter.frame(state.S,state.cam(state.T),state.T,opt());
  $('seek').value=state.T/state.S.total*1000;$('time').textContent=`${clock(state.T)} / ${clock(state.S.total)}`;
}
function tick(n){
  if(!state.play)return;const d=clamp((n-prev)/1000,0,.1);prev=n;state.T+=d;
  if(state.T>=state.S.total){state.T=state.S.total-.001;draw();return play(false)}
  draw();if(Tiles.ok&&$('streets').checked){const st=stateAt(state.S,state.T),q=state.S.stops[st.leg!=null?st.leg+1:st.stop+1];if(q&&state.next!==q){state.next=q;Tiles.want(state.cam(q.a+.4),opt())}for(const a of[1.6,.7])Tiles.want(state.cam(Math.min(state.T+a,state.S.total-.01)),opt())} // load just ahead of the camera
  raf=requestAnimationFrame(tick);
}
function play(on){
  if(on&&(!state.S||state.busy))return;if(on&&state.T>=state.S.total-.01)state.T=0;
  state.play=on;cancelAnimationFrame(raf);$('play').textContent=on?'Pause':'Play';if(on){prev=performance.now();raf=requestAnimationFrame(tick)}
}
async function take(files){
  if(!files.length||state.busy||Loader.busy)return;play(false);say('');
  try{
    await Loader.open();const d=await readFiles([...files],Loader.say);if(!useData(d)){Loader.close();return}
    await Loader.prepare(d,`${d.pts.length.toLocaleString('en-US')} locations`);Loader.close();
    say(`Loaded ${d.pts.length.toLocaleString('en-US')} locations from ${[...d.kinds].join(', ')||'your file'}.${d.timed?'':' No dates were found, so the points play in file order.'}`);
    $('sample').hidden=true;$('trip').textContent=NOFILE;play(true);view.scrollIntoView({block:'nearest',behavior:'smooth'});
  }catch(e){Loader.close();say(e.message||'That file could not be read.',true);$('msg').scrollIntoView({block:'nearest'})}
}
function useData(d){
  state.data=d;$('dates').hidden=!d.timed;$('stopsRow').hidden=!!d.manual;$('from').value=$('to').value='';
  if(d.timed){$('from').min=$('to').min=iso(d.pts[0].t);$('from').max=$('to').max=iso(d.pts.at(-1).t);$('from').value=$('from').min;$('to').value=$('to').max;}
  $('detail').value=3;$('length').value='0';return rebuild();
}
/* ---------- Video: every frame is rendered and encoded, so the file is smooth on any phone ---------- */
const breathe=()=>new Promise(r=>{const c=new MessageChannel;c.port1.onmessage=()=>r();c.port2.postMessage(0)});
async function codecFor(w,h,fps,rate){
  if(typeof VideoEncoder==='undefined')return null;
  for(const[c,m]of[['avc1.640033','avc'],['avc1.64002a','avc'],['avc1.4d0033','avc'],['avc1.42e033','avc'],['avc1.42e02a','avc'],['vp09.00.51.08','vp9']])for(const hw of['no-preference','prefer-software']){
    const k={codec:c,width:w,height:h,bitrate:rate,framerate:fps,hardwareAcceleration:hw,latencyMode:'quality'};if(m==='avc')k.avc={format:'avc'};
    try{if((await VideoEncoder.isConfigSupported(k)).supported)return{k,m}}catch{}
  }
  return null;
}
let cancel=false,made=null;
const NOFILE=$('trip').textContent;
async function record(){
  if(state.busy||!state.S)return;play(false);state.busy=true;cancel=false;Studio.open(state.S);$('make').disabled=true;document.querySelector('form').inert=true;$('play').disabled=$('seek').disabled=true;
  if(made){URL.revokeObjectURL(made.url);made=null}
  const fps=+$('fps').value,[W,H]=size(+$('quality').value),S=state.S,o=opt(),rate=Math.round(W*H*fps*(fps>30?.15:.2)),cv=document.createElement('canvas');let P,lock;
  const bar=(f,t)=>Studio.at(f,t,S);let done=false,fail=false;
  try{
    try{lock=await navigator.wakeLock?.request('screen')}catch{}
    bar(0,'Loading the vehicles…');await Promise.all([M3.ready(o),S.naming]); // every frame needs the chosen models
    P=new Painter(cv,W,H);const cam=makeCamera(S,W,H,o.streets&&Tiles.ok),N=Math.floor(S.total*fps),c=await codecFor(W,H,fps,rate);let blob,ext='mp4';
    const paint=async i=>{const T=i/fps,k=cam(T);if(o.streets&&Tiles.ok){await Tiles.ready(k,o)}P.frame(S,k,T,o)};
    if(c){
      const target=new Mp4Muxer.ArrayBufferTarget,mux=new Mp4Muxer.Muxer({target,video:{codec:c.m,width:W,height:H,frameRate:fps},fastStart:'in-memory'});let fail=null;
      const enc=new VideoEncoder({output:(a,b)=>mux.addVideoChunk(a,b),error:e=>fail=e});enc.configure(c.k);const t0=performance.now();
      for(let i=0;i<N;i++){
        if(cancel||fail)break;if(i%15===0&&o.streets)Tiles.ahead(S,cam,o,i/fps);await paint(i);
        const f=new VideoFrame(cv,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});enc.encode(f,{keyFrame:i%(fps*2)===0});f.close();
        while(enc.encodeQueueSize>5&&!fail)await new Promise(r=>setTimeout(r,2));
        if(i%6===0){Studio.show(cv);const left=(performance.now()-t0)/(i+1)*(N-i-1)/1000;bar((i+1)/N,`${Math.floor((i+1)/N*100)}%${i>20?`, about ${left>90?Math.round(left/60)+' min':Math.max(1,Math.round(left))+' s'} left`:''}`);await breathe()}
      }
      if(fail)throw fail;if(cancel){enc.close();return}
      await enc.flush();enc.close();mux.finalize();blob=new Blob([target.buffer],{type:'video/mp4'});
    }else{ // older browsers: record in real time
      if(!cv.captureStream||typeof MediaRecorder==='undefined')throw Error('This browser cannot make videos. Open the page in an up-to-date Chrome, Edge or Safari.');
      const type=['video/mp4','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))||'';ext=/mp4/.test(type)?'mp4':'webm';
      await paint(0);const rec=new MediaRecorder(cv.captureStream(fps),{mimeType:type,videoBitsPerSecond:rate}),parts=[];rec.ondataavailable=e=>parts.push(e.data);const done=new Promise(r=>rec.onstop=r);rec.start(500);const t0=performance.now();
      for(;;){const T=(performance.now()-t0)/1000;if(cancel||T>=S.total)break;await paint(T*fps);Studio.show(cv);bar(T/S.total,`${Math.floor(T/S.total*100)}%, recording live`);await new Promise(requestAnimationFrame)}
      rec.stop();await done;if(cancel)return;blob=new Blob(parts,{type:type||'video/webm'});
    }
    const name=((o.title||'My travels').normalize('NFKD').replace(/[^\p{L}\p{N} _-]/gu,'').trim()||'My travels')+'.'+ext;
    made={blob,name,url:URL.createObjectURL(blob)};$('film').src=made.url;$('save').href=made.url;$('save').download=name;$('meta').textContent=`${W} × ${H}, ${clock(S.total)}, ${(blob.size/1048576).toFixed(1)} MB`;
    done=true;Studio.done();offerSave(made);
  }catch(e){say('The video stopped: '+(e.message||e)+' Try 720p or a shorter length.',true);fail=true}
  finally{P?.free();try{lock?.release()}catch{}state.busy=false;if(!done)Studio.close();if(fail)$('msg').scrollIntoView({block:'nearest'});$('make').disabled=$('play').disabled=$('seek').disabled=false;document.querySelector('form').inert=false;draw()}
}
/* ---------- Sample trip, in the same format Google Maps exports ---------- */
function sampleTrip(){
  const P=[['Delhi',28.61,77.21,0,1],['Agra',27.18,78.02,1.2,2],['Jaipur',26.91,75.79,3.2,5,'IN_PASSENGER_VEHICLE'],['Mumbai',19.08,72.88,5.2,7,'FLYING'],['Dubai',25.2,55.27,7.3,9,'FLYING'],['Istanbul',41.01,28.98,9.3,12,'FLYING'],['Athens',37.98,23.73,12.2,14,'FLYING'],['Santorini',36.42,25.43,14.4,17,'IN_FERRY'],['Rome',41.9,12.5,17.3,20,'FLYING'],['Florence',43.77,11.26,20.1,22,'IN_TRAIN'],['Milan',45.46,9.19,22.1,23,'IN_TRAIN'],['Zurich',47.38,8.54,23.2,25,'IN_TRAIN'],['Paris',48.86,2.35,25.2,29,'IN_TRAIN'],['London',51.51,-.13,29.2,32,'IN_TRAIN'],['New York',40.71,-74.01,32.4,37,'FLYING'],['Tokyo',35.68,139.69,38,43,'FLYING'],['Delhi',28.61,77.21,43.5,44.5,'FLYING']];
  const t0=Date.UTC(2026,3,4,4),at=d=>new Date(t0+d*864e5).toISOString(),g=p=>`geo:${p[1]},${p[2]}`,o=[];
  P.forEach((p,i)=>{const q=P[i-1];if(q)o.push({startTime:at(q[4]),endTime:at(p[3]),activity:{start:g(q),end:g(p),topCandidate:{type:p[5]||'IN_PASSENGER_VEHICLE'}}});o.push({startTime:at(p[3]),endTime:at(p[4]),visit:{topCandidate:{placeLocation:g(p),name:p[0]}}})});
  return o;
}
function connect(){$('snote').textContent='Connecting to the street map…';$('retry').hidden=true;Tiles.ok=null;Tiles.probe()}
Tiles.changed=()=>{const ok=Tiles.ok;$('snote').textContent=ok?'Connected. Shows the areas you visited using OpenFreeMap.':`Could not reach the street map (${Tiles.err}). Check that you are online, then try again.`;$('retry').hidden=ok;$('dive').disabled=!ok;if(ok&&state.S&&!state.busy)rebuild(false)};
/* ---------- Start ---------- */
const load=n=>new Promise(r=>{const i=new Image;i.onload=()=>r(i);i.onerror=()=>r(null);i.src=`images/${n}.jpg`});
const grab=async(f,as)=>{const r=await fetch('data/'+f);if(!r.ok)throw Error(f+' is missing');return r[as]()};
const booted=(async()=>{
  const[cities,w110,w50]=await Promise.all([grab('cities.txt','text'),grab('countries-110m.json','json'),grab('countries-50m.json','json')]);
  loadCities(cities.trim());BIG=CITIES.filter(c=>c.pop>=15e4).sort((a,b)=>b.pop-a.pop);
  loadGeo(w110,w50);
  [IMG.day,IMG.night,IMG.topo]=await Promise.all(['earth-day','earth-night','earth-relief'].map(load));
  await Promise.race([Promise.all(['500 20px Archivo','600 20px Archivo','700 20px Archivo','800 20px Archivo'].map(f=>document.fonts.load(f))).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
  const o=newOut();parseJSON(sampleTrip(),o);useData(tidy(o));$('boot').remove();
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches&&!$('builder').open)play(true);
connect();
  return true;
})().catch(e=>{$('boot').textContent=location.protocol==='file:'?'Open this through a web server. See README.md.':'The map could not load. Refresh the page to try again.';console.error(e)});
$('file').onchange=e=>{take(e.target.files).then(()=>e.target.value='')};
addEventListener('dragover',e=>{e.preventDefault();document.body.classList.add('over')});addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('over')});
addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('over');take(e.dataTransfer.files)});
$('play').onclick=()=>play(!state.play);view.onclick=()=>play(!state.play);
$('seek').oninput=e=>{play(false);if(state.S){state.T=e.target.value/1000*state.S.total;if(state.T>=state.S.total)state.T-=.001;draw()}};
for(const i of['from','to','detail','length'])$(i).onchange=()=>{if(rebuild()){say('');play(true)}};
$('streets').onchange=$('dive').onchange=()=>{if(state.S)rebuild(false);if(!Tiles.ok)connect()};addEventListener('online',()=>connect());$('retry').onclick=()=>connect();
Tiles.redraw=0;setInterval(()=>{if(!state.play&&!state.busy&&state.S&&Tiles.act){draw()}if(state.S&&!state.busy&&$('streets').checked)Tiles.ahead(state.S,state.cam,opt(),state.T)},300);
for(const e of document.querySelectorAll('[name=shape]'))e.onchange=()=>{if(state.S){reframe();draw()}};
for(const e of document.querySelectorAll('[name=style],[name=color],#borders,#labels,#miles'))e.onchange=draw;
for(const e of document.querySelectorAll('[name=car],[name=train],[name=plane]'))e.onchange=()=>{keep.set('vehicle-'+e.name,e.value);draw();M3.load(e.name,e.value).then(()=>{if(!state.play)draw()})};$('title').oninput=draw;
/* Your photo: it leads the route in the video. Cropped to a circle here (zoom, and drag to centre). It never leaves
   the device: a small copy (at most 640 px) and the crop are kept in this browser so it is still there next time. */
const FACE={src:null,z:1,x:0,y:0,c:null};
function faceCrop(){
  const v=$('faceView'),g=v.getContext('2d');g.clearRect(0,0,v.width,v.height);
  const on=!!FACE.src;for(const id of['faceZoomRow','faceDel','faceOnlyRow'])$(id).hidden=!on;$('faceBtn').textContent=on?'Change photo':'Add your photo';v.classList.toggle('on',on);
  v.setAttribute('aria-label',on?'Your photo, as it will lead the route':'No photo yet');
  if(!on){FACE.c=null;draw();return}
  const im=FACE.src,s=Math.min(im.width,im.height)/FACE.z,mx=(im.width-s)/2,my=(im.height-s)/2;
  FACE.x=clamp(FACE.x,-1,1);FACE.y=clamp(FACE.y,-1,1);const sx=mx+FACE.x*mx,sy=my+FACE.y*my;
  const c=FACE.c||document.createElement('canvas');c.width=c.height=256;c.getContext('2d').drawImage(im,sx,sy,s,s,0,0,256,256);FACE.c=c;
  g.save();g.beginPath();g.arc(v.width/2,v.height/2,v.width/2,0,7);g.clip();g.drawImage(c,0,0,v.width,v.height);g.restore();draw();
}
const faceKeep=()=>{if(!FACE.src)return keep.set('face','');try{keep.set('face',JSON.stringify({img:FACE.src.toDataURL('image/jpeg',.86),z:FACE.z,x:FACE.x,y:FACE.y}))}catch{}};
function faceLoad(url,set){const im=new Image;im.onload=()=>{const k=Math.min(1,640/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);FACE.src=c;Object.assign(FACE,set||{z:1,x:0,y:0});$('faceZoom').value=FACE.z;$('faceNote').textContent='Your face leads the route in the video. Drag the photo to centre it. It stays on this device.';faceCrop();if(!set)faceKeep();if(url.startsWith('blob:'))URL.revokeObjectURL(url)};
  im.onerror=()=>{$('faceNote').textContent='That photo could not be opened here. Try a JPG or PNG (iPhone HEIC photos open in Safari, not in every browser).';if(url.startsWith('blob:'))URL.revokeObjectURL(url)};im.src=url}
$('faceFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)faceLoad(URL.createObjectURL(f))};
$('faceZoom').oninput=e=>{FACE.z=+e.target.value;faceCrop()};$('faceZoom').onchange=faceKeep;
$('faceDel').onclick=()=>{FACE.src=null;$('faceOnly').checked=false;faceCrop();faceKeep();$('faceFile').focus()};
$('faceOnly').onchange=()=>{keep.set('faceOnly',$('faceOnly').checked?'1':'');draw()};$('faceOnly').checked=keep.get('faceOnly')==='1';
{const v=$('faceView');let d=null;v.onpointerdown=e=>{if(!FACE.src)return;d={x:e.clientX,y:e.clientY,fx:FACE.x,fy:FACE.y};v.setPointerCapture(e.pointerId)};
 v.onpointermove=e=>{if(!d)return;const r=v.getBoundingClientRect(),im=FACE.src,sq=Math.min(im.width,im.height)/FACE.z,px=sq/r.width,mx=(im.width-sq)/2,my=(im.height-sq)/2; // photo pixels per screen pixel; room to move each way
   if(mx>0)FACE.x=d.fx-(e.clientX-d.x)*px/mx;if(my>0)FACE.y=d.fy-(e.clientY-d.y)*px/my;faceCrop()};
 v.onpointerup=v.onpointercancel=()=>{if(d){d=null;faceKeep()}}}
try{const f=JSON.parse(keep.get('face')||'null');if(f?.img)faceLoad(f.img,{z:f.z||1,x:f.x||0,y:f.y||0})}catch{}
document.querySelector('form').onsubmit=e=>e.preventDefault();
$('make').onclick=record;$('stop').onclick=()=>{cancel=true;$('stop').disabled=true;$('say').textContent='Stopping…'};
/* Keeping the finished video. On iPhone and iPad a download lands in the Files app, not Photos, and a download that
   no tap started is often blocked, so there the share sheet ("Save Video" puts it in Photos) is the main button and
   nothing downloads by itself. Elsewhere the file downloads at once, and Share is offered where the browser has it. */
const APPLE_TOUCH=/iP(hone|ad|od)/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
function offerSave(m){
  m.file=new File([m.blob],m.name,{type:m.blob.type});let can=false;try{can=!!navigator.canShare?.({files:[m.file]})}catch{}
  const save=$('save'),share=$('share'),tip=$('savetip');share.hidden=!can;tip.hidden=true;
  if(APPLE_TOUCH&&can){
    share.textContent='Save to Photos';share.className='main';save.before(share);save.textContent='Save to Files';save.className='btn';
    tip.textContent='In the menu that opens, tap Save Video. It goes to your Photos, ready for Instagram.';tip.hidden=false;share.focus();
  }else{
    share.textContent='Share or save to photos';share.className='';save.after(share);save.textContent='Download video';save.className='btn main';
    if(APPLE_TOUCH){tip.textContent='To put it in Photos: tap Download video, open the Files app, open the video, then tap Share and Save Video.';tip.hidden=false}
    else save.click();
  }
}
// called straight from the tap, with the file made in advance: iOS refuses to share once the tap is "used up"
$('share').onclick=()=>{navigator.share({files:[made.file]}).catch(e=>{if(e?.name!=='AbortError'){$('savetip').textContent='Sharing did not work here. Use '+$('save').textContent+' instead.';$('savetip').hidden=false}})};
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(state.S&&!state.busy){reframe();draw()}},200)});
