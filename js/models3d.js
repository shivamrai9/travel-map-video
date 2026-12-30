/* ---------- 3D cars, trains and planes from model files ----------
   Each style is a glTF model in models/, drawn with three.js at the vehicle's heading and the camera's tilt,
   then copied onto the map. Models load only when chosen. rot turns a model so its nose points forward;
   size scales a model against the others (a bus is longer than a car). Credits are shown on the page (index.html) and in README.md. */
const MODELS={
  car:{
    wrangler:{file:'wrangler',name:'Wrangler',hint:'Jeep 4x4',rot:180,by:'Anonymous',lic:'CC BY 3.0'},
    suv:{file:'suv',name:'SUV',hint:'Fortuner type',rot:180,by:'Quaternius',lic:'CC0'},
    rangerover:{file:'rangerover',name:'Range Rover',hint:'Classic 4x4',rot:180,by:'IvOfficial',lic:'CC BY 3.0'},
    pickup:{file:'pickup',name:'Pickup',hint:'Mitsubishi L200',rot:180,by:'Muhammad Reyhan',lic:'CC BY 3.0'},
    hatchback:{file:'hatchback',name:'Hatchback',hint:'City car',rot:180,by:'Kay Lousberg',lic:'CC0'},
    taxi:{file:'taxi',name:'Taxi',hint:'Yellow cab',rot:90,by:'Poly by Google',lic:'CC BY 3.0'},
    bus:{file:'bus',name:'Local bus',hint:'Red state bus',rot:25.8,size:1.5,by:'Poly by Google (recoloured red and cream)',lic:'CC BY 3.0'},
    bike:{file:'adventure-bike',name:'Adventure bike',hint:'Himalayan type',rot:180,size:.65,by:'Zsky',lic:'CC BY 3.0'},
    camaro:{file:'camaro',name:'Camaro',hint:'Muscle car',rot:59,by:'Kris Tong',lic:'CC BY 3.0'},
    gtr:{file:'gtr',name:'Nissan GT-R',hint:'Sports car',rot:180,by:'David Sirera',lic:'CC BY 3.0'},
    concept:{file:'concept',name:'Concept car',hint:'Realistic, 11 MB',rot:180,by:'Eric Chadwick, Darmstadt Graphics Group',lic:'CC BY 4.0'}
  },
  // Indian Railways look: a red diesel engine (and red coaches with a cream band), joined into one file
  train:{
    express:{file:'indian-train',name:'Indian Express',hint:'Red engine and coaches',rot:180,size:3.4,by:'Poly by Google (engine and coaches, recoloured red)',lic:'CC BY 3.0'},
    engine:{file:'indian-engine',name:'Indian engine',hint:'Red diesel engine',rot:180,size:1.4,by:'Poly by Google (recoloured red)',lic:'CC BY 3.0'}
  },
  plane:{
    airliner:{file:'airliner',name:'Airliner',hint:'Twin jet',rot:180,by:'Poly by Google',lic:'CC BY 3.0'},
    airliner2:{file:'airliner2',name:'Airliner',hint:'Red tail',rot:90,by:'jeremy',lic:'CC BY 3.0'},
    widebody:{file:'widebody',name:'Widebody',hint:'Long haul',rot:180,size:1.12,by:'Remy Tauziac',lic:'CC BY 3.0'},
    bizjet:{file:'bizjet',name:'Business jet',hint:'Private jet',rot:180,size:.85,by:'Poly by Google',lic:'CC BY 3.0'},
    cessna:{file:'cessna',name:'Light aircraft',hint:'Propeller',rot:0,size:.75,by:'Vojtěch Balák',lic:'CC BY 3.0'},
    fighter:{file:'fighter',name:'Fighter jet',hint:'Military',rot:180,size:.85,by:'Poly by Google',lic:'CC BY 3.0'}
  }
};
const VEHICLES=MODELS;

const M3=(()=>{
  let R,ok=null;const cache=new Map;
  function init(){
    if(ok!==null)return ok;
    try{
      if(!window.THREE||!THREE.GLTFLoader)throw Error('three.js missing');
      const c=document.createElement('canvas');c.width=c.height=256;
      const r=new THREE.WebGLRenderer({canvas:c,alpha:true,antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:true});
      r.setPixelRatio(1);r.setSize(256,256,false);r.setClearColor(0,0);r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
      const scene=new THREE.Scene(),pm=new THREE.PMREMGenerator(r);scene.environment=pm.fromScene(new THREE.RoomEnvironment(),.04).texture;pm.dispose();
      scene.add(new THREE.HemisphereLight(0xffffff,0x556070,.5));const sun=new THREE.DirectionalLight(0xfff6e8,1.7);sun.position.set(-.45,.8,-.55);scene.add(sun);
      const cam=new THREE.OrthographicCamera(-1,1,1,-1,1,4000),holder=new THREE.Group();scene.add(holder);
      R={c,r,scene,cam,holder,size:256};ok=true;
    }catch(e){console.warn('3D models off:',e);ok=false}
    return ok;
  }
  // load a model once; resolves to {obj,r,foot} or null
  function load(mode,key){
    const d=MODELS[mode]?.[key];if(!d||!init())return Promise.resolve(null);
    const id=mode+':'+key;let e=cache.get(id);if(e)return e.p;cache.set(id,e={});
    e.p=new Promise(res=>new THREE.GLTFLoader().load('models/'+d.file+'.glb',g=>{
      const o=g.scene,mid=new THREE.Group();o.rotation.y=(d.rot||0)*Math.PI/180;mid.add(o);mid.updateMatrixWorld(true);
      const box=new THREE.Box3().setFromObject(mid,true),sz=box.getSize(new THREE.Vector3()),ct=box.getCenter(new THREE.Vector3());
      o.position.set(-ct.x,mode==='plane'?-ct.y:-box.min.y,-ct.z); // cars stand on the road, planes pivot at their middle
      const s=mode==='plane'?72*(d.size||1)/Math.max(sz.x,sz.z):70*(d.size||1)/Math.max(sz.x,sz.z);mid.scale.setScalar(s);
      e.obj=mid;e.r=Math.hypot(sz.x,sz.y,sz.z)*s/2*(mode==='plane'?1:1.15);e.foot=[sz.x*s,sz.z*s];res(e);
    },undefined,err=>{console.warn('Could not load '+d.file,err);e.fail=true;res(null)}));
    return e.p;
  }
  const get=(mode,key)=>{const e=cache.get(mode+':'+key);if(!e){load(mode,key);return null}return e.obj?e:null};
  // yaw: heading on the ground (0 = nose up the screen); pitch: 0 looks straight down; ppu: pixels per model unit
  function draw(e,yaw,pitch,ppu){
    const need=Math.ceil(e.r*ppu*2.1)+4;if(R.size<need){R.size=Math.ceil(need/64)*64;R.r.setSize(R.size,R.size,false)}
    const W=R.size,h=W/2/ppu,cam=R.cam,D=1500;
    if(R.holder.children[0]!==e.obj){R.holder.clear();R.holder.add(e.obj)}R.holder.rotation.y=yaw;
    cam.left=-h;cam.right=h;cam.top=h;cam.bottom=-h;cam.position.set(0,D*Math.cos(pitch),D*Math.sin(pitch));cam.up.set(0,Math.sin(pitch),-Math.cos(pitch));cam.lookAt(0,0,0);cam.updateProjectionMatrix();
    R.r.render(R.scene,cam);return{c:R.c,w:W};
  }
  return{init,load,get,draw,ready:o=>Promise.all([load('car',o.car),load('train',o.train),load('plane',o.plane)])};
})();
