import * as T from 'three'
import {V,mix,sat} from './rig.js'
const common=`
uniform mat4 joint[42];
uniform float elapsed,pace,accel,turn,alertHair;
attribute vec4 ids,weights;
attribute vec3 tint;
varying vec3 rgb;
mat4 skin(){
 ivec4 ix=ivec4(ids);
 return joint[ix.x]*weights.x+joint[ix.y]*weights.y+joint[ix.z]*weights.z+joint[ix.w]*weights.w;
}
float satur(float x){return clamp(x,0.,1.);}
vec3 coatLight(vec3 col,vec3 P,vec3 N,vec3 dir,float h,float var){
 vec3 V=normalize(cameraPosition-P);
 vec3 L=normalize(vec3(.72,.91,.38));
 vec3 R=normalize(vec3(-.49,.48,-.83));
 vec3 F=normalize(vec3(-.57,.34,.78));
 float diff=satur(.26+.74*dot(N,L)), fill=satur(dot(N,F));
 float back=satur(dot(N,R));
 float edge=pow(1.-abs(clamp(dot(N,V),-1.,1.)),3.);
 float side=satur(P.y*.095);
 float ao=.69+.31*side;
 float dark=1.-smoothstep(.15,.63,col.r);
 vec3 sun=vec3(1.,.948,.87),sky=vec3(.76,.845,1.);
 vec3 illum=vec3(.54,.536,.53)+sky*(.109*N.y+.14*fill)+sun*(.39*diff+.29*back);
 float T=dot(dir,normalize(L+V));
 float spec=pow(max(0.,1.-T*T),14.);
 float T2=dot(dir,normalize(R+V));
 float specB=pow(max(0.,1.-T2*T2),9.);
 float variation=.48+.82*var;
 vec3 sheen=(sky*(.019+.084*spec)*diff+sun*(.08+.23*specB)*back+sky*.048*fill)*variation;
 vec3 rim=(vec3(1.,.86,.7)*(.041+.38*back)+.042*sky*fill)*edge;
 vec3 base=col*(.90+.21*var)*illum;
 vec3 result=base*(.78+.32*h)+(sheen*(.26+.74*dark)+rim)*(.17+.83*h);
 return min(vec3(1.),result*ao);
}
`
const frag=`varying vec3 rgb;
void main(){gl_FragColor=vec4(rgb,1.0);}`
const skinVertex=common+`
void main(){
 mat4 m=modelMatrix*skin();
 vec3 p=(m*vec4(position,1.)).xyz;
 vec3 n=normalize(mat3(m)*normal);
 rgb=coatLight(tint,p,n,vec3(0.,1.,0.),.04,.4);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const hairVertex=common+`
