import {V,S,mix,legs,sat} from './rig.js'
const {sin,cos,PI,abs,min,max}=Math
const up=V(0,1,0)
export const step={x:46,half:25,z:22,height:18.5}
const h=step.height
// Hermite monotônica. Cada par é tempo em segundos e valor em centímetros ou radianos.
function path(t,...xy){
 let n=xy.length-2
 if(t<=xy[0])return xy[1]
 if(t>=xy[n])return xy[n+1]
 let k=0
 while(xy[k+2]<t)k+=2
 const slope=i=>(xy[i+3]-xy[i+1])/(xy[i+2]-xy[i])
 function tan(i){
  if(i===0||i===n)return 0
  let a=slope(i-2),b=slope(i)
  return a*b>0?2*a*b/(a+b):0
 }
 let dt=xy[k+2]-xy[k],u=(t-xy[k])/dt
 return mix(xy[k+1],xy[k+3],S(u))+u*(1-u)*dt*((1-u)*tan(k)-u*tan(k+2))
}
const curve=(t,a,b)=>S((t-a)/(b-a))
const hump=(t,a,b)=>sin(PI*sat((t-a)/(b-a)))**1.65
function target(leg,travel,worldX,y,curl,open,contact){
 let paw=leg.rest[3].clone()
 paw.x=worldX-travel;paw.y+=y;paw.z+=leg.s*open
 return {paw,lift:min(1,abs(curl)*1.23+open*.4),flex:curl,contact}
}
function jump(t,drop){
 // O salto sai do chão ou do topo da borda. Balística em cm/s² durante o voo.
 const height=drop?h:0, flight=drop?.414:.36, a=.34,b=a+flight
 const u=sat((t-a)/flight), v=45/flight, end=b+.392
 const dx=t<a?path(t,0,0,.186,-2,.257,-.55,.312,3.07,.35,7.66):
  t<b?6.4+45*u:path(t,b-.04,51.4-.04*v,b,51.4,b+.051,55.6,b+.14,57.8,end,57.8)
 const x=t<a?dx+(6.4-path(a,0,0,.186,-2,.257,-.55,.312,3.07,.35,7.66))*curve(t,.282,a):dx
 const y=t<a?height+path(t,0,0,.184,-5.45,.281,-3.51,a,3,.38,9.1):
  t<b?height*(1-u)+3+490.5*flight**2*u*(1-u):path(t,b-.04,9.7,b,3,b+.071,-3.9,b+.134,-4.53,end,0)
 const tilt=t<a?path(t,0,0,.176,.29,.26,1.51,a,3.05):t<b?3.05*cos(PI*u):path(t,b,-3.05,b+.078,-1.49,b+.174,.29,end,0)
 const hipY=y-tilt,chestY=y+tilt
 const active=curve(t,0,.205)*(1-curve(t,b+.1,end))
 const pose=legs.map((leg,i)=>{
  const front=leg.front, start=front?.196+.016*i:a-.006*(i-2), finish=front?b+.013*i:b+.103+.016*(i-2)
  const w=sat((t-start)/(finish-start)), off=sin(PI*w)**1.48
  const restX=leg.rest[3].x
  let left=t<start,right=t>=finish
  let px=restX+57.8*S(w)
  let py=0
  if(front){
   let vt=t<a?t:a+u*.36
   py=path(vt,start,0,.3,6.7,a,11.4,.433,20.4,.51,23.8,.579,18.4,.659,5.4,.70+.013*i,0)
   if(t>=b)py=0
  }else{
   const vt=t<a?t:t<b?a+u*.36:.70+t-b
   py=path(vt,start,0,.411,7.64,.506,19.9,.575,22.0,.653,17.6,.70,10.4,.764,2.87,.70+finish-b,0)
  }
  let base=height*(1-u)
  if(drop&&!front)base=max(base+5.1*hump(t,a,b+.076),height*(1-curve(t,b-.163,b+.074)))
  let curl=off*(front?-.67*cos(w*PI-.57):-.86*cos(w*PI-.35))
  return target(leg,x,px,base+py,curl,off*.81,left||right)
 })
 return {x,hipY,chestY,headY:chestY+tilt*.52-active*1.31,headPitch:-.12*active+tilt*.032,
  arch:active*(1.25-2.23*sin(u*PI)),active,pose,tail:-tilt*.071-.18*active,
  camera:height*(1-u)+sin(PI*u)*(drop?12:9.6),wide:active,done:t>=end}
}
export function climb(t){
 const end=1.53
 const x=path(t,0,0,.135,-1.03,.33,1.2,.49,4.16,.61,7.25,.723,12.48,.836,20.82,.95,29.33,1.08,37.85,1.26,44.4,1.42,46)
 const hipY=path(t,0,0,.145,-3.15,.36,-1.2,.525,-2.7,.633,-2.3,.717,1,.811,11.8,.95,19.6,1.055,20.05,1.18,17.34,1.42,h)
 const chestY=path(t,0,0,.125,-2.91,.247,3.2,.391,9.96,.503,10.9,.631,12.05,.742,15.45,.92,17.04,1.131,17.7,1.305,h)
 const active=curve(t,0,.207)*(1-curve(t,1.18,end))
 const pose=legs.map((leg,i)=>{
  const front=leg.front,left=leg.s<0,rx=leg.rest[3].x
  let px=rx,py=0,curl=0,open=0,touch=true
  const move=(a,b,from,to,level,high)=>{
   if(t<a)return
   let w=hump(t,a,b)
   px=mix(from,to,curve(t,a,b));py=level+w*high
   curl=-.51*w;open=.51*w;touch=t>=b
  }
  if(front){
    const delay=left?.093:0,v=t-delay
    px=path(v,.103,rx,.238,15.91,.329,22.89,.396,26.82)
    py=path(v,.103,0,.234,17.4,.305,21.23,.396,h)
    open=1.1*hump(v,.103,.396);curl=-.78*hump(v,.103,.303)+.15*hump(v,.32,.396);touch=v<=.103||v>=.396
    if(!left){
     move(.659,.916,26.82,46.12,h,4.39)
     move(1.023,1.287,46.12,46+rx,h,3.2)
    }else{
     move(.795,1.083,26.82,52.78,h,4.03)
     move(1.162,1.399,52.78,46+rx,h,1.86)
    }
  }else{
    let delay=left?.065:0,v=t-delay
    move(.137+delay,.384+delay,rx,-4.42,0,3.31)
    if(v>=.695){
      px=path(v,.695,-4.42,.802,3.95,.92,17.03,1.063,26.12)
      py=path(v,.695,0,.814,12.91,.909,22.6,.966,22.91,1.063,h)
      curl=-.61*hump(v,.695,.92)+.11*hump(v,.93,1.063)
      open=.78*hump(v,.695,1.063);touch=v>=1.063
    }
    move(1.106+delay,1.339+delay,26.12,46+rx,h,2.25)
  }
  return target(leg,x,px,py,curl,open,touch)
 })
 return {x,hipY,chestY,pose,active,headY:chestY+path(t,0,0,.28,2.11,.52,.97,.78,-1.39,1.13,-1.86,1.45,0),
  headPitch:path(t,0,0,.14,.13,.47,-.21,.82,-.26,1.39,0),arch:active*1.31,tail:-.26*active,
  camera:h*curve(t,.224,1.092),wide:active*.7,done:t>=end}
}
export class Actions{
 constructor(){
  this.type='';this.time=0;this.top=false;this.stepX=null;this.frame=null;this.wait=''
 }
 request(name){
  if(!this.type)this.wait=this.top?'drop':name
 }
 start(m,name){
  this.type=name;this.wait='';this.time=0;this.origin=m.world.clone()
  this.from=m.pose?.map(p=>p.paw.clone())||legs.map(l=>l.rest[3].clone())
  this.facing=V(1,0,0).applyAxisAngle(up,m.heading)
  m.speed=0;m.run=0;m.turn=0;m.accel=0;m.pose=null;m.rest=1
 }
 tick(dt,m,walk,turn,run){
  if(!this.type&&this.top&&walk)this.request('drop')
  if(!this.type&&this.wait){
   if(m.speed>.03||m.run>0){m.tick(dt,false,0,false);return}
   this.start(m,this.wait)
  }
  if(this.type){
   this.time+=dt
   const climbUp=this.type==='climb',down=this.type==='drop'
   const f=climbUp?climb(this.time):jump(this.time,down)
   this.frame=f
   for(let i=0;i<4;i++){
    let weight=1-curve(this.time,0,.142)
    if(weight>0&&!down){
      const u=this.from[i].clone().sub(legs[i].rest[3])
      f.pose[i].paw.addScaledVector(u,weight)
      if(u.length()>.12){
       f.pose[i].paw.y+=hump(this.time,0,.142)*1.36
       f.pose[i].contact=false
      }
    }
   }
   m.world.copy(this.origin).addScaledVector(this.facing,f.x)
   m.pose=f.pose
   this.stepX=climbUp?46-f.x:down?-f.x:null
   if(f.done){
    this.top=climbUp;this.type='';this.frame=null;this.stepX=climbUp?0:null
    m.pose=null;m.phase=.6
    for(let [i,l] of legs.entries()){
      m.anchors[i].fixed=l.rest[3].clone().applyAxisAngle(up,m.heading).add(m.world)
      m.anchors[i].swing=false;m.anchors[i].cooldown=0
    }
   }
  }else if(!this.top){
   m.tick(dt,walk,turn,run)
  }
 }
 get body(){
  if(this.frame)return this.frame
  if(!this.top)return null
  return {hipY:h,chestY:h,headY:h,headPitch:0,active:0,tail:0,arch:0,wide:0,camera:h,
    pose:legs.map(l=>target(l,0,l.rest[3].x,h,0,0,true))}
 }
}
