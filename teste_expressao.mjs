import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadModel} from './casaco.js'
import {Rig,legs,V} from './rig.js'
import {Descanso} from './descanso.js'
import {Expressao} from './expressao.js'

const src=await loadModel(readFileSync(new URL('./gato.bin.gz',import.meta.url)).toString('base64'))
function skinMinimum(mats){
  let low=Infinity
  for(let i=0;i<src.count;i+=23){
    const x=src.pos[3*i],y=src.pos[3*i+1],z=src.pos[3*i+2]
    let altitude=0
    for(let k=i*4;k<i*4+4;k++){
      const m=mats[src.ids[k]].elements
      altitude+=src.weights[k]*(m[1]*x+m[5]*y+m[9]*z+m[13])
    }
    low=Math.min(low,altitude)
  }
  return low
}
const modes=['play','scare','pet','eat','drink','scratch','dig']
const rig=new Rig(),rest=new Descanso(),exp=new Expressao()
const dt=1/120
for(const mode of modes){
  let low=Infinity,maxError=0,peak=0,lash=0,apex=0,fur=0,blink=0
  let minimumHead=Infinity,minimumLick=Infinity,touch=0,strokes=0
  for(const side of [-1,1]){
    exp.reset();rest.reset()
    let prev=null,tap=false
    for(let i=0;i<=540;i++){
      const time=i*dt,action=time<4?mode:null
      const frame=step=>{
        rig.pose(time,.6,0,-.58*side,0)
        rest.apply(rig,step,false)
        exp.apply(rig,step,action,side)
      }
      frame(dt)
      if(i%48===17){
        const skin=rig.m.map(m=>m.clone())
        frame(0)
        assert.ok(skin.every((m,j)=>m.equals(rig.m[j])),mode+' durante a pausa')
      }
      assert.ok(rig.m.every(m=>m.elements.every(Number.isFinite)&&m.determinant()>.85),mode)
      if(i%24===0)low=Math.min(low,skinMinimum(rig.m))
      for(let k=0;k<4;k++){
        const chain=rig.joints[k]
        for(let j=1;j<4;j++){
          const error=Math.abs(chain[j].distanceTo(chain[j-1])-legs[k].L[j-1])
          maxError=Math.max(maxError,error)
          if(prev)peak=Math.max(peak,prev[k][j].distanceTo(chain[j]))
        }
      }
      prev=rig.joints
      if(time>.4&&time<3.95){
        blink=Math.max(blink,rig.blink)
        minimumHead=Math.min(minimumHead,rig.head.y)
        apex=Math.max(apex,rig.tail.at(-1).y)
        fur=Math.max(fur,exp.fur)
        if(exp.tongue.visible){
          const end=V(.779,-.705,0).applyMatrix4(exp.tongue.matrix)
          minimumLick=Math.min(minimumLick,end.y)
          assert.ok(Math.abs(end.x-23)<3,mode+' posição do pote')
        }
        if(exp.hit>.8){
          if(!tap)strokes++
          const k=side>0?0:1
          lash=Math.max(lash,rig.feet[k].x)
          if(mode==='scratch')
            for(const toe of exp.claws)touch=Math.max(touch,V(1.06,-.315,.39).applyMatrix4(toe.matrix).x)
        }
        tap=exp.hit>.8
      }
    }
    assert.equal(exp.state,null);assert.equal(exp.root.visible,false)
    assert.equal(exp.blend,0)
  }
  assert.ok(maxError<.1&&low>-.1&&peak<2.6,mode+' articulações')
  if(mode==='play')assert.ok(minimumHead<16&&lash>26&&strokes>=2)
  if(mode==='pet')assert.ok(blink>.89)
  if(mode==='scare')assert.ok(apex>47&&fur>.7)
  if(mode==='scratch')assert.ok(touch>25.4&&touch<26.7&&strokes>=9)
  if(mode==='dig')assert.ok(strokes>9&&lash>16)
  if(mode==='eat'||mode==='drink')assert.ok(Math.abs(minimumLick-3)<.6)
  console.log(mode,'OK',{low:+low.toFixed(3),maxError:+maxError.toFixed(3),peak:+peak.toFixed(3),strokes})
}
for(const pose of ['sit','lie']){
  exp.reset();rest.reset();rest.select(pose)
  for(let i=0;i<500;i++){
    rig.pose(i*dt,.6,0,-.47,0)
    rest.apply(rig,dt,true,-.47)
    const feet=rig.feet.map(p=>({...p}))
    exp.apply(rig,dt,i>280?'pet':null)
    assert.deepEqual(rig.feet,feet)
  }
  assert.equal(rest.state,pose)
}
