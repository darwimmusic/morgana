import {Circuit,surfaces,via} from './percurso.js'
import {Rig} from './rig.js'
import assert from 'node:assert/strict'
const g=new Circuit(),rig=new Rig(),dt=1/120
function place(s,x=s.x,z=s.z,h=0){
 g.reset();g.surface=s;g.level=s.y
 const m=g.motion;m.world.set(x,0,z);m.heading=h;g.sync()
}
function go(t,axis=0,steer=0,run=false,held=false){
 for(let i=0;i<Math.round(t/dt);i++)g.move(dt,axis,steer,run,held)
}
const floor=surfaces[0]
for(const fast of [false,true]){
 place(floor,-124,190)
 go(.62,1,0,fast);go(.35,1,1,fast)
 const h=g.heading
 assert.ok(h>(fast?.89:1.1)&&g.motion.velocity>(fast?120:33))
 go(.06,1,-1,fast);assert.ok(g.motion.yawRate< -1.3)
 go(.34,1,-1,fast);assert.ok(g.heading<h-.81)
}
function jump(hold,shift=false,brake=false){
 place(floor,-303,194)
 g.freeJump(0,0,shift)
 go(hold,0,0,false,true)
 go(1,brake?-1:0)
 assert.equal(g.lastJump.mode,'free')
 return Math.round(g.p.x+303)
}
const tap=jump(.08),pressed=jump(.22),hold=jump(.4),shift=jump(.05,true)
console.log({tap,pressed,hold,shift})
assert.equal(tap,jump(0))
assert.ok(tap<pressed&&pressed<hold&&hold<shift&&shift<jump(.45,true))
assert.ok(jump(.17,false,true)<tap)
for(const [x,z,h] of [[400,274,Math.PI],[-379,274,0]])for(let wait of [0,.1,.22]){
 place(floor,x,z,h)
 for(let i=0;i<via.length;i++){
  assert.ok(g.freeJump(1))
  for(let t=0;t<220&&g.active;t++)go(dt,1)
  assert.equal(g.surface,via[x>0?i:6-i])
  go(wait,1)
 }
 assert.equal(g.best,7)
}
let delays=[]
for(const s of surfaces.slice(1)){
 // Sair pelo lado livre de cada móvel encostado na parede ou noutro tampo.
 const saida={mesa:6,cadeira:4,cadeira2:6,banco2:6,balcao:6,armario:0,cristaleira:4,entrada2:0,
  cama:0,bancoCama:6,criado:6,criado2:6,comoda:2,maquina:6,tanque:6,cesto:4,gabinete:4,sanitario:6}
 const angle=s.part?saida[s.part]*Math.PI/4:[2,5,6,7,8,19].includes(s.id)?-Math.PI/2:s.id===1||s.id===16?Math.PI:via.includes(s)?Math.PI/2:s.id===3?-Math.PI/2:0
 place(s,s.x,s.z,angle)
 let started=false,hit=[]
 for(let i=0;i<470;i++){
  go(dt,1)
  if(!g.active&&started)break
  if(!g.active)continue
  assert.equal(g.active.kind,'drop',s.name)
  started=true
  const m=g.motion,b=g.body
  if(!b)continue
  rig.pose(i*dt,m.phase,m.speed,0,m.turn,b.pose,m.run,b)
  assert.ok(rig.m.every(bone=>bone.elements.every(Number.isFinite)))
  if(g.active.state==='land')rig.feet.forEach((f,j)=>{
   if(f.contact&&hit[j]==null&&Math.abs(f.y)<.4)hit[j]=i
  })
 }
 assert.ok(started&&!g.active&&g.lastJump.fall&&g.level<s.y,s.name)
 assert.ok(hit.length===4&&hit[2]>hit[1]&&hit[3]>hit[2],s.name+' '+hit)
 delays.push(Math.round(1000*(hit[2]-hit[0])*dt))
}
console.log('Descidas',delays.length,'Atraso entre dianteira e traseira em ms',Math.min(...delays),Math.max(...delays))
place(surfaces[2]);go(1.7,1)
assert.ok(!g.active&&g.surface===surfaces[2])
go(.39,1,-1);go(1.7,1)
assert.equal(g.surface,floor)
place(surfaces[7]);go(1.3,0,-1)
assert.equal(g.surface,surfaces[7]);assert.equal(g.p.x,283)
console.log('OK • curvas, inversão, saltos, 6 sequências com W, descidas e giro parado')


