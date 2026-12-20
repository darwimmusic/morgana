import {trajectory,prepare,inFlight} from './salto.js'
import {casa,prateleiras,extras,pontos,apoiosCasa,barreiras,salaApoios,arvores,vasos} from './planta.js'
import {V,mix,S,sat,legs} from './rig.js'
import {Motion} from './passos.js'
import {climb} from './movimentos.js'
const {sin,cos,abs,PI,atan2,hypot,max,min,sqrt}=Math
export const clamp=(v,a,b)=>min(b,max(a,v))
export const wrap=x=>atan2(sin(x),cos(x))
const rise=(t,a,b)=>S((t-a)/(b-a))
const forward=h=>V(cos(h),0,-sin(h))
const floor={id:0,name:'Piso',x:0,z:-252,w:900,d:1116,y:0}
export const surfaces=[floor]
function furniture(name,x,z,w,d,y,style,goal=true){
 const s={name,x,z,w,d,y,style,id:surfaces.length,goal};surfaces.push(s);return s
}
for(const [i,row] of salaApoios.entries())furniture(...row,i<6)
const stool=surfaces[1],start=surfaces[3],top=surfaces[4]
export const via=prateleiras.map(v=>furniture(...v,'shelf',false))
for(const params of extras)furniture(...params,false)
for(const [name,x,z,w,d,y,part] of apoiosCasa)furniture(name,x,z,w,d,y,'interior',false).part=part
export const targets=surfaces.filter(s=>s.goal)
export const wall=top.x-top.w/2
const props=surfaces.slice(1)
const obstacle=[...props,...barreiras]
const flat=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const inside=(p,s,pad=0)=>abs(p.x-s.x)<=s.w/2+pad&&abs(p.z-s.z)<=s.d/2+pad
const pots=[[pontos.sisal.x,pontos.sisal.z,7],...arvores,...vasos]

