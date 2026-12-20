import {V,legs,S,mix,sat} from './rig.js'
const {sin,cos,PI,min,max,abs,sqrt}=Math
const fade=(x,a,b)=>S((x-a)/(b-a))
const bump=(x,a,b)=>sin(PI*sat((x-a)/(b-a)))**1.6
const clamp=(x,a,b)=>max(a,min(b,x))
const grav=981

// A curva horizontal antecipa a saída da borda nas descidas e atrasa a
// passagem sobre a quina nas subidas. A altura segue a gravidade em cm/s².
export function trajectory(p,q,running){
 const d=Math.hypot(q.x-p.x,q.z-p.z),dy=q.y-p.y
 const down=max(0,-dy),up=max(0,dy)
 const peak=up+clamp(6+d*.125-down*.14+(running?2:0),4.8,34)
 const vy=sqrt(2*grav*peak)
 const air=vy/grav+sqrt(2*(peak-dy)/grav)
 const push=min(4.5,.048*d),brake=min(6.5,.072*d)
 const direction=clamp(-dy/50,-.86,.86)
 const at=u=>{
  const f=u+direction*u*(1-u)
  const pos=p.clone().lerp(q,(push+(d-push-brake)*f)/d)
  pos.y=p.y+u*air*(vy-.5*grav*u*air)
  return pos
 }
 const points=Array.from({length:25},(_,j)=>{
  const v=j===0?p.clone():j===24?q.clone():at(j/24)
  v.y+=1.45;return v
 })
 return {at,points,d,dy,peak,air,push,brake,down,up}
}

export function prepare(g,plan){
 const m=g.motion
 const wind=plan.running?.126:plan.fall?.095:.205
 return {...plan,kind:plan.dy< -12?'drop':'jump',from:g.p,time:0,wind,air:true,
  state:'turn',dir:plan.q.clone().sub(g.p).setY(0).normalize(),
  old:m.pose,speed:m.speed,gallop:m.run,curve:m.turn}
}

