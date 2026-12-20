import {BufferGeometry, DoubleSide, Euler, Float32BufferAttribute, Group, Matrix4,
  Mesh, MeshBasicMaterial, Quaternion} from 'three'
import {V, S, mix, legs} from './rig.js'

// Atores em centímetros. A origem acompanha o piso e +X é a direção do focinho.
const {sin,cos,abs,sqrt,max,min,atan2,PI}=Math
const TAU=2*PI, Z=V(0,0,1), H=V(20.6,27.15), P=V(-13.25,21.9), C=V(11,21)
const B=V(0,21), N=V(14.6,23.25), white=V(1,1,1)
const q=(x,y,z)=>new Quaternion().setFromEuler(new Euler(x,y,z,'YXZ'))
const ramp=(t,a,b)=>S((t-a)/(b-a))
const pulse=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d))
const names=new Set(['play','scare','pet','eat','drink','scratch','dig'])
const enter={play:.28,scare:.136,pet:.295,eat:.49,drink:.52,scratch:.52,dig:.34}
function place(m,anchor,at,rotation,weight=1){
  let scale=white
  if(weight<1){
    at=anchor.clone().applyMatrix4(m).lerp(at,weight)
    const before=new Quaternion()
    scale=V();m.decompose(V(),before,scale)
    rotation=before.slerp(rotation,weight);scale.lerp(white,weight)
  }
  m.compose(at,rotation,scale).multiply(new Matrix4().makeTranslation(-anchor.x,-anchor.y,-anchor.z))
  return at
}
function segment(mat,a,b,u,v){
  const from=b.clone().sub(a),to=v.clone().sub(u)
  const planar=new Quaternion().setFromAxisAngle(Z,atan2(to.y,to.x)-atan2(from.y,from.x))
  const rot=new Quaternion().setFromUnitVectors(from.applyQuaternion(planar).normalize(),to.normalize())
  place(mat,a,u,rot.multiply(planar))
}

// Um alvo por pata. Cotovelo e joelho seguem vetores de dobra opostos.
function solve(rig,index,top,paw,angle,pitch,yaw,weight,flare){
  const {first:j,front,L,rest,s}=legs[index],m=rig.m,old=rig.joints[index]
  top=old[0].clone().lerp(top,weight)
  paw=old[3].clone().lerp(paw,weight)
  const prior=old[3].clone().sub(old[2])
  const theta=mix(atan2(prior.y,prior.x),angle,weight)
  const dz=mix(prior.z,s*(front?-.19:-.58),weight)
  const r=sqrt(max(.0001,L[2]**2-dz**2))
  const ankle=paw.clone().sub(V(r*cos(theta),r*sin(theta),dz))
  const axis=ankle.clone().sub(top)
  const len=axis.length(), dist=min(L[0]+L[1]-.035,max(abs(L[0]-L[1])+.05,len))
  axis.normalize()
  if(dist!==len)top.addScaledVector(axis,len-dist)
  const along=(dist*dist+L[0]**2-L[1]**2)/(2*dist)
  const lift=sqrt(max(0,L[0]**2-along*along))
  const sign=front?-1:1, pole=V(-axis.y*sign,axis.x*sign,s*(.116+flare*weight))
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const middle=top.clone().addScaledVector(axis,along).addScaledVector(pole,lift)
  if(front){
    const base=V(10.9,24.1,s*3.54)
    const blade=base.clone().applyMatrix4(m[3]).sub(top).setLength(base.distanceTo(rest[0])).add(top)
    segment(m[j-1],base,rest[0],blade,top)
  }
  const joints=[top,middle,ankle,paw]
  for(let k=0;k<3;k++)segment(m[j+k],rest[k],rest[k+1],joints[k],joints[k+1])
  const orientation=new Quaternion().setFromRotationMatrix(m[j+3]).slerp(q(0,yaw,pitch),weight)
  place(m[j+3],rest[3],paw,orientation)
  rig.joints[index]=joints
  rig.feet[index]={x:paw.x,y:paw.y-1.5,z:paw.z,contact:paw.y<=1.52,phase:0}
}