attribute vec3 origin,axis,comb,bow;
attribute vec2 fiber;
void main(){
 mat4 m=skin();
 float u=position.x, r=fiber.y;
 vec3 N=normalize(mat3(m)*axis);
 vec3 root=(m*vec4(origin,1.)).xyz;
 float len=length(comb);
 float loc=origin.x*.18+origin.z*.17+origin.y*.13;
 float drift=sin(2.4*elapsed+loc)+.34*sin(3.9*elapsed+loc*2.23);
 float activity=smoothstep(.55,4.15,len);
 vec3 wind=vec3(-pace*.068-.082*accel+.013*drift,.017*drift+pace*.027*sin(elapsed*15.71+loc),.029*drift-.107*turn);
 vec3 delta=mat3(m)*comb+activity*len*wind*u;
 float raised=alertHair*smoothstep(11.,21.,origin.y)*(1.-smoothstep(12.,21.,origin.x));
 delta=mix(delta,normalize(N+vec3(-.14,.22,0.))*len*1.44,raised*.89);
 vec3 curve=mat3(m)*bow*(1.-raised*.45);
 vec3 p=root+delta*u+curve*u*(1.-u);
 p.y=max(.015,p.y);
 vec3 tangent=normalize(mat3(modelMatrix)*(delta+curve*(1.-2.*u)));
 vec3 P=(modelMatrix*vec4(p,1.)).xyz;
 vec3 E=normalize(cameraPosition-P);
 vec3 side=normalize(cross(E,tangent)+vec3(.00001));
 float width=fiber.x*(1.-u*.91);
 P+=side*width*position.y;
 vec3 normalW=normalize(mat3(modelMatrix)*N+.185*tangent);
 rgb=coatLight(tint,P,normalW,tangent,.31+.79*u,r);
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const attrib=(g,n,a,k)=>g.setAttribute(n,new T.BufferAttribute(a,k))
export async function loadModel(data){
 const bin=Uint8Array.from(atob(data),x=>x.charCodeAt(0))
 const bytes=await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const [count,nf,ny,nz]=new Uint32Array(bytes,0,4)
 const raw=new Int16Array(bytes,16,21*count)
 const indices=new Uint32Array(bytes,16+raw.byteLength,nf*3)
 const face=new Int16Array(bytes,16+raw.byteLength+indices.byteLength,ny*nz)
 function extract(col,n,scale){
  let ar=new Float32Array(count*n)
  for(let k=0;k<n;k++)for(let i=0;i<count;i++)ar[i*n+k]=raw[(col+k)*count+i]/scale
  return ar
 }
 let pos=extract(0,3,512),norm=extract(3,3,30000),groom=extract(6,3,3900),color=extract(9,3,17000)
 let freq=extract(12,1,50),ids=extract(13,4,1),weights=extract(17,4,30000)
 for(let i=0;i<count*4;i+=4){
  let sum=weights[i]+weights[i+1]+weights[i+2]+weights[i+3]
  for(let j=i;j<i+4;j++)weights[j]/=sum
 }
 const surface=(y,z)=>{
  const v=(y+5.35)/.088,w=(z+6.2)/.088
  const i=Math.floor(v),j=Math.floor(w),a=i*nz+j
  return mix(mix(face[a],face[a+1],w-j),mix(face[a+nz],face[a+nz+1],w-j),v-i)/2000
 }
 return {pos,norm,groom,color,freq,indices,ids,weights,surface,count,nf}
}
export function coat(actor,src,uniforms,rnd){
 const {pos,norm,groom,color,freq,indices,ids,weights,count,nf}=src
 const base=new T.BufferGeometry()
 attrib(base,'position',pos,3);attrib(base,'normal',norm,3);attrib(base,'tint',color,3)
 attrib(base,'ids',ids,4);attrib(base,'weights',weights,4);base.setIndex(new T.BufferAttribute(indices,1))
 let torso=new T.Mesh(base,new T.ShaderMaterial({vertexShader:skinVertex,fragmentShader:frag,uniforms,side:T.DoubleSide}))
 torso.name='Pele';torso.frustumCulled=false;actor.add(torso)
 let g=new T.InstancedBufferGeometry()
 attrib(g,'position',new Float32Array([0,-1,0,0,1,0,.33,-1,0,.33,1,0,.68,-1,0,.68,1,0,1,0,0]),3)
 g.setIndex([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6])
 let capacity=245000
 const buf={}
 for(let [name,n] of Object.entries({origin:3,axis:3,comb:3,bow:3,tint:3,ids:4,weights:4,fiber:2})){
  buf[name]=new Float32Array(capacity*n)
  g.setAttribute(name,new T.InstancedBufferAttribute(buf[name],n))
 }
 const A=V(),B=V(),D=V(),n=V(),dir=V(),q=V(),cross=V(),bend=V(),col=V()
 let fiberCount=0
 const {sin,cos,pow}=Math
 for(let f=0;f<indices.length;f+=3){
  let i=indices[f],j=indices[f+1],k=indices[f+2]
  A.fromArray(pos,3*i);B.fromArray(pos,3*j).sub(A);D.fromArray(pos,3*k).sub(A)
  let hairs=Math.floor(cross.crossVectors(B,D).length()*(freq[i]+freq[j]+freq[k])/6+rnd())
  while(hairs-->0){
   let b=rnd(),c=rnd();if(b+c>1){b=1-b;c=1-c}
   let a=1-b-c
   const interp=(arr,vec)=>vec.set(a*arr[i*3]+b*arr[j*3]+c*arr[k*3],a*arr[i*3+1]+b*arr[j*3+1]+c*arr[k*3+1],a*arr[i*3+2]+b*arr[j*3+2]+c*arr[k*3+2])
   interp(groom,dir)
   const len=dir.length();if(len<.085)continue
   const h=fiberCount++
   q.copy(A).addScaledVector(B,b).addScaledVector(D,c)
   const {x,y,z}=q
   interp(norm,n).normalize();interp(color,col)
   let m=rnd(),r=rnd(),stray=m>.965
   const lock=sin(2.25*x+1.42*y+2.56*z+.77*sin(y*2.53+x*1.36))
   const counter=sin(3.3*y-1.64*x-2.8*z+1.17*sin(z*4.1+.81*x))
   let length=len*(.67+.24*(rnd()+rnd())+.129*lock+.057*counter+(stray?.28:0))
   cross.crossVectors(n,dir).normalize()
   let spread=(rnd()-.5)*(stray?.44:.19)
   let curl=.095*lock+.064*counter
   dir.normalize().addScaledVector(cross,curl+spread).addScaledVector(n,(r-.45)*.23+.062*counter+(stray?.15:0)).normalize().multiplyScalar(length)
   bend.copy(n).multiplyScalar(.24+.31*r+.13*counter).addScaledVector(cross,.27*lock+.18*cos(y*3.1-z*3.8+x*1.5)+.31*(rnd()-.5)).multiplyScalar(length)
   q.addScaledVector(n,-.019)
   const black=col.x<.36
   let brightness=black?.65+.63*r+.102*counter+.16*lock:.9+.14*r+.033*lock
   if(black && rnd()<.012)brightness+=.79*rnd()
   col.multiplyScalar(brightness)
   q.toArray(buf.origin,3*h);n.toArray(buf.axis,3*h);dir.toArray(buf.comb,3*h);bend.toArray(buf.bow,3*h);col.toArray(buf.tint,3*h)
   const v=(a>b&&a>c?i:b>c?j:k)*4
   for(let l=0;l<4;l++){buf.ids[h*4+l]=ids[v+l];buf.weights[h*4+l]=weights[v+l]}
   buf.fiber[h*2]=(.015+.026*rnd())*(.54+.52*sat(len/2.35))*(stray?.6:1)
   buf.fiber[h*2+1]=rnd()
  }
 }
 if(fiberCount>capacity)throw Error('Limite de fios excedido')
 g.instanceCount=fiberCount
 const hair=new T.Mesh(g,new T.ShaderMaterial({vertexShader:hairVertex,fragmentShader:frag,uniforms,side:T.DoubleSide}))
 hair.name='Pelagem';hair.frustumCulled=false;actor.add(hair)
 return fiberCount
}
