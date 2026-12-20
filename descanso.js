import { Matrix4, Quaternion, Euler, Mesh, MeshBasicMaterial, BufferGeometry,
  Float32BufferAttribute, CatmullRomCurve3, DoubleSide } from 'three'
import { V, S, sat, mix, legs } from './rig.js'

// Mesma escala em cm, +X para a frente. As poses afetam a pele, os fios e o rig.
const {sin, cos, PI, min, max, sqrt, atan2, abs, exp} = Math
const P=V(-13.25,21.9), C=V(11,21), H=V(20.6,27.15), N=V(14.6,23.25), B=V(0,21)
const rot=(x,y,z)=>new Quaternion().setFromEuler(new Euler(x,y,z,'YXZ'))
const ramp=(t,a,b)=>S((t-a)/(b-a))
const bump=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d))
const towards=(x,y,v)=>x<y?min(x+v,y):max(x-v,y)
const Z=V(0,0,1)

// Compõe o movimento em torno do próprio pivô de cada osso na pose de referência.
function place(mat,bind,to,q,weight=1,scale=V(1,1,1)){
  if(weight<1){
    const rest=bind.clone().applyMatrix4(mat), prev=new Quaternion(), old=V()
    mat.decompose(V(),prev,old)
    to=rest.lerp(to,weight);q=prev.slerp(q,weight);scale=old.lerp(scale,weight)
  }
  mat.compose(to,q,scale).multiply(new Matrix4().makeTranslation(-bind.x,-bind.y,-bind.z))
  return bind.clone().applyMatrix4(mat)
}

// Primeiro dobra no plano do membro. A abdução vem em seguida para que a pele do
// antebraço não torça meia volta quando a pata passa pela linha dos olhos.
function align(mat,a,b,from,to){
  const u=b.clone().sub(a), v=to.clone().sub(from)
  const turn=new Quaternion().setFromAxisAngle(Z,atan2(v.y,v.x)-atan2(u.y,u.x))
  const correction=new Quaternion().setFromUnitVectors(u.applyQuaternion(turn).normalize(),v.normalize())
  place(mat,a,from,correction.multiply(turn))
}
function hinge(top,ankle,l,r,pole,side){
  const delta=ankle.clone().sub(top),d=max(.02,delta.length())
  delta.divideScalar(d)
  const along=(d*d+l*l-r*r)/(2*d)
  const radius=sqrt(max(0,l*l-along*along))
  const bend=V(-delta.y*pole,delta.x*pole,side)
  bend.addScaledVector(delta,-delta.dot(bend)).normalize()
  return top.clone().addScaledVector(delta,along).addScaledVector(bend,radius)
}

// Pequena língua côncava que só aparece no toque da lambida.
function createTongue(){
  const pos=[],colors=[],tri=[],geo=new BufferGeometry()
  for(let i=0;i<=12;i++){
    const u=i/12
    for(let j=0;j<=8;j++){
      const v=j/4-1,edge=abs(v),w=.538*sqrt(1-.97*u**6)
      pos.push(1.49*u-.27*u*u,-.35*sin(u*PI)-.47*u+.136*v*v,v*w)
      const k=.64+.28*u+.082*edge-.09*exp(-50*v*v)
      colors.push(k,.276*k,.33*k)
      const n=i*9+j
      if(i<12&&j<8)tri.push(n,n+1,n+9,n+1,n+10,n+9)
    }
  }
  geo.setAttribute('position',new Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new Float32BufferAttribute(colors,3));geo.setIndex(tri)
  const mesh=new Mesh(geo,new MeshBasicMaterial({vertexColors:true,side:DoubleSide}))
  mesh.name='Língua';mesh.visible=false;mesh.matrixAutoUpdate=false
  return mesh
}

