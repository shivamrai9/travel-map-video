/* ---------- Building a trip by hand, for people without a Timeline file ----------
   Four steps: states, places, starting point, main character moments. The places come from places.js,
   and the search box also covers every city in data/cities.txt. The trip is remembered on this device only. */
(()=>{
  const YEAR=new Date().getFullYear(),STEPS=['States','Places','Start','Moments'],NOTES=['Core memory','Best sunset','Best food','Solo trip win','With my favourite people','Never felt so alive'];
  const fresh={step:0,year:YEAR,states:[],abroad:false,picks:[],home:null,back:true,sorted:false,title:''};
  let D={...fresh},wasPlaying=false;try{D={...fresh,...JSON.parse(keep.get('trip')||'{}')}}catch{}
  const dlg=$('builder'),body=$('bbody'),byCode=Object.fromEntries(STATES.map(s=>[s.code,s]));
  const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),save=()=>keep.set('trip',JSON.stringify(D));
  const land=cc=>{try{return regions?.of(cc)||cc}catch{return cc}},where=p=>p.region||(p.cc==='IN'?'India':land(p.cc));
  const active=()=>D.picks.filter(p=>p.st?D.states.includes(p.st):p.cc==='IN'||D.abroad),picked=id=>D.picks.some(p=>p.id===id);
  const title=()=>D.title.trim()||`My ${D.year}`;

  /* ----- search ----- */
  const flat=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),LOCAL=[...STATES.flatMap(s=>s.places),...ABROAD];
  function search(q,states){
    q=flat(q.trim());if(q.length<2)return[];
    const hit=n=>{n=flat(n);return n.startsWith(q)?2:n.includes(' '+q)?1:0},out=[];
    if(states)for(const s of STATES)if(hit(s.name)||flat(s.code)===q){const c=s.places[0];out.push({...c,id:'st:'+s.code,name:s.name,region:'State',ic:'p'})}
    out.push(...LOCAL.filter(p=>hit(p.name)).sort((a,b)=>hit(b.name)-hit(a.name)));
    const more=CITIES.filter(c=>hit(c.name)).sort((a,b)=>(b.cc==='IN')-(a.cc==='IN')||hit(b.name)-hit(a.name)||b.pop-a.pop);
    for(const c of more){if(out.length>=8)break;if(!out.some(p=>{const d=Math.hypot(p.lat-c.lat,p.lng-c.lng);return d<.06||(d<.4&&flat(p.name)===flat(c.name))}))out.push({id:`c:${c.name}:${c.lat},${c.lng}`,name:c.name,lat:c.lat,lng:c.lng,cc:c.cc,ic:'c',extra:true})}
    return out.slice(0,8);
  }
  function searchBox(host,label,hint,states,onpick){
    host.innerHTML=`<label class="find"><b>${label}</b><input type="text" placeholder="${hint}" autocomplete="off"></label><div class="hits"></div>`;
    const inp=host.querySelector('input'),hits=host.querySelector('.hits');let list=[];
    inp.oninput=()=>{list=search(inp.value,states);hits.innerHTML=list.map((p,i)=>`<button type="button" data-i="${i}">${placeIcon(p.ic)}<span>${esc(p.name)}<small>${esc(where(p))}</small></span></button>`).join('')||(inp.value.trim().length>1?'<p class="soft">Nothing found. Check the spelling or try the nearest town.</p>':'')};
    const take=i=>{if(!list[i])return;const p=list[i];inp.value='';inp.oninput();inp.focus();onpick(p)};
    inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();take(0)}};hits.onclick=e=>{const b=e.target.closest('button');if(b)take(+b.dataset.i)};
  }
  const slim=({id,name,lat,lng,ic,st,cc,region,extra})=>({id,name,lat,lng,ic,st,cc,region,extra});

  /* ----- steps ----- */
  const chip=p=>`<button type="button" class="chip" data-id="${esc(p.id)}" aria-pressed="${picked(p.id)}">${placeIcon(p.ic)}${esc(p.name)}</button>`;
  // Selected chips take turns between three soft colours
  const paint=()=>{[...body.querySelectorAll('.chips')].forEach(g=>[...g.querySelectorAll('.chip')].forEach((c,i)=>{c.dataset.tone=i%3}))};
  const VIEWS=[
    ()=>{
      const years=Array.from({length:12},(_,i)=>YEAR-i);if(!years.includes(D.year))D.year=YEAR;
      body.innerHTML=`<h2 id="bh" tabindex="-1">Where did you go in <select id="byear" aria-label="Year">${years.map(y=>`<option${y===D.year?' selected':''}>${y}</option>`).join('')}</select>?</h2><p class="soft">Tap every state you visited.</p>
<div class="tiles">${STATES.map(s=>`<button type="button" class="tile" style="--h:${s.hue}" data-st="${s.code}" aria-pressed="${D.states.includes(s.code)}"><b>${s.code}</b><small>${s.name}</small></button>`).join('')}<button type="button" class="tile wide" style="--h:230" data-st="*" aria-pressed="${D.abroad}"><b>Outside India</b><small>I went abroad too</small></button></div>`;
      $('byear').onchange=e=>{D.year=+e.target.value;save()};
      body.querySelector('.tiles').onclick=e=>{const b=e.target.closest('.tile');if(!b)return;const c=b.dataset.st;let on;
        if(c==='*')on=D.abroad=!D.abroad;else{on=!D.states.includes(c);D.states=on?[...D.states,c]:D.states.filter(x=>x!==c);
          if(on&&byCode[c].places.length===1&&!picked(byCode[c].places[0].id))D.picks.push(slim(byCode[c].places[0]))} // Delhi and Chandigarh are a place by themselves
        b.setAttribute('aria-pressed',on);foot()};
    },
    ()=>{
      const mine=D.picks.filter(p=>p.extra&&(p.cc==='IN'||D.abroad));
      body.innerHTML=`<h2 id="bh" tabindex="-1">Which places did you visit?</h2><p class="soft">Tap the ones you went to. Missing one? Search for it.</p><div id="bfind"></div>
${mine.length?`<section><h3>Added by you</h3><div class="chips">${mine.map(chip).join('')}</div></section>`:''}
${STATES.filter(s=>D.states.includes(s.code)).map(s=>`<section style="--h:${s.hue}"><h3><i>${s.code}</i>${s.name}</h3><div class="chips">${s.places.map(chip).join('')}</div></section>`).join('')}
${D.abroad?`<section style="--h:230"><h3>Outside India</h3><div class="chips">${ABROAD.map(chip).join('')}</div></section>`:'<button type="button" id="babroad">Add places outside India</button>'}`;
      searchBox($('bfind'),'Search any town or city','Try Hampi, Bir or Lisbon',false,p=>{
        if(p.st&&!D.states.includes(p.st))D.states.push(p.st);if(p.cc!=='IN')D.abroad=true;
        if(!picked(p.id))D.picks.push(slim(p));show(false);$('bfind').querySelector('input').focus()});
      if($('babroad'))$('babroad').onclick=()=>{D.abroad=true;show(false);body.lastElementChild.scrollIntoView({block:'nearest',behavior:'smooth'});body.lastElementChild.querySelector('button').focus({preventScroll:true})};
      body.onclick=e=>{const b=e.target.closest('.chip');if(!b||D.step!==1)return;const id=b.dataset.id,on=!picked(id);
        if(on)D.picks.push(slim(LOCAL.find(p=>p.id===id)||mine.find(p=>p.id===id)));else D.picks=D.picks.filter(p=>p.id!==id);b.setAttribute('aria-pressed',on);foot()};
      paint();
    },
    ()=>{
      const pop=['DL:Delhi','MH:Mumbai','KA:Bengaluru','TG:Hyderabad','TN:Chennai','WB:Kolkata','MH:Pune','GJ:Ahmedabad'].map(id=>LOCAL.find(p=>p.id===id));
      body.innerHTML=`<h2 id="bh" tabindex="-1">Where does your story start?</h2><p class="soft">Choose your home town or state. The film sets off from here.</p>
<div class="home">${D.home?`<svg class="pin" aria-hidden="true"><use href="#pin"/></svg><span><b>${esc(D.home.name)}</b><small>Your starting point</small></span><button type="button" id="bclear">Remove</button>`:'<span><b>No starting point yet</b><small>Without one, the film starts at your first place.</small></span>'}</div>
<div id="bfind"></div><section><h3>Popular home towns</h3><div class="chips">${pop.map(p=>`<button type="button" class="chip" data-home="${p.id}" aria-pressed="${D.home?.id===p.id}">${placeIcon('p')}${p.name}</button>`).join('')}</div></section>
<label class="chk"><input type="checkbox" id="bret"${D.back?' checked':''}${D.home?'':' disabled'}>Come back home at the end<small>The film finishes where it started.</small></label>`;
      const set=p=>{D.home=p&&slim(p);D.sorted=false;show(false)};
      searchBox($('bfind'),'Search your town or state','Try Lucknow or Kerala',true,set);if($('bclear'))$('bclear').onclick=()=>set(null);
      $('bret').onchange=e=>{D.back=e.target.checked;save()};
      body.onclick=e=>{const b=e.target.closest('[data-home]');if(b&&D.step===2){const p=pop.find(p=>p.id===b.dataset.home);set(D.home?.id===p.id?null:p)}};paint();
    },
    ()=>{
      if(!D.sorted)order();const L=active(),prev=i=>L[i-1]||D.home;
      body.innerHTML=`<h2 id="bh" tabindex="-1">Pick your main character moments</h2><p class="soft">Star the places that made your year. They get their own spotlight in the film.</p>
<ol class="trip">${D.home?`<li class="end"><svg class="pin" aria-hidden="true"><use href="#pin"/></svg><b>${esc(D.home.name)}</b><small>Start</small></li>`:''}${L.map((p,i)=>`<li data-n="${i}" class="${p.note!=null?'star':''}">
<div class="line"><span class="no">${i+1}</span><span class="nm"><b>${esc(p.name)}</b><small>${esc(where(p))}</small></span>
${prev(i)&&!same(prev(i),p)?`<select data-do="via" aria-label="How you got to ${esc(p.name)}">${[['','Auto: '+how(prev(i),{...p,via:''})],['car','Car'],['train','Train'],['plane','Plane'],['boat','Boat']].map(([v,t])=>`<option value="${v}"${(p.via||'')===v?' selected':''}>${t}</option>`).join('')}</select>`:''}
<button type="button" data-do="up" aria-label="Move ${esc(p.name)} earlier"${i?'':' disabled'}>↑</button><button type="button" data-do="down" aria-label="Move ${esc(p.name)} later"${i<L.length-1?'':' disabled'}>↓</button><button type="button" class="st" data-do="star" aria-pressed="${p.note!=null}" aria-label="Main character moment in ${esc(p.name)}">${p.note!=null?'★':'☆'}</button></div>
${p.note!=null?`<div class="note"><label><b>What made it special?</b><input type="text" data-do="note" maxlength="40" value="${esc(p.note)}" placeholder="Write a few words, or leave it empty"></label><div class="chips">${NOTES.map(n=>`<button type="button" class="chip" data-do="preset" aria-pressed="${p.note===n}">${n}</button>`).join('')}</div></div>`:''}</li>`).join('')}${D.home&&D.back?`<li class="end"><svg class="pin" aria-hidden="true"><use href="#pin"/></svg><b>${esc(D.home.name)}</b><small>Back home</small></li>`:''}</ol>
${L.length>2?'<button type="button" id="bsort">Put them in the shortest order</button>':''}
<label class="ttl"><b>Film title</b><input type="text" id="btitle" maxlength="60" value="${esc(D.title)}" placeholder="My ${D.year}"></label>`;
      const at=e=>{const li=e.target.closest('li[data-n]');return li?[+li.dataset.n,L[+li.dataset.n],e.target.closest('[data-do]')?.dataset.do]:[]};
      const again=(n,d)=>{const y=body.scrollTop;show(false);body.scrollTop=y;const q=k=>body.querySelector(`li[data-n="${n}"] [data-do="${k}"]`);const b=q(d);(b&&!b.disabled?b:q('star'))?.focus({preventScroll:true})};
      const list=body.querySelector('.trip');
      list.onclick=e=>{const[i,p,d]=at(e);if(!p)return;
        if(d==='star'){if(p.note!=null)delete p.note;else p.note='';again(i,'star')}
        else if(d==='preset'){const t=e.target.closest('button').textContent;p.note=p.note===t?'':t;again(i,'note')}
        else if(d==='up'||d==='down'){const j=i+(d==='up'?-1:1);[L[i],L[j]]=[L[j],L[i]];D.picks=[...L,...D.picks.filter(x=>!L.includes(x))];D.sorted=true;again(j,d)}};
      list.oninput=e=>{const[,p,d]=at(e);if(d==='note'){p.note=e.target.value;for(const c of e.target.closest('.note').querySelectorAll('.chip'))c.setAttribute('aria-pressed',c.textContent===p.note);save()}};
      list.onchange=e=>{const[,p,d]=at(e);if(d==='via'){p.via=e.target.value;save()}};
      if($('bsort'))$('bsort').onclick=()=>{order();show(false);$('bsort').focus()};
      $('btitle').oninput=e=>{D.title=e.target.value;save()};paint();
    }
  ];
  // Nearest place next, starting from home, or from the first place picked
  function order(){
    const L=active(),rest=[...L],out=[];let c=D.home||rest[0];
    while(rest.length){let b=0,bd=1e9;rest.forEach((p,i)=>{const d=ang(vec(c.lat,c.lng),vec(p.lat,p.lng));if(d<bd){bd=d;b=i}});c=rest.splice(b,1)[0];out.push(c)}
    D.picks=[...out,...D.picks.filter(p=>!L.includes(p))];D.sorted=false;
  }
  function problem(){
    const L=active();
    if(D.step===0)return D.states.length||D.abroad?'':'Choose at least one state';
    if(!L.length)return D.step===1?'Choose at least one place':'Go back and choose a place';
    if(D.step>=2&&route().length<2)return D.home?'Your only place is also your start. Add another.':'Add a starting point, or one more place';
    return'';
  }
  function foot(){
    const bad=problem(),L=active(),last=D.step===3,none=D.states.filter(c=>!L.some(p=>p.st===c));
    $('bnext').disabled=!!bad;$('bprev').hidden=!last;$('bprev').disabled=!!bad;$('bback').hidden=!D.step;$('bnext').textContent=last?'Create my video':'Next';
    const n=D.states.length;$('bhint').textContent=bad||[`${n} ${n===1?'state':'states'}${D.abroad?' and abroad':''}`,`${L.length} ${L.length===1?'place':'places'}${none.length?`. Nothing picked yet in ${none.slice(0,4).join(', ')}${none.length>4?' and more':''}`:''}`,D.home?`Starting from ${D.home.name}`:'',(k=>k?`${k} ${k===1?'moment':'moments'} starred`:'')(L.filter(p=>p.note!=null).length)][D.step];
    save();
  }
  function show(moved=true){
    body.onclick=null;VIEWS[D.step]();foot();
    $('steps').innerHTML=STEPS.map((s,i)=>`<li class="${i<D.step?'past':i===D.step?'now':''}"${i===D.step?' aria-current="step"':''}>${i===D.step?'<svg class="pin" aria-hidden="true"><use href="#pin"/></svg>':''}<span>${s}</span></li>`).join('');
    if(moved){body.scrollTop=0;$('bh').focus({preventScroll:true})}
  }
  /* ----- from choices to a trip the film can play ----- */
  const ISLES=new Set(['LK','MV','ID','JP','GB','PH','MU','SC','NZ','AU','SG']);
  function how(a,b){
    if(b.via)return b.via;const km=ang(vec(a.lat,a.lng),vec(b.lat,b.lng))*KM,isle=p=>p.st==='AN'||p.st==='LD';
    if(isle(a)&&isle(b)&&a.st===b.st)return'boat';if(isle(a)||isle(b))return'plane';
    if(a.cc!==b.cc&&(ISLES.has(a.cc)||ISLES.has(b.cc))&&km>60)return'plane';
    return km>450?'plane':'car';
  }
  const same=(a,b)=>a&&b&&Math.hypot(a.lat-b.lat,a.lng-b.lng)<.01;
  function route(){
    const R=[];
    const push=p=>{const q=R.at(-1);if(same(q,p)){if(p.note!=null)q.note=p.note;if(q.region==='State'&&q.home)Object.assign(q,{name:p.name,region:p.region});return}R.push({...p})};
    if(D.home)push({...D.home,home:true,via:''});active().forEach(push);if(D.home&&D.back&&R.length>1)push({...D.home,home:true,via:''});
    return R;
  }
  function data(){
    const R=route();
    return{manual:true,timed:false,label:String(D.year),acts:[],kinds:new Set(['your places']),pts:R.map((p,i)=>({t:i*36e5,lat:p.lat,lng:p.lng,v:vec(p.lat,p.lng),name:p.name,cc:p.cc,st:p.st,region:(p.home&&p.region==='State')||where(p)===p.name?(p.cc==='IN'?'India':''):where(p),home:!!p.home,moment:p.note,via:i?how(R[i-1],p):''}))};
  }
  async function finish(make){
    $('bnext').disabled=$('bprev').disabled=true;$('bhint').textContent='Getting the map ready…';
    const ok=await booted;if(!ok){$('bhint').textContent='The map could not load. Refresh the page and try again; your trip is saved.';return}
    wasPlaying=false;$('title').value=title();useData(data());$('sample').hidden=true;$('trip').textContent='Edit my trip';dlg.close();
    const n=active().length;say(`Your trip is ready: ${n} ${n===1?'place':'places'}${D.home?`, starting from ${D.home.name}`:''}.`);
    if(make)record();else{play(true);view.scrollIntoView({block:'nearest',behavior:'smooth'})}
  }
  $('bnext').onclick=()=>{if(D.step===3)return finish(true);D.step++;show()};$('bback').onclick=()=>{D.step--;show()};$('bprev').onclick=()=>finish(false);$('bclose').onclick=()=>dlg.close();
  $('trip').onclick=()=>{if(state.busy)return;wasPlaying=state.play;play(false);dlg.showModal();show()};
  dlg.addEventListener('close',()=>{if(wasPlaying)play(true);wasPlaying=false});
})();