// A saída andando começa com a transferência de peso para a frente.
// As mãos procuram o piso enquanto os pés ainda têm apoio na quina.
function descendFromEdge(a,m,age,u,settle,drift){
 const t=a.time,A=a.wind,high=S((a.path.down-14)/102)
 const ready=fade(t,0,A),reach=fade(t,.12*A,A+.05)
 const travel=sin(PI*u),lift=fade(u,.02,.8)
 const lower=1-fade(age,0,.107+high*.029)
 const extend=reach*lower
 const impact=bump(age,-.014,.141+high*.03)
 const pelvis=bump(age,.044,settle)
 const backUp=(6.9+high*5.1)*lift*lower
 const chestY=-(4.25+high*1.3)*extend*(1-fade(u,.49,1))-(4.35+high*1.85)*impact
 const hipY=-1.2*ready*(1-lift)+backUp-(3.8+high)*pelvis
 const pose=legs.map((leg,i)=>{
  const front=leg.front,delay=(i%2)*(front?.015:.021)
  const paw=leg.rest[3].clone()
  const off=front?A*(.05+.14*i):A+.019+delay
  const touch=front?delay:.078+high*.032+delay
  const release=fade(t,off,off+(front?.112:.091))
  const plant=fade(age,touch-(front?.115:.164),touch)
  const free=release*(1-plant)
  const step=a.old?.[i]
  if(front){
   paw.x+=free*(5.9+travel*2.45)+plant*max(0,-age)*35
   paw.y+=free*(1.35-5.55*reach+travel*.4)
   paw.y=max(paw.y,1.5+a.q.y-a.free.p.y)
   paw.z+=leg.s*.95*free
  }else{
   // Mantém a última pegada até a extensão do jarrete. Solta primeiro
   // o pé que acompanha o lado da primeira mão.
   const planted=step?step.paw.x-drift:paw.x-drift
   const takeoff=mix(planted,-14.5-drift+a.free.approach*A,fade(t,0,A*.84))
   paw.x=mix(takeoff,paw.x+mix(-6.4,5.15,fade(u,.05,.78))*(1-plant),release)
   paw.y+=mix(a.from.y-a.free.p.y,10.3+high*3.2+3.5*travel,release)*(1-plant)
   paw.z+=leg.s*1.05*free
  }
  if(step)paw.lerp(step.paw,1-fade(t,0,A*.83))
  const flex=front?free*(-.32+.68*reach):free*(.57*travel-.3)
  const gait=a.grounded&&m.pose?.[i]
  const w=gait?fade(age,front?.065:touch,settle):0
  if(gait)paw.lerp(gait.paw,w)
  return {paw,lift:mix(free,gait?.lift||0,w),flex:mix(flex,gait?.flex||0,w),
    contact:(t<=off&&(!step||step.contact))||(age>=touch&&(w===0||w<.02||gait.contact))}
 })
 return {active:ready*(1-fade(age,.072,settle)),pose,hipY,chestY,
  headY:chestY-3.1*extend+1.35*impact,headPitch:-.27*extend+.14*impact,
  tail:.48*extend+.26*travel,arch:1.32*impact-.9*travel,extension:travel*.9}
}
export function inFlight(g,dt,axis=0,steer=0,run=false){
 const a=g.active,m=g.motion,f=a.path
 const delta=Math.atan2(sin(a.angle-m.heading),cos(a.angle-m.heading))
 if(a.state==='turn'){
  if(abs(delta)>.048){
   m.drive(dt,0,clamp(delta*5,-1,1),false,true,(p,old)=>p.copy(old))
   g.body=null
   return
  }
  a.old=m.pose;a.speed=m.speed;a.gallop=m.run;a.curve=m.turn
  a.state='wind';m.heading+=delta
 }
 a.time+=dt
 const t=a.time,A=a.wind,B=A+f.air,age=t-B,u=sat((t-A)/f.air)
 const high=sat(f.down/90),scale=sat(f.d/95)
 const settle=(a.free?.158:.212)+.052*high
 const prep=fade(t,0,A*.56)*(1-fade(t,A*.56,A))
 const take=fade(t,A*.44,A+.032)
 const flight=sin(PI*u)
 const recover=fade(age,.085,settle)
 const weight=fade(t,0,A+.025)*(1-recover)
 const release=fade(t,0,A*.94)
 const drift=a.free?Math.hypot(a.free.p.x-a.from.x,a.free.p.z-a.from.z):f.push*fade(t,A*.54,A)-1.27*prep
 const stop=f.brake*(1-fade(age,0,.108))
 const pos=a.free?a.free.p.clone().lerp(a.q,fade(age,0,.066)):t<A?a.from.clone().addScaledVector(a.dir,drift):t<B?f.at(u):a.q.clone().addScaledVector(a.dir,-stop)
 if(a.free&&a.state==='land'&&age>=.065){
  if(!a.grounded){
   m.world.copy(a.q).setY(0);g.sync();a.grounded=true
   if(a.fall)m.phase=0
   if(axis>0)m.velocity=run?min(148,a.free.speed*.68):min(43,a.free.speed*.32)
  }
  g.walk(dt,axis,steer,run)
 }else{
  m.world.copy(pos).setY(0);g.level=pos.y
  m.speed=a.speed*(1-release);m.run=a.gallop*(1-release);m.turn=a.curve*(1-release);m.accel=0
 }
 if(a.fall&&a.free){
  g.body=descendFromEdge(a,m,age,u,settle,drift)
 }else{
 // Pouso em dois tempos. A cintura escapular absorve a queda antes da bacia.
 const launch=take*(1-fade(u,.03,.48))
 const descend=fade(u,.34,.96)*(1-fade(age,0,.132))
 const chestStop=bump(age,-.018,.167),hipStop=bump(age,.064,settle)
 const load=(a.running?2.6:4.6)*prep
 const pitch=launch*(2.5+sat(f.up/50)*2.5-2.1*high)-descend*(4.3+2.1*high)
 const lift=launch*2.6+flight*1.8+descend*(4.3+2.1*high)
 const hipY=lift-pitch-load*1.22-4.8*hipStop
 const chestY=lift+pitch-.78*load-(4.8+1.45*high)*chestStop
 const pose=legs.map((leg,i)=>{
  const front=leg.front,delay=(i%2)*.014
  const paw=leg.rest[3].clone()
  const start=front?A*.48+delay:A+delay*.4
  const finish=front?B+delay:B+.107+high*.025+delay
  const off=fade(t,start,A+(front?.042:.082)+delay)
  const contact=fade(t,finish-(front?.119:.141),finish)
  const spread=off*(1-contact),curl=sin(PI*sat((t-start)/(finish-start)))
  const reach=front?mix(8.6+3.6*scale,3.8,fade(u,.45,.85)):
    mix(-10.8-2.6*scale,6.5,fade(u,.31,.82))
  const stretch=front?9.7*launch+6.3*flight+1.7*descend:
      4.7*launch+8.1*flight+(12.4+high*1.8)*descend
  // Pontos de contato permanecem em coordenadas mundiais durante o apoio.
  const lead=t<B?Math.min(9.4,Math.hypot(a.q.x-pos.x,a.q.z-pos.z)):stop
  paw.x+=mix(mix(-drift,reach,off),front?lead:0,contact)
  paw.y+=spread*stretch+(!front?6.6*bump(age,-.045,finish-B):0)
  paw.z+=leg.s*curl*.78
  let flex=front?-.75*launch+.32*descend:-.71*launch+.59*flight
  if(a.old&&release<1)paw.lerp(a.old[i].paw,1-release)
  if(a.grounded&&m.pose){
   const leg=m.pose[i],w=fade(age,.065,settle)
   paw.lerp(leg.paw,w)
   return {paw,lift:mix(spread,leg.lift,w),flex:mix(flex*spread,leg.flex,w),contact:leg.contact&&t>=finish}
  }
  return {paw,lift:spread,flex:flex*spread,contact:t<=start||t>=finish}
 })
 g.body={active:weight,pose,hipY,chestY,headY:chestY+.6*pitch+1.85*descend-.7*load,
  headPitch:.044*pitch+.15*descend-.17*launch,tail:-.058*pitch+.14*descend,
  arch:1.6*prep-2.05*flight+1.45*chestStop,extension:flight*(1.65+.54*scale)-.95*prep}
 }
 if(t>=A&&a.state==='wind'){a.state='flight';g.events.push('takeoff')}
 if((a.free?!!a.free.hit:t>=B)&&a.state==='flight'){
  a.state='land';g.visit(a.s);g.events.push('touch')
  g.lastJump={from:a.from.toArray(),to:a.q.toArray(),air:f.air,fall:!!a.fall,run:a.running,mode:a.fall?'step':a.free?'free':'target',peak:f.peak,extend:a.free?.extend||0}
 }
 if(age>=settle){
  if(!a.grounded){m.world.copy(a.q).setY(0);g.sync()}
  g.body=null;g.active=null;g.events.push('land')
 }
}
