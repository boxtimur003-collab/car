import * as THREE from 'three';
import './style.css';

const $ = id => document.getElementById(id);
const moneyFmt = n => '$ ' + Math.floor(n).toLocaleString('ru-RU');
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const state = loadState();
const cars = [
  {id:'sprint',name:'Aster Sprint',type:'SPORT COUPE',price:0,color:0x42c8c3,max:190,accel:23,grip:1.12,steer:2.1,mass:1},
  {id:'metro',name:'Vela Metro',type:'CITY SEDAN',price:12500,color:0xe5e8ed,max:165,accel:17,grip:1.0,steer:2.0,mass:1.05},
  {id:'rally',name:'Northline XR',type:'OFF-ROAD',price:28500,color:0xd9a34b,max:175,accel:19,grip:1.2,steer:1.75,mass:1.25},
  {id:'gt',name:'Aster GT-R',type:'GRAND TOURER',price:62000,color:0xb34b55,max:245,accel:28,grip:1.18,steer:2.15,mass:1.12},
  {id:'volt',name:'Volt E-9',type:'ELECTRIC SPORT',price:89000,color:0x9a8bdf,max:225,accel:34,grip:1.25,steer:2.3,mass:.95},
  {id:'monarch',name:'Monarch V12',type:'HYPER GT',price:155000,color:0xe4e5e9,max:310,accel:39,grip:1.32,steer:2.35,mass:1.08}
];
function loadState(){try{const s=JSON.parse(localStorage.getItem('roadline-save'));if(s){s.platforms=(s.platforms||[false,false,false,false]).map(v=>v===true?(s.owned||['sprint'])[0]:v);return {...s}}}catch{}return {money:25000,owned:['sprint'],selected:'sprint',paint:{sprint:0x42c8c3},rim:0xbfcbd4,spoiler:false,engine:0,brakes:0,platforms:[false,false,false,false],dealershipLevel:0,distance:0,claimed:false,stats:{races:0,deliveries:0}}}
function save(){localStorage.setItem('roadline-save',JSON.stringify(state));updateHud()}
function toast(t){const el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2300)}
function updateHud(){$('money').textContent=moneyFmt(state.money);$('car-count').textContent=state.owned.length+' АВТО';$('objective').textContent=state.platforms.some(Boolean)?'Продолжай расширять свой автосалон':'Займи свой первый выставочный слот';$('objective-progress').style.width=(state.platforms.filter(Boolean).length/4*100)+'%'}
function spend(n){if(state.money<n){toast('Не хватает средств');return false}state.money-=n;save();return true}
function earn(n,msg){state.money+=n;save();toast(msg||`+ ${moneyFmt(n)}`)}

