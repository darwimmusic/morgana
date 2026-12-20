import assert from 'node:assert/strict'
import {Circuit,surfaces,wrap} from './percurso.js'
import {Rig,V} from './rig.js'
import {Euler} from 'three'

const g=new Circuit(),rig=new Rig(),dt=1/120
let prev=null,clock=0,slip=0,contacts=0,headStep=0,worstStep='',previousHead,low=1,high=1
const rounded=v=>v.toArray().map(x=>Number(x.toFixed(2)))
function place(id=0,x=-292,z=32,angle=0){
 g.reset();g.surface=surfaces[id];g.level=g.surface.y
 g.motion.world.set(x,0,z);g.motion.heading=angle;g.sync()
 prev=previousHead=null
}
function tick(axis=0,steer=0,run=false,charge=null){
 g.move(dt,axis,steer,run,charge)
 const m=g.motion,b=g.body
 clock+=dt
 rig.pose(clock,m.phase,m.speed,0,m.turn,b?.pose||m.pose,m.run,b)
 const rot=new Euler(0,m.heading,g.roll,'YXZ')
 const head=rig.head.clone().applyEuler(rot).add(g.p)
 if(previousHead&&head.distanceTo(previousHead)>headStep){
  headStep=head.distanceTo(previousHead);worstStep=[g.name,g.surface.name,rounded(g.p)]
 }
 previousHead=head
 const now=rig.feet.map(f=>({pos:V(f.x,f.y,f.z).applyEuler(rot).add(g.p),down:f.contact}))
 if(!g.active&&prev&&!prev.air){
  now.forEach(({pos,down},i)=>{
   if(down&&prev.now[i].down)slip=Math.max(slip,prev.now[i].pos.distanceTo(pos))
   if(down&&!prev.now[i].down)contacts++
  })
 }
 prev={now,air:!!g.active}
 for(const bone of rig.m){
  const d=bone.determinant();assert.ok(Number.isFinite(d)&&d>0)
  low=Math.min(low,d);high=Math.max(high,d)
 }
 assert.ok(g.p.toArray().every(Number.isFinite)&&g.level>=0)
}
function go(t,...keys){for(let i=0;i<Math.round(t/dt);i++)tick(...keys)}
function jump(id,pt=null,run=false){
 const plan=g.plan(surfaces[id],pt,run)
 assert.ok(plan,'Destino disponível '+id)
 assert.ok(g.jump(plan))
 let front=-1,back=-1,clip=0
 for(let i=0;i<465&&g.active;i++){
  tick()
  if(g.active?.state==='land'){
   if(front<0&&rig.feet[0].contact)front=i
   if(back<0&&rig.feet[2].contact)back=i
  }
  for(const f of rig.feet){
   const p=V(f.x,f.y,f.z).applyAxisAngle(V(0,1,0),g.heading).add(g.p)
   for(const s of surfaces)clip=Math.max(clip,Math.min(s.w/2-Math.abs(p.x-s.x),s.d/2-Math.abs(p.z-s.z),s.y-p.y))
  }
 }
 assert.ok(!g.active&&g.surface.id===id&&g.p.distanceTo(plan.q)<.001)
 console.log(plan.s.name,rounded(g.p),'atraso',Math.round((back-front)*1000/120),'ms','penetração',clip.toFixed(2))
 assert.ok(front>0&&back>front&&back-front<22&&clip<.1)
}
for(const sign of [-1,1]){
 // O quarto de volta agora termina antes de meio segundo. Manter W
 // pressionado durante e depois da curva, sempre pelo mesmo 1,5 s.
 place();go(.42,1,sign)
 assert.ok(g.heading*sign>1.35&&g.heading*sign<1.8)
 go(1.08,1)
 assert.ok((32-g.p.z)*sign>35)
 for(const s of surfaces.slice(1)){
  place(s.id,s.x,s.z)
  const start=g.p,old=contacts
  go(1.35,0,sign);assert.ok(Math.abs(g.heading)>2.4&&g.p.distanceTo(start)<.01)
  assert.ok(contacts-old>=8)
  go(.42,1,-sign);assert.ok(g.p.distanceTo(start)>8)
 }
}
place();go(.7,-1);assert.ok(g.p.x< -305)
place(0,-315,214);const far=V(-129,0,214)
assert.equal(g.plan(surfaces[0],far),null)
jump(0,far,true)
place();assert.equal(g.plan(surfaces[4]),null)
jump(1);jump(2);jump(3)
go(1.4,1);const stall=g.p
assert.equal(g.name,'claw')
go(.5);assert.ok(g.p.distanceTo(stall)<.001)
go(.26,-1);assert.ok(g.level<stall.y)
let corner=0,unanchored=0
for(let i=0;i<350&&g.surface.id!==4;i++){
 tick(1)
 if(g.active?.time>1.94){
  const feet=rig.feet.map(f=>V(f.x,f.y,f.z).applyAxisAngle(V(0,0,1),g.roll).add(g.p))
  const clearance=feet.map(q=>Math.max(24-q.x,q.y-178))
  corner=Math.max(corner,-Math.min(...clearance))
  if(clearance.every(q=>q>.18))unanchored++
 }
}
console.log({corner,unanchored})
assert.ok(g.surface.id===4&&corner<.01&&unanchored===0)
jump(5);jump(6);jump(0,V(315,0,15));assert.equal(g.finish,true)
for(const [x,z,h] of [[-292,32,0],[-168,107,Math.PI/2],[-179,-40,-Math.PI/2]]){
 place(0,x,z,h)
 for(let i=0;i<520&&!g.surface.id;i++)tick(1)
 assert.equal(g.surface.id,1)
}
place(0,-233,32);go(.6,1,1);assert.ok(g.heading>.9&&!g.active)
place(4,50,-86);assert.ok(g.grip());go(3,-1);assert.equal(g.surface.id,3)
place(1,-179,32);jump(0,V(-292,0,32))
console.log({contacts,slip,low,high,headStep,worstStep})
assert.ok(slip<.02&&headStep<5)

