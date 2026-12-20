import * as T from 'three'
import {V,mix,sat} from './rig.js'
const H=V(20.6,27.15,0)
const {cos,sin,sqrt,abs,PI,max,min,pow}=Math
const eyeV=`
uniform float blink;
attribute vec3 closed;
attribute float lr;
varying vec2 loc,iris;
varying vec3 dirV;
void main(){
 vec3 pt=mix(position,closed,blink);
 loc=uv;
 iris=vec2((pt.z-1.96*lr)*lr,pt.y-.025);
 vec3 toEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-pt;
 dirV=normalize(vec3(lr*toEye.z,toEye.y,toEye.x));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
}`
const eyeF=`
varying vec2 loc,iris;
varying vec3 dirV;
uniform float sideV,blink,gaze;
float hash(float v){return fract(sin(v*136.31+4.81)*21381.219);}
float noise(float v){float x=floor(v),f=fract(v);return mix(hash(x),hash(x+1.),f*f*(3.-2.*f));}
void main(){
 vec2 c=iris+vec2(.027+sideV*gaze,.014)+.054*(dirV.xy-vec2(.19,.0));
 float r=length(c),a=atan(c.y,c.x);
 float ridges=noise(106.*a+.57*sin(27.*r+6.*a))*.35+noise(46.*a+1.3*r)*.43+.22*noise(a*213.+r*10.);
 float crypts=noise(24.*a+sin(7.*r))-.51;
 float h=clamp(.61-.62*c.y+.25*crypts,0.,1.);
 vec3 irisCol=mix(vec3(.405,.382,.255),vec3(.825,.837,.666),h);
 irisCol+=vec3(.18,.21,.125)*(ridges-.52)+vec3(.069,.03,.013)*sin(7.*r+.62);
 irisCol*=.69+.31*smoothstep(.08,.46,r);
 irisCol*=1.-.57*smoothstep(.65,.97,r);
 float pup=length(vec2(c.x/.184,c.y/.591));
 irisCol=mix(vec3(.027,.024,.021),irisCol,smoothstep(.9,1.02,pup));
 float inner=1.-smoothstep(.832,.937,abs(loc.y));
 float rim=inner*(1.-smoothstep(.893,.995,abs(loc.x)))*(1.-smoothstep(.35,.96,blink));
 float shade=1.-.56*smoothstep(.07,1.,loc.y+.08*loc.x);
 vec2 g=iris-vec2(-.175*sideV,.208)-vec2(dirV.x-.2,dirV.y)*.345;
 vec3 refl=vec3(.62,.73,.84)*(.19*exp(-3.8*dot(g,g))+.075*smoothstep(.23,.28,iris.y-.13*g.x));
 vec2 w=abs(vec2(g.x+g.y*.185,g.y));
 float pane=(1.-smoothstep(.062,.104,w.x))*(1.-smoothstep(.047,.095,w.y));
 pane*=.74+.26*smoothstep(.0,.033,abs(g.x+.02));
 refl+=vec3(.95,.986,1.)*(pane*.66+.49*exp(-510.*dot(g+vec2(-.196,.016),g+vec2(-.196,.016))));
 vec3 lid=vec3(.042,.033,.039)+.13*exp(-pow(abs(loc.y+.934)*41.,2.))*vec3(.61,.55,.49);
 lid+=vec3(.095,.066,.066)*smoothstep(.68,.98,-loc.x)*(.75+.25*loc.y);
 vec3 color=mix(lid,irisCol*shade+refl*shade,rim);
 gl_FragColor=vec4(color,1.);
}`
function surfaceGrid(cols,rows,fn,mat,par){
 let pos=[],uv=[],closed=[],lr=[],tri=[],colors=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const u=2*i/cols-1,v=2*j/rows-1,pt=fn(u,v)
  pos.push(...pt.xyz);uv.push(u,v)
  if(pt.closed){closed.push(...pt.closed);lr.push(pt.side)}
  if(pt.c)colors.push(...pt.c)
  if(i<cols&&j<rows){
    let k=j*(cols+1)+i
    tri.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)
  }
 }
 let g=new T.BufferGeometry()
 for(let [n,b,s] of [['position',pos,3],['uv',uv,2],['lr',lr,1],['closed',closed,3],['color',colors,3]])if(b.length)g.setAttribute(n,new T.Float32BufferAttribute(b,s))
 g.setIndex(tri);g.computeVertexNormals()
 let m=new T.Mesh(g,mat);par.add(m);return m
}
const vertex=`attribute vec3 color; varying vec3 rgb;void main(){rgb=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const fragment=`varying vec3 rgb;void main(){gl_FragColor=vec4(rgb,1.);}`
function direct(){return new T.ShaderMaterial({side:T.DoubleSide,vertexShader:vertex,fragmentShader:fragment})}
function filamentBatch(parent){
 const pos=[],idx=[],colors=[]
 function stroke(points,r,c,n=12,sides=4,end=.035){
  const path=new T.CatmullRomCurve3(points),fr=path.computeFrenetFrames(n,false)
  for(let i=0;i<=n;i++){
   let t=i/n,p=path.getPointAt(t),rad=r*(1-(1-end)*t**1.66)
   for(let j=0;j<sides;j++){
    let a=j*PI*2/sides
    let q=p.clone().addScaledVector(fr.normals[i],rad*cos(a)).addScaledVector(fr.binormals[i],rad*sin(a))
    let k=pos.length/3,l=j===sides-1?k-j:k+1
    pos.push(...q.toArray())
    let f=(.84+.16*sin(a))*(.7+.3*Math.sin(t*2.5))
    colors.push(...c.map(v=>f*v))
    if(i<n)idx.push(k,l,k+sides,l,l+sides,k+sides)
   }
  }
 }
 function done(){
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx)
  parent.add(new T.Mesh(g,direct()))
 }
 return {stroke,done}
}
export function face(actor,rig,src,rnd){
 let head=new T.Group(),ears=[]
 const front=src.surface,blink={value:0},gaze={value:0}
 head.name='Focinho, olhos e vibrissas';actor.add(head);head.matrixAutoUpdate=false
 let fil=filamentBatch(head)
 for(let side of [1,-1]){
  const mat=new T.ShaderMaterial({vertexShader:eyeV,fragmentShader:eyeF,side:T.DoubleSide,uniforms:{blink,gaze,sideV:{value:side}}})
  // Par de arcos cúbicos independentes, do lacrimal ao canto externo.
  // O contorno da IMG_1424 tem a maior curvatura em extremos opostos nas duas pálpebras.
  const bez=(a,b,c,d,t)=>a*(1-t)**3+3*b*(1-t)**2*t+3*c*t*t*(1-t)+d*t*t*t
  function lid(t,top){
    let lo=0,hi=1
    for(let k=0;k<15;k++){
      let u=(hi+lo)*.5
      if(bez(0,top?.176:.34,top?.685:.907,1,u)<t)lo=u
      else hi=u
    }
    return bez(-.333,top?.355:-.666,top?.624:-.556,.481,(hi+lo)*.5)
  }
  surfaceGrid(76,34,(u,v)=>{
   let z=side*(1.96+.862*u)
   let t=(u+1)*.5,top=lid(t,true),bottom=lid(t,false)
   let margin=(1-u*u)**.44
   let seam=mix(bottom,top,.29)
   let y=mix((top+bottom)*.5,v>=0?top+.065*margin:bottom-.068*margin,abs(v))
   let w=pow(1-u*u,.58)*(1-v*v)
   let dome=(Y)=>4.285-.221*u-.342*u*u-.367*(Y-.18*u)**2
   let x=max(front(y,z)+.035,dome(y))+.059*w
   let xc=max(front(seam,z)+.033,dome(seam)+.026)
   return {xyz:[x,y,z],closed:[xc,seam+.014*v,z],side}
  },mat,head)
  let ear=new T.Group();ear.matrixAutoUpdate=false;ear.name='Pelos da orelha';actor.add(ear);ears.push(ear)
  let tufts=filamentBatch(ear)
  for(let i=0;i<305;i++){
    let t=.14+.69*rnd(),u=-.83+rnd()*.42
    let w=(1.96-.35*t)*pow(1-t**1.85,.79)+.044
    let z=3.1+2.22*t+.14*sin(PI*t)+u*w
    let y=2.24+5.09*t-.53*u*(1-t)
    let x=.65-.28*t-.72*t*t-.86*u*(1-t)+sqrt(1-u*u)*(.95-.9*t)
    let l=w*(.28+1.47*rnd()),v=(rnd()-.38)*.72, bright=rnd()>.32?.48+.51*rnd():.18
    tufts.stroke([V(x-.42,y,side*z),V(x+.17,y+.24+v*.51,side*(z+.26*l)),V(x-.28,y+.28+v,side*(z+.77*l)),V(x-.58,y+.29+v-.48*rnd(),side*(z+l))],.009+.008*rnd(),[bright,bright*.986,bright*.96],6,3)
  }
  for(let i=0;i<52;i++){
   let t=rnd(),p=V(-.55+.38*rnd(),7.02-.42*t,side*(5.22-.61*t))
   tufts.stroke([p,p.clone().add(V(-.11,.25,side*.16)),p.clone().add(V(-.56*rnd(),.42+.73*rnd(),side*(.11+.42*rnd())))],.016,[.16,.14,.15],5,3)
  }
  tufts.done()
  // Três fileiras de vibrissas com curvaturas e comprimentos independentes.
  for(let i=0;i<21;i++){
   let row=i%3,t=i/21, y=-2.86+.29*row+.18*t+.077*rnd(),z=side*(.86+.94*t+.07*rnd())
   let x=front(y,z),len=3.42+4.15*rnd()+1.35*t,dy=.61*row-1.49-.83*rnd()+2.04*t,dx=-1.25+3.42*rnd()
   let c=rnd()>.19?.78+.21*rnd():.33
   fil.stroke([V(x-.14,y,z),V(x+.39,y+.05+dy*.09,z+side*len*.19),V(x+.62+dx*.36,y+.21+dy*.46,z+side*len*.55),V(x+dx,y+dy-.55*rnd(),z+side*len)],.016+.009*rnd(),[c,c*.993,c*.96],14,4)
  }
  for(let i=0;i<8;i++){
   let z=side*(1.25+1.37*rnd()),y=1.31+.29*rnd(),x=front(y,z),l=rnd()*.84+.35
   fil.stroke([V(x-.19,y,z),V(x+.58,y+.56,z+side*.38),V(x+.45,y+1.24*l,z+side*l),V(x-.21,y+1.64*l,z+side*(.54+l*1.38))],.010,[.49,.468,.441],10)
  }
  const lip=(y,z)=>V(front(y,z*side)+.043,y,z*side)
  fil.stroke([lip(-3.27,0),lip(-3.39,.37),lip(-3.42,.8),lip(-3.39,1.17),lip(-3.22,1.55),lip(-3.08,1.89)],.056,[.048,.03,.041],18,6,.28)
  for(let i=0;i<23;i++){
   let z=(.92+1.12*rnd())*side,y=-2.21-.71*rnd()
   let p=V(front(y,z),y,z)
   fil.stroke([p,p.clone().add(V(.043,.016,.045*side)),p.clone().add(V(.022,.021,.091*side))],.037,[.024,.019,.022],4)
  }
 }
 surfaceGrid(52,36,(u,v)=>{
  let y=-2.235+v*.45+.126*u*u+.105*pow(abs(u),4)
  let z=.758*u*(.71+.29*v)*pow(max(.00001,1-v**4),.28)
  const holes=pow((abs(z)-.411)/.202,2)+pow((y+2.156-.23*abs(z))/.103,2)
  let knob=pow(max(0,(1-u*u)*(1-v*v)),.51)
  let x=front(y,z)+.065+.35*knob-.112*Math.exp(-holes*1.31)
  let l=(.081+.139*sat(v+.29)+.025*rnd()-.05*abs(u))*(1-.88*Math.exp(-holes*.83))*(1-.27*Math.exp(-z*z*360))
  return {xyz:[x,y,z],c:[l*.935,l*.923,l*1.007]}
 },direct(),head)
 fil.stroke([V(5.78,-2.52,0),V(5.712,-2.82,0),V(5.57,-3.05,0),V(5.506,-3.29,0)],.042,[.024,.018,.029],9,5,.84)
 fil.done()
 const local=new T.Matrix4().makeTranslation(...H.toArray())
 return (t)=>{
   head.matrix.multiplyMatrices(rig.m[5],local)
   head.matrixWorldNeedsUpdate=true
   ears.forEach((e,i)=>{e.matrix.multiplyMatrices(rig.m[6+i],local);e.matrixWorldNeedsUpdate=true})
   blink.value=rig.blink
   gaze.value=.046*sin(t*1.43)+.027*sin(t*2.18)
 }
}
