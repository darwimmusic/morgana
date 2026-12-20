import * as T from 'three'
import {V} from './rig.js'
// A posição de cada osso vem da transformação que deforma a pelagem.
export function skeleton(actor,rig){
 const root=new T.Group();root.name='Raio X · ossos de animação';actor.add(root)
 const n=rig.bones.length,points=rig.bones.map(()=>V())
 const from=rig.bones.map(b=>rig.bones.indexOf(b.parent))
 const line=new T.CylinderGeometry(.15,.38,1,7),dot=new T.SphereGeometry(.51,10,8)
 const mat=()=>new T.MeshBasicMaterial({depthWrite:false,depthTest:false,toneMapped:false})
 const rods=new T.InstancedMesh(line,mat(),n+8),joints=new T.InstancedMesh(dot,mat(),n)
 root.add(rods,joints);root.visible=false
 rods.frustumCulled=joints.frustumCulled=false;rods.renderOrder=110;joints.renderOrder=111
 const cyan=new T.Color(0x7cf4ff),orange=new T.Color(0xffbd67),white=new T.Color(0xe8ffff)
 const up=V(0,1,0),q=new T.Quaternion(),m=new T.Matrix4()
 let count=0
 const rod=(a,b,color,k=1)=>{
  let delta=b.clone().sub(a),size=delta.length();if(size<.01)return
  q.setFromUnitVectors(up,delta.normalize())
  m.compose(a.clone().lerp(b,.5),q,V(k,size,k))
  rods.setMatrixAt(count,m);rods.setColorAt(count++,color)
 }
 const ghost={value:0}
 for(let q of actor.children.slice(0,2)){
  const mat=q.material
  mat.uniforms.raiox=ghost
  mat.fragmentShader='uniform float raiox;\n'+mat.fragmentShader.replace('vec4(rgb,1.0)','vec4(mix(rgb,vec3(.047,.129,.188)+rgb*.28,raiox),1.0)')
 }
 return (on)=>{
  ghost.value=on?1:0;root.visible=on
  for(let i=0;i<n;i++){
   let b=rig.bones[i]
   b.matrixWorld.multiplyMatrices(rig.m[i],rig.bind[i])
   if(b.parent)b.matrix.copy(b.parent.matrixWorld).invert().multiply(b.matrixWorld)
   else b.matrix.copy(b.matrixWorld)
   points[i].setFromMatrixPosition(b.matrixWorld)
  }
  if(!on)return
  count=0
  for(let i=0;i<n;i++){
   let c=(i>=13&&i<=17)||(i>=22&&i<=25)||i===7?orange:cyan
   let d=i===0?.48:i>=26?.65:1.05
   m.makeScale(d,d,d).setPosition(points[i]);joints.setMatrixAt(i,m)
   joints.setColorAt(i,i===0?orange:white)
   if(i>1)rod(points[from[i]],points[i],c,i>=26?.64:.97)
  }
  for(let i of [12,17,21,25]){
   let p=V().setFromMatrixPosition(rig.bind[i]).add(V(2.35,-.64,0)).applyMatrix4(rig.m[i])
   rod(points[i],p,i===12||i===21?cyan:orange,.81)
  }
  rod(points[5],V(26.29,25.1,0).applyMatrix4(rig.m[5]),white)
  rod(points[41],rig.tail[16],cyan,.66)
  rods.count=count;rods.instanceMatrix.needsUpdate=joints.instanceMatrix.needsUpdate=true
  rods.instanceColor.needsUpdate=joints.instanceColor.needsUpdate=true
 }
}