// Cada garra nasce atrás do respectivo dedo e gira com a própria mão.
function claws(){
  const pos=[],idx=[],color=[]
  for(let k=0;k<4;k++){
    const toe=k-1.5
    for(let i=0;i<=8;i++){
      const t=i/8, radius=.139*(1-.963*t)
      for(let j=0;j<7;j++){
        const a=j*TAU/7
        const n=pos.length/3, next=j===6?n-6:n+1
        pos.push(1.06*t-.268*toe*toe,-.315*t*t+.104*sin(t*PI)+radius*cos(a),.78*toe+radius*sin(a)+t*toe*.054)
        const l=.51+.3*t+.09*cos(a)
        color.push(l,l*.88,l*.7)
        if(i<8)idx.push(n,next,n+7,next,next+7,n+7)
      }
    }
  }
  return accessory('Unhas',pos,idx,color)
}
function tongue(){
  const pos=[],idx=[],color=[]
  for(let i=0;i<=14;i++)for(let j=0;j<=8;j++){
    const t=i/14,u=j*.25-1,n=pos.length/3
    pos.push(t*1.055-.276*t*t,-.935*t+.126*u*u+.23*t**5,.465*u*sqrt(1-.997*t**6))
    const l=.56+.37*t-.058*(1-abs(u))
    color.push(l,.264*l,.31*l)
    if(i<14&&j<8)idx.push(n,n+1,n+9,n+1,n+10,n+9)
  }
  return accessory('Língua ao beber',pos,idx,color)
}
function accessory(name,positions,indices,colors){
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setAttribute('color',new Float32BufferAttribute(colors,3));g.setIndex(indices)
  const obj=new Mesh(g,new MeshBasicMaterial({vertexColors:true,side:DoubleSide}))
  obj.name=name;obj.matrixAutoUpdate=false;obj.visible=false
  return obj
}