function livre(x,z,axis,steer,run){
 place(0,x,z)
 if(axis>0)go(.7,axis,0,run)
 assert.ok(g.freeJump(axis,steer))
 let peak=0
 for(let i=0;i<260&&g.active;i++){
  tick(axis,steer,run)
  peak=Math.max(peak,g.level)
 }
 assert.ok(!g.active&&g.lastJump.mode==='free')
 const f=g.lastJump
 return {d:Math.round(f.to[0]-f.from[0]),z:Math.round(f.to[2]-f.from[2]),y:Math.round(peak),v:g.motion.velocity}
}
const slow=livre(-315,211,0,0,false),walk=livre(-315,211,1,0,false),fast=livre(-315,211,1,0,true)
assert.ok(slow.d<walk.d&&walk.d<fast.d&&fast.y>slow.y&&fast.v>110)
assert.ok(livre(-315,211,0,1,false).z< -15&&livre(-315,211,0,-1,false).z>15)
assert.ok(livre(-315,211,-1,0,false).d<slow.d-30)
place()
// A mesa nova está ao alcance, mas o salto livre ignora a marca lateral.
assert.deepEqual(g.highTargets().map(p=>p.s.id),[8])
assert.ok(g.freeJump());go(1.2);assert.equal(g.surface.id,1)
const highTarget=g.highTargets().find(o=>o.s.id===2)
assert.ok(highTarget&&g.jump(highTarget));go(1.9)
assert.equal(g.surface.id,2);assert.equal(g.lastJump.mode,'target')
assert.equal(g.highTargets().length,0)
console.log('Salto normal, em marcha e em corrida',slow,walk,fast)
console.log('OK • salto livre e assistido, curvas, pouso, movimento no ar e escalada')




