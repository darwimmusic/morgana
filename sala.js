import {montarAla} from './acabamento.js'
import {criarLar} from './lar.js'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {V} from './rig.js'
import {surfaces} from './percurso.js'
const {sin,cos,PI,abs,exp,max,min}=Math
let seed=176
function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
function texture(kind,w=512,h=512){
 if(typeof document==='undefined')return new T.Texture()
 const el=document.createElement('canvas');el.width=w;el.height=h
 const c=el.getContext('2d')
 c.fillStyle='#f4f2ee';c.fillRect(0,0,w,h)
 if(kind==='oak'){
  for(let j=0;j<920;j++){
   const y=rand()*h,a=rand()*3
   c.strokeStyle='rgba(88,44,22,'+(.016+rand()*.073)+')'
   c.lineWidth=.52+rand()*1.5;c.beginPath()
   for(let x=0;x<=w;x+=4)c.lineTo(x,y+a*sin(x*.013+y*.02)+1.1*sin(x*.061+y*.081))
   c.stroke()
  }
 }else if(kind==='flax'){
  for(let i=0;i<w;i+=3){c.fillStyle='rgba(56,33,13,.16)';c.fillRect(i,0,1,h);c.fillRect(0,i,w,1)}
 }else if(kind==='art'){
  c.fillStyle='#f1e4c7';c.fillRect(0,0,w,h)
  c.fillStyle='#dd7245';c.beginPath();c.arc(285,199,114,0,2*PI);c.fill()
  for(let i=0;i<4;i++){
   c.fillStyle=['#deb86e','#ac7953','#718477','#344e48'][i]
   c.beginPath();c.moveTo(0,512);for(let x=0;x<=512;x++)c.lineTo(x,301+i*38+sin(x*.009+i*.92)*44)
   c.lineTo(512,512);c.fill()
  }
 }
 let pixels=c.getImageData(0,0,w,h)
 for(let k=0;k<pixels.data.length;k+=4){let l=(rand()-.5)*(kind==='flax'?37:14);for(let j=0;j<3;j++)pixels.data[k+j]+=l}
 c.putImageData(pixels,0,0)
 let map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;return map
}
function blob(){
 if(typeof document==='undefined')return new T.Texture()
 let c=document.createElement('canvas');c.width=c.height=96
 let g=c.getContext('2d'),u=g.createRadialGradient(48,48,0,48,48,48)
 u.addColorStop(0,'#190c07');u.addColorStop(.36,'rgba(31,18,8,.65)');u.addColorStop(1,'rgba(34,14,8,0)');g.fillStyle=u;g.fillRect(0,0,96,96)
 return new T.CanvasTexture(c)
}
export function room(scene,renderer,interior,maps){
 let oak=texture('oak'),cloth=texture('flax'),art=texture('art'),dust=texture('plaster')
 const cache=new Map(),geom=new Map(),pick=[]
 const mat=(color,map=null,roughness=.84)=>{
  if(color?.isMaterial)return color
  let id=color+':'+map?.uuid+':'+roughness
  if(!cache.has(id))cache.set(id,new T.MeshStandardMaterial({color,map,roughness}))
  return cache.get(id)
 }
 scene.background=new T.Color(0xcab99c)
 scene.fog=new T.FogExp2(0xf3dfc6,.00082)
 const mesh=(g,m,x,y,z,par=scene)=>{
  let q=new T.Mesh(g,mat(m));q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;par.add(q);return q
 }
 function block(x,y,z,w,h,d,m,r=0,par=scene){
  let id=[w,h,d,r].join(',')
  if(!geom.has(id))geom.set(id,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d))
  return mesh(geom.get(id),m,x,y,z,par)
 }
 const rod=(x,y,z,r,h,m,par=scene,r2=r)=>mesh(new T.CylinderGeometry(r,r2,h,28),m,x,y,z,par)
 const ball=(x,y,z,sx,sy,sz,m,par=scene)=>{
  const q=mesh(new T.SphereGeometry(1,22,13),m,x,y,z,par);q.scale.set(sx,sy,sz);return q
 }
 const shadowMap=blob()
 function shadow(x,y,z,w,d,a,par=scene){
  let q=mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:a,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),x,y+.09,z,par)
  q.rotation.x=-PI/2;q.scale.set(w,d,1);q.castShadow=q.receiveShadow=false;return q
 }
 const outline=new T.Group();scene.add(outline)
 const arcMat=new T.MeshBasicMaterial({color:0xffed9e,transparent:true,opacity:.87,depthWrite:false})
 let dots=[]
 for(let i=0;i<25;i++){let q=ball(0,0,0,.65,.65,.65,arcMat,outline);q.castShadow=false;dots.push(q)}
 let landing=mesh(new T.RingGeometry(5.5,6.25,60),new T.MeshBasicMaterial({color:0xffea96,side:T.DoubleSide,transparent:true,opacity:.96}),0,0,0,outline)
 landing.rotation.x=-PI/2;landing.castShadow=false
 // Agrupar as peças dos objetos interativos sem desligar os seus pivôs.
 const lar=criarLar(scene,{mat,mesh,block,rod,ball,oak,cloth,dust,rand,shadow})
 for(const group of [...lar.fixed,scene]){
  const bins=new Map()
  for(let o of group.children){
    if(!o.isMesh||pick.includes(o)||o.material.transparent||o.geometry.type==='SphereGeometry'&&o.material.isMeshBasicMaterial)continue
    let key=o.material.uuid+o.castShadow
    if(!bins.has(key))bins.set(key,[])
    bins.get(key).push(o)
  }
  for(const list of bins.values()){
    if(list.length<5)continue
    const buf=list.map(o=>{o.updateMatrix();let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);return g})
    const merged=mesh(mergeGeometries(buf),list[0].material,0,0,0,group)
    merged.castShadow=list[0].castShadow
    for(let o of list)group.remove(o)
    buf.forEach(g=>g.dispose())
  }
 }
 const wing=montarAla(scene,interior,pick,maps,renderer)
 const ambient=new T.HemisphereLight(0xfff2df,0xc69a76,1.39);scene.add(ambient)
 const sun=new T.DirectionalLight(0xffe5bc,2.48)
 sun.position.set(430,323,-330);sun.castShadow=true
 Object.assign(sun.shadow.camera,{near:10,far:1110,left:-438,right:675,top:319,bottom:-319});sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.34;sun.shadow.bias=-.00032;sun.shadow.radius=2
 const fill=new T.DirectionalLight(0xfff6e9,.71);fill.position.set(-255,241,380)
 scene.add(sun,fill);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 const sm=[shadow(0,0,0,65,24,.47),...Array.from({length:4},()=>shadow(0,0,0,8.8,6.9,.83))]
 function update(camera,game,actor,rig,life,time,wide=false){
  wing?.update(camera,game,wide)
  scene.fog.density=wide?.00014:.00082
  lar.update(camera,game,life,time)
  actor.updateMatrixWorld(true)
  sm.forEach((o,i)=>{
   const paw=rig.feet[i-1],q=i?V(paw.x+.62,paw.y,paw.z):V(0,0,0)
   q.applyMatrix4(actor.matrixWorld)
   let level=0
   for(let s of surfaces)if(s.y<=q.y+1.04&&abs(q.x-s.x)<s.w*.5&&abs(q.z-s.z)<s.d*.5)level=max(level,s.y)
   o.position.set(q.x,level+(!level?.61:.27),q.z);o.rotation.order='YXZ';o.rotation.y=game.heading
   o.material.opacity=(i?.85:.54)*exp(-max(0,q.y-level)*(i?.324:.054))
  })
 }
 function trail(arc){
  outline.visible=!!arc
  if(arc){
   landing.position.copy(arc.at(-1));landing.position.y-=1.15
   dots.forEach((q,i)=>{q.visible=i>0&&i<24;q.position.copy(arc[i])})
  }
 }
 return {pick,update,trail,reflection:wing?.reflection,telemetry:wing?.telemetry,visibility:wing.visibility}
}

