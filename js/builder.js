/* ---------- Building a trip by hand, for people without a Timeline file ----------
   Four steps: states, places, starting point, then the route in order (repeat visits, travel modes, main character
   moments). The places come from places.js,
   and the search box also covers every city in data/cities.txt. The trip is remembered on this device only. */
(()=>{
  const YEAR=new Date().getFullYear(),STEPS=['States','Places','Start','Route'],NOTES=['Core memory','Best sunset','Best food','Solo trip win','With my favourite people','Never felt so alive'];
  const fresh={step:0,year:YEAR,states:[],abroad:false,picks:[],home:null,back:true,sorted:false,title:''};
  // D.picks is the route in order. A place can be in it more than once (a repeat visit); each visit has its own key k.
  const uid=()=>Math.random().toString(36).slice(2,10);
  let D={...fresh},wasPlaying=false,adding=null,armed=false,lastK=null; // adding: which gap has its add-a-stop box open
  try{D={...fresh,...JSON.parse(keep.get('trip')||'{}')}}catch{}
  for(const p of D.picks)p.k??=uid();
  if(D.picks.length)Photos.tidy(new Set(D.picks.flatMap(p=>p.pics||[])));
  const dlg=$('builder'),body=$('bbody'),byCode=Object.fromEntries(STATES.map(s=>[s.code,s]));
  const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),save=()=>keep.set('trip',JSON.stringify(D));
  const land=cc=>{try{return regions?.of(cc)||cc}catch{return cc}},where=p=>p.region||(p.cc==='IN'?'India':land(p.cc));
  // Visits back home (hm) stay while that place is still home; others follow the chosen states
  const active=()=>D.picks.filter(p=>p.hm?D.home?.id===p.id:p.st?D.states.includes(p.st):p.cc==='IN'||D.abroad),picked=id=>D.picks.some(p=>p.id===id);
  // Repeat visits: every visit after the first, where starting at home counts as the first visit there
  const places=L=>new Set(L.map(p=>p.id)).size,repeats=L=>L.length-places(L)+(D.home&&L.some(p=>p.id===D.home.id)?1:0),nth=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
  const title=()=>D.title.trim()||`My ${D.year}`;

  /* ----- dates: optional, a month or a month and day. p.on={m:0 to 12 (12 is January of the next year), d:0 when only the month is known} ----- */
  const MONTHS=Array.from({length:12},(_,m)=>new Date(2024,m,1).toLocaleDateString('en-GB',{month:'long'}));
  const daysIn=m=>new Date(D.year,m+1,0).getDate(),day=p=>Math.min(p.on.d,daysIn(p.on.m)),from=p=>+new Date(D.year,p.on.m,day(p)||1),until=p=>+new Date(D.year,p.on.m,day(p)||daysIn(p.on.m));
  const dated=L=>L.filter(p=>p.on),clash=L=>{const s=new Set;let q=null;for(const p of dated(L)){if(q&&from(q)>until(p))s.add(p);else q=p}return s}; // stops dated before the one they follow
  // Date order. A stop without a date stays with the dated stop it follows.
  function byDate(L){const G=[[]];for(const p of L)p.on?G.push([p]):G.at(-1).push(p);const first=G.shift();return[...first,...G.sort((a,b)=>from(a[0])-from(b[0])).flat()]}
  const when=(p,i,bad)=>`<div class="when${bad?' bad':''}"><select data-do="mon" aria-label="Month you were in ${esc(p.name)}"><option value="">Add a date</option>${[...MONTHS,`January ${D.year+1}`].map((t,m)=>`<option value="${m}"${p.on?.m===m?' selected':''}>${t}</option>`).join('')}</select>${p.on?`<select data-do="day" aria-label="Day you were in ${esc(p.name)}"><option value="0">Any day</option>${Array.from({length:daysIn(p.on.m)},(_,d)=>`<option${day(p)===d+1?' selected':''}>${d+1}</option>`).join('')}</select>`:''}${bad?'<span>Earlier than the stop before</span>':''}</div>`;

  /* ----- photos: optional, up to two for each stop. p.pics holds their ids; the pictures are in photos.js ----- */
  const shots=p=>{const n=p.pics?.length||0;return`<div class="shots">${(p.pics||[]).map((id,j)=>`<button type="button" class="shot" data-do="unpic" data-pic="${esc(id)}" aria-label="Remove photo ${j+1} of ${esc(p.name)}"><img alt=""><i aria-hidden="true">✕</i></button>`).join('')}${n<Photos.MAX?`<label class="btn addpic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>${n?'Add another':'Add photos'}<input class="vh" type="file" accept="image/*" multiple data-do="pics" aria-label="Add photos of ${esc(p.name)}"></label>`:''}</div>`};

  /* ----- search ----- */
  const flat=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),LOCAL=[...STATES.flatMap(s=>s.places),...SPOTS,...ABROAD];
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
  const slim=({id,name,lat,lng,ic,st,cc,region,extra})=>({id,name,lat,lng,ic,st,cc,region,extra,k:uid()});

  /* ----- steps ----- */
  const chip=p=>`<button type="button" class="chip" data-id="${esc(p.id)}" aria-pressed="${picked(p.id)}">${placeIcon(p.ic)}${esc(p.name)}</button>`;
  // Selected chips take turns between three soft colours
  const paint=()=>{[...body.querySelectorAll('.chips')].forEach(g=>[...g.querySelectorAll('.chip')].forEach((c,i)=>{c.dataset.tone=i%3}))};
  // Well-known spots inside a city, shown once that city (or one of its spots) is picked
  const inside=s=>s.places.map(c=>[c,SPOTS.filter(p=>p.city===c.id)]).filter(([c,L])=>L.length&&(picked(c.id)||L.some(p=>picked(p.id)))).map(([c,L])=>`<h4>Inside ${esc(c.name)}</h4><div class="chips">${L.map(chip).join('')}</div>`).join('');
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
${STATES.filter(s=>D.states.includes(s.code)).map(s=>`<section style="--h:${s.hue}"><h3><i>${s.code}</i>${s.name}</h3><div class="chips">${s.places.map(chip).join('')}</div>${inside(s)}</section>`).join('')}
${D.abroad?`<section style="--h:230"><h3>Outside India</h3><div class="chips">${ABROAD.map(chip).join('')}</div></section>`:'<button type="button" id="babroad">Add places outside India</button>'}`;
      searchBox($('bfind'),'Search any town, city or famous spot','Try Hampi, India Gate or Lisbon',false,p=>{
        if(p.st&&!D.states.includes(p.st))D.states.push(p.st);if(p.cc!=='IN')D.abroad=true;
        if(!picked(p.id))D.picks.push(slim(p));show(false);$('bfind').querySelector('input').focus()});
      if($('babroad'))$('babroad').onclick=()=>{D.abroad=true;show(false);body.lastElementChild.scrollIntoView({block:'nearest',behavior:'smooth'});body.lastElementChild.querySelector('button').focus({preventScroll:true})};
      body.onclick=e=>{const b=e.target.closest('.chip');if(!b||D.step!==1)return;const id=b.dataset.id,on=!picked(id);
        if(on)D.picks.push(slim(LOCAL.find(p=>p.id===id)||mine.find(p=>p.id===id)));else D.picks=D.picks.filter(p=>p.id!==id);b.setAttribute('aria-pressed',on);
        if(SPOTS.some(p=>p.city===id||p.id===id)){const y=body.scrollTop;show(false);body.scrollTop=y;[...body.querySelectorAll('.chip')].find(c=>c.dataset.id===id)?.focus({preventScroll:true})}else foot()};
      paint();
    },
    ()=>{
      const pop=['DL:Delhi','MH:Mumbai','KA:Bengaluru','TG:Hyderabad','TN:Chennai','WB:Kolkata','MH:Pune','GJ:Ahmedabad'].map(id=>LOCAL.find(p=>p.id===id));
      body.innerHTML=`<h2 id="bh" tabindex="-1">Where does your story start?</h2><p class="soft">Choose your home town or state. The film sets off from here.</p>
<div class="home">${D.home?`<svg class="pin" aria-hidden="true"><use href="#pin"/></svg><span><b>${esc(D.home.name)}</b><small>Your starting point</small></span><button type="button" id="bclear">Remove</button>`:'<span><b>No starting point yet</b><small>Without one, the film starts at your first place.</small></span>'}</div>
<div id="bfind"></div><section><h3>Popular home towns</h3><div class="chips">${pop.map(p=>`<button type="button" class="chip" data-home="${p.id}" aria-pressed="${D.home?.id===p.id}">${placeIcon('p')}${p.name}</button>`).join('')}</div></section>
<label class="chk"><input type="checkbox" id="bret"${D.back?' checked':''}${D.home?'':' disabled'}>Come back home at the end<small>The film finishes where it started.</small></label>`;
      const set=p=>{D.home=p&&slim(p);D.picks=D.picks.filter(x=>!x.hm||x.id===D.home?.id);D.sorted=false;show(false)};
      searchBox($('bfind'),'Search your town or state','Try Lucknow or Kerala',true,set);if($('bclear'))$('bclear').onclick=()=>set(null);
      $('bret').onchange=e=>{D.back=e.target.checked;save()};
      body.onclick=e=>{const b=e.target.closest('[data-home]');if(b&&D.step===2){const p=pop.find(p=>p.id===b.dataset.home);set(D.home?.id===p.id?null:p)}};paint();
    },
    ()=>{
      if(!D.sorted&&!repeats(active())&&!dated(active()).length)order();const L=active(),prev=i=>L[i-1]||D.home,next=i=>L[i]||(D.home&&D.back?D.home:null);
      const late=clash(L),nDated=dated(L).length,seen={};if(D.home)seen[D.home.id]=1;const visit=L.map(p=>seen[p.id]=(seen[p.id]||0)+1);
      // Places already in the trip, for a repeat visit in one tap. Not the stop just before or after the gap: that would be the same place twice in a row.
      const known=()=>{const m=new Map;if(D.home)m.set(D.home.id,{...D.home,hm:true});for(const p of L)if(!m.has(p.id))m.set(p.id,p);return[...m.values()]};
      const gap=i=>{
        const a=prev(i),b=next(i),open=adding===i,opts=known().filter(p=>!same(p,a)&&!same(p,b));
        const spot=a&&b?`between ${a.name} and ${b.name}`:a?`after ${a.name}`:b?`before ${b.name}`:'';
        return`<li class="gap"><button type="button" class="addstop" data-at="${i}" aria-expanded="${open}" aria-label="${open?'Close':'Add a stop'} ${esc(spot)}"><span aria-hidden="true">${open?'×':'+'}</span>${open?'Close':'Add a stop here'}</button></li>`+
          (open?`<li class="addbox"><h4>Add a stop ${esc(spot)}</h4>${opts.length?`<p class="soft">Been here before? Tap it.</p><div class="chips">${opts.map(p=>`<button type="button" class="chip" data-again="${esc(p.id)}" aria-label="Add ${esc(p.name)} here">${placeIcon(p.ic||'p')}${esc(p.name)}${p.hm?'<small>home</small>':''}</button>`).join('')}</div>`:''}<div id="bfind2"></div></li>`:'');
      };
      const row=(p,i)=>`<li data-n="${i}" class="${[p.note!=null?'star':'',visit[i]>1?'repeat':'',p.k===lastK?'fresh':''].join(' ').trim()}">
<div class="line"><span class="grip" aria-hidden="true" title="Drag to move"><svg viewBox="0 0 10 16"><circle cx="2.5" cy="3" r="1.6"/><circle cx="7.5" cy="3" r="1.6"/><circle cx="2.5" cy="8" r="1.6"/><circle cx="7.5" cy="8" r="1.6"/><circle cx="2.5" cy="13" r="1.6"/><circle cx="7.5" cy="13" r="1.6"/></svg></span><span class="no">${i+1}</span><span class="nm"><b>${esc(p.name)}${visit[i]>1?` <span class="again">${nth(visit[i])} visit</span>`:''}</b><small>${esc(where(p))}</small></span>
${prev(i)&&!same(prev(i),p)?`<select data-do="via" aria-label="How you got to ${esc(p.name)}">${[['','Auto: '+how(prev(i),{...p,via:''})],['car','Car'],['train','Train'],['plane','Plane'],['boat','Boat'],['walk','Walk']].map(([v,t])=>`<option value="${v}"${(p.via||'')===v?' selected':''}>${t}</option>`).join('')}</select>`:''}
<button type="button" data-do="up" aria-label="Move ${esc(p.name)} earlier"${i?'':' disabled'}>↑</button><button type="button" data-do="down" aria-label="Move ${esc(p.name)} later"${i<L.length-1?'':' disabled'}>↓</button><button type="button" class="st" data-do="star" aria-pressed="${p.note!=null}" aria-label="Main character moment in ${esc(p.name)}">${p.note!=null?'★':'☆'}</button><button type="button" class="del" data-do="del" aria-label="Remove this visit to ${esc(p.name)}">✕</button></div>
<div class="more">${when(p,i,late.has(p))}${shots(p)}</div>
${p.note!=null?`<div class="note"><label><b>What made it special?</b><input type="text" data-do="note" maxlength="40" value="${esc(p.note)}" placeholder="Write a few words, or leave it empty"></label><div class="chips">${NOTES.map(n=>`<button type="button" class="chip" data-do="preset" aria-pressed="${p.note===n}">${n}</button>`).join('')}</div></div>`:''}</li>`;
      body.innerHTML=`<h2 id="bh" tabindex="-1">Your route, in order</h2><p class="soft">Been somewhere twice? Tap <b>Add a stop here</b> where it happened. Star the places that made your year. Dates and photos are optional.</p>
<ol class="trip">${D.home?`<li class="end"><svg class="pin" aria-hidden="true"><use href="#pin"/></svg><b>${esc(D.home.name)}</b><small>Start</small></li>`:''}${L.map((p,i)=>gap(i)+row(p,i)).join('')}${gap(L.length)}${D.home&&D.back?`<li class="end"><svg class="pin" aria-hidden="true"><use href="#pin"/></svg><b>${esc(D.home.name)}</b><small>Back home</small></li>`:''}</ol>
${late.size?'<button type="button" id="bdate" class="main">Put them in date order</button>':''}
${L.length>2&&nDated<2?`<button type="button" id="bsort"${armed?' class="warn"':''}>${armed?'Sort anyway? Repeat visits will be removed':'Put them in the shortest order'}</button>`:''}
<label class="ttl"><b>Film title</b><input type="text" id="btitle" maxlength="60" value="${esc(D.title)}" placeholder="My ${D.year}"></label>`;
      lastK=null;
      for(const b of body.querySelectorAll('[data-pic]'))Photos.get(b.dataset.pic).then(q=>{if(q)b.firstChild.src=q.url;else b.classList.add('lost')});
      const redraw=()=>{const y=body.scrollTop;show(false);body.scrollTop=y};
      const at=e=>{const li=e.target.closest('li[data-n]');return li?[+li.dataset.n,L[+li.dataset.n],e.target.closest('[data-do]')?.dataset.do]:[]};
      const again=(n,d)=>{redraw();const q=k=>body.querySelector(`li[data-n="${n}"] [data-do="${k}"]`);const b=q(d);(b&&!b.disabled?b:q('star'))?.focus({preventScroll:true})};
      // Put a visit into the open gap, then show it
      const put=p=>{const n=adding,L2=[...L];L2.splice(n,0,p);D.picks=[...L2,...D.picks.filter(x=>!L.includes(x))];D.sorted=true;adding=null;armed=false;lastK=p.k;
        redraw();const li=body.querySelector(`li[data-n="${n}"]`);li?.scrollIntoView({block:'nearest',behavior:'smooth'});li?.querySelector('[data-do="star"]')?.focus({preventScroll:true})};
      const list=body.querySelector('.trip');
      if(adding!=null)searchBox($('bfind2'),'Somewhere new?','Search any town or city',false,p=>{if(p.st&&!D.states.includes(p.st))D.states.push(p.st);if(p.cc!=='IN')D.abroad=true;put(slim(p))});
      list.onclick=e=>{
        const g=e.target.closest('[data-at]');
        if(g){const i=+g.dataset.at;adding=adding===i?null:i;armed=false;redraw();(adding==null?body.querySelector(`[data-at="${i}"]`):body.querySelector('.addbox [data-again]')||$('bfind2').querySelector('input'))?.focus({preventScroll:true});body.querySelector('.addbox')?.scrollIntoView({block:'nearest',behavior:'smooth'});return}
        const a=e.target.closest('[data-again]');if(a){const p=known().find(x=>x.id===a.dataset.again);put({...slim(p),...(p.hm?{hm:true}:{})});return}
        const[i,p,d]=at(e);if(!p)return;
        if(d==='star'){if(p.note!=null)delete p.note;else p.note='';again(i,'star')}
        else if(d==='preset'){const t=e.target.closest('button').textContent;p.note=p.note===t?'':t;again(i,'note')}
        else if(d==='up'||d==='down'){const j=i+(d==='up'?-1:1);[L[i],L[j]]=[L[j],L[i]];D.picks=[...L,...D.picks.filter(x=>!L.includes(x))];D.sorted=true;adding=null;again(j,d)}
        else if(d==='unpic'){const id=e.target.closest('[data-pic]').dataset.pic;p.pics=p.pics.filter(x=>x!==id);if(!p.pics.length)delete p.pics;Photos.drop(id);again(i,'pics');say2('Photo removed')}
        else if(d==='del'){for(const id of p.pics||[])Photos.drop(id);D.picks=D.picks.filter(x=>x!==p);adding=null;armed=false;redraw();(body.querySelector(`li[data-n="${Math.min(i,L.length-2)}"] [data-do="del"]`)||body.querySelector('[data-at]'))?.focus({preventScroll:true})}};
      // Drag a stop by its handle to move it, with a mouse or a finger (the browser's own drag and drop does
      // nothing on phones). Only the handle starts a drag, so the list still scrolls. The ↑ ↓ buttons stay for keyboards.
      list.onpointerdown=e=>{
        const h=e.target.closest('.grip');if(!h||e.button>0)return;e.preventDefault();
        const li=h.closest('li[data-n]'),moved=L[+li.dataset.n];let py=e.clientY,raf=0,live=true;
        const dy=py-li.getBoundingClientRect().top;
        list.classList.add('dragging');li.classList.add('lift');
        const place=()=>{li.style.transform='';li.style.transform=`translateY(${py-dy-li.getBoundingClientRect().top}px)`};
        const swap=()=>{ // move past a neighbour once the lifted stop's middle crosses its middle
          const rows=[...list.querySelectorAll('li[data-n]')],k=rows.indexOf(li),mid=py-dy+li.offsetHeight/2,c=r=>{const b=r.getBoundingClientRect();return b.top+b.height/2};
          if(rows[k-1]&&mid<c(rows[k-1]))list.insertBefore(li,rows[k-1]);else if(rows[k+1]&&mid>c(rows[k+1]))rows[k+1].after(li);else return;place();
        };
        const edge=()=>{ // near the top or bottom of the list, scroll it
          if(!live)return;const r=body.getBoundingClientRect(),v=py<r.top+56?-(r.top+56-py)/5:py>r.bottom-56?(py-r.bottom+56)/5:0;
          if(v){body.scrollTop+=v;place();swap()}raf=requestAnimationFrame(edge)};
        place();raf=requestAnimationFrame(edge);
        // listened for on the window: moving the row in the page releases any pointer capture on its handle
        const id=e.pointerId,move=ev=>{if(ev.pointerId!==id)return;py=ev.clientY;place();swap()},drop=ev=>{
          if(ev.pointerId!==id)return;live=false;cancelAnimationFrame(raf);removeEventListener('pointermove',move);removeEventListener('pointerup',drop);removeEventListener('pointercancel',drop);
          const L2=[...list.querySelectorAll('li[data-n]')].map(x=>L[+x.dataset.n]);
          if(ev.type==='pointercancel'||L2.every((p,j)=>p===L[j])){redraw();return}
          D.picks=[...L2,...D.picks.filter(x=>!L.includes(x))];D.sorted=true;adding=null;armed=false;lastK=moved.k;redraw();
          body.querySelector(`li[data-n="${L2.indexOf(moved)}"]`)?.scrollIntoView({block:'nearest'});
        };
        addEventListener('pointermove',move);addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
      };
      // Escape closes the add-a-stop box rather than the whole builder
      list.onkeydown=e=>{if(e.key==='Escape'&&adding!=null){e.preventDefault();const i=adding;adding=null;redraw();body.querySelector(`[data-at="${i}"]`)?.focus({preventScroll:true})}};
      list.oninput=e=>{const[,p,d]=at(e);if(d==='note'){p.note=e.target.value;for(const c of e.target.closest('.note').querySelectorAll('.chip'))c.setAttribute('aria-pressed',c.textContent===p.note);save()}};
      list.onchange=e=>{const[,p,d]=at(e);if(d==='via'){p.via=e.target.value;save()}
        else if(d==='mon'){const i=at(e)[0],v=e.target.value;if(v==='')delete p.on;else p.on={m:+v,d:Math.min(p.on?.d||0,daysIn(+v))};D.sorted=true;again(i,'mon')}
        else if(d==='pics')addPics(p,e.target);
        else if(d==='day'){const i=at(e)[0];p.on.d=+e.target.value;D.sorted=true;again(i,'day')}};
      const addPics=async(p,inp)=>{
        const files=[...inp.files],room=Photos.MAX-(p.pics?.length||0);inp.disabled=true;say2(files.length>1?'Adding your photos…':'Adding your photo…');let bad=0,kept=true;
        for(const f of files.slice(0,room))try{const r=await Photos.add(f);(p.pics??=[]).push(r.id);kept&&=r.kept}catch{bad++}
        save();if(!dlg.open||D.step!==3)return;const y=body.scrollTop;show(false);body.scrollTop=y;
        const li=[...body.querySelectorAll('li[data-n]')].find(l=>active()[+l.dataset.n]===p);(li?.querySelector('[data-do="pics"]')||li?.querySelector('[data-do="unpic"]'))?.focus({preventScroll:true});
        say2(bad?'A photo could not be opened. Try a JPG or PNG (iPhone HEIC photos open in Safari).':files.length>room?`Each stop can have ${Photos.MAX} photos, so the first ${room===1?'one was':room+' were'} added.`:kept?'Added. Your photos stay on this device.':'Added, but this browser cannot keep photos after you close the page.');
      };
      if($('bdate'))$('bdate').onclick=()=>{D.picks=[...byDate(L),...D.picks.filter(x=>!L.includes(x))];D.sorted=true;adding=null;redraw();$('bh').focus({preventScroll:true});say2('Your stops are now in date order')};
      if($('bsort'))$('bsort').onclick=()=>{if(repeats(L)&&!armed){armed=true;redraw();$('bsort').focus();return}armed=false;adding=null;order();redraw();$('bsort').focus()};
      $('btitle').oninput=e=>{D.title=e.target.value;save()};paint();
    }
  ];
  // Nearest place next, starting from home, or from the first place picked. Keeps one visit per place.
  function order(){
    const L=active(),ids=new Set,rest=L.filter(p=>!p.hm&&!ids.has(p.id)&&ids.add(p.id)),out=[];let c=D.home||rest[0];
    D.picks=D.picks.filter(p=>!L.includes(p)||rest.includes(p));
    while(rest.length){let b=0,bd=1e9;rest.forEach((p,i)=>{const d=ang(vec(c.lat,c.lng),vec(p.lat,p.lng));if(d<bd){bd=d;b=i}});c=rest.splice(b,1)[0];out.push(c)}
    D.picks=[...out,...D.picks.filter(p=>!out.includes(p))];D.sorted=false;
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
    const n=D.states.length,u=places(L),r=repeats(L),k=L.filter(p=>p.note!=null).length,ph=L.reduce((a,p)=>a+(p.pics?.length||0),0),s=(c,w)=>`${c} ${w}${c===1?'':'s'}`;
    $('bhint').textContent=bad||[`${n} ${n===1?'state':'states'}${D.abroad?' and abroad':''}`,`${s(u,'place')}${none.length?`. Nothing picked yet in ${none.slice(0,4).join(', ')}${none.length>4?' and more':''}`:''}`,D.home?`Starting from ${D.home.name}`:'',[s(L.length,'stop'),r?s(r,'repeat visit'):'',k?`${s(k,'moment')} starred`:'',ph?s(ph,'photo'):''].filter(Boolean).join(', ')][D.step];
    save();
  }
  const say2=t=>{$('bhint').textContent=t};
  function show(moved=true){
    if(moved){adding=null;armed=false}body.onclick=null;VIEWS[D.step]();foot();
    $('steps').innerHTML=STEPS.map((s,i)=>`<li class="${i<D.step?'past':i===D.step?'now':''}"${i===D.step?' aria-current="step"':''}>${i===D.step?'<svg class="pin" aria-hidden="true"><use href="#pin"/></svg>':''}<span>${s}</span></li>`).join('');
    if(moved){body.scrollTop=0;$('bh').focus({preventScroll:true})}
  }
  /* ----- from choices to a trip the film can play ----- */
  const ISLES=new Set(['LK','MV','ID','JP','GB','PH','MU','SC','NZ','AU','SG']);
  function how(a,b){
    if(b.via)return b.via;const km=ang(vec(a.lat,a.lng),vec(b.lat,b.lng))*KM,isle=p=>p.st==='AN'||p.st==='LD';
    if(isle(a)&&isle(b)&&a.st===b.st)return'boat';if(isle(a)||isle(b))return'plane';
    if(a.cc!==b.cc&&(ISLES.has(a.cc)||ISLES.has(b.cc))&&km>60)return'plane';
    return km>450?'plane':km<1.5?'walk':'car';
  }
  const same=(a,b)=>a&&b&&Math.hypot(a.lat-b.lat,a.lng-b.lng)<.0005;
  function route(){
    const R=[];
    const push=p=>{const q=R.at(-1);if(same(q,p)){if(p.note!=null)q.note=p.note;q.on??=p.on;if(p.pics)q.pics=[...(q.pics||[]),...p.pics].slice(0,Photos.MAX);if(q.region==='State'&&q.home)Object.assign(q,{name:p.name,region:p.region});return}R.push({...p})};
    if(D.home)push({...D.home,home:true,via:''});active().forEach(push);if(D.home&&D.back&&R.length>1)push({...D.home,home:true,via:''});
    return R;
  }
  // pics: the loaded pictures by id
  function data(pics){
    const R=route(),V=R.filter(p=>!p.home),all=V.length>0&&V.every(p=>p.on),month=(t,y=true)=>new Date(t).toLocaleDateString('en-GB',y?{month:'long',year:'numeric'}:{month:'long'});
    // The title card shows the months, and the last card the days, only when every place has a date
    let label=String(D.year),days=0;
    if(all){const a=Math.min(...V.map(from)),b=Math.max(...V.map(until)),x=month(a),y=month(b);label=x===y?x:`${month(a,new Date(a).getFullYear()!==new Date(b).getFullYear())} to ${y}`;
      if(V.every(day)){const n=Math.round((b-a)/864e5)+1;if(n<=60)days=n}} // longer than that is several trips, not one
    const on=p=>p.on?new Date(from(p)).toLocaleDateString('en-GB',day(p)?{day:'numeric',month:'short',year:'numeric'}:{month:'long',year:'numeric'}):'';
    return{manual:true,timed:false,label,days,acts:[],kinds:new Set(['your places']),pts:R.map((p,i)=>({t:i*36e5,lat:p.lat,lng:p.lng,v:vec(p.lat,p.lng),name:p.name,cc:p.cc,st:p.st,region:(p.home&&p.region==='State')||where(p)===p.name?(p.cc==='IN'?'India':''):where(p),home:!!p.home,moment:p.note,when:on(p),pics:(p.pics||[]).map(id=>pics.get(id)).filter(Boolean),via:i?how(R[i-1],p):''}))};
  }
  async function finish(make){
    $('bnext').disabled=$('bprev').disabled=true;$('bhint').textContent='Getting the map ready…';
    const ok=await booted;if(!ok){$('bhint').textContent='The map could not load. Refresh the page and try again; your trip is saved.';return}
    wasPlaying=false;$('title').value=title();const pics=new Map;await Promise.all(active().flatMap(p=>p.pics||[]).map(async id=>{const q=await Photos.get(id);if(q)pics.set(id,q.c)}));const d=data(pics);useData(d);$('sample').hidden=true;$('trip').textContent='Edit my trip';dlg.close();
    const n=places(active());say(`Your trip is ready: ${n} ${n===1?'place':'places'}${D.home?`, starting from ${D.home.name}`:''}.`);
    if(make)record();else{await Loader.open('Reading your choices');try{await Loader.prepare(d,`${n} ${n===1?'place':'places'}`)}finally{Loader.close()}play(true);view.scrollIntoView({block:'nearest',behavior:'smooth'})}
  }
  $('bnext').onclick=()=>{if(D.step===3)return finish(true);D.step++;show()};$('bback').onclick=()=>{D.step--;show()};$('bprev').onclick=()=>finish(false);$('bclose').onclick=()=>dlg.close();
  $('trip').onclick=()=>{if(state.busy)return;wasPlaying=state.play;play(false);dlg.showModal();show()};
  dlg.addEventListener('close',()=>{if(wasPlaying)play(true);wasPlaying=false});
})();
