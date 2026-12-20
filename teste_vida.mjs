import assert from 'node:assert/strict'
import {Circuit,via} from './percurso.js'
import {Vida,Avisos,necessidades,avisoEm} from './vida.js'
import {Rig} from './rig.js'
import {Expressao} from './expressao.js'
import {pontos} from './planta.js'
const life=new Vida(),g=new Circuit(),r=new Rig(),anim=new Expressao(),dt=1/60
function place(x,z,h=0){
 life.reset();anim.reset();g.reset();g.motion.world.set(x,0,z);g.motion.heading=h;g.sync()
}
function run(t,e=false,axis=0,turn=0,sprint=false){
 for(let i=0;i<Math.round(60*t);i++){
  life.pre(g,dt,e,axis||turn||g.active,true)
  if(!life.act)for(let j=0;j<2;j++)g.move(dt/2,axis,turn,sprint)
  const m=g.motion,b=g.body
  r.pose(life.now,m.phase,m.speed,0,m.turn,b?.pose||m.pose,m.run,b)
  anim.apply(r,dt,life.mode,1);life.post(g,dt,anim)
  assert.ok(r.m.every(l=>l.elements.every(Number.isFinite)))
 }
}
for(const [id,x,z,meter] of [['comida',390,257,'hunger'],['agua',386,284,'thirst'],['sisal',346,95,'stress'],['areia',-45,-373,'litter']]){
 place(x,z)
 assert.equal(life.closest(g)?.id,id)
 const before=life[meter]
 run(1.34,true);const active=life[meter]
 assert.ok(active<before)
 const snapshot=JSON.stringify(life.info())
 life.pre(g,0,true,false,true);life.post(g,0,anim)
 assert.equal(JSON.stringify(life.info()),snapshot)
 run(.14)
 assert.ok(life[meter]>=active&&life.mode===null)
 console.log(id,before,Math.round(active))
}
place(239,192);life.stroke(1);run(.66);assert.ok(life.stress<11)
place(256,210);assert.equal(life.closest(g)?.id,'bola')
run(.05,true);run(1.44)
assert.ok(Math.abs(life.ball.x-pontos.bola.x)>20&&life.stress<10)
place(295,169);run(.05,true);run(.71)
assert.ok(life.mouse.motor>0&&anim.fur>.3)
run(2.7);assert.ok(life.mouse.x!==pontos.rato.x)
place(239,192)
run(1.57,false,1,0,true)
console.log('Passagem',g.p.x,life.door)
assert.ok(Math.abs(life.door)>1)
run(.57,false,1,0,true);assert.ok(life.out)
run(1.2);assert.ok(Math.abs(life.door)<.05)
run(8,false,-1)
assert.ok(!life.out&&life.trips===2)
place(387,158);run(1.8,false,1,0,true);assert.ok(g.p.x<431&&life.trips===0)
for(const [x,z,h] of [[400,274,Math.PI],[-379,274,0]]){
 place(x,z,h)
 const route=[]
 for(let i=0;i<7;i++){
  assert.ok(g.freeJump());run(1.21)
  route.push(g.surface.name)
 }
 console.log(route,g.best)
 assert.equal(g.best,via.length)
 run(6.2);assert.ok(!g.chain&&g.best===7)
}
// Simular duas horas de relógio de jogo. Nenhuma alteração de velocidade
// ou pose é necessária para verificar a evolução dos quatro indicadores.
for(const sprint of [false,true]){
 place(239,192)
 g.motion.run=Number(sprint)
 const alerts=new Avisos(),first={},last={}
 let count=0,previous=-Infinity
 for(let i=0;i<7200;i++){
  life.pre(g,1,false,true,true)
  const current=alerts.update(life,true)
  if(current&&current.start===life.now){
   const {id}=current
   assert.ok(life[id]>=avisoEm&&life.now-previous>=90)
   assert.ok(life.now-(last[id]??-Infinity)>=300)
   first[id]??=life.now;last[id]=previous=life.now;count++
  }
  assert.equal(life.stress,18)
  assert.ok(necessidades.every(id=>life[id]>=0&&life[id]<=100))
 }
 assert.ok(Math.abs(first.thirst-(sprint?1470:1764))<=1)
 assert.ok(first.hunger>=2025&&first.litter>=3710)
 console.log('Primeiros avisos em segundos',sprint?'corrida':'normal',first,'total em 2 h',count)
}
place(239,192)
const alerts=new Avisos()
for(const id of necessidades){
 alerts.reset();life[id]=80
 assert.equal(alerts.update(life,false),null)
 assert.equal(alerts.update(life,true).id,id)
 const now=life.now
 life.pre(g,0,false,false,true)
 assert.equal(life.now,now)
 life[id]=4
 assert.equal(alerts.update(life,true),null)
}
alerts.reset();life.thirst=80;life.hunger=97
assert.equal(alerts.update(life,true).id,'hunger')
life.now+=4;assert.equal(alerts.update(life,true),null)
life.now+=91;assert.equal(alerts.update(life,true).id,'thirst')
console.log('OK • cuidados, brincadeira, pelos, portinhola, pausa, saltos e avisos')



