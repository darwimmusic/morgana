import {Circuit,surfaces} from './percurso.js'
import {inicioCasa,localDaCasa} from './planta.js'
import assert from 'node:assert/strict'
const g=new Circuit(),dt=1/120,H=Math.PI/2
function place(x,z){
 g.reset();g.motion.world.set(x,0,z);g.motion.heading=H;g.sync()
}
place(inicioCasa.x,inicioCasa.z)
const visits=new Set([localDaCasa(g.p)])
// Checar vão livre, isolando a direção de cada trecho do teste de curva.
for(const [axis,end] of [['z',-650],['z',-212],['x',-197],['z',-453],['x',-154],['z',-593],['x',-33],['x',-154],['z',-453],['x',-197],['z',-212],['x',-19],['z',-395],['z',-212],['x',-315],['z',192],['x',675],['x',329],['z',-212],['z',192],['x',238]]){
 const sign=Math.sign(end-g.p[axis])
 g.motion.heading=axis==='x'?(sign===1?0:Math.PI):-H*sign
 g.sync()
 for(let i=0;i<3100&&sign*(end-g.p[axis])>.25;i++){
  g.move(dt,1,0,false,false)
  visits.add(localDaCasa(g.p))
 }
 assert.ok(Math.abs(g.p[axis]-end)<1,JSON.stringify({axis,end,at:g.p}))
}
console.log([...visits]);assert.equal(visits.size,8)
function go(t,w=0){for(let i=0;i<Math.round(t/dt);i++)g.move(dt,w,0,false,false)}
for(const [x,z,a,b] of [[300,-199,'banco2','mesa'],[-278,-474,'bancoCama','cama']]){
 place(x,z);go(.22,1);g.freeJump(1);go(1);assert.equal(g.surface.part,a)
 console.log(g.surface.name);g.freeJump();go(1);console.log(g.surface.name);assert.equal(g.surface.part,b)
}
assert.equal(surfaces.length-1,37)

