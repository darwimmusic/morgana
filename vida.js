import {V,mix,S} from './rig.js'
import {casa,pontos} from './planta.js'
import {wrap,clamp} from './percurso.js'
const {sqrt,sin,cos,abs,max,min,hypot,exp,atan2,sign}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export const locais={
 comida:['Comer','eat','hunger'],agua:['Beber','drink','thirst'],
 areia:['Usar a caixa','dig','litter'],sisal:['Arranhar','scratch','stress'],
 bola:['Bater na bolinha','play','stress'],rato:['Dar corda no rato','scare','stress']
}
export const estado={eat:'Comendo',drink:'Bebendo',scratch:'Afiando as unhas',dig:'Cavando',pet:'Recebendo carinho',play:'Brincando',scare:'Assustada'}
// Segundos de simulação por ponto. Nenhum valor entra no controlador de movimento.
export const ritmo={hunger:45,thirst:36,running:30,litter:70}
export const necessidades=['hunger','thirst','stress','litter']
export const avisoEm=75
export const duracaoAviso=3.6
export class Avisos{
 constructor(){this.reset()}
 reset(){this.current=null;this.next=0;this.last={}}
 preview(id,now){
  if(necessidades.includes(id))this.current={id,start:now,preview:true}
 }
 update(life,available){
  const now=life.now
  const a=this.current
  if(a){
   if(!a.preview&&life[a.id]<avisoEm)this.current=null
   else if(!available||now-a.start>=duracaoAviso){
    // Um salto pode interromper o gesto antes de ele ficar legível.
    if(!a.preview&&now-a.start>=1.2){
     this.last[a.id]=now
     this.next=now+90
    }
    this.current=null
   }
  }
  if(!available)return null
  if(!this.current&&now>=this.next){
   const due=necessidades.filter(k=>life[k]>=avisoEm&&now-(this.last[k]??-Infinity)>=300)
   due.sort((a,b)=>(this.last[a]??-1)-(this.last[b]??-1)||life[b]-life[a])
   if(due.length)this.current={id:due[0],start:now,preview:false}
  }
  return this.current
 }
}
export class Vida{
 constructor(){this.reset()}
 reset(){
  this.stress=18;this.hunger=30;this.thirst=26;this.litter=22
  this.ball={...pontos.bola,vx:0,vz:0,h:0,vy:0,rx:0,rz:0}
  this.mouse={...pontos.rato,motor:0,dir:2.62,key:0}
  this.mode=null;this.act=null;this.timer=0;this.pet=0;this.side=1;this.held=false
  this.door=this.speed=0;this.doorDir=1;this.out=false;this.trips=0;this.events=[]
  this.contact=false;this.now=0;this.cool=0
 }
 closest(g){
  if(g.active||g.surface.id||g.p.x>435)return null
  let best=null,d=48
  for(const id of Object.keys(locais)){
   const q=id==='bola'?this.ball:id==='rato'?this.mouse:pontos[id]
   const size=dist(q,g.p)
   if((id!=='areia'||g.p.z< -311&&g.p.x> -106)&&size<d&&(id!=='rato'||this.mouse.motor<.1)){
    best={id,q,title:locais[id][0]};d=size
   }
  }
  return best
 }
 stroke(side){
  if(this.act||this.mode==='scare')return
  this.pet=1.31;this.side=side;this.mode='pet'
 }
 stop(){
  this.act=null;this.pet=0;this.timer=0;this.mode=null;this.contact=false
 }
 begin(g,near){
  const {id,q}=near
  const [title,mode,meter]=locais[id]
  let p=g.p,dir=atan2(p.z-q.z,q.x-p.x),reach=id==='sisal'?33:id==='areia'?0:id==='bola'?29:23
  if(id==='areia')dir=g.heading
  if(id==='comida'||id==='agua')dir=clamp(wrap(dir),-.48,.48)
  if(id==='sisal'&&p.x>q.x)dir=p.z>q.z?Math.PI*.5:-Math.PI*.5
  const target=V(clamp(q.x-reach*cos(dir),-430,424),0,clamp(q.z+reach*sin(dir),-792,287))
  const angle=wrap(dir-g.heading)
  const duration=max(.15,abs(angle)/3.1,dist(p,target)/61)
  this.act={id,title,mode,meter,p,target,start:g.heading,angle,duration,elapsed:0,age:0}
  this.pet=0;this.mode=null;this.side=1
 }
 // Usa os mesmos apoios da marcha no último passo junto ao objeto.
 align(g,dt){
  const a=this.act,m=g.motion
  const f=S(a.elapsed/a.duration),next=a.p.clone().lerp(a.target,f)
  m.drive(dt,0,0,false,false,(q,old)=>{if(q===m.world)q.copy(next);else q.copy(old)})
  m.heading=a.start+a.angle*f
  if(a.elapsed>=a.duration)g.sync()
 }
 pre(g,dt,hold,moving,ready){
  if(!dt)return
  this.now+=dt
  this.cool=max(0,this.cool-dt)
  this.hunger=min(100,this.hunger+dt/ritmo.hunger)
  this.thirst=min(100,this.thirst+dt/(g.motion.run>.4?ritmo.running:ritmo.thirst))
  this.litter=min(100,this.litter+dt/ritmo.litter)
  if(moving||g.active)this.stop()
  if(!moving&&!g.active){
   const n=this.closest(g)
   if(hold&&!this.held&&n&&!this.act)this.begin(g,n)
   const a=this.act
   if(a){
    const tap=a.id==='bola'||a.id==='rato'
    if(!hold&&!tap)this.stop()
    else if(ready){
     if(a.elapsed<a.duration){a.elapsed+=dt;this.align(g,dt)}
     else{
      this.mode=a.mode;a.age+=dt
      if(a.id==='rato'&&!a.started){
       a.started=true;this.stress=min(100,this.stress+7);this.mouse.motor=13;this.events.push('start')
      }
      if(!tap&&a.age>.52){
       this[a.meter]=max(0,this[a.meter]-dt*(a.id==='areia'?30:23))
       if(a.id==='agua'||a.id==='comida')this.litter=min(100,this.litter+dt*.48)
       if(!this[a.meter]){this.events.push(a.id);this.stop()}
      }
      if(tap&&a.age>(a.id==='bola'?1.46:1.18))this.stop()
     }
    }
   }else if(this.pet>0){
    this.pet-=dt;this.stress=max(0,this.stress-12*dt)
    if(this.pet<=0)this.stop()
   }else if(this.timer>0){
    this.timer-=dt;if(this.timer<=0)this.stop()
   }
  }
  this.held=hold
 }
 kick(g){
  const b=this.ball
  const theta=atan2(g.p.z-b.z,b.x-g.p.x)+.17
  b.vx=162*cos(theta);b.vz=-162*sin(theta);b.vy=56
  this.stress=max(0,this.stress-13);this.cool=.92;this.events.push('ball')
 }
 post(g,dt,anim){
  if(!dt)return
  const p=g.p,b=this.ball,r=this.mouse
  // Uma folha com eixo no alto abre nos dois sentidos. Manter a cauda livre.
  const dx=p.x-casa.x
  if(abs(dx)>45)this.doorDir=dx<0?1:-1
  const lift=(1-S((abs(dx)-27)/18))*(1-S((abs(p.z-casa.z)-13)/14))*(1-S(p.y/16))
  const goal=lift*this.doorDir*1.53
  const n=Math.ceil(dt*180)
  for(let i=0;i<n;i++){
   const k=dt/n,w=lift>0?34:10
   this.speed+=(w*w*(goal-this.door)-1.62*w*this.speed)*k
   this.door+=this.speed*k
  }
  if((!this.out&&dx>9)||(this.out&&dx< -9)){
   this.out=!this.out;this.trips++;this.events.push(this.out?'yard':'home')
   this.doorDir=this.out?1:-1
  }
  if(this.act?.id==='bola'&&anim.hit>.3&&!this.contact){this.contact=true;this.kick(g)}
  if(!g.active&&!g.surface.id&&!this.act&&!this.cool&&dist(b,p)<24&&g.motion.speed>.4)this.kick(g)
  b.x+=dt*b.vx;b.z+=dt*b.vz;b.rx+=dt*b.vz*.193;b.rz-=dt*b.vx*.193
  b.vx*=exp(-1.2*dt);b.vz*=exp(-1.2*dt)
  b.h+=dt*b.vy;b.vy-=460*dt
  if(b.h<0){b.vy=abs(b.vy)>14?-b.vy*.41:0;b.h=0}
  if(b.x<125||b.x>423){b.vx*=-.84;b.x=clamp(b.x,125,423)}
  if(b.z<145||b.z>230){b.vz*=-.82;b.z=clamp(b.z,145,230)}
  if(r.motor>0){
   r.motor=max(0,r.motor-dt);r.key+=dt*12;r.dir+=dt*(1.55*cos(2.7*this.now)+.34)
   r.x+=dt*92*cos(r.dir);r.z-=dt*92*sin(r.dir)
   if(r.x<99||r.x>409){r.dir=Math.PI-r.dir;r.x=clamp(r.x,99,409)}
   if(r.z<151||r.z>224){r.dir=-r.dir;r.z=clamp(r.z,151,224)}
   if(!g.active&&!g.surface.id&&dist(p,r)<31&&!this.act&&r.motor<11.7){
    this.mode='play';this.timer=1.42;r.motor=0
    this.stress=max(0,this.stress-25);this.events.push('caught')
   }
  }
 }
 info(){
  return {mode:this.mode,action:this.act?.id,age:this.act?.age,door:this.door,trips:this.trips,out:this.out,
   hunger:this.hunger,thirst:this.thirst,stress:this.stress,litter:this.litter,ball:this.ball,mouse:this.mouse}
 }
}

