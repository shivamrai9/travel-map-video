/* ---------- The full page shown after a file is chosen, until the map can play smoothly ----------
   Every line is real progress: reading the file, finding stops, naming places, then loading map pictures. */
const Loader=(()=>{
  const box=$('loader'),STEPS=['Opening your file','Finding your stops','Naming the places','Loading the maps'];
  let on=false,skip=false,timer=0,facts=[],shown=0,stepAt=0;
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),num=n=>Math.round(n).toLocaleString('en-US'),many=(n,w)=>`${num(n)} ${w}${n===1?'':'s'}`;
  const row=i=>$('lsteps').children[i],bar=f=>{$('lbar').value=f;$('lfill').style.transform=`scaleX(${f})`};
  function start(i,text=''){stepAt=performance.now();[...$('lsteps').children].forEach((li,k)=>li.className=k<i?'did':k===i?'now':'');note(i,text);bar(i*.12)}
  const note=(i,t)=>row(i).querySelector('small').textContent=t;
  async function finish(i,text){await wait(Math.max(0,450-(performance.now()-stepAt)));row(i).className='did';note(i,text)} // long enough to be read
  function fact(){if(!facts.length)return;const f=facts[shown++%facts.length],e=$('lfact');e.innerHTML='<b></b><span></span>';e.firstChild.textContent=f[0];e.lastChild.textContent=f[1];e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}
  function learn(S,d){
    const mi=$('miles').checked,far=k=>num(mi?k*.621371:k)+(mi?' miles':' km'),s=S.stats,L=[...S.legs].filter(l=>l.A.place&&l.B.place&&l.A.place!==l.B.place).sort((a,b)=>b.km-a.km)[0];
    facts=[[far(s.km),'travelled in this trip'],[many(s.places,'place'),s.countries>1?`across ${s.countries} countries`:'on your map'],L&&[`${L.A.place} to ${L.B.place}`,`your longest journey, ${far(L.km)}`],s.flights&&[many(s.flights,'flight'),'taken along the way'],s.km>=40075&&[`${(s.km/40075).toFixed(1)} times`,'around the Earth, that’s how far you went'],s.days>1&&[many(s.days,'day'),'from first stop to last'],!d.manual&&[many(d.pts.length,'location'),'found in your file']].filter(Boolean);
    shown=0;fact();clearInterval(timer);timer=setInterval(fact,2800);
  }
  return{
    get busy(){return on},
    open(first=STEPS[0]){
      on=true;skip=false;facts=[];$('lsteps').innerHTML=[first,...STEPS.slice(1)].map(t=>`<li><i aria-hidden="true"></i><span>${t}</span><small></small></li>`).join('');
      $('lfact').innerHTML='<b>Hold on tight</b><span>We’re unpacking your trip</span>';$('lskip').hidden=true;start(0);if(!box.open)box.showModal();return wait(60); // let the page appear before heavy work
    },
    say:t=>note(0,t),
    // From loaded data to a map that is ready to play
    async prepare(d,first){
      await finish(0,first);start(1);const S=state.S,n=S.stops.filter(s=>s.real).length;learn(S,d);await finish(1,many(n,'stop'));
      start(2);await Promise.race([S.naming,wait(6000)]);const names=[...new Set(S.stops.filter(s=>s.real&&s.place).map(s=>s.place))];await finish(2,names.slice(0,2).join(', ')+(names.length>2?` and ${names.length-2} more`:'')||'Done');learn(S,d);
      start(3);
      if($('streets').checked&&Tiles.ok){
        $('lskip').hidden=false;let best=0;
        await Tiles.preload(S,state.cam,opt(),{stop:()=>skip,tick:f=>{best=Math.max(best,f);bar(.36+.64*best);note(3,Math.floor(best*100)+'%')}});
        if(!skip)await Promise.race([Tiles.ready(state.cam(.2),opt()),wait(2500)]);
      }
      bar(1);await finish(3,'Ready');await wait(250);
    },
    close(){on=false;clearInterval(timer);if(box.open)box.close()},
    skip(){skip=true;$('lskip').disabled=true;setTimeout(()=>$('lskip').disabled=false,600)}
  };
})();
$('lskip').onclick=()=>Loader.skip();
$('loader').addEventListener('cancel',e=>{e.preventDefault();if(!$('lskip').hidden)Loader.skip()});
