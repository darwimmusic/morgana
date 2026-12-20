import * as T from 'three'
import {V,mix,S} from './rig.js'
import {pontos} from './planta.js'
const {PI,sin,cos,abs,min,max,exp}=Math

// No Blender as linhas da textura partem de -Y, o +Z da casa.
export async function luzPiso(id='interior'){
 const src=document.getElementById(id)
 const raw=Uint8Array.from(atob(src.textContent.trim()),x=>x.charCodeAt(0));src.remove()
 const bytes=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const [w,h]=new Uint16Array(bytes,0,2),data=new Uint8Array(bytes,4)
 const rgba=new Uint8Array(w*h*4)
 for(let i=0;i<w*h;i++){
  rgba[4*i]=data[3*i];rgba[4*i+1]=data[3*i+1];rgba[4*i+2]=data[3*i+2];rgba[4*i+3]=255
 }
 const tex=new T.DataTexture(rgba,w,h,T.RGBAFormat)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
export function criarLar(scene,lib){
 const {mat,mesh,block,rod,ball,oak,cloth,dust,rand,shadow}=lib
 const grupos={},group=(name,parent=scene)=>{
  const g=new T.Group();g.name=name;parent.add(g);grupos[name]=g;return g
 }
 const porta=group('entrada'),sala=group('objetos')
 const dark=mat(0x44322b,oak),madeira=mat(0xb27043,oak),clara=mat(0xe2ae70,oak)
 const creme=mat(0xf6e4bd,dust),azul=mat(0x235653,oak),tinta=mat(0x143b3f,oak),quadro=mat(0x407572,oak)
 const paredeM=mat(0xe1ceb0,dust),metal=mat(0xbc8743,null,.29),green=mat(0x627563,dust)
 metal.metalness=.56
 const cores={creme,azul,parede:paredeM}
 const box=(par,x,y,z,w,h,d,m,r=0)=>block(x,y,z,w,h,d,m,r,par)
 const orb=(par,x,y,z,w,h,d,m)=>ball(x,y,z,w,h,d,m,par)
 function line(par,start,end,r,m,r2=r){
  const a=V(...start),b=V(...end),dir=b.clone().sub(a)
  const obj=rod(...a.lerp(b,.5).toArray(),r,dir.length(),m,par,r2)
  obj.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return obj
 }
 function ring(par,x,y,z,r,t,m,axis='y'){
  const o=mesh(new T.TorusGeometry(r,t,7,36),m,x,y,z,par)
  if(axis==='x')o.rotation.y=PI/2
  if(axis==='y')o.rotation.x=PI/2
  return o
 }
 const flap=group('portinhola',porta);flap.position.set(450,46.4,192)
 const vidro=new T.MeshStandardMaterial({color:0x437f79,transparent:true,opacity:.32,roughness:.15,depthWrite:false})
 box(flap,0,-22,0,1.2,43.5,42,vidro,.56)
 for(const z of [-20,20])box(flap,0,-22,z,1.6,44,1.85,tinta,.62)
 box(flap,0,-43,0,2,2.6,41,tinta,.64)
 box(flap,0,-41,0,2.2,.74,39,metal,.28)
 line(flap,[0,0,-22],[0,0,22],1.47,metal)
 // Comedouros, caixa e poste. Mantemos cada elemento reativo fora da malha fixa.
 box(sala,412,.16,271,42,.31,57,mat(0x508985,cloth),.15)
 const contents=[]
 for(const id of ['comida','agua']){
  const {x,z}=pontos[id],m=id==='agua'?mat(0x84b1aa):creme
  rod(x,1.54,z,10.8,2.65,m,sala,8.7)
  ring(sala,x,3.03,z,10.43,.77,m)
  const fill=group(id);fill.position.set(x,3,z)
  rod(0,0,0,9.8,.32,id==='agua'?mat(0x71b9c5,null,.12):mat(0x703e22),fill)
  if(id==='comida'){
   for(let i=0;i<75;i++){
    const a=i*2.39,r=8.8*Math.sqrt(rand())
    orb(fill,r*cos(a),.15+rand()*(2-r*.11),r*sin(a),.93,.78,.93,mat([0x934923,0xa96235,0xcb7b44][i%3]))
   }
  }else{
   ring(fill,0,.22,0,7.4,.16,mat(0xb4e0df))
   orb(fill,-2,.21,5,2.8,.12,.5,creme)
  }
  contents.push(fill)
 }
 const {x:ax,z:az}=pontos.areia
 box(sala,ax,1.12,az,65,2.52,53,mat(0xdb9861),1.2)
 for(const s of [-1,1]){
  box(sala,ax,5,az+s*25,64,9,3,creme,1.41)
  box(sala,ax+s*31,s===1?2.5:6,az,3,s===1?5:12,52,creme,1.3)
 }
 box(sala,ax,2.72,az,60,1.15,48,mat(0xc2ae97,dust),.55)
 for(let i=0;i<137;i++)orb(sala,ax+rand()*57-28.5,3.27,az+rand()*44-22,.77,.28,.5,mat([0xcdbc9c,0xddc9ab,0xb7a28b][i%3]))
 const {x:sx,z:sz}=pontos.sisal
 box(sala,sx,1,sz,35,2.2,35,clara,1)
 rod(sx,40,sz,7,76,mat(0xceaa74,cloth),sala)
 for(let i=0;i<57;i++)ring(sala,sx,4+1.28*i,sz,7,.64,i%3?clara:mat(0xb89568))
 rod(sx,79,sz,8,4,madeira,sala)
 line(sala,[sx,80,sz],[sx-16,80,sz],1.43,madeira)
 line(sala,[sx-16,80,sz],[sx-16,62,sz],.23,creme)
 orb(sala,sx-16,60,sz,4,4,4,mat(0xa73d20,cloth))
 const yarn=group('bolinha'),catnip=group('rato'),key=group('corda',catnip)
 orb(yarn,0,0,0,5.2,5.2,5.2,mat(0xd94c2c,cloth))
 for(let j=0;j<12;j++){
  const o=ring(yarn,0,0,0,5.05,.27,j%4?mat(0xf68547):mat(0xfcbd68));o.rotation.set(j*.7,j*.51,j*.83)
 }
 const grey=mat(0x837b87,cloth),pink=mat(0xf39481)
 orb(catnip,0,4.5,0,8.3,4.7,4.6,grey)
 for(const s of [-1,1]){
  orb(catnip,2,8,3*s,2.5,2.75,1.02,pink)
  orb(catnip,5.7,5.6,2.88*s,.72,.72,.69,tinta)
  orb(catnip,-.9,1.89,3.5*s,1.9,1.86,.75,dark)
 }
 orb(catnip,8.15,4.02,0,.9,.83,.87,pink)
 for(let i=0;i<7;i++)line(catnip,[-7-i*1.65,1.3,2*sin(i*.85)],[-7-(i+1)*1.65,1.3,2*sin((i+1)*.85)],.39,pink)
 key.position.set(-3,8,0)
 rod(0,1.9,0,.59,3.8,metal,key)
 for(const s of [-1,1])ring(key,1.51*s,4,0,1.46,.41,metal,'z')
 const toyShade=[shadow(0,0,0,15,12,.66),shadow(0,0,0,23,14,.69)]
 const pts=new Float32Array(192*3)
 for(let j=0;j<pts.length;j+=3){pts[j]=140+rand()*495;pts[j+1]=8+rand()*196;pts[j+2]=-87+rand()*359}
 const moteG=new T.BufferGeometry();moteG.setAttribute('position',new T.BufferAttribute(pts,3))
 const motes=new T.Points(moteG,new T.PointsMaterial({size:.97,color:0xffeeb6,transparent:true,opacity:.58,depthWrite:false,blending:T.AdditiveBlending}))
 scene.add(motes)
 const fixed=[porta,sala,catnip,contents[0]]
 function update(camera,game,life,t){
  const cx=camera.position.x,x=game.p.x
  porta.visible=(x<=450&&cx<447)||(x>450&&cx>453)
  flap.rotation.z=life.door
  motes.position.set(4*cos(.5*t),7*sin(.42*t),5*sin(.51*t))
  const b=life.ball,r=life.mouse
  yarn.position.set(b.x,5.5+b.h,b.z);yarn.rotation.set(b.rx,0,b.rz)
  catnip.position.set(r.x,.25+.22*sin(t*31)*Math.sign(r.motor),r.z);catnip.rotation.y=r.dir
  key.rotation.y=r.key
  for(const [i,q] of [b,r].entries())toyShade[i].position.set(q.x,.44,q.z)
  contents[0].position.y=2.4+life.hunger*.009;contents[1].position.y=2.96+life.thirst*.004
  if(life.mode==='drink')contents[1].rotation.y=sin(t*10)*.2
 }
 return {fixed,update,flap}
}

