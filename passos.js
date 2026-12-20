import {legs,V,sat,S,cycle,stride,mix} from './rig.js'
const {cos,sin,abs,PI,max,min}=Math
const up=V(0,1,0),frac=x=>x-Math.floor(x)
const approach=(p,d,k)=>p+Math.sign(d-p)*min(k,abs(d-p))
const toWorld=(paw,world,angle)=>paw.clone().applyAxisAngle(up,angle).add(world)
const toLocal=(paw,world,angle)=>paw.clone().sub(world).applyAxisAngle(up,-angle)
function advance(p,heading,omega,dist,dt){
 const a=heading+.5*omega*dt,k=.5*omega*dt
 return p.addScaledVector(V(cos(a),0,-sin(a)),dist*(abs(k)>.00001?sin(k)/k:1))
}
export class Motion{
 constructor(){
  this.world=V();this.heading=0;this.run=0;this.speed=0;this.turn=0;this.accel=0;this.phase=.6;this.rest=1
  this.anchors=legs.map(({rest:r})=>({fixed:r[3].clone(),swing:false}))
  this.pose=null
 }
 // A colisão altera o deslocamento real antes de calcular o apoio das patas.
 // O giro tem inércia própria, inclusive quando a gata está contra um móvel.
 drive(dt,axis,steer,fast,onTop,resolve){
  const old=this.world.clone(),previous=this.speed
  // A passada encurta um pouco nas curvas rápidas, sem cortar o galope.
  let goal=axis*(axis<0?22:fast?158*(1-.14*abs(steer)):onTop?38:stride/cycle)
  let v=this.velocity||0
  const brake=!axis||v*axis<0||abs(v)>abs(goal)
  v=approach(v,goal,dt*(brake?min(800,360+abs(v)*5):fast?290:218))
  let omega=(this.yawRate||0)
  const pace=S(abs(v)/44),gallop=S((abs(v)-46)/92)
  const limit=mix(mix(4.65,onTop?4.12:3.86,pace),3.02,gallop)
  const desired=steer*limit
  const response=steer*omega<0?46:steer?29:37
  omega=mix(omega,desired,1-Math.exp(-dt*response))
  if(!steer&&abs(omega)<.006)omega=0
  this.yawRate=omega
  advance(this.world,this.heading,omega,v*dt,dt)
  this.heading+=omega*dt
  resolve(this.world,old)
  const delta=this.world.clone().sub(old)
  const actual=delta.length()/dt
  // Não acumular velocidade contra a parede. Preservar o componente tangente.
  this.velocity=Math.sign(v)*min(abs(v),actual+8)
  this.run=approach(this.run,sat((actual-55)/103),dt*3.5)
  this.speed=approach(previous,max(sat(actual/44.25),sat(abs(omega)*.206)),dt*8.8)
  this.accel=mix(this.accel,(this.speed-previous)/dt*.18,1-Math.exp(-dt*11))
  this.turn=Math.sign(omega)*sat(abs(omega)/limit)
  const blend=S(this.run),pivot=sat(abs(omega)/3.1)
  const period=mix(mix(.8,.433,blend),mix(.335,.298,gallop),pivot)
  const predict=(ahead)=>{
   let dest=this.world.clone()
   // Prever o apoio no arco, ou ao longo do obstáculo quando desliza.
   const yaw=omega*ahead
   if(actual<abs(v)*.93)dest.addScaledVector(delta,ahead/dt)
   else advance(dest,this.heading,omega,Math.sign(v)*actual*ahead,ahead)
   resolve(dest,this.world)
   return {world:dest,angle:this.heading+yaw}
  }
  this.feet(dt,period,blend,predict,pivot)
 }
 tick(dt,walking,steering,running=false){
  let prev=this.speed
  // Transição de passo lateral para galope. A fase da passada não é reiniciada.
  this.run=approach(this.run,walking&&running&&prev>.92?1:0,dt*(running&&walking?1.58:2.64))
  this.speed=approach(this.speed,walking||this.run>.025?1:0,dt*(walking?3.19:4.12))
  const blend=S(this.run)
  const period=mix(cycle,.433,blend)
  const step=mix(stride,68.4,blend)
  this.accel=mix(this.accel,(this.speed-prev)/dt*.26,1-Math.exp(-dt*11))
  this.turn=mix(this.turn,steering*this.speed,1-Math.exp(-dt*7))
  if(this.speed<.0001)this.turn=0
  let omega=this.turn*(1.14+.53*blend)
  advance(this.world,this.heading,omega,step/period*dt*(prev+this.speed)*.5,dt)
  this.heading+=omega*dt
  this.feet(dt,period,blend,ahead=>{
   const predicted=(walking||this.run>.025)?min(1,this.speed+ahead*3.19):max(0,this.speed-ahead*4.12)
   const dist=(predicted*ahead+(this.speed-predicted)*min(ahead,abs(this.speed-predicted)/(walking?3.19:4.12))*.5)*step/period
   const turn=omega*(walking?1:.23)
   return {world:advance(this.world.clone(),this.heading,turn,dist,ahead),angle:this.heading+turn*ahead}
  })
 }
 feet(dt,period,blend,predict,pivot=0){
  if(this.speed>0||abs(this.turn)>.002)this.rest=0
  else this.rest+=dt
  if(this.rest>.84){
   this.phase=.6
   this.anchors.forEach((l,i)=>{l.fixed=toWorld(legs[i].rest[3],this.world,this.heading);l.swing=false;l.cooldown=0})
   this.pose=null;return
  }
  this.phase=frac(this.phase+dt/period)
  this.pose=legs.map(({rest,front,lag,stance,s},i)=>{
   lag=mix(lag,[.43,.562,0,.117][i],blend)
   stance=mix(stance,front?.281:.256,blend)
   stance=mix(stance,.545,pivot*(1-blend))
   let f=this.anchors[i],p=frac(this.phase-lag)
   // Em mudanças de andamento, a fase-alvo pode se afastar da pata.
   // Levantar pelo alcance anatômico antes que o apoio tente alongar a perna.
   const local=toLocal(f.fixed,this.world,this.heading)
   let rel=local.x-rest[3].x
   f.cooldown=max(0,(f.cooldown||0)-dt)
   let early=rel<-(front?12.25:11.75)||rel>12||abs(local.z-rest[3].z)>7.4
   if(!f.swing && (early || (p>=stance && f.cooldown===0))){
    f.swing=true;f.from=f.fixed.clone()
    f.start=p;f.length=max(1-p,.045)
    f.elapsed=0;f.dur=early?mix(min(.321,max(.214,(1-p)*period)),.133,pivot):0
    f.last=0;f.phase=p
    f.lift=0;f.goal=f.fixed.clone()
   }
   let q=f.fixed.clone(),lift=0,flex=0
   if(f.swing){
    let u=f.dur?sat(f.elapsed/f.dur):(p<f.phase-.5?1:sat((p-f.start)/f.length))
    f.phase=p;f.elapsed+=dt
    u=max(f.last,u,sat((f.elapsed-.025)/.347))
    f.last=u
    // Durante o voo, antecipa o centro do apoio seguinte. Ao pousar, fixa a coordenada mundial.
    let ahead=(1-u)*(f.dur||f.length*period)+stance*.5*period
    const next=predict(ahead)
    let target=toWorld(rest[3],next.world,next.angle)
    if(u===0)f.goal=target
    else f.goal.lerp(target,1-Math.exp(-dt*(24+26*pivot)*(1-S((u-.56)/.4))))
    let amp=min(1,f.goal.distanceTo(f.from)/mix(16.5,11,pivot))*min(1,f.length/.24)
    f.lift=max(f.lift,amp)
    lift=sin(PI*u)**1.5*f.lift
    q.lerpVectors(f.from,f.goal,S(u))
    flex=lift*(-.74*cos(PI*u-.47)-.19)*(front?1:.67)*(1+.35*blend)
    q.y+=lift*((front?3.12:2.76)+.61*cos(PI*u)+blend*(front?3.8:4.6))
    if(u>=1){f.fixed=f.goal.clone();f.swing=false;f.cooldown=f.dur?.093:.046}
   }
   let paw=toLocal(q,this.world,this.heading)
   paw.z+=s*lift*(front?.59:1.03)+s*blend*lift*(front?.12:1.05)
   return {paw,lift,flex,contact:!f.swing}
  })
 }
}
