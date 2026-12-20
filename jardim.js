import * as T from 'three'
import {arvores} from './planta.js'
const {sin,cos,PI}=Math
// Folhas dobradas na nervura. Um único lote por estrato para o recorte da câmera.
export function plantar(scene){
 let s=131,status=[]
 const rand=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
 const p=[],col=[],faces=[],weight=[]
 const tint=new T.Color()
 function v(x,y,z,t,w){
  p.push(x,y,z);col.push(tint.r*t,tint.g*t,tint.b*t);weight.push(w)
 }
 function leaf(x,y,z,a,h,d,w,c,light=1,flex=1){
  const n=p.length/3,u=cos(a),t=sin(a),a0=w*(rand()-.5)*1.1
  tint.setHex(c)
  const fx=x+u*d*.49,fz=z+t*d*.49,fy=y+h*.56+w*.25
  v(x,y,z,light*.48,0)
  v(fx-t*w,fy+a0,fz+u*w,light*.78,flex*.53)
  v(fx,fy+w*.38,fz,light*.92,flex*.57)
  v(fx+t*w,fy-a0,fz-u*w,light*.64,flex*.53)
  v(x+u*d,y+h,z+t*d,light*1.33,flex)
  faces.push(n,n+1,n+2,n,n+2,n+3,n+1,n+4,n+2,n+2,n+4,n+3)
 }
 const time={value:0}
 const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms:{time},
  vertexShader:`attribute float flex;varying vec3 dye;varying vec3 world;uniform float time;
  void main(){
   vec3 q=position;
   q.x+=flex*(1.32*sin(time*1.65+q.z*.042+q.x*.015)+.52*sin(q.y*.32+time*2.6));
   q.y+=flex*.49*cos(time*1.86+q.x*.13);
   world=q;dye=color;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
  }`,
  fragmentShader:`varying vec3 dye;varying vec3 world;
  void main(){
    vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
    vec3 V=normalize(cameraPosition-world),S=normalize(vec3(.76,.41,-.51));
    float f=abs(dot(S,normal)),rim=pow(max(0.,dot(-V,S)),4.);
    vec3 c=dye*(vec3(.36,.44,.52)+vec3(1.19,.91,.53)*f*f+vec3(.85,.64,.18)*rim);
    float fog=smoothstep(440.,1380.,distance(cameraPosition,world));
    c=mix(c/(1.+c*.53),vec3(.41,.52,.56),fog*.65);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`})
 function finish(name){
  const g=new T.BufferGeometry()
  for(let [key,values,k] of [['position',p,3],['color',col,3],['flex',weight,1]])g.setAttribute(key,new T.Float32BufferAttribute(values,k))
  g.setIndex(faces.slice())
  const m=new T.Mesh(g,mat);m.name=name;scene.add(m);status.push(m)
  if(name!=='longe')m.layers.enable(3)
  p.length=col.length=faces.length=weight.length=0
 }
 const greens=[0x376038,0x627e37,0x96a835,0x235c40,0x92ab55,0x445c29]
 function foliage(x,y,z,r,count,swatch=greens){
  for(let j=0;j<count;j++){
   let a=rand()*6.283,rx=r*rand()**.42,dy=(rand()-.47)*r
   const size=7+rand()*6
   leaf(x+rx*cos(a),y+dy,z+rx*sin(a),a+rand()*2-1,(rand()-.44)*size,size,2.46+rand()*1.65,swatch[j%swatch.length],.64+dy/r*.54+rand()*.61,1.28)
  }
 }
 for(let [i,[x,z]] of arvores.entries()){
  for(let j=0;j<24;j++){
   let a=j*2.4,d=27+48*rand(),h=184+rand()*61
   foliage(x+cos(a)*d,h,z+sin(a)*d,28+22*rand(),175)
   if(j%2===0)foliage(x+cos(a)*d,h-18,z+sin(a)*d,8,19,[0xf5c23b,0xeb8621,0xffe57e])
  }
  finish('arvore'+i)
 }
 const blooms=[0xe18823,0xe66e47,0x9d76d0,0xfaddb0,0xdb4971]
 function garden(x,z,h,j){
  for(let k=0;k<14;k++){
   const a=k*2.4,size=h*(.36+rand()*.54)
   leaf(x,0,z,a,size,rand()*h*.66,1.1+rand()*2.7,greens[k%6],.83,.54)
  }
  for(let k=0;k<3;k++){
   const a=rand()*6.28,H=h*(.7+.43*rand()),X=x+9*cos(a),Z=z+9*sin(a)
   leaf(x,0,z,a,H,9,.27,0x55762f,.6,.39)
   for(let r=0;r<6;r++)leaf(X,H,Z,r*PI/3,1.4+rand()*1.4,3.54,1.39,blooms[j%5],1.34,.4)
   leaf(X,H+.39,Z,0,1.29,1.8,1.1,0xffbe48,1.44,.4)
  }
 }
 for(let i=0;i<130;i++){
  const x=486+rand()*554,z=i%2?-97+rand()*27:277+rand()*20
  garden(x,z,14+rand()*44,Math.floor(x/70))
 }
 for(let j=0;j<56;j++){
  let x=614+rand()*65-32,z=19+rand()*43-22
  if((x-614)**2+(z-19)**2>570)garden(x,z,15+rand()*17,j%2)
 }
 for(let j=0;j<12800;j++){
  let x=535+rand()*501,z=-104+rand()*402
  if(x>842&&z<227&&z> -72)continue
  if(Math.abs(z-192+30*((x-561)/264)**2)<52&&x<848)continue
  let h=2+rand()*4.6
  leaf(x,-.52,z,rand()*6.28,h,rand()*3,.25+rand()*.5,greens[j%6],.76+rand()*.51,.29)
 }
 finish('canteiro')
 for(let j=0;j<48;j++){
  let z=-47+j*5
  foliage(1036,166+22*sin(j*.44),z,20,68)
  foliage(885,226+rand()*13,z,14,40)
  if(j%2===0){
   let h=23+rand()*44
   for(let l=0;l<h;l+=2.1){
    let c=l<h*.29?greens[(l|0)%6]:l%7>4?0xc39ae3:0xb470ca
    leaf(881+3*sin(l*.25+j),229-l,z,rand()*6.28,-6,7,2.8,c||0x619356,1,1)
   }
  }
 }
 for(let j=0;j<40;j++)foliage(911+rand()*94,244,-42+rand()*245,26,51)
 finish('trepadeira')
 for(let i=0;i<70;i++){
  const x=i%3===0?1085+rand()*126:456+rand()*787
  const z=i%3===0?-197+rand()*601:(i%3===1?-190:380)+rand()*42
  foliage(x,154+rand()*118,z,68,110,[0x416347,0x445d32,0x80a04e,0x54794e])
 }
 finish('longe')
 return {shadow:status.slice(0,4).map(o=>o.geometry),update(camera,game,wide,t){
  time.value=t
  for(const m of status){
   m.visible=!wide&&game.p.z> -444
   if(m.name==='arvore0'||m.name==='arvore1'){
    const [x,z]=arvores[+m.name.at(-1)]
    if(camera.position.y>153&&Math.hypot(camera.position.x-x,camera.position.z-z)<145)m.visible=false
   }
   if(m.name==='longe'&&(camera.position.x>1000||camera.position.z>278||camera.position.z< -114))m.visible=false
   if(m.name==='trepadeira'&&camera.position.x>954)m.visible=false
  }
 }}
}