export class Expressao{
  constructor(){
    this.root=new Group()
    this.root.name='Gestos da Morgana'
    this.tongue=tongue();this.claws=[claws(),claws()]
    this.root.add(this.tongue,...this.claws)
    this.reset()
  }
  reset(){
    this.state=null;this.age=0;this.weight=0;this.side=1
    this.blend=this.fur=this.hit=this.lick=0
    this.root.visible=false
    for(const obj of this.root.children)obj.visible=false
  }
  apply(rig,dt,mode,side=1){
    if(!names.has(mode))mode=null
    // Uma troca de gesto volta à postura de apoio antes de iniciar a seguinte.
    if(dt>0){
      if(mode!==this.state&&this.weight>0){
        const duration=mode?.12:this.state==='scratch'?.321:this.state==='drink'||this.state==='eat'?.315:.22
        this.weight=max(0,this.weight-dt/duration)
      }
      if(this.weight===0&&this.state!==mode){
        this.state=mode;this.age=0;this.side=side<0?-1:1
      }
      if(this.state===mode&&mode){
        this.weight=min(1,this.weight+dt/enter[mode]);this.age+=dt
      }
    }
    const w=this.blend=S(this.weight), type=this.state, t=this.age, sign=this.side
    this.fur=this.hit=this.lick=0
    this.root.visible=false
    for(const part of this.root.children)part.visible=false
    if(!type||!w)return
    const m=rig.m, breath=rig.breath||0, oldHead=m[5].clone().invert()
    const pet=type==='pet', scare=type==='scare', play=type==='play', scratch=type==='scratch',
      dig=type==='dig', eating=type==='eat', drink=type==='drink', feeding=drink||eating
    let hip=P.clone(),spine=B.clone(),chest=C.clone(),neck=N.clone(),head=H.clone()
    let pelvis=0,arch=0,thorax=0,cervical=0,yaw=0,roll=0,pitch=0
    let squint=0,ears=0,earTwist=0,swat=0,crouch=0,swipe=0
    let rise=.13,wag=0,tip=.52,turn=.07
    if(play){
      // Fixa o alvo, leva o peso para trás, balança a garupa, estende uma pata e recolhe.
      const a=t%1.91
      crouch=pulse(a,.015,.32,1.24,1.75)
      swat=pulse(a,.617,.837,.916,1.246)
      swipe=pulse(a,.487,.731,.795,1.11)
      const wiggle=sign*sin(34*a)*pulse(a,.14,.278,.594,.774)
      this.hit=w*pulse(a,.788,.848,.928,1.026)
      hip.set(-13.8-1.12*crouch+2.71*swat,20.64-2.97*crouch+1.7*swat,wiggle*1.21)
      spine.set(-.79-1.57*crouch+3.57*swat,19.47-4.63*crouch+.9*swat,wiggle*.58-.53*swat*sign)
      chest.set(10.9-2.05*crouch+4.96*swat,19.63-6.44*crouch+1.19*swat,-sign*(.58*crouch+.78*swat))
      neck.set(15.3-2.06*crouch+4.67*swat,21.98-7.87*crouch+1.12*swat,-.46*swat*sign)
      head.set(21.28-1.78*crouch+4.41*swat,24.97-10.19*crouch+1.84*swat,.38*sign*sin(8*a))
      pelvis=-.17*crouch;arch=-.197*crouch;thorax=-.228*crouch
      cervical=-.42*crouch;pitch=-.27-.137*crouch-.16*swat
      yaw=sign*(-.155+.069*sin(5.61*t)+.163*swat)
      ears=-.119;rise=-.31+.153*swat;turn=.41*sin(6*t);tip=.44;wag=.69*sin(13*t)
    }else if(scare){
      const startle=1-ramp(t,.204,.66)
      this.fur=w*(.76+.24*startle)
      hip.set(-11.64,23.09+.33*startle,.6*sign)
      spine.set(-.73,26.75+.88*startle+.154*sin(12*t),1.32*sign)
      chest.set(8.5-.41*startle,21.35+.42*startle,.57*sign)
      neck.set(12.12,21.21+.71*startle,-.36*sign)
      head.set(17.79-.78*startle,22.98+.97*startle+.16*sin(13*t),-1.64*sign)
      pelvis=.59;arch=-.071;thorax=-.482;cervical=-.52
      yaw=sign*(.365+.093*sin(3*t));pitch=.05;roll=-.073*sign
      ears=1.21;earTwist=.402;rise=1.457;turn=.091;wag=.09*sin(11*t);tip=-.13
    }else if(pet){
      // Carinho funciona também deitada ou sentada, sem mudar apoios existentes.
      const brush=.5+.5*sin(t*5.08-.49)
      head=rig.head.clone().add(V(-.47+.46*brush,.42+.45*brush,sign*(.45+.54*brush)))
      const initial=new Euler().setFromRotationMatrix(m[5],'YXZ')
      roll=initial.x+sign*(.225+.154*brush)
      yaw=initial.y*.88-sign*.134;pitch=initial.z+.122+.12*brush
      squint=.69+.29*brush
      ears=.23+.14*brush;earTwist=.1
    }else if(feeding){
      // Pote a 23 cm. Na água, a ponta da língua toca a superfície a 3 cm de altura.
      const cycle=t%(drink?2.21:2.48)
      const pause=pulse(cycle,drink?1.66:1.39,drink?1.88:1.77,drink?1.96:2.06,drink?2.21:2.48)
      const chew=sin(t*TAU*3.19)
      const tap=pulse((t*(drink?4.44:2.36))%1,.02,.39,.49,.825)
      this.lick=w*tap*(1-pause)*ramp(t,.439,.56)
      const nod=(drink?-.156*tap:.247*chew)*(1-pause)
      hip.set(-12.78,20.39+.35*pause,0)
      spine.set(-.58,18.43+.91*pause+.08*chew,0)
      chest.set(10.92,14.44+1.21*pause+nod*.47,0)
      neck.set(16.48-.61*pause,12.53+1.98*pause+nod*.72,.37*sin(3*t))
      head.set(21.65-.8*pause,(drink?10.35:10.04)+nod+(drink?1.46:3.16)*pause,.66*sin(2.84*t))
      pelvis=-.145;arch=-.338;thorax=-.408;cervical=-.78+.13*pause
      pitch=-.834+.171*pause+(drink?.013:.036)*chew
      yaw=.079*sin(2.16*t);roll=.053*sin(4.26*t)
      squint=.071+.18*pause;earTwist=.079;rise=-.294;tip=.34;wag=.36*sin(t*2.25)
    }else if(scratch){
      const rocking=sin(11.33*t)
      hip.set(-11.98,21.88,.28*rocking)
      spine.set(-.91,23.27+.34*cos(22.66*t),.34*rocking)
      chest.set(10.21,25.27+.5*cos(22.66*t),.61*rocking)
      neck.set(13.15,28.45+.38*cos(22.66*t),.35*rocking)
      head.set(16.41,31.68+.52*cos(22.66*t),.55*sign)
      pelvis=.149;arch=.17;thorax=.29;cervical=.266;pitch=.19+.08*sin(4.44*t)
      yaw=-.114*sign;ears=.132;rise=-.374;tip=.468;wag=.226*sin(t*5.7)
    }else if(dig){
      const beat=sin(12.72*t)
      hip.set(-12.66,18.39+.27*cos(12.72*t),.76*beat)
      spine.set(-.49,17.92,.48*beat)
      chest.set(10.74,15.68+.38*cos(25.44*t),-.91*beat)
      neck.set(15.14,16.11,.53*beat)
      head.set(21.23,16.75+.49*cos(12.72*t),.63*beat)
      pelvis=-.032;arch=-.19;thorax=-.205;cervical=-.468;pitch=-.697+.073*sin(t*12.72)
      yaw=.158*beat;ears=.17;rise=.418;tip=.84;wag=.28*sin(t*5)
    }
    if(!pet){
      hip.y+=.067*breath;chest.y+=.117*breath
      place(m[1],P,hip,q(0,0,pelvis),w)
      place(m[2],B,spine,q(0,0,arch),w)
      place(m[3],C,chest,q(0,0,thorax),w)
      place(m[4],N,neck,q(roll*.31,yaw*.43,cervical),w)
    }
    rig.head=place(m[5],H,head,q(roll,yaw,pitch),w)
    const follow=m[5].clone().multiply(oldHead)
    for(let i=0;i<2;i++){
      const s=i?-1:1, root=V(20.9,29.45,3.1*s),fold=new Matrix4()
      place(fold,root,root,q(s*earTwist*w,s*ears*.33*w,ears*w))
      m[6+i].premultiply(follow).multiply(fold)
    }
    rig.blink=max(rig.blink*(scare?1-w:1),squint*w)
    if(this.lick>.044){
      const v=this.lick
      this.tongue.visible=this.root.visible=true
      this.tongue.matrix.copy(m[5]).multiply(new Matrix4().makeTranslation(26.04,23.88,0))
        .multiply(new Matrix4().makeScale(v*(drink?1.13:.79),v*(drink?1.03:.68),.93))
      this.tongue.matrixWorldNeedsUpdate=true
    }
    if(pet)return
    for(let i=0;i<4;i++){
      const {s,front,rest,first:j}=legs[i],paw=rest[3].clone()
      const top=front?chest.clone().add(V(2,-.85,3.55*s)):hip.clone().add(V(0,0,3.62*s))
      let pitchPaw=0,yawPaw=0,angle=front?-1.278:-1.219,flare=.017,claw=0
      if(play&&front&&s===sign){
        top.x+=swat*1.76;top.z+=s*.73*swipe
        paw.x+=14.08*swat+2.08*swipe
        paw.y+=5.88*swipe+2.61*swat
        paw.z+=sign*(4.22*swipe-4.97*swat)
        angle+=.847*swat+.32*swipe
        pitchPaw=.415*swipe-.33*swat;yawPaw=sign*.29*swat;flare=.23
      }else if(scratch&&front){
        const f=(max(0,t-.481)*11.33/TAU+(s===sign?0:.5))%1
        // As dianteiras se alternam e a pata se afasta do sisal na subida.
        const catchSisal=1-pulse(f,.44,.61,.835,.99)
        const pull=sin(PI*f)**2
        // A mão descreve um arco à frente ao subir ou soltar o poste.
        paw.x=21.13+1.76*catchSisal+8.12*(1-w)
        paw.y=35.72-12.23*pull
        paw.z=s*(3.17+.47*(1-catchSisal))
        angle=.461+.34*(1-pull);pitchPaw=.653+.179*(1-pull)
        yawPaw=s*.066;flare=.21
        top.x+=1.39;top.y+=.96-1.44*pull
        claw=w*(.49+.51*catchSisal)*ramp(t,.254,.49)
        this.hit=max(this.hit,w*pulse(f,.03,.1,.37,.47))
      }else if(dig&&front){
        const f=(t*12.72/TAU+(s===sign?0:.5))%1
        const draw=sin(PI*f)**2,lift=pulse(f,.459,.67,.78,.979)
        paw.x=19.65-10.58*draw;paw.y=1.5+3.46*lift
        paw.z=s*(3.72+.62*lift);angle=-.927-.43*draw
        pitchPaw=-.63*lift;flare=.148
        top.x+=1.26-1.57*draw
        this.hit=max(this.hit,w*pulse(f,.04,.116,.323,.46))
      }
      solve(rig,i,top,paw,angle,pitchPaw,yawPaw,w,flare)
      if(claw>.04){
        const hand=this.claws[i]
        hand.visible=this.root.visible=true
        hand.matrix.copy(m[j+3]).multiply(new Matrix4().makeTranslation(rest[3].x+2.57,.955,rest[3].z))
          .multiply(new Matrix4().makeScale(claw,claw,1))
        hand.matrixWorldNeedsUpdate=true
      }
    }
    let p=V(-18.1,23.45,0).applyMatrix4(m[1])
    rig.tail=[p]
    for(let i=0;i<16;i++){
      const u=i/15,initial=new Euler().setFromRotationMatrix(m[26+i],'YXZ')
      const lift=scare?rise-.8*(1-ramp(u,-.1,.29))+tip*u*u:rise+tip*ramp(u,.25,1)+.056*sin(t*2.49-u*4)
      const bend=sign*(turn+wag*u*u+.14*sin(2.25*t-4*u))
      const theta=q(0,mix(initial.y,bend,w),mix(initial.z,-lift,w))
      place(m[26+i],V(-18.1-2.1*i,23.45),p,theta)
      p=p.clone().add(V(-2.1).applyQuaternion(theta))
      rig.tail.push(p)
    }
  }
}
