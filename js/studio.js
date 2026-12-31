/* ---------- The full page shown while a video is being made, and when it is ready ---------- */
const Studio=(()=>{
  const box=$('studio'),road=document.querySelector('#trail .gone'),len=road.getTotalLength(),reel=$('reel');
  let busy=false,line='';
  const place=f=>{const p=road.getPointAtLength(len*f);$('mover').setAttribute('transform',`translate(${p.x} ${p.y})`);road.style.strokeDashoffset=len*(1-f)};
  road.style.strokeDasharray=len;
  // What the film is showing at this moment, in words
  function words(S,f){
    const T=f*S.total;if(T<S.intro)return'Spinning the globe…';if(T>S.bodyEnd)return'Adding up your journey…';
    const s=stateAt(S,T);
    if(s.leg!=null){const l=S.legs[s.leg],b=l.B;if(b.home)return'Heading back home…';return b.place?`${{plane:'Flying',train:'Riding the train',boat:'Sailing',walk:'Walking'}[l.mode]||'Driving'} to ${b.place}…`:'On the road…'}
    const q=S.stops[s.stop];return q.moment!=null?`Saving your main character moment in ${q.place}…`:q.pics?`Adding your photos from ${q.place}…`:q.place?`Looking around ${q.place}…`:'Looking around…';
  }
  return{
    open(S){
      busy=true;line='';$('work').hidden=false;$('result').hidden=true;$('stop').disabled=false;$('say').textContent='Packing the bags…';$('pct').textContent='0%';$('prog').textContent='';$('bar').value=0;
      const[W,H]=size(480);reel.width=W;reel.height=H;reel.style.setProperty('--ar',W/H);reel.getContext('2d').drawImage(view,0,0,W,H);
      const real=S.stops.filter(s=>s.real),step=Math.max(1,Math.ceil(real.length/14)); // a dot on the trail for each stop
      $('dots').innerHTML=real.filter((_,i)=>i%step===0).map(s=>{const f=s.a/S.total,p=road.getPointAtLength(len*f);return`<circle cx="${p.x}" cy="${p.y}" r="5.5" data-f="${f}"${s.moment!=null?' class="gold"':''}/>`}).join('');
      place(0);if(!box.open)box.showModal();
    },
    at(f,t,S){
      place(f);$('bar').value=f;$('pct').textContent=Math.floor(f*100)+'%';$('prog').textContent=t.replace(/^\d+%(, )?/,'').replace(/^./,c=>c.toUpperCase());
      for(const c of $('dots').children)c.classList.toggle('on',+c.dataset.f<=f);
      const w=f?words(S,f):'Packing the bags…';if(w!==line&&!cancel)$('say').textContent=line=w;
    },
    show(c){reel.getContext('2d').drawImage(c,0,0,reel.width,reel.height)},
    done(){busy=false;$('film').style.setProperty('--ar',reel.width/reel.height);$('film').poster=reel.toDataURL('image/jpeg',.85);$('work').hidden=true;$('result').hidden=false;$('save').focus()},
    close(){busy=false;$('film').pause();if(box.open)box.close()},
    get busy(){return busy}
  };
})();
$('studio').addEventListener('cancel',e=>{if(Studio.busy)e.preventDefault()}); // Escape must not hide a video in progress
$('studio').addEventListener('close',()=>$('film').pause());
$('sback').onclick=()=>Studio.close();
