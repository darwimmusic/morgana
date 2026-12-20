import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Rig,legs,V} from './rig.js'
import {Descanso} from './descanso.js'
import {loadModel} from './casaco.js'

const source=await loadModel(readFileSync(new URL('./gato.bin.gz',import.meta.url)).toString('base64'))
function skinMin(m){
  let low=100,limb=-1
  for(let i=0;i<source.count;i+=7){
    const x=source.pos[3*i],y=source.pos[3*i+1],z=source.pos[3*i+2]
    let h=0
    for(let j=i*4;j<i*4+4;j++){
      const a=m[source.ids[j]].elements
      h+=source.weights[j]*(x*a[1]+y*a[5]+z*a[9]+a[13])
    }
    if(h<low){low=h;limb=source.ids[4*i]}
  }
  return [low,limb]
}
for(const look of [-.95,.95]){
  const rig=new Rig(),d=new Descanso(),states=new Set()
  const dt=1/60
  let lo=100,lowest='',maxError=0,tailSpeed=0,limbSpeed=0,oldTail,oldPos
  let washCount=0,lastLick=false,earDist=100,mouthDist=100,sitY=100,lieY=100
  function tick(dt,active,angle=look){
    rig.pose(d.time+dt,.6,0,angle,0)
    d.apply(rig,dt,active,angle)
  }
  for(let i=0;i<60*48;i++){
    tick(dt,true)
    states.add(d.state)
    for(const m of rig.m)assert.ok(m.elements.every(Number.isFinite)&&m.determinant()>.83)
    rig.joints.forEach((j,k)=>{
      if(k!==Number(look>0))assert.ok(j[3].y>=1.49)
      j.forEach((v,h)=>{
        if(h)maxError=Math.max(maxError,Math.abs(v.distanceTo(j[h-1])-legs[k].L[h-1]))
        if(oldPos)limbSpeed=Math.max(limbSpeed,v.distanceTo(oldPos[k][h]))
      })
    })
    if(oldTail)rig.tail.forEach((v,j)=>tailSpeed=Math.max(tailSpeed,v.distanceTo(oldTail[j])))
    oldTail=rig.tail;oldPos=rig.joints
    if(i%24===0&&d.blend){
      const [low,limb]=skinMin(rig.m)
      if(low<lo){lo=low;lowest=rig.bones[limb].name}
    }
    if(d.state==='sit'&&d.blend===1){
      sitY=Math.min(sitY,rig.joints[2][0].y)
      assert.equal(rig.feet.filter(f=>f.contact).length,4)
    }
    if(d.state==='lie')lieY=Math.min(lieY,rig.head.y)
    if(d.state==='groom'){
      const i=Number(look>0)
      const toe=legs[i].rest[3].clone().add(V(1.48,-.44,0)).applyMatrix4(rig.m[legs[i].first+3])
      const ear=V(19.45,30,4.9*d.side).applyMatrix4(rig.m[5])
      earDist=Math.min(earDist,ear.distanceTo(toe))
      if(d.tongue.visible){
        const mouth=V(1.22,-.47,0).applyMatrix4(d.tongue.matrix)
        mouthDist=Math.min(mouthDist,mouth.distanceTo(toe))
        if(!lastLick)washCount++
      }
      lastLick=d.tongue.visible
    }
    if(d.blend&&i%60===8){
      const snapshot=rig.m.map(mat=>mat.clone())
      tick(0,true)
      rig.m.forEach((v,k)=>assert.ok(v.equals(snapshot[k]),'Pausa alterou a pose'))
    }
  }
  console.log({look,states,lo,lowest,maxError,limbSpeed,tailSpeed,washCount,earDist,mouthDist,sitY,lieY})
  assert.deepEqual([...states],['idle','sit','groom','lie'])
  assert.ok(maxError<.1&&lo>-.08)
  assert.ok(sitY<10&&lieY<9&&washCount>=3&&earDist<1.3&&mouthDist<1.7)
  for(const mode of ['sit','groom','lie']){
    d.reset();d.select(mode)
    for(let i=0;i<120;i++)tick(dt,true)
    assert.equal(mode,d.state)
    for(let i=0;i<17;i++)tick(dt,false)
    assert.equal(d.state,'idle')
    assert.equal(d.blend,0)
    assert.equal(d.tongue.visible,false)
  }
}