const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bb7c5);scene.fog=new THREE.Fog(0x9bb7c5,115,390);
const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,900);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;renderer.domElement.className='webgl';$('game').appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdceeff,0x59645b,2.1));
const sun=new THREE.DirectionalLight(0xfff1d8,2.7);sun.position.set(-80,120,65);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-160;sun.shadow.camera.right=160;sun.shadow.camera.top=160;sun.shadow.camera.bottom=-160;scene.add(sun);
const mat=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const mats={grass:mat(0x647d70),asphalt:mat(0x303b45,.92),line:mat(0xd9dfd9),side:mat(0x87948e),water:mat(0x397d91,.3,.2),concrete:mat(0x89949a),glass: new THREE.MeshPhysicalMaterial({color:0x8dc6d2,metalness:.25,roughness:.13,transparent:true,opacity:.48}),white:mat(0xe4e8e8,.3),dark:mat(0x18232c,.55),tree:mat(0x355d50),trunk:mat(0x59483b),sand:mat(0xb79b6b),snow:mat(0xdce6e9),rock:mat(0x66747a),neon:mat(0x54dcd5,.3,.2)};
function box(parent,x,y,z,sx,sy,sz,material,cast=true){const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o}
function cyl(parent,x,y,z,r1,r2,h,material,segments=12){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o}
function ground(x,z,sx,sz,material){return box(scene,x,-.65,z,sx,1.2,sz,material,false)}
ground(0,0,620,620,mats.grass);
function road(points,width=12){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p[0],.04,p[1])),true,'catmullrom',.12);const verts=[],uv=[],idx=[];const N=points.length*24;for(let i=0;i<=N;i++){const t=i/N,p=curve.getPointAt(t),tan=curve.getTangentAt(t),side=new THREE.Vector3(-tan.z,0,tan.x).normalize();for(const s of [-1,1]){const v=p.clone().addScaledVector(side,s*width/2);verts.push(v.x,v.y,v.z);uv.push(t*12,(s+1)/2)}if(i<N){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const mesh=new THREE.Mesh(g,mats.asphalt);mesh.receiveShadow=true;scene.add(mesh);const edge=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(100,N),.09,5,true),mats.side);edge.position.y=.12;scene.add(edge);return curve}
const loop=road([[-105,-72],[-50,-112],[35,-115],[105,-72],[120,5],[92,80],[25,112],[-70,95],[-118,35]],13);
road([[-70,95],[-62,55],[-30,20],[0,-5],[45,-35],[90,-72]],10);
road([[25,112],[18,72],[5,30],[-5,-10],[-5,-60],[-20,-112]],9);
function roadOpen(points,width=8){
 const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p[0],.035,p[1])),false,'centripetal');
 const verts=[],idx=[],N=90;
 for(let i=0;i<=N;i++){const t=i/N,p=curve.getPoint(t),tan=curve.getTangent(t),side=new THREE.Vector3(-tan.z,0,tan.x).normalize();for(const s of [-1,1]){const v=p.clone().addScaledVector(side,s*width/2);verts.push(v.x,v.y,v.z)}if(i<N){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();const mesh=new THREE.Mesh(g,mats.asphalt);mesh.receiveShadow=true;scene.add(mesh);return curve;
}
roadOpen([[-98,22],[-126,12],[-151,-4],[-175,-24],[-188,-55]],8);
roadOpen([[80,-40],[110,-65],[138,-91],[166,-112]],8);
roadOpen([[80,80],[110,105],[140,120],[172,125]],8);
function markings(){const dash=mat(0xe7e6d9);for(let i=0;i<42;i++){const t=i/42,p=loop.getPointAt(t),tan=loop.getTangentAt(t);box(scene,p.x,.105,p.z,2.1,.025,.17,dash,false).rotation.y=-Math.atan2(tan.z,tan.x)}}markings();
// Districts: water channel, port, desert, alpine ridge, city blocks.
const water=box(scene,-2,-.25,5,13,.4,250,mats.water,false);
for(let z=-110;z<115;z+=22){box(scene,-2,.1,z,13,.25,.6,mat(0xadc3bd),false)}
function bridge(x,z,length=35,vertical=false){const b=box(scene,x,.5,z,vertical?11:length,.7,vertical?length:11,mat(0x7d898c));for(let s of [-1,1])box(scene,x+(vertical?s*5.2:0),1.25,z+(vertical?0:s*5.2),.35,1.5,vertical?length:length,mat(0xc0c9c7))}
bridge(-2,-48,32,true);bridge(-2,48,32,true);
const solidZones=[];
function building(x,z,w,d,h,color=0x657987){solidZones.push({x,z,w,d});const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);box(g,0,h/2,0,w,h,d,mat(color),true);box(g,0,h+.15,0,w*.96,.3,d*.96,mat(0x283a47),false);for(let yy=2;yy<h-1;yy+=3){for(let xx=-w/2+1;xx<w/2-1;xx+=3){box(g,xx,yy,d/2+.015,1.4,1.2,.06,mats.glass,false);box(g,xx,yy,-d/2-.015,1.4,1.2,.06,mats.glass,false)}}for(let xx=-w/2+1;xx<w/2;xx+=5){box(g,xx,h/2,d/2+.09,.12,h,.16,mat(0x344c58),false)}for(let zz=-d/2+1;zz<d/2;zz+=5){box(g,w/2+.08,h/2,zz,.16,h,.12,mat(0x344c58),false)}box(g,0,h+.5,0,w*.35,.7,d*.35,mat(0x3c505c),false);return g}
for(const [x,z,w,d,h,c] of [[-45,-42,19,18,25,0x526879],[-72,-20,16,20,34,0x71828a],[-45,3,22,17,19,0x405d6b],[-76,25,19,18,28,0x6a7c84],[-40,47,18,17,15,0x657c86],[47,-45,22,19,20,0x536d78],[76,-18,18,20,30,0x657984],[50,15,20,18,16,0x4e6877]])building(x,z,w,d,h,c);
// Port containers
for(let i=0;i<5;i++)for(let j=0;j<3;j++){const c=box(scene,92+i*8,.0+j*3.1,42+j*7,7,3,6,mat([0x9b5547,0x536f80,0x9d8a52,0x3e766d][(i+j)%4]));c.position.y=1.5+j*3.1;for(let k=-2;k<=2;k++)box(scene,92+i*8+k*1.25,1.55+j*3.1,45+j*7,.07,2.8,.08,mat(0x263b45),false)}
// Desert dunes and snowy mountains
for(let i=0;i<14;i++){const x=120+(i%4)*19,z=-100+Math.floor(i/4)*24;const m=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),mats.sand);m.position.set(x,-.1,z);m.scale.set(18,3+Math.random()*4,13);m.receiveShadow=true;scene.add(m)}
function createMountain(x,z,radius,height,seed){
 const seg=11,rings=[{h:0,r:1},{h:.28,r:.78},{h:.56,r:.53},{h:.79,r:.29},{h:.94,r:.12},{h:1,r:.015}],verts=[],colors=[],indices=[];
 const rockA=new THREE.Color(0x53646b),rockB=new THREE.Color(0x819096),snowC=new THREE.Color(0xe4edf0);
 for(let ri=0;ri<rings.length;ri++){const ring=rings[ri];for(let j=0;j<seg;j++){const a=j/seg*Math.PI*2;const noise=1+Math.sin(a*3+seed)*.13+Math.cos(a*5+seed*.7)*.07;const rr=radius*ring.r*noise;const yy=height*ring.h+(ri>0&&ri<5?Math.sin(a*4+seed)*height*.018:0);verts.push(x+Math.cos(a)*rr,yy,z+Math.sin(a)*rr);const col=ri>=4?snowC.clone().lerp(rockB,.08):rockA.clone().lerp(rockB,Math.max(0,ring.h-.2)*.7);colors.push(col.r,col.g,col.b)}}
 for(let ri=0;ri<rings.length-1;ri++)for(let j=0;j<seg;j++){const a=ri*seg+j,b=ri*seg+(j+1)%seg,c=(ri+1)*seg+j,d=(ri+1)*seg+(j+1)%seg;indices.push(a,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
 const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true}));m.castShadow=true;m.receiveShadow=true;scene.add(m);
}
for(let i=0;i<11;i++){const x=-145+(i%4)*22,z=-105+Math.floor(i/4)*25;createMountain(x,z,17+(i%3)*3,34+(i%4)*8,i+3)}
// Mountain pass tunnel: concrete portal, segmented arch and reflective safety markers.
const tunnelMouth=new THREE.Group();tunnelMouth.position.set(-153,0,-5);tunnelMouth.rotation.y=Math.PI/2;scene.add(tunnelMouth);
const portal=mat(0x59666c,.9), tunnelDark=mat(0x17232b,.98);
box(tunnelMouth,0,4.6,0,12,9.2,.9,portal);box(tunnelMouth,0,4.3,.5,8.6,8.2,.12,tunnelDark,false);
const arch=new THREE.Mesh(new THREE.TorusGeometry(4.3,.48,10,40,Math.PI),portal);arch.position.set(0,4.1,.65);arch.rotation.z=Math.PI; tunnelMouth.add(arch);
for(const x of [-5.2,5.2]){box(tunnelMouth,x,1.1,.9,.28,2.1,.22,warm,false);box(tunnelMouth,x,7.8,.9,.3,.3,.22,warm,false)}
for(let i=0;i<5;i++){const light=new THREE.PointLight(0xffdca8,.45,10);light.position.set(-2+i,4,-4);tunnelMouth.add(light)}
// Coastline
ground(160,20,70,260,mats.sand);box(scene,198,-.2,20,35,.3,260,mats.water,false);
// Trees with clustered foliage
function tree(x,z,s=1){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);cyl(g,0,1.5*s,0,.28*s,.38*s,3*s,mats.trunk,8);for(let i=0;i<3;i++){const f=new THREE.Mesh(new THREE.IcosahedronGeometry((2.1-i*.25)*s,1),mats.tree);f.position.set(0,(3+i*1.35)*s,0);f.castShadow=true;g.add(f)}}
for(let i=0;i<48;i++){const a=i*2.399,r=125+(i%4)*5;tree(Math.cos(a)*r,Math.sin(a)*r,.7+(i%3)*.2)}
// Dealership showroom
const dealer=new THREE.Group();dealer.position.set(18,0,24);scene.add(dealer);solidZones.push({x:18,z:24,w:31,d:25});
box(dealer,0,.35,0,31,.7,25,mat(0x263b49));box(dealer,0,6,-12,31,12,.6,mat(0x1b2c39));box(dealer,-15,3,0,.6,6,25,mat(0x1b2c39));box(dealer,15,3,0,.6,6,25,mat(0x1b2c39));
for(let x=-12;x<=12;x+=8){box(dealer,x,3,0,.16,5.7,.16,mats.neon,false);box(dealer,x,6.1,0,7,.2,25,mat(0x314b5b),false)}
for(let z=-8;z<=8;z+=8){box(dealer,0,.82,z,9,.12,6,mat(0x526b78));box(dealer,0,.91,z,8.5,.08,5.5,mats.neon,false)}
const sign=box(dealer,0,8,-12.5,14,2,.25,mat(0x0d1d2b));box(dealer,0,8.05,-12.32,10,.12,.08,mats.neon,false);
const pads=[];for(let i=0;i<4;i++){const x=-11+(i%2)*22,z=-7+Math.floor(i/2)*14;const p=new THREE.Group();p.position.set(x,.96,z);dealer.add(p);const ring=new THREE.Mesh(new THREE.TorusGeometry(3,.09,8,48),mats.neon);ring.rotation.x=Math.PI/2;p.add(ring);pads.push(p)}
function applyDealerExpansion(){for(let lv=1;lv<=state.dealershipLevel;lv++){const x=19+lv*5;box(dealer,x,2.2,-1,8,4.4,16,mat(0x233d4b));box(dealer,x,4.5,-1,8,.18,16,mats.neon,false);}}
applyDealerExpansion();
// Additional authored district landmarks and street furniture.
const signMat=mat(0x172b39,.45), warm=mat(0xffc66b,.3,.2), pavement=mat(0x9aa5a5);
function sidewalk(x,z,w,d){box(scene,x,.02,z,w,.16,d,pavement,false)}
// City plaza, bus stop and parking bays.
sidewalk(-59,65,58,18);for(let i=0;i<8;i++){box(scene,-81+i*6,.12,65,4.7,.025,9,mat(0x3e4e58),false);box(scene,-81+i*6,.14,60.8,.12,.03,.35,mats.white,false)}
box(scene,-39,1.5,65,8,3,.18,signMat);box(scene,-39,1.65,64.88,6.6,.12,.08,mats.neon,false);box(scene,-39,2.2,65,.1,1.1,.1,chrome,false);
for(let i=0;i<3;i++){cyl(scene,-27+i*2,.4,65,.25,.25,.8,mat(0x3d4d55),10);box(scene,-27+i*2,.84,65,.65,.1,.65,warm,false)}
// Fuel station near the main avenue.
const fuel=new THREE.Group();fuel.position.set(68,0,5);scene.add(fuel);
box(fuel,0,.35,0,19,.7,13,mat(0x7d8b8d));box(fuel,0,4,-3.8,20,.35,14,mat(0x233d4b));for(const x of [-7,7])box(fuel,x,2,-3.8,.35,3.8,mat(0xe4e9e7));
box(fuel,0,4.25,-3.8,20,.14,14,mats.neon,false);box(fuel,0,2.2,-3.2,6,2.2,.18,mat(0x142a37));box(fuel,0,2.35,-3.08,4.5,.12,.06,warm,false);
for(const x of [-5,0,5]){box(fuel,x,1.05,2,1.1,1.8,.85,mat(0xdce3df));box(fuel,x,1.45,2.44,.68,.5,.04,mat(0x263e4c));box(fuel,x+.6,.75,2,.08,.8,.08,mat(0x111a21))}
building(88,-20,18,16,13,0x596f78); // service depot
// Port cranes and dock edge.
for(const x of [112,145]){box(scene,x,13,72,1.1,26,1.1,mat(0x344c58));box(scene,x+10,25,72,22,1,1,mat(0x344c58));box(scene,x+19,19,72,.6,12,.6,mat(0x344c58));box(scene,x+10,18,72,.5,13,.5,mat(0xffae63))}
for(let i=0;i<7;i++){box(scene,100+i*9,.25,82,7,.5,2.8,mat(0x5b6d72));box(scene,100+i*9,.55,83.5,6,.1,.12,warm,false)}
// Coastal boardwalk, palms and a small marina.
ground(164,.0,42,110,mat(0xb9a17c));for(let i=0;i<10;i++){const x=145+(i%2)*18,z=-42+i*9;const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);cyl(g,0,2,0,.22,.28,4,mat(0x8c6844),8);for(let k=0;k<6;k++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.35,4,5),mat(0x39785b));leaf.position.set(Math.cos(k*Math.PI/3)*1.3,4.1,Math.sin(k*Math.PI/3)*1.3);leaf.rotation.z=Math.PI/2-Math.cos(k*Math.PI/3)*.65;leaf.rotation.x=Math.sin(k*Math.PI/3)*.65;g.add(leaf)}}
box(scene,165,.3,52,30,.6,2.4,mat(0x765d46));for(let i=0;i<4;i++){const boat=new THREE.Group();boat.position.set(150+i*9,.4,64);scene.add(boat);const hull=new THREE.Mesh(new THREE.ConeGeometry(1.2,5,4),mat(0xe9e9df));hull.rotation.x=Math.PI/2;hull.rotation.z=Math.PI/2;boat.add(hull);box(boat,0,1,0,1.2,1.2,1.5,mat(0xf0f1ed))}
// Street lights
for(let i=0;i<24;i++){const t=i/24,p=loop.getPointAt(t);const g=new THREE.Group();g.position.set(p.x,0,p.z);scene.add(g);cyl(g,0,3,0,.12,.16,6,mat(0x344653),8);box(g,1.4,5.8,0,2.8,.13,.16,mat(0x344653));const lamp=new THREE.PointLight(0xffdba5,.35,12);lamp.position.set(2.6,5.5,0);g.add(lamp)}
// Player car construction
let carGroup;let activeWheelGroups=[];let carData=cars.find(c=>c.id===state.selected)||cars[0];let speed=0,heading=Math.PI/2,driving=false;let pos=new THREE.Vector3(18,0,44);let steerVisual=0;
function createCar(data){
  if(carGroup)scene.remove(carGroup);
  carGroup=new THREE.Group();scene.add(carGroup);
  const paint=new THREE.MeshPhysicalMaterial({color:state.paint[data.id]??data.color,metalness:.62,roughness:.24,clearcoat:1,clearcoatRoughness:.16});
  const trim=mat(0x101820,.35,.35), rubber=mat(0x101316,.94), glass=new THREE.MeshPhysicalMaterial({color:0x8db8c8,metalness:.35,roughness:.12,transparent:true,opacity:.76}), chrome=mat(0xb9c7ce,.2,.85);
  const head=new THREE.MeshStandardMaterial({color:0xfff1cc,emissive:0xffd68a,emissiveIntensity:2});
  const tail=new THREE.MeshStandardMaterial({color:0xf13d43,emissive:0xa20b18,emissiveIntensity:1.1});
  const addBox=(x,y,z,sx,sy,sz,m=paint,bevel=.04)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;carGroup.add(mesh);return mesh};
  const addSphere=(x,y,z,sx,sy,sz,m)=>{const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,18,12),m);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=true;carGroup.add(mesh);return mesh};
  // Low sculpted body, separate hood, cabin and bumpers give each model its own proportions.
  const sport=['sprint','gt','volt','monarch'].includes(data.id), suv=data.id==='rally', sedan=data.id==='metro';
  const length=suv?4.7:4.35, width=suv?2.12:2.0, roofY=suv?2.0:(sedan?1.88:1.78);
  addBox(0,.78,0,width,.55,length,paint);
  addSphere(0,.86,-1.25,width*.49,.28,1.05,paint);
  addSphere(0,.85,1.38,width*.49,.29,.78,paint);
  addBox(0,.69,-2.14,width*.94,.34,.18,trim);
  addBox(0,.69,2.14,width*.94,.34,.18,trim);
  // Hood creases and lower side skirts.
  for(const x of [-.62,.62]){const line=addBox(x,1.08,-1.34,.035,.025,1.18,chrome);line.rotation.z=-.035;addBox(x,.48,0,.12,.17,2.6,trim)}
  // Panoramic windshield, rear glass and floating roof.
  const wind=addBox(0,1.43,-1.02,1.43,.58,.075,glass);wind.rotation.x=-.32;
  const rearGlass=addBox(0,1.42,.96,1.35,.53,.075,glass);rearGlass.rotation.x=.32;
  addBox(0,roofY-.04,-.05,1.42,.1,1.32,paint);
  for(const side of [-1,1]){
    const sideGlass=addBox(side*.805,1.43,-.02,.045,.48,1.62,glass);
  }
  // Side window pillars and door seams.
  for(const side of [-1,1]){
    for(const z of [-.92,.1,.86]){const pillar=addBox(side*.79,1.35,z,.07,.72,.07,paint);pillar.rotation.z=side*.035}
    addBox(side*(width/2+.015),.91,.05,.025,.025,1.1,chrome);
    addSphere(side*1.03,1.28,-.48,.2,.11,.25,paint);
    addBox(side*1.12,1.27,-.48,.22,.07,.18,glass);
    addBox(side*.76,.62,1.85,.38,.12,.2,trim);
  }
  // Distinct front grille, intake, badge and headlamp assemblies.
  addBox(0,.79,-2.245,.78,.28,.035,mat(0x10171c,.45));
  for(let i=0;i<5;i++)addBox(0,.68+i*.045,-2.27,.72,.018,.02,chrome);
  addBox(0,.53,-2.25,1.45,.11,.04,trim);
  for(const x of [-.72,.72]){
    addBox(x,1.02,-2.19,.48,.19,.075,head);
    addBox(x,.99,2.19,.46,.17,.075,tail);
    addBox(x,.59,-2.24,.3,.08,.05,mat(0x252f35));
    addBox(x,.59,2.23,.3,.08,.05,mat(0x252f35));
  }
  // Wheels: rubber sidewall, alloy dish, spokes, lug details and arch lips.
  activeWheelGroups=[];
  for(const x of [-width*.49,width*.49])for(const z of [-1.38,1.38]){
    const wg=new THREE.Group();wg.position.set(x,.49,z);wg.userData.front=z<0;carGroup.add(wg);activeWheelGroups.push(wg);
    const tire=new THREE.Mesh(new THREE.CylinderGeometry(.47,.47,.29,28),rubber);tire.rotation.z=Math.PI/2;tire.castShadow=true;wg.add(tire);
    const rimMat=mat(state.rim??0xbfcbd4,.23,.88);
    const disc=new THREE.Mesh(new THREE.CylinderGeometry(.315,.315,.305,24),rimMat);disc.rotation.z=Math.PI/2;wg.add(disc);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.095,.095,.32,16),chrome);hub.rotation.z=Math.PI/2;wg.add(hub);
    for(let k=0;k<10;k++){const a=k*Math.PI/5;const spoke=new THREE.Mesh(new THREE.BoxGeometry(.045,.045,.27),chrome);spoke.position.set(0,Math.cos(a)*.19,Math.sin(a)*.19);spoke.rotation.x=a;wg.add(spoke);}
    const rotor=new THREE.Mesh(new THREE.TorusGeometry(.245,.025,6,24),mat(0x65727a,.4,.7));rotor.rotation.y=Math.PI/2;wg.add(rotor);
    const arch=new THREE.Mesh(new THREE.TorusGeometry(.51,.055,7,28,Math.PI),paint);arch.rotation.set(0,Math.PI/2,Math.PI);arch.position.set(x>0?.03:-.03,0,0);carGroup.add(arch);
  }
  // Mirrors, handles, side vents and exhausts.
  for(const side of [-1,1]){
    addBox(side*1.08,1.35,-.65,.24,.14,.22,paint);
    addBox(side*1.1,1.35,-.65,.16,.07,.16,glass);
    addBox(side*1.015,.95,.25,.035,.07,.22,chrome);
    addBox(side*.42,.51,2.23,.18,.09,.16,chrome);
  }
  // Model-specific aero and silhouette.
  if(sport){addBox(0,.48,-2.08,1.9,.12,.34,trim);addBox(0,.49,2.02,1.9,.12,.36,trim)}
  if(suv){addBox(0,1.94,.25,1.72,.09,1.7,trim);for(const x of [-.68,.68])addBox(x,1.78,.25,.08,.28,.08,chrome)}
  if(data.id==='gt'||data.id==='monarch'){addBox(0,1.55,1.8,1.85,.12,.34,trim);for(const x of [-.62,.62])addBox(x,1.38,1.72,.1,.38,.1,trim)}
  if(state.spoiler){addBox(0,1.8,1.75,2.05,.13,.38,trim);for(const x of [-.72,.72])addBox(x,1.59,1.72,.09,.4,.09,chrome)}
  // Front glass reflections and roof antenna.
  addBox(0,roofY+.03,.52,.025,.04,.5,chrome);
  const glow=new THREE.PointLight(0x35d9d4,.35,4);glow.position.set(0,.2,0);carGroup.add(glow);
  carGroup.position.copy(pos);carGroup.rotation.y=heading;
} 
createCar(carData);
function makeDisplayCar(id){
  const spec=cars.find(c=>c.id===id)||cars[0],g=new THREE.Group();
  const paint=new THREE.MeshPhysicalMaterial({color:state.paint[id]??spec.color,metalness:.55,roughness:.27,clearcoat:.8});
  const dark=mat(0x111820,.35),glass=mat(0x86adba,.2,.2),tire=mat(0x111416,.95),rim=mat(state.rim,.25,.8);
  const add=(x,y,z,sx,sy,sz,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};
  add(0,.7,0,1.9,.55,4,paint);add(0,1.15,-.15,1.45,.65,2,glass);add(0,1.48,-.1,1.3,.09,1.45,paint);
  for(const x of [-.92,.92])for(const z of [-1.25,1.25]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.25,18),tire);w.rotation.z=Math.PI/2;w.position.set(x,.43,z);g.add(w);const r=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.27,16),rim);r.rotation.z=Math.PI/2;r.position.copy(w.position);g.add(r)}
  for(const x of [-.65,.65]){add(x,.94,-2.02,.36,.13,.06,mat(0xffe6a8));add(x,.94,2.02,.35,.13,.06,mat(0xe34d52))}
  g.scale.setScalar(.67);return g;
}
function syncShowroom(){
  pads.forEach((pad,i)=>{for(const child of [...pad.children])if(child.userData.displayCar)pad.remove(child);const id=state.platforms[i];if(typeof id==='string'&&state.owned.includes(id)){const model=makeDisplayCar(id);model.userData.displayCar=true;model.position.y=.12;pad.add(model)}});
}
syncShowroom();
const player=new THREE.Group();scene.add(player);const avatar=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.85,4,8),mat(0x2c8e9a));avatar.position.y=.8;player.add(avatar);player.position.set(22,0,44);player.visible=false;
const keys={};addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='KeyF')toggleDrive();if(e.code==='Escape')pauseGame()});addEventListener('keyup',e=>keys[e.code]=false);
function toggleDrive(){driving=!driving;player.visible=!driving;$('drive-hud').classList.toggle('hidden',!driving);$('dashboard').classList.toggle('hidden',driving);if(driving){pos.copy(carGroup.position);toast('Ты за рулём. Поехали!')}else{player.position.set(pos.x+2,0,pos.z+2);toast('Ты вышел из автомобиля')}}
function pauseGame(){if($('modal').classList.contains('hidden')){showModal('ПАУЗА','Прогресс сохраняется автоматически.','Продолжить','В главное меню',()=>closeModal())}}
function showModal(title,desc,yes='ОК',no='ЗАКРЫТЬ',action=()=>closeModal()){ $('modal-content').innerHTML=`<h2>${title}</h2><p>${desc}</p><div class="modal-actions"><button class="primary-btn" id="modal-yes">${yes}</button><button class="secondary-btn" id="modal-no">${no}</button></div>`;$('modal').classList.remove('hidden');$('modal-yes').onclick=action;$('modal-no').onclick=closeModal}
function closeModal(){$('modal').classList.add('hidden')}$('modal-close').onclick=closeModal;
$('drive-btn').onclick=()=>toggleDrive();$('map-btn').onclick=()=>{toast('Исследуй районы на машине — карта открыта для тебя')};$('pause-btn').onclick=pauseGame;
const panel=$('panel'),content=$('panel-content');
function openPanel(type){panel.classList.remove('hidden');$('dashboard').classList.add('hidden');document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.panel===type));const titles={home:'ОБЗОР',dealer:'ТВОЙ АВТОСАЛОН',garage:'МОЙ ГАРАЖ',tuning:'МАСТЕРСКАЯ',activities:'АКТИВНОСТИ'};$('panel-title').textContent=titles[type]||'ROADLINE';$('panel-kicker').textContent='ROADLINE / '+type.toUpperCase();renderPanel(type)}
function renderPanel(type){
content.innerHTML='';
if(type==='dealer'){
const income=state.platforms.filter(Boolean).length*180;
content.innerHTML=`<p class="panel-note">Развивай свой бизнес: покупай автомобили, выставляй их в шоуруме и расширяй площадку. Каждая занятая платформа приносит $180 в минуту игрового времени.</p>
<div class="info-card"><small>ПАССИВНЫЙ ДОХОД / МИН</small><b style="color:var(--cyan);font-size:24px">${moneyFmt(income)}</b><small>Заполнено платформ: ${state.platforms.filter(Boolean).length}/4</small></div>
<div class="stat-row"><span>Уровень салона</span><b>${state.dealershipLevel+1}</b></div><div class="stat-row"><span>Следующее расширение</span><b>${moneyFmt(18000+state.dealershipLevel*22000)}</b></div>
<button class="primary-btn" id="expand-dealer">УЛУЧШИТЬ САЛОН ↗</button>
<h3 style="font:700 13px 'Space Grotesk';margin:22px 0 10px">ВЫСТАВОЧНЫЕ ПЛАТФОРМЫ</h3>
${state.platforms.map((v,i)=>`<div class="info-card"><b>Платформа ${i+1}</b><small>${typeof v==='string'?'Выставлен: '+(cars.find(c=>c.id===v)?.name||v)+' · +$180/мин':'Свободное место · требуется автомобиль'}</small><button class="small-btn" data-pad="${i}" style="margin-top:10px">${v?'СНЯТЬ АВТО':'ВЫСТАВИТЬ АВТО'}</button></div>`).join('')}
<h3 style="font:700 13px 'Space Grotesk';margin:23px 0 10px">КАТАЛОГ АВТОМОБИЛЕЙ</h3>
${cars.map(c=>`<div class="vehicle-card"><div class="car-swatch" style="--swatch:#${c.color.toString(16).padStart(6,'0')}"></div><div class="vehicle-info"><b>${c.name}</b><small>${c.type} · до ${c.max} км/ч</small><div class="price">${state.owned.includes(c.id)?'УЖЕ В ГАРАЖЕ':moneyFmt(c.price)}</div></div><button class="small-btn" data-buy="${c.id}" ${state.owned.includes(c.id)?'disabled':''}>${state.owned.includes(c.id)?'КУПЛЕНО':'КУПИТЬ'}</button></div>`).join('')}`;
$('expand-dealer').onclick=()=>{const cost=18000+state.dealershipLevel*22000;if(state.dealershipLevel>=3)return toast('Максимальный уровень салона');if(spend(cost)){state.dealershipLevel++;applyDealerExpansion();save();renderPanel('dealer');toast('Шоурум расширен!')}};
content.querySelectorAll('[data-pad]').forEach(b=>b.onclick=()=>{const i=+b.dataset.pad;if(state.platforms[i]){state.platforms[i]=false;syncShowroom();save();renderPanel('dealer');toast('Автомобиль снят с платформы')}else{const available=state.owned.find(id=>!state.platforms.includes(id));if(!available){toast('Сначала купи ещё один автомобиль');return}state.platforms[i]=available;syncShowroom();save();renderPanel('dealer');toast('Автомобиль выставлен! +$180/мин')}});
content.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{const id=b.dataset.buy,c=cars.find(x=>x.id===id);if(!c||state.owned.includes(id))return;if(!spend(c.price))return;state.owned.push(id);state.paint[id]=c.color;save();renderPanel('dealer');toast(c.name+' куплен!')});
}if(type==='garage'){content.innerHTML=`<p class="panel-note">Все твои автомобили доступны здесь. Выбирай машину, чтобы пересесть в неё в открытом мире.</p>${state.owned.map(id=>{const c=cars.find(x=>x.id===id);return `<div class="vehicle-card"><div class="car-swatch" style="--swatch:#${(state.paint[id]??c.color).toString(16).padStart(6,'0')}"></div><div class="vehicle-info"><b>${c.name}</b><small>${c.type}</small><div class="price">${c.max} KM/H · ${c.accel} ACC</div></div><button class="small-btn" data-select="${id}">${id===state.selected?'ВЫБРАНА':'ВЫБРАТЬ'}</button></div>`}).join('')}`;content.querySelectorAll('[data-select]').forEach(b=>b.onclick=()=>{state.selected=b.dataset.select;carData=cars.find(c=>c.id===state.selected);createCar(carData);syncShowroom();save();renderPanel('garage');toast('Автомобиль готов')})}
if(type==='tuning'){const c=cars.find(x=>x.id===state.selected);content.innerHTML=`<p class="panel-note">Настрой внешний вид и характеристики выбранного автомобиля. Изменения применяются сразу.</p><div class="info-card"><small>ТЕКУЩИЙ АВТОМОБИЛЬ</small><b>${c.name}</b><small>${c.type}</small></div><h3 style="font:700 12px 'Space Grotesk'">ЦВЕТ КУЗОВА</h3><div class="swatches">${[0x42c8c3,0xe05b54,0xe7e9ed,0x202a3a,0xe3aa4d,0x8b77c9,0x5c9b73].map(col=>`<button class="swatch" data-color="${col}" style="background:#${col.toString(16)}"></button>`).join('')}</div><h3 style="font:700 12px 'Space Grotesk';margin-top:18px">ЦВЕТ ДИСКОВ</h3><div class="swatches">${[0xbfcbd4,0x242b31,0xc58b45,0x9dabb8,0xe5e8ed].map(col=>`<button class="swatch" data-rim="${col}" style="background:#${col.toString(16)}"></button>`).join('')}</div><div class="stat-row"><span>Двигатель · уровень ${state.engine}/3</span><b>+$${state.engine*5} к мощности</b></div><button class="small-btn" id="engine-up">УЛУЧШИТЬ ДВИГАТЕЛЬ · $${12000*(state.engine+1)}</button><div class="stat-row" style="margin-top:15px"><span>Тормоза · уровень ${state.brakes}/3</span><b>Усиление торможения</b></div><button class="small-btn" id="brake-up">УЛУЧШИТЬ ТОРМОЗА · $${8500*(state.brakes+1)}</button><div class="stat-row" style="margin-top:15px"><span>Спойлер</span><b>${state.spoiler?'УСТАНОВЛЕН':'НЕ УСТАНОВЛЕН'}</b></div><button class="small-btn" id="spoiler">${state.spoiler?'СНЯТЬ СПОЙЛЕР':'УСТАНОВИТЬ · $6 000'}</button>`;content.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{state.paint[c.id]=+b.dataset.color;createCar(c);syncShowroom();save();toast('Цвет обновлён')});content.querySelectorAll('[data-rim]').forEach(b=>b.onclick=()=>{state.rim=+b.dataset.rim;createCar(c);syncShowroom();save();toast('Цвет дисков обновлён')});$('engine-up').onclick=()=>{if(state.engine>=3)return toast('Максимальный уровень');if(spend(12000*(state.engine+1))){state.engine++;save();renderPanel('tuning')}};$('brake-up').onclick=()=>{if(state.brakes>=3)return toast('Максимальный уровень');if(spend(8500*(state.brakes+1))){state.brakes++;save();renderPanel('tuning')}};$('spoiler').onclick=()=>{if(!state.spoiler&&!spend(6000))return;state.spoiler=!state.spoiler;createCar(c);syncShowroom();save();renderPanel('tuning')}}
if(type==='activities'){content.innerHTML=`<p class="panel-note">Прокладывай маршруты по Motor District, зарабатывай и открывай новые автомобили.</p><div class="activity-card"><div class="activity-icon">◉</div><div><b>Городской спринт</b><small>6 контрольных точек · награда $4 500</small></div><button class="small-btn" id="race-start">СТАРТ</button></div><div class="activity-card"><div class="activity-icon">↗</div><div><b>Экспресс-доставка</b><small>Доставь заказ в порт · награда $2 800</small></div><button class="small-btn" id="delivery-start">СТАРТ</button></div><div class="info-card"><small>ТВОЯ СТАТИСТИКА</small><div class="stat-row"><span>Завершено заездов</span><b>${state.stats.races}</b></div><div class="stat-row"><span>Доставок</span><b>${state.stats.deliveries}</b></div><div class="stat-row"><span>Пройдено расстояние</span><b>${(state.distance/1000).toFixed(1)} KM</b></div></div>`;$('race-start').onclick=()=>startActivity('race');$('delivery-start').onclick=()=>startActivity('delivery')}
}
$('close-panel').onclick=()=>{panel.classList.add('hidden');$('dashboard').classList.remove('hidden');document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'))};
document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>openPanel(b.dataset.panel));
$('objective-btn').onclick=()=>openPanel('dealer');
let activity=null,checkpoints=[],checkpointIndex=0,activityGroup=null;
function startActivity(type){if(activity)return toast('Сначала заверши текущую активность');activity=type;checkpointIndex=0;activityGroup=new THREE.Group();scene.add(activityGroup);const pts=type==='race'?[[18,44],[-52,68],[-100,10],[-58,-76],[42,-102],[105,-30]]:[[18,44],[75,12],[103,48]];checkpoints=pts.map((p,i)=>{const ring=new THREE.Mesh(new THREE.TorusGeometry(4,.3,8,32),new THREE.MeshBasicMaterial({color:i===0?0x58e0d9:0xffaa61}));ring.position.set(p[0],2,p[1]);ring.rotation.x=Math.PI/2;activityGroup.add(ring);return new THREE.Vector3(p[0],0,p[1])});$('panel').classList.add('hidden');$('dashboard').classList.add('hidden');$('drive-hud').classList.remove('hidden');if(!driving)toggleDrive();toast(type==='race'?'Заезд начался! Проезжай через кольца':'Доставка началась! Следуй к точке назначения')}
function finishActivity(){activityGroup?.parent?.remove(activityGroup);activity=null;if(checkpointIndex>=checkpoints.length){if(activity==='race'){} }if(activity===null){/* completion is handled before reset */}}
let passiveTimer=0,lastPos=pos.clone(),distanceTick=0;
const clock=new THREE.Clock();
function update(dt){if(driving){const boost=state.engine*.07;const max=carData.max*(1+boost)/3.6;const accel=carData.accel*(1+boost*.5);if(keys.KeyW||keys.ArrowUp)speed+=accel*dt;if(keys.KeyS||keys.ArrowDown)speed-=accel*(1.45+state.brakes*.16)*dt;if(keys.Space)speed*=Math.pow(.91-state.brakes*.025,dt*60);else speed*=Math.pow(.992,dt*60);speed=clamp(speed,-max*.35,max);const turn=(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0);const speedFactor=clamp(Math.abs(speed)/7,0,1);heading+=turn*carData.steer*carData.grip*speedFactor*dt*Math.sign(speed||1);carGroup.rotation.y=heading;activeWheelGroups.forEach(w=>{w.rotation.x-=speed*dt/.47;w.rotation.y=w.userData.front?-turn*.22:0});const forward=new THREE.Vector3(Math.sin(heading),0,Math.cos(heading));const previousPos=pos.clone();pos.addScaledVector(forward,speed*dt);for(const zone of solidZones){if(Math.abs(pos.x-zone.x)<zone.w/2+1.35&&Math.abs(pos.z-zone.z)<zone.d/2+1.8){pos.copy(previousPos);speed*=-.18;break}}pos.x=clamp(pos.x,-210,210);pos.z=clamp(pos.z,-210,210);carGroup.position.set(pos.x,0,pos.z);const kmh=Math.round(Math.abs(speed)*3.6);$('speed').textContent=String(kmh).padStart(3,'0');$('gear').textContent=speed<-.5?'R':'D';if(Math.abs(speed)>2){state.distance+=Math.abs(speed)*dt;distanceTick+=Math.abs(speed)*dt;if(distanceTick>220){earn(120,'+$120 · За дистанцию');distanceTick=0}}if(activity&&checkpoints[checkpointIndex]){const d=Math.hypot(pos.x-checkpoints[checkpointIndex].x,pos.z-checkpoints[checkpointIndex].z);if(d<5){checkpointIndex++;if(checkpointIndex>=checkpoints.length){const type=activity;activityGroup?.parent?.remove(activityGroup);activity=null;checkpoints=[];if(type==='race'){state.stats.races++;earn(4500,'Заезд завершён · +$4 500')}else{state.stats.deliveries++;earn(2800,'Доставка выполнена · +$2 800')}save();toast('Отличная работа!');openPanel('activities')}else{checkpoints.forEach((p,i)=>{const ring=activityGroup.children[i];ring.material.color.set(i===checkpointIndex?0x58e0d9:0x6e8791)})}}}}
else{const walk=new THREE.Vector3((keys.KeyD?1:0)-(keys.KeyA?1:0),0,(keys.KeyS?1:0)-(keys.KeyW?1:0));if(walk.length()>0){walk.normalize().multiplyScalar((keys.ShiftLeft?9:5)*dt).applyAxisAngle(new THREE.Vector3(0,1,0),heading);player.position.add(walk);heading=Math.atan2(walk.x,walk.z);player.rotation.y=heading}if(keys.Space)player.position.y=.4;else player.position.y=0}
const target=driving?carGroup.position:player.position;const camOffset=new THREE.Vector3(-Math.sin(heading)*13,7.2,-Math.cos(heading)*13);const desired=target.clone().add(camOffset);camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(target.x,target.y+1.1,target.z);
passiveTimer+=dt;if(passiveTimer>=60){const inc=state.platforms.filter(Boolean).length*180;if(inc)earn(inc,'Доход автосалона · '+moneyFmt(inc));passiveTimer=0}
}
function drawMap(){const c=$('minimap'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle='#132632';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#647986';ctx.lineWidth=7;ctx.beginPath();loop.getPoints(180).forEach((p,i)=>i?ctx.lineTo(95+p.x*.42,66+p.z*.42):ctx.moveTo(95+p.x*.42,66+p.z*.42));ctx.closePath();ctx.stroke();ctx.strokeStyle='#397d91';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(94,8);ctx.lineTo(94,124);ctx.stroke();ctx.fillStyle='#5ce1dc';const x=95+pos.x*.42,z=66+pos.z*.42;ctx.beginPath();ctx.arc(x,z,4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffae69';ctx.fillRect(95+18*.42-2,66+24*.42-2,4,4)}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);update(dt);drawMap();renderer.render(scene,camera)}animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8))});
updateHud();setInterval(()=>save(),15000);
setTimeout(()=>toast('Добро пожаловать в Motor District. Начни с автосалона!'),900);
