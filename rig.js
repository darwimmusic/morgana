import {Vector3,Quaternion,Euler,Matrix4,Bone} from 'three'
const {sin,cos,atan2,sqrt,acos,min,max,PI}=Math
export const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const Q=(x=0,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x,y,z,'YXZ'))
export const sat=x=>min(1,max(0,x)),mix=(a,b,t)=>a+(b-a)*t,S=t=>sat(t)**2*(3-2*sat(t))
const tau=2*PI, modulo=x=>x-Math.floor(x)
const H=V(20.6,27.15,0)
const P=V(-13.25,21.9,0), C=V(11,21,0)
const restFore=[[13,20.15,3.55],[9.70,12.65,3.82],[12.225,4.24,3.24],[13.05,1.5,3.05]]
const restHind=[[-13.25,21.9,3.62],[-9.35,13.95,4.24],[-16.1,7.55,3.83],[-13.88,1.5,3.25]]
export const stride=35.4,cycle=.8
// Porcentagem do ciclo em apoio e atraso da anterior do mesmo lado.
export const legs=[true,false].flatMap(front=>[1,-1].map(s=>{
 let first=front?(s===1?9:14):(s===1?18:22)
 let rest=(front?restFore:restHind).map(([x,y,z])=>V(x,y,z*s))
 return {front,s,first,rest,side:s===1?'R':'L',lag:(s===1?0:.5)+(front?.206:0),stance:front?.64:.60,
  L:rest.slice(1).map((p,i)=>p.distanceTo(rest[i]))}
}))
function ik(a,c,l0,l1,sign){
 let v=c.clone().sub(a),dist=v.length(),l=min(dist,l0+l1-.016)
 let axis=v.normalize(),along=(l0*l0-l1*l1+l*l)/(2*l),out=sqrt(max(.0001,l0*l0-along*along))
 const pole=V(-axis.y,axis.x,0).normalize()
 return a.clone().addScaledVector(axis,along*dist/l).addScaledVector(pole,out*sign)
}
function transform(a,b,rot,scale){
 return new Matrix4().compose(b,rot,scale||V(1,1,1)).multiply(new Matrix4().makeTranslation(-a.x,-a.y,-a.z))
}
function segment(a,b,c,d){
 let u=b.clone().sub(a),v=d.clone().sub(c)
 let k=v.length()/u.length(),rot=new Quaternion().setFromUnitVectors(u.normalize(),v.normalize())
 const m=transform(a,c,rot)
 if(Math.abs(k-1)>.00001){
  let r=new Quaternion().setFromUnitVectors(V(1,0,0),u),ax=new Matrix4().makeRotationFromQuaternion(r)
  let st=ax.clone().multiply(new Matrix4().makeScale(k,1,1)).multiply(ax.transpose())
  m.makeRotationFromQuaternion(rot).multiply(st).setPosition(c).multiply(new Matrix4().makeTranslation(-a.x,-a.y,-a.z))
 }
 return m
}
export class Rig{
 constructor(){
  this.m=Array.from({length:42},()=>new Matrix4())
  this.bones=[];this.bind=[];this.feet=[];this.joints=[]
  const bone=(i,n,parent,pos)=>{let b=new Bone();b.name=n;b.matrixAutoUpdate=false
    if(parent!==null)this.bones[parent].add(b)
    this.bones[i]=b;this.bind[i]=new Matrix4().makeTranslation(...pos.toArray())}
  bone(0,'Root',null,V());bone(1,'Pelvis',0,P);bone(2,'Spine',1,V(0,21,0));bone(3,'Thorax',2,C)
  bone(4,'Neck',3,V(14.6,23.25,0));bone(5,'Head',4,H)
  for(let i=0;i<2;i++) bone(6+i,'Ear'+(i?'L':'R'),5,H.clone().add(V(.3,2.3,i?-3.1:3.1)))
  for(let {first:j,front,s,side,rest} of legs){
   if(front)bone(j-1,'Scapula'+side,3,V(10.9,24.1,3.54*s))
   const names=front?['Humerus','Radius','Carpus','ForePaw']:['Femur','Tibia','Hock','HindPaw']
   names.forEach((name,k)=>bone(j+k,name+side,k?j+k-1:front?j-1:1,rest[k]))
  }
  for(let i=0;i<16;i++)bone(26+i,'Tail'+(i+1),i?25+i:1,V(-18.1-i*2.1,23.45,0))
 }
 pose(t,phase,move,look,steer,anchors=null,run=0,act=null){
  let k=move, a=tau*phase, f=a-tau*.206, m=this.m
  let breath=sin(t*tau/3.6-.38)+.16*sin(2*t*tau/3.6+.21)
  const b=S(run),active=act?.active||0
  const arc=sin(a-.53),push=cos(a-.78)
  const hy=(act?.hipY||0)+b*(-1.93-1.51*push+.49*arc)
  const cy=(act?.chestY||0)+b*(-1.67+1.42*push+.62*arc)
  const dy=(act?.headY||0)+b*(-3.81+.82*push+.61*arc)
  const bend=Math.atan2(cy-hy,24.25)
  const arch=(act?.arch||0)+b*(1.35-1.8*arc)
  const close=12*(1-cos(bend))+b*(1.34-1.66*arc)-(act?.extension||0)
  const sway=.33*sin(t*.87)*(1-k)
  let hipBob=-cos(2*a-.58)*.41*k, chestBob=-cos(2*f-.79)*.385*k
  let hip=P.clone().add(V(.32*k*sin(2*a),hipBob-.37*k,.86*k*sin(a+.2)-sway*.26))
  let chest=C.clone().add(V(.12*breath,chestBob-.76*k+.115*breath,.67*k*sin(f+.21)+sway))
  hip.y+=hy;chest.y+=cy
  hip.x+=close;chest.x-=close
  m[1]=transform(P,hip,Q(.075*cos(a)*k,-.095*cos(a-1.25)*k-.10*steer,.026*k*sin(2*a)+bend+.089*arch))
  m[2]=transform(V(0,21,0),V(0,21+(chestBob+hipBob)*.35-.5*k+.5*(hy+cy)+arch,.21*k*sin(a)-steer*.91),Q(0,-.032*k*sin(a),.018*k*sin(a)+bend),V(1,1+.009*breath,1+.007*breath))
  m[3]=transform(C,chest,Q(.047*k*cos(f)+sway*.03,.092*k*sin(f)+.09*steer,-.018*k*sin(f*2)+bend-.09*arch),V(1,1+.007*breath,1+.017*breath))
  // A cabeça acompanha o olhar, com a oscilação vertical defasada em relação ao tórax.
  let attention=.045*sin(t*.91)+.09*sin(t*.51)*cos(t*.39)
  let yaw=look*(1-.94*k)*(1-active)+attention*(1-.65*k)*(1-active)+.037*k*sin(f)+.26*steer
  let pitch=(-.055+.046*sin(t*.89)+.027*cos(t*1.61))*(1-k)+k*(-.195+.034*sin(2*f-.3))+(act?.headPitch||0)-.017*b
  let head=H.clone().add(V(1.4*k+.14*sin(2*f)*k-1.18*yaw*yaw,.16*breath+.21*sin(.8*t)-2.4*k-.295*k*cos(2*f-1.44),.62*k*sin(f-.26)-2.42*yaw+sway))
  head.y+=dy;head.x+=b*1.63+active*.86-close
  let neck=V(14.6,23.25,0)
  m[4]=transform(neck,neck.clone().add(V(.52*k+.63*b+.39*active-close,-1.36*k+.15*breath+chestBob*.54+cy*.61+dy*.39,head.z*.58)),Q(0,yaw*.42,pitch*.56+bend*.45))
  m[5]=transform(H,head,Q(.04*sin(.88*t)+.031*k*sin(f),yaw,pitch))
  for(let i=0;i<2;i++){
   let s=i?-1:1, ear=H.clone().add(V(.3,2.3,s*3.1))
   let u=modulo((t+2.62*i+2.87)/(i?7.6:5.24))
   let flick=Math.exp(-((u-.39)**2)*470)*cos(61*(u-.39))
   m[6+i]=m[5].clone().multiply(transform(ear,ear,Q(s*(.026-.15*flick),s*(.05*sin(1.4*t+i)+.49*flick),.24*flick+.055*k)))
  }
  // A velocidade local da pata cancela a translação durante o apoio em linha reta.
  this.feet=[];this.joints=[]
  for(let {rest:r,first:j,s,front,L,lag,stance} of legs){
   let p=modulo(phase-lag), sw=sat((p-stance)/(1-stance))
   let lift=sin(PI*sw)**1.45, offset=(.5*stance-p+S(sw))*stride*k
   let paw=r[3].clone()
   paw.x+=offset
   let flex=k*lift*(-.74*cos(PI*sw-.47)-.19)*(front?1:.67)
   paw.y+=k*lift*((front?3.12:2.76)+.61*cos(PI*sw))
   paw.z+=s*(k*lift*(front?.59:1.03)-k*.32)
   let anchor=anchors?.[this.feet.length]
   if(anchor){paw.copy(anchor.paw);flex=anchor.flex;lift=anchor.lift;offset=paw.x-r[3].x}
   let ankleAngle=(front?.043:.034)*offset+(front?-.42:.19)*lift
   if(act||b>0){
     // A base da mão alinha-se com o antebraço na extensão. O jarrete dobra durante a impulsão.
     const height=(front?cy:hy)-(paw.y-1.5)
     ankleAngle+=front?.018*height:-.037*height
     ankleAngle=min(1.17,max(-1.34,ankleAngle))
   }
   let ankle=r[2].clone().sub(r[3]).applyAxisAngle(V(0,0,1),ankleAngle).add(paw)
   let top=r[0].clone().applyMatrix4(m[front?3:1])
   if(front){
    top.x+=offset*(.274+.058*(b+active))
    top.y+=k*(.43*sin(p*tau+.27)-.45*lift)-.005*offset*offset
    top.z+=s*.18*lift
    const excess=max(0,top.distanceTo(ankle)-L[0]-L[1]+.16)
    if(excess>0&&(act||b>0||Math.abs(offset)>13))top.lerp(ankle,min(.19,excess/top.distanceTo(ankle)))
    let shoulder=V(10.9,24.1,s*3.54)
    let blade=shoulder.clone().applyMatrix4(m[3]).add(V(offset*.175,.98*k*sin(p*tau-.55),0))
    // Deixar a escápula deslizar, limitando a variação do seu comprimento.
    const base=shoulder.distanceTo(r[0]),len=blade.distanceTo(top)
    blade.sub(top).setLength(max(.92*base,min(1.13*base,len))).add(top)
    m[j-1]=segment(shoulder,r[0],blade,top)
   }else{
    top.x+=offset*.096
    top.y-=.0036*offset*offset
    if(act||b>0||Math.abs(offset)>13){
     let excess=max(0,top.distanceTo(ankle)-L[0]-L[1]+.12)
     if(excess>0)top.lerp(ankle,min(.145,excess/top.distanceTo(ankle)))
    }
   }
   let hinge=ik(top,ankle,L[0],L[1],front?-1:1)
   hinge.z+=s*(front?.42:.64)+s*k*lift*.34
   let joints=[top,hinge,ankle,paw]
   for(let i=0;i<3;i++)m[j+i]=segment(r[i],r[i+1],joints[i],joints[i+1])
   m[j+3]=transform(r[3],paw,Q(0,.018*s*lift,flex))
   this.feet.push({x:paw.x,y:paw.y-1.5,z:paw.z,contact:anchor?anchor.contact:k===0||p<stance,phase:p})
   this.joints.push(joints)
  }
  let tailPoint=V(-18.1,23.45,0).applyMatrix4(m[1])
  this.tail=[tailPoint]
  for(let i=0;i<16;i++){
   const u=(i+.5)/16
   let wave=sin(1.85*t-u*4.4), curl=.35*sin(1.15*t-.69)+.25*sin(2.3*t+u)
   const rise=mix(-.22+2.01*S((u-.13)/.92)+curl*u*u,-.46+.78*S(u)+.18*sin(2.36*t-4*u),k)+.073*wave+(act?.tail||0)-.73*active*(1-u*.51)+b*(.12+.11*sin(a-3*u))
   const turn=.21*wave+.19*sin(.81*t-3.8*u)+.34*u*sin(1.58*t-u*4)+.39*steer*u+.08*k*sin(a-5*u)
   const q=Q(0,turn,-max(rise,tailPoint.y<6?.13:-1.5))
   m[26+i]=transform(V(-18.1-i*2.1,23.45,0),tailPoint,q)
   tailPoint=tailPoint.clone().add(V(-2.1,0,0).applyQuaternion(q))
   this.tail.push(tailPoint)
  }
  for(let i=0;i<42;i++){
   const b=this.bones[i]
   b.matrixWorld.multiplyMatrices(m[i],this.bind[i])
   if(b.parent)b.matrix.copy(b.parent.matrixWorld).invert().multiply(b.matrixWorld)
   else b.matrix.copy(b.matrixWorld)
  }
  this.head=head
  this.blink=Math.max(...[5.8,9.2].map((period,i)=>Math.exp(-(((modulo((t+1.78*i)/period)-.56)*period/.095)**2))))
  this.breath=breath
 }
}