// Curva em torno do crânio. A mão contorna a bochecha, vai atrás do pavilhão e
// na volta escova a testa. Os pontos descrevem o centro dos dedos, no lado direito.
const wipe=new CatmullRomCurve3([
  V(6.52,-4.47,1.26), V(5.54,-3.48,3.57), V(3.21,-.11,5.28),
  V(.2,1.54,5.7), V(-1.62,2.79,5.12), V(-1.31,3.12,5.23),
  V(1.84,2.92,4.33), V(4.1,1.15,3.35), V(5.05,-1.11,3.25),
  V(5.82,-3.66,2.91), V(6.52,-4.47,1.26)
])
const modes=['auto','idle','sit','groom','lie']
export class Descanso {
  constructor(){this.tongue=createTongue();this.reset()}
  reset(){
    this.mode='auto';this.state='idle';this.blend=0;this.time=0
    this.amount=0;this.low=0;this.wash=0;this.bathTime=0;this.elapsed=0
    this.side=1;this.look=null;this.tongue.visible=false
  }
  select(id){
    if(!modes.includes(id))return
    this.mode=id;this.elapsed=0
    if(this.wash===0)this.bathTime=0
  }
  apply(rig,dt,canRest,look=0){
    const m=rig.m
    this.time+=dt
    this.elapsed=canRest?this.elapsed+dt:0
    const t=this.time, clock=this.elapsed%48
    const automatic=clock<5?'idle':clock<10?'sit':clock<15.17?'groom':
      clock<23?'sit':clock<40?'lie':clock<46?'sit':'idle'
    const want=!canRest?'idle':this.mode==='auto'?automatic:this.mode
    if(!canRest&&this.amount>0&&this.mode!=='idle')this.mode='auto'
    if(this.amount===0&&want!=='idle')this.side=look>0?-1:1
    const side=this.side
    this.amount=towards(this.amount,want==='idle'?0:1,dt/(canRest?.86:.255))
    this.low=towards(this.low,want==='lie'?1:0,dt/(want==='lie'?1.19:.95))
    if(!this.amount)this.low=0
    const w=this.blend=S(this.amount),low=S(this.low)
    this.tongue.visible=false
    if(!w){
      this.state='idle';this.look=null;this.wash=0;this.bathTime=0
      return
    }
    this.look=this.look===null?look:mix(this.look,look,1-exp(-dt*5.2))
    const bathing=want==='groom'&&this.amount>.88&&this.low<.1
    this.wash=towards(this.wash,bathing?1:0,dt/.41)
    if(bathing)this.bathTime=(this.bathTime+dt)%5.2
    else if(!this.wash)this.bathTime=0
    const b=this.bathTime
    const wash=S(this.wash)*bump(b,.06,.7,4.35,5.14)
    this.state=wash>0?'groom':low>.48?'lie':'sit'
    const wave=bump(b,1.85,2.27,3.69,4.22)
    const stroke=b<3.17?ramp(b,1.86,3.14):ramp(b,3.17,4.25)
    const rub=bump(stroke,.06,.42,.56,.89)
    const lick=(1-cos(2*PI*(b-.62)/.434))*.5*bump(b,.57,.74,1.73,1.9)
    const leaning=wash*side, puff=rig.breath||0
    const nap=low*bump(this.elapsed%17,4.25,5.42,10.42,11.16)
    const doze=low*(.5+.5*cos(.73*t))
    const sway=.24*sin(1.12*t)+.12*sin(.76*t)
    const hip=place(m[1],P,V(mix(-8.06,-12.93,low),mix(8.81,8.92,low),-.34*leaning-1.2*low*side),
      rot(.108*low*side,-.102*low*side,mix(.99,.145,low)),w)
    place(m[2],B,V(mix(-1.55,-.36,low),mix(17.85,8.99,low)+.132*puff-.88*wash,-.73*leaning-.46*low*side),
      rot(.074*leaning,-.043*low*side,mix(.632,.005,low)-.092*wash),w,V(1,1+.012*puff,1+.019*puff))
    const chest=place(m[3],C,V(mix(8.62,10.72,low)+1.38*wash,mix(21.31,8.91,low)+.134*puff-1.27*wash,sway-1.12*leaning),
      rot(.098*leaning,.051*leaning,mix(.54,-.079,low)-.276*wash),w,V(1,1+.009*puff,1+.015*puff))
    const yaw=mix(this.look*(1-.58*low)+.068*sin(.92*t),side*(-.174+.24*rub),wash)
    const pitch=mix(.014+.048*sin(.67*t)+.049*cos(1.19*t),-.16-.16*doze,low)-wash*(.535+.12*lick+.115*rub)
    const roll=.041*cos(.99*t)-side*wash*(.087+.245*rub)+.13*low*side
    const headPos=V(mix(14.32,20.71,low)+2.07*wash-1.34*yaw*yaw,
      mix(29.95,10.65,low)-2.72*doze-1.41*nap+.175*puff+.25*cos(.96*t)-wash*(4.37+.76*lick+.93*rub),
      sway-2.28*yaw-.38*leaning+.53*side*low)
    place(m[4],N,V(mix(10.83,14.69,low)+1.8*wash,mix(25.12,9.58,low)-2.7*wash-1.03*doze+.162*puff,headPos.z*.52),
      rot(roll*.46,yaw*.48,mix(.357,-.354,low)-.374*wash),w)
    const oldInverse=m[5].clone().invert()
    rig.head=place(m[5],H,headPos,rot(roll,yaw,pitch),w)
    const follow=m[5].clone().multiply(oldInverse)
    for(let i=0;i<2;i++){
      const earSide=i?-1:1, id=6+i
      m[id].premultiply(follow)
      if(side===earSide&&rub>0){
        const root=H.clone().add(V(.3,2.3,side*3.1)),fold=new Matrix4()
        place(fold,root,root,rot(side*.26*rub*wash,.05*wash,.28*rub*wash))
        m[id].multiply(fold)
      }
    }
    rig.blink=max(rig.blink,.91*rub*wash*w,.57*lick*wash*w,nap*w,.32*doze*w)
    if(lick*wash*w>.05){
      this.tongue.visible=true
      this.tongue.matrix.copy(m[5]).multiply(new Matrix4().makeTranslation(26.04,23.88,.16*side))
        .multiply(new Matrix4().makeScale(1.14*wash*lick*w,.82*lick*w,.85))
      this.tongue.matrixWorldNeedsUpdate=true
    }
    for(let i=0;i<legs.length;i++){
      const {s,first:j,front,L,rest}=legs[i],base=rig.joints[i]
      const cleaning=front&&side===s?wash:0
      const top=front?chest.clone().add(V(mix(2.71,2.14,low)+.91*cleaning,-1.19+.59*low,s*3.61)):
        hip.clone().add(V(0,0,s*3.62))
      top.lerp(base[0],1-w)
      const paw=front?V(13.05+low*(5.54+.29*s*side),1.5,s*(3.05+.41*low)):
        V(mix(-2.31,-7.17,low),1.5,s*4.48-.84*low*side)
      // Se as mãos estiverem no solo, o deslocamento do quadril fica na coluna.
      let pawPitch=0,angle=front?mix(-1.278,-.162,low):mix(-.085,-.099,low)
      if(cleaning){
        const centre=wipe.getPoint(stroke)
        centre.z*=side
        centre.y+=.43*lick
        centre.add(H).applyMatrix4(m[5])
        const raised=1.07+1.07*rub+.18*wave
        const pad=V(1.48,-.44,0).applyAxisAngle(Z,raised)
        paw.lerp(centre.sub(pad),cleaning)
        paw.x+=2.78*sin(PI*cleaning)
        paw.z+=1.8*s*sin(PI*cleaning)
        pawPitch=raised*cleaning
        angle=mix(angle,.87+.82*rub+.23*wave,cleaning)
      }
      paw.lerp(base[3],1-w)
      if(!front&&canRest&&this.amount<1){
        const toeTime=ramp(this.amount,s>0?.015:.16,s>0?.68:.89)
        paw.x=mix(base[3].x,mix(-2.31,-7.17,low),toeTime)
        paw.y+=1.39*sin(PI*toeTime)**2
      }
      const idleVector=base[3].clone().sub(base[2])
      const lastAngle=mix(atan2(idleVector.y,idleVector.x),angle,w)
      const dz=mix(idleVector.z,(front?-.17:-.31)*s,w)
      const len=sqrt(max(.001,L[2]*L[2]-dz*dz))
      const ankle=paw.clone().sub(V(len*cos(lastAngle),len*sin(lastAngle),dz))
      const hingePt=hinge(top,ankle,L[0],L[1],front?-1:1,s*((front?.137:.152)+.23*cleaning))
      if(front){
        const blade=V(10.9,24.1,3.54*s)
        const upper=blade.clone().applyMatrix4(m[3]).sub(top).setLength(blade.distanceTo(rest[0])).add(top)
        align(m[j-1],blade,rest[0],upper,top)
      }
      const pts=[top,hingePt,ankle,paw]
      for(let k=0;k<3;k++)align(m[j+k],rest[k],rest[k+1],pts[k],pts[k+1])
      const q=new Quaternion().setFromRotationMatrix(m[j+3]).slerp(rot(-.16*cleaning*s,-.068*s*low,pawPitch),w)
      place(m[j+3],rest[3],paw,q)
      rig.joints[i]=pts
      rig.feet[i]={x:paw.x,y:paw.y-1.5,z:paw.z,phase:0,contact:paw.y<=1.513}
    }
    // A cauda desce pela base, dobra à volta dos jarretes e termina numa ponta móvel.
    let p=V(-18.1,23.45,0).applyMatrix4(m[1])
    rig.tail=[p]
    for(let i=0;i<16;i++){
      const u=i/15
      const target=side*(.17+mix(3.15,1.84,low)*ramp(u,-.08,.69)+u*u*(.235*sin(t*1.34-3*u)+.094*sin(t*3.1-.71)))
      const tilt=-max(-.51,min(.17,(3.46+.28*sin(t*1.82-4*u)-p.y)*.142))
      // Preserva a direção de enrolar mesmo quando a curvatura passa de meia volta.
      const original=new Euler().setFromRotationMatrix(m[26+i],'YXZ')
      const q=rot(0,mix(original.y,target,w),mix(original.z,tilt,w))
      place(m[26+i],V(-18.1-2.1*i,23.45),p,q)
      p=p.clone().add(V(-2.1).applyQuaternion(q))
      rig.tail.push(p)
    }
  }
}
