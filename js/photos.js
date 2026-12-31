/* ---------- Trip photos: optional, chosen in the trip builder, shown as small round pins on the map ----------
   Each photo is made smaller and kept in this browser's own database, so it never leaves the device. */
const Photos=(()=>{
  const MAX=2,SIDE=640,mem=new Map; // mem: photo id -> promise of {c: picture to draw, url: small preview}, or null when it is gone
  let db;
  const open=()=>db??=new Promise((ok,no)=>{const r=indexedDB.open('travel-map-video',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos');r.onsuccess=()=>ok(r.result);r.onerror=r.onblocked=()=>no(r.error)});
  const run=async(mode,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction('photos',mode),r=f(t.objectStore('photos'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})};
  const paint=(im,side)=>{const k=Math.min(1,side/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));const g=c.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);return c};
  const read=blob=>new Promise((ok,no)=>{const url=URL.createObjectURL(blob),im=new Image,end=f=>{URL.revokeObjectURL(url);f()};im.onload=()=>end(()=>{try{ok(paint(im,SIDE))}catch(e){no(e)}});im.onerror=()=>end(()=>no(Error('unreadable')));im.src=url});
  const ready=c=>({c,url:paint(c,132).toDataURL('image/jpeg',.8)});
  return{
    MAX,
    // Returns the new photo's id, and whether it could be kept for the next visit
    async add(file){
      const c=await read(file),id=Math.random().toString(36).slice(2,12);mem.set(id,Promise.resolve(ready(c)));let kept=true;
      try{const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));await run('readwrite',s=>s.put(b,id))}catch{kept=false}
      return{id,kept};
    },
    get(id){if(!mem.has(id))mem.set(id,run('readonly',s=>s.get(id)).then(b=>b?read(b).then(ready):null).catch(()=>null));return mem.get(id)},
    drop(id){mem.delete(id);run('readwrite',s=>s.delete(id)).catch(()=>{})},
    // Photos of stops that are no longer in the saved trip
    async tidy(used){try{for(const id of await run('readonly',s=>s.getAllKeys()))if(!used.has(id))this.drop(id)}catch{}}
  };
})();