// Contato circular com os móveis. Não prende a direção nem recoloca o centro
// da gata dentro de uma área de pouso. A parte tangente da velocidade continua.
function slide(q,last,height,clearance=16,ignore=null){
 for(const s of obstacle){
  if((s.style==='shelf'&&s.y-height>35)||s===ignore||s.y<=height+.001||!inside(q,s,clearance))continue
  const x=clamp(q.x,s.x-s.w/2,s.x+s.w/2),z=clamp(q.z,s.z-s.d/2,s.z+s.d/2)
  const dx=q.x-x,dz=q.z-z,d=hypot(dx,dz)
  if(d>=clearance)continue
  if(d>1e-6){
   // Em uma descida, afastar progressivamente a gata da borda.
   const push=min(clearance-d,.88+flat(q,last))
   q.x+=dx/d*push;q.z+=dz/d*push
  }else{
   const ax=s.w/2-abs(last.x-s.x),az=s.d/2-abs(last.z-s.z)
   if(ax<=az)q.x=s.x+Math.sign(last.x-s.x)*(s.w/2+.01)
   else q.z=s.z+Math.sign(last.z-s.z)*(s.d/2+.01)
  }
 }
 if(height<33)for(const [x,z,r] of pots){
  const dx=q.x-x,dz=q.z-z,d=hypot(dx,dz)
  if(d>0&&d<r+clearance){q.x+=dx/d*(r+clearance-d);q.z+=dz/d*(r+clearance-d)}
 }
 q.x=clamp(q.x,-432,casa.end-22);q.z=clamp(q.z,q.x>450?-99:-792,287)
 if(abs(q.x-casa.x)<21){
  if(abs(last.x-casa.x)<21)q.z=clamp(q.z,casa.z-13,casa.z+13)
  else if(abs(q.z-casa.z)>13||height>9)q.x=casa.x+(last.x<casa.x?-21:21)
 }
}
// A simulação não conhece um destino. Só o cruzamento descendente de um
// tampo decide o pouso. A prévia interna serve para antecipar o gesto das patas.
function simulate(f,dt,axis,turn){
 const before=f.p.clone()
 f.yaw=mix(f.yaw,turn*(f.depart?1.16:1.67),1-Math.exp(-dt*17))
 f.heading+=f.yaw*dt
 if(axis<0)f.speed=max(f.depart&&f.elapsed<.17?75:0,f.speed-410*dt)
 else if(axis>0)f.speed=min(f.initial,f.speed+145*dt)
 f.p.addScaledVector(forward(f.heading),f.speed*dt)
 f.p.y+=dt*(f.vy-490.5*dt)
 f.vy-=981*dt
 slide(f.p,before,max(before.y,f.p.y),16,f.depart)
 f.elapsed+=dt
 if(f.vy>=0)return
 let s=f.p.y<=0?floor:null
 for(const b of props){
  if(b===f.depart)continue
  if(b.y<=before.y+.0001&&b.y>=f.p.y&&b.y>(s?.y??0)&&inside(f.p,b))s=b
 }
 if(s){f.p.y=s.y;f.hit=s}
}
function predictLanding(a,axis,turn){
 const live=a.free
 const f=live.hit?live:{...live,p:live.p.clone()}
 if(a.fall&&a.time<a.wind&&!f.elapsed){
  f.p.addScaledVector(forward(f.heading),f.approach*(a.wind-a.time))
 }
 for(let j=0;j<220&&!f.hit;j++)simulate(f,1/120,axis,turn)
 a.s=f.hit||floor
 const q=f.p.clone()
 if(a.s.id){
  // Somente o ajuste de apoio junto à borda, após o contato.
  const b=a.s
  q.x=clamp(q.x,b.x-b.w/2+12.5,b.x+b.w/2-12.5)
  q.z=clamp(q.z,b.z-b.d/2+12.5,b.z+b.d/2-12.5)
 }
 a.q=q
 a.d=a.path.d=flat(q,a.from)
 a.dy=q.y-a.from.y
 a.path.down=max(0,-a.dy);a.path.up=max(0,a.dy)
 a.path.air=live.hit?a.time-a.wind:f.elapsed
}
function freeStep(a,dt,axis,turn,held){
 const f=a.free
 if(f.hit)return
 const take=a.time+dt-a.wind
 if(a.time<a.wind){
  const duration=min(dt,a.wind-a.time)
  const before=f.p.clone()
  if(!a.fall)f.heading+=turn*duration*1.73
  f.p.addScaledVector(forward(f.heading),duration*f.approach)
  slide(f.p,before,f.p.y)
 }
 // A saída acontece no toque. Segurar durante a extensão acrescenta
 // impulso progressivo, sem espera, sem voltar a carregar no ar.
 if(!held)f.canExtend=false
 const extra=f.canExtend&&axis>=0&&f.vy>0?max(0,min(a.time+dt,.296)-max(a.time,.14))/.156:0
 if(extra){
  f.extend+=extra
  f.speed+=extra*30;f.initial+=extra*30
  f.vy+=extra*33
  a.path.peak=f.p.y-a.from.y+f.vy*f.vy/1962
 }
 if(take>0)simulate(f,min(dt,take),axis,turn)
 // Atualizar a previsão ao mudar a direção, sem interferir na velocidade real.
 if(f.hit||extra||turn||axis!==f.axis||turn!==f.turn||take<.01||f.elapsed>=a.path.air-.024){
  predictLanding(a,axis,turn)
  f.axis=axis;f.turn=turn
 }
}
function blendPaws(pose,from,weight){
 if(!from||weight<=0)return
 pose.forEach((f,i)=>{
   const prev=from[i]
   f.paw.lerp(prev.paw,weight);f.lift=mix(f.lift,prev.lift,weight)
   f.flex=mix(f.flex,prev.flex,weight);f.contact=f.contact&&prev.contact
 })
}
// Perto de uma face vertical, recolher a mão até ela passar da quina.
// A correção é local à pata. Não gira a gata nem altera o ponto de queda.
const up=V(0,1,0)
function foldPaws(pose,m,height){
 if(!pose)return
 const close=obstacle.filter(s=>s.y>height&&!(s.style==='shelf'&&s.y-height>35)&&inside(m.world,s,28))
 if(!close.length)return
 for(const {paw} of pose){
  const p=paw.clone().applyAxisAngle(up,m.heading).add(m.world)
  for(const s of close){
   const y=s.y-height-p.y+1.5
   if(y<=0||!inside(p,s,1))continue
   const x=abs(m.world.x-s.x)-s.w/2,z=abs(m.world.z-s.z)-s.d/2
   if(x>=z)p.x=s.x+Math.sign(m.world.x-s.x)*(s.w/2+1)
   else p.z=s.z+Math.sign(m.world.z-s.z)*(s.d/2+1)
  }
  paw.copy(p.sub(m.world).applyAxisAngle(up,-m.heading))
 }
}
export class Circuit{
 constructor(){this.reset()}
 reset(){
  this.motion=new Motion();this.motion.world.set(-292,0,32);this.surface=floor;this.level=0
  this.visited=new Set();this.active=null;this.body=null;this.roll=0;this.events=[]
  this.sync();this.finish=false;this.cooldown=0;this.lastJump=null
  this.shelves=new Set();this.chain=0;this.best=0;this.timer=0
 }
 get p(){return this.motion.world.clone().setY(this.level)}
 get heading(){return this.motion.heading}
 get name(){
  const m=this.motion
  return this.active?.kind||(m.run>.5?'run':abs(m.yawRate)>.12&&abs(m.velocity)<3?'turn':
    m.speed>.01?(m.velocity<0?'reverse':'walk'):'idle')
 }
 sync(){
  const m=this.motion
  m.phase=.6;m.velocity=m.yawRate=m.speed=m.turn=m.run=m.accel=0;m.rest=1;m.pose=null
  m.anchors=legs.map(l=>({fixed:l.rest[3].clone().applyAxisAngle(V(0,1,0),m.heading).add(m.world),swing:false}))
 }
 visit(s){
  const before=this.surface
  this.surface=s;this.level=s.y
  if(s!==before&&via.includes(s)){
   const delta=via.indexOf(s)-via.indexOf(before)
   this.chain=this.timer>0&&via.includes(before)&&abs(delta)===1&&(this.chain===1||delta===this.step)?this.chain+1:1
   this.timer=6;this.step=delta;this.shelves.add(s.id)
   this.best=Math.max(this.best,this.chain)
   this.events.push(this.chain===via.length?'streak':'parkour')
  }else if(!via.includes(s)){this.chain=0;this.timer=0}
  if(s.goal&&!this.visited.has(s.id)){
   this.visited.add(s.id);this.events.push('collect')
   if(this.visited.size===targets.length){this.finish=true;this.events.push('finish')}
  }
 }
 plan(s,point=null,run=false,fall=false){
  if(this.active||!s)return null
  if((this.p.x-casa.x)*((point||s).x-casa.x)<0)return null
  const p=this.p
  const want=point||s
  const margin=18.5
  let x=clamp(want.x,s.x-s.w/2+margin,s.x+s.w/2-margin)
  let z=clamp(want.z,s.z-s.d/2+margin,s.z+s.d/2-margin)
  if(!s.id&&(abs(want.x)>432||want.z< -792||want.z>287))return null
  const q=V(x,s.y,z)
  if(!s.id)q.z=clamp(q.z,-792,287)
  const d=flat(q,p),dy=s.y-p.y
  const angle=atan2(p.z-q.z,q.x-p.x)
  const running=run&&abs(wrap(angle-this.heading))<.89
  if(d<22||d>(running?211:148)||dy>81||dy< -180)return null
  if(obstacle.some(k=>k.y>s.y&&inside(q,k,17)&&!(k.style==='shelf'&&k.y-s.y>38)))return null
  if(!s.id&&pots.some(([a,b,r])=>hypot(q.x-a,q.z-b)<r+18))return null
  const path=trajectory(p,q,running)
  for(let i=1;i<24;i++){
   const r=path.points[i]
   if(obstacle.some(b=>b!==s&&b!==this.surface&&b.y>r.y-1.4&&inside(r,b,12)))return null
   if(r.y<29&&pots.some(([a,b,rad])=>hypot(r.x-a,r.z-b)<rad+8))return null
  }
  return {s,q,angle,d,dy,path,running,fall}
 }
 highTargets(){
  if(this.active)return []
  const list=[]
  for(const s of props){
   if(s.y-this.level<36)continue
   const plan=this.plan(s,null,this.motion.run>.22)||this.plan(s,this.p,this.motion.run>.22)
   if(plan&&cos(plan.angle-this.heading)>.35)list.push(plan)
  }
  return list
 }
 freeJump(axis=0,turn=0,shift=false){
  if(this.active||abs(this.p.x-casa.x)<21)return false
  const m=this.motion,v=max(0,m.velocity)
  const sprint=shift?1:sat((v-52)/99),pace=shift?1:sat(v/44)
  let height=42+3*pace+15*sprint
  let speed=196+15*pace+42*sprint
  // Na fileira de prateleiras, modular a impulsão de acordo com o desnível.
  // A direção continua livre. Não guardar alvo, corrigir o ângulo ou travar a queda.
  const idx=via.indexOf(this.surface),next=via[idx-Math.sign(cos(m.heading))]
  if(idx>=0&&next&&abs(cos(m.heading))>.905){
   const delta=next.y-this.level
   height=mix(delta>0?55:30,height,sprint)
   // Ao encadear com W, descontar o avanço já feito na aterrissagem
   // e na preparação. O comprimento extra do toque longo continua livre.
   const approach=sat(v/38)
   const past=clamp((this.p.x-this.surface.x)*cos(m.heading),-15,24)
   const trim=approach*((delta>0?14:9)+past*.92)
   speed=mix((delta>0?201:161)-trim,speed,sprint)
  }
  const running=sprint>.28
  const free={p:this.p,heading:this.heading,initial:speed,speed,vy:sqrt(1962*height),
    yaw:m.yawRate*.28,elapsed:0,approach:v*.64,hit:null,extend:0,canExtend:true}
  const a=this.active={free,air:true,kind:'jump',state:'wind',from:this.p,
   dir:forward(this.heading),angle:this.heading,time:0,wind:.112-.03*pace-.02*sprint,
   running,old:m.pose,speed:m.speed,gallop:m.run,curve:m.turn,
   path:{peak:height,push:0,brake:0}}
  predictLanding(a,axis,turn)
  return true
 }
 jump(plan){
  if(!plan||this.active)return false
  const fresh=this.plan(plan.s,plan.q,plan.running,plan.fall)
  if(!fresh)return false
  this.active=prepare(this,fresh)
  return true
 }
 move(dt,axis,steer,run,held=false){
  this.timer=max(0,this.timer-dt)
  if(!this.timer)this.chain=0
  const m=this.motion
  if(this.active){
   if(this.active.air){
    const a=this.active
    if(a.free&&!a.free.hit){
     freeStep(a,dt,axis,steer,held)
     m.heading=a.free.heading
     a.dir.copy(forward(m.heading))
    }
    inFlight(this,dt,axis,steer,run)
    if(this.body)foldPaws(this.body.pose,m,this.level)
   }else this.onWall(dt,axis,steer)
   return
  }
  this.walk(dt,axis,steer,run)
  const s=this.surface
  const p=this.p
  if(this.cooldown>0)this.cooldown-=dt
  if(axis>0&&this.cooldown<=0&&abs(steer)<.5){
   const point=this.gripPoint()
   if(point==='claw'&&wall-p.x<=23&&cos(m.heading)>.73)this.grip()
   else if(point==='climb'&&this.stepFace().dist<=22&&cos(this.stepFace().angle-m.heading)>.82)this.grip()
  }
  if(!this.active&&s.id&&axis>0)this.walkOff(s,p)
 }
 walkOff(s,p){
  const m=this.motion,dir=forward(m.heading)
  // Distância à borda no rumo do movimento. Virar no lugar, caminhar
  // paralelo à quina ou soltar W não inicia uma queda.
  const exit=(x,v,c,w)=>abs(v)<1e-5?Infinity:(c+Math.sign(v)*w*.5-x)/v
  const edge=min(exit(p.x,dir.x,s.x,s.w),exit(p.z,dir.z,s.z,s.d))
  if(edge>11.5||m.velocity<4)return
  // Varrer o trecho em passos curtos como no jogo. Uma amostra já dentro
  // de um segundo móvel pode escolher a face oposta e simular espaço livre.
  let probe=p
  for(let d=0;d<edge+16;d+=2){
   const next=probe.clone().addScaledVector(dir,2)
   slide(next,probe,s.y,16,s)
   probe=next
  }
  if(inside(probe,s,11)||flat(probe,p)<edge+11)return
  // O apoio traseiro empurra até a quina. A partir daí a gravidade e os
  // cruzamentos dos tampos decidem se há outro móvel abaixo ou só o piso.
  const pace=sat((m.velocity-38)/114)
  const wind=mix(.168,.083,pace)
  const vy=mix(15,42,pace),speed=mix(100,162,pace)
  const free={depart:s,p:p.clone(),heading:m.heading,initial:speed,speed,vy,
   yaw:0,elapsed:0,approach:(edge+2.5)/wind,hit:null,extend:0}
  const a=this.active={free,air:true,fall:true,kind:'drop',state:'wind',from:p,dir,
   angle:m.heading,time:0,wind,running:pace>.38,old:m.pose,speed:m.speed,
   gallop:m.run,curve:m.turn,path:{peak:vy*vy/1962,push:0,brake:0}}
  predictLanding(a,1,0)
  if(a.s===floor&&inside(a.q,s,12))this.active=null
 }
 walk(dt,axis,steer,run){
  const m=this.motion,s=this.surface
  // Conservar as curvas e a marcha mesmo encostando na borda.
  m.drive(dt,axis,steer,run,!!s.id,(q,old)=>{
   slide(q,old,this.level)
   if(s.id){
    const inset=5
    q.x=clamp(q.x,s.x-s.w/2+inset,s.x+s.w/2-inset)
    q.z=clamp(q.z,s.z-s.d/2+inset,s.z+s.d/2-inset)
   }
  })
  foldPaws(m.pose,m,this.level)
 }
 stepFace(){
  const p=this.p
  const dx=p.x-stool.x,dz=p.z-stool.z
  const x=abs(dx)>=abs(dz)
  const angle=x?(dx<0?0:PI):(dz<0?-PI/2:PI/2)
  return {angle,dist:abs(x?dx:dz)-31,side:abs(x?dz:dx)}
 }
 gripPoint(){
  if(this.active)return null
  const p=this.p
  if(this.surface===start&&wall-p.x<=41&&abs(p.z-start.z)<=20)return 'claw'
  if(this.surface===top&&p.x-wall<=36&&abs(p.z-top.z)<=20)return 'down'
  const step=this.stepFace()
  if(this.surface===floor&&step.dist>=0&&step.dist<=32&&step.side<=19)return 'climb'
  return null
 }
 grip(){
  if(this.active){
   const a=this.active
   if(a.air)return false
   if(a.time===0||a.time===a.end){this.clearGrip(a.time===a.end?a.s:a.fromSurface);return true}
   a.release=true;return true
  }
  const kind=this.gripPoint()
  if(!kind)return false
  const down=kind==='down',low=kind==='climb',p=this.p
  const base=down?V(wall-21,start.y,p.z):p.clone(),end=low?1.53:2.88
  const {angle,dist}=this.stepFace()
  const q=low?base.clone().addScaledVector(forward(angle),dist+25).setY(stool.y):down?p.clone():V(wall+26,top.y,p.z)
  this.active={kind:low?'climb':'claw',time:down?end:0,end,down,aligned:false,release:false,
   fromSurface:low?floor:start,base,s:low?stool:top,q,angle:low?angle:0}
  this.motion.velocity=0;return true
 }
 clearGrip(s){
  this.visit(s);this.active=null;this.roll=0;this.body=null;this.sync();this.cooldown=.32
 }
 onWall(dt,axis,steer){
  const a=this.active,m=this.motion
  if(!a.aligned){
   const face=wrap(a.angle-m.heading)
   if((a.down&&axis>0)||(!a.down&&axis<0)){this.clearGrip(this.surface);return}
   const turn=axis&&abs(face)>.014?clamp(face*8,-1,1):0
   m.drive(dt,0,turn,false,true,()=>{})
   this.body=null
   if(!axis||abs(face)>.035)return
   a.pose=m.pose;m.heading+=wrap(a.angle-m.heading);this.sync();a.aligned=true
  }
  const speed=a.release?(a.time>a.end-.53?1.35:-1.38):axis
  a.time=clamp(a.time+speed*dt,0,a.end)
  const t=a.time
  if(a.kind==='claw'){
   if(t>.46&&t<1.89&&!a.release)a.q.z=clamp(a.q.z-steer*dt*16,start.z-20,start.z+20)
   this.claws(t,a)
  }else{
   this.body=climb(t)
   const d=this.body.x+(flat(a.q,a.base)-46)*rise(t,0,.39)
   m.world.copy(a.base).setY(0).addScaledVector(forward(a.angle),d)
  }
  blendPaws(this.body.pose,a.pose,1-rise(a.down?a.end-t:t,0,.14))
  if(t<=0&&speed<0){
   m.world.x=a.base.x
   if(a.kind==='climb')m.world.z=a.base.z
   this.clearGrip(a.fromSurface)
  }else if(t>=a.end-.012&&speed>0){
   m.world.copy(a.q).setY(0);this.clearGrip(a.s);this.events.push('land')
  }
 }
 claws(t,a){
  const m=this.motion,begin=.48,lip=1.94
  const entry=rise(t,0,begin),v=sat((t-begin)/(lip-begin)),u=sat((t-lip)/(a.end-lip))
  const angle=PI*.5*(entry-rise(u,0,.735)),sn=sin(angle),cs=cos(angle)
  this.roll=angle
  m.world.z=a.q.z
  const travel=top.y-start.y-13-16, gait=v*3.5
  const finish=rise(u,.58,1)
  const anchor=13*cs
  m.world.x=u>0?wall+anchor+(a.q.x-wall-13)*finish:mix(a.base.x,wall,sn)
  this.level=u>0?top.y-13*sn:start.y+16*sn+travel*v
  const active=rise(t,0,.37)*(1-rise(u,.52,1))
  const amp=rise(t,.34,.58)*(1-rise(t,lip-.135,lip))
  const pose=legs.map((l,i)=>{
   const paw=l.rest[3].clone()
   if(u>0){
    // Os contatos estão no espaço da sala. As mãos apoiam na prateleira
    // enquanto os pés ainda empurram o montante. Reversível na descida.
    const front=l.front
    const seq=front?(i===0?[[0,.19,12],[.305,.45,25],[.642,.83,39.05]]:
        [[.09,.29,15],[.46,.63,27],[.836,.995,39.05]]):
       (i===2?[[.17,.374,-18],[.42,.69,2.4],[.76,.94,12.12]]:
        [[.25,.48,-15],[.53,.765,3.6],[.833,1,12.12]])
    let track=front?.05:-26.88,lift=0,contact=true
    for(const [lo,hi,end] of seq){
     if(u<lo)break
     const target=end+(end>11&&hi>.8?a.q.x-wall-26:0)
     const k=sat((u-lo)/(hi-lo))
     track=mix(track,target,S(k))
     if(k<1){lift=sin(k*PI)**1.4;contact=false;break}
    }
    // Primeiro ao longo do sisal, depois sobre o tampo.
    const dx=wall+max(0,track)-lift*(track<0?2.45:0)-m.world.x
    const dy=top.y+min(0,track)+lift*(track>=0?2.8:0)-this.level
    paw.x=dx*cs+dy*sn
    paw.y=1.5-dx*sn+dy*cs
    paw.z+=l.s*lift*.67
    return {paw,lift,contact,flex:-.38*lift}
   }
   const phase=(gait+[0,.5,.52,.02][i])%1,stance=.585
   const sw=sat((phase-stance)/(1-stance)),lift=sin(sw*PI)**1.6
   paw.x+=amp*((.5*stance-phase+S(sw))*travel/3.5)
   paw.y+=amp*lift*3.86;paw.z+=l.s*amp*(1.15+lift*.64)
   if(t<begin){
    // As patas traseiras ficam no chão até o peito chegar ao sisal.
    const dx=cos(angle)*paw.x-sin(angle)*(paw.y-1.5)
    const dy=sin(angle)*paw.x+cos(angle)*(paw.y-1.5)
    const x=min(dx,wall-m.world.x)
    const y=l.front?dy:mix(start.y-this.level,dy,rise(t,.31,begin))
    paw.x=x*cs+y*sn;paw.y=1.5-x*sn+y*cs
   }
   return {paw,lift:amp*lift,contact:t<begin?!l.front&&t<.31:phase<stance||!amp,flex:-.46*amp*lift}
  })
  const sway=sin(gait*PI*2)*amp*.76
  this.body={active,hipY:-active*5.75+sway,chestY:-active*6.6-sway,
   headY:-active*9-sway*.3,headPitch:-.53*sn,tail:.22*sn,
   arch:active*(1.17+sin(gait*PI*4)*.43),pose}
  if(!a.release&&t>begin&&t<lip&&Math.floor(gait*4)!==a.sound){
   a.sound=Math.floor(gait*4);this.events.push('scratch')
  }
 }
}

