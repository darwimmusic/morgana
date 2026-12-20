// Geometria compartilhada pelo navegador e pela cena Cycles. Medidas em cm.
import * as T from 'three'
import {convivio,patio} from './convivio.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {paredes,vaos,apoiosCasa} from './planta.js'
const {PI,cos,sin,max,min,abs}=Math
const V=(...v)=>new T.Vector3(...v)
export const atlasSize=3072
export const roomColors={oliva:0x426450,verde:0x779580,creme:0xf9eed6,palha:0xe2c895,caramelo:0xb87844,cedro:0x8d502d,latão:0xb68541,ferro:0x302e2d,azul:0x376575,vinho:0xa64731,cha:0xdb9462}
export function construir(){
 const {oliva,verde,creme,palha,caramelo,cedro,latão:ouro,ferro,azul,vinho,cha}=roomColors
 const clara=0xf3e4c6,porcelana=0xfff7eb,preto=0x201f1f,escuro=0x503126
 let group='piso',seed=836443
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const bins=new Map(),patches=[]
 // 0 tinta • 1 madeira • 2 linho • 3 cal • 4 azulejo • 5 tapete • 6 ladrilho
 // 7 assoalho • 8 pedra • 9 árvores • 10 luz • 11 metal • 12 vidro • 13 arte • 14 listras • 15 espelho
 function put(raw,x,y,z,col,kind,rot,sizes){
  const g=raw.index?raw.toNonIndexed():raw
  if(rot){const e=new T.Euler(...rot,'YXZ');g.applyQuaternion(new T.Quaternion().setFromEuler(e))}
  g.translate(x,y,z)
  const n=g.attributes.position.count,uv=g.attributes.uv
  const color=new T.Color(col)
  const clr=new Float32Array(n*3),st=new Float32Array(n*3),lm=new Float32Array(n*2)
  const lists=g.groups.length?g.groups:[{start:0,count:n,materialIndex:0}]
  const offset=rand()*7
  for(const face of lists){
   const f=face.materialIndex,[w,h]=sizes[f]||sizes[0]
   const repeat=[48,60,27,100,39,0,38,194,88,0,50,48,30,0,32,0,200,200,100][kind]
   const first=face.start,end=first+face.count
   const patch={w,h,first,end,lm,uv,weight:kind===9||kind===10||kind===12?.02:
    group==='piso'&&f===2?1.4:group==='forro'||group==='piso'&&f!==2?.31:1}
   patches.push(patch)
   for(let i=first;i<end;i++){
    const u=uv.getX(i),v=uv.getY(i)
    const horiz=kind===1&&w>h
    st[3*i]=!repeat?u:(horiz?v*h:u*w)/repeat+(kind===1?offset:0)
    st[3*i+1]=!repeat?v:(horiz?u*w:v*h)/repeat
    st[3*i+2]=kind
    clr[3*i]=color.r;clr[3*i+1]=color.g;clr[3*i+2]=color.b
   }
  }
  g.deleteAttribute('uv')
  g.setAttribute('tint',new T.BufferAttribute(clr,3))
  g.setAttribute('st',new T.BufferAttribute(st,3))
  g.setAttribute('uv',new T.BufferAttribute(lm,2))
  const key=kind===12?group+'~glass':kind===9?group+'~vista':kind===10?group+'~bulbo':group
  if(!bins.has(key))bins.set(key,[])
  bins.get(key).push(g)
  return g
 }
 function b(x,y,z,w,h,d,c,k=0,r=0,rot){
  const geom=r?new RoundedBoxGeometry(w,h,d,1,min(w*.49,h*.49,d*.49,r)):new T.BoxGeometry(w,h,d)
  return put(geom,x,y,z,c,k,rot,[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]])
 }
 function cylinder(x,y,z,r,h,c,k=0,base=r,rot,n=20){
  return put(new T.CylinderGeometry(r,base,h,n),x,y,z,c,k,rot,[[max(r,base)*PI*2,h],[r*2,r*2],[base*2,base*2]])
 }
 function orb(x,y,z,w,h,d,c,k=0,rot){
  return put(new T.SphereGeometry(1,14,10).scale(w,h,d),x,y,z,c,k,rot,[[max(w,d)*PI*2,h*PI]])
 }
 function pipe(x,y,z,a,t,c,k=0,rot=[PI/2,0,0]){
  return put(new T.TorusGeometry(a,t,7,24),x,y,z,c,k,rot,[[a*PI*2,t*PI*2]])
 }
 function line(a,d,r,c,k=0,r2=r){
  const from=V(...a),to=V(...d),v=to.clone().sub(from),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),v.clone().normalize()),'YXZ')
  cylinder(...from.lerp(to,.5).toArray(),r,v.length(),c,k,r2,[e.x,e.y,e.z],10)
 }
 function shape(x,y,z,profile,col,k=0){
  const pts=profile.map(p=>new T.Vector2(...p))
  put(new T.LatheGeometry(pts,24),x,y,z,col,k,null,[[max(...profile.map(p=>p[0]))*PI*2,max(...profile.map(p=>p[1]))]])
 }
 function cup(x,y,z,s,c,handle=true){
  shape(x,y,z,[[0,0],[2.9*s,0],[3.5*s,.6*s],[4.15*s,8*s],[3.55*s,8*s],[3.25*s,1.2*s],[0,1.2*s]],c)
  pipe(x,y+8*s,z,3.9*s,.32*s,c)
  if(handle)pipe(x+4*s,y+4.7*s,z,2.25*s,.67*s,c,0,[0,0,0])
 }
 function vase(x,y,z,s,col,flowers=false){
  shape(x,y,z,[[0,0],[6*s,0],[7.6*s,2*s],[8.7*s,10*s],[6*s,15*s],[3.6*s,17*s],[3.7*s,22*s],[3*s,22*s],[2.8*s,17*s]],col,0)
  pipe(x,y+22*s,z,s*3.4,s*.44,col)
  for(let i=0;i<11;i++){
   const a=i*2.4,h=(32+rand()*23)*s,d=(7+rand()*15)*s,xx=x+d*cos(a),zz=z+d*sin(a)
   line([x,y+s*19,z],[xx,y+h,zz],s*.29,oliva)
   for(let j of [.48,.74,1]){
    const u=j*4+a
    orb(x+(xx-x)*j+3*s*cos(u),y+h*j+19*s*(1-j),z+(zz-z)*j+3*s*sin(u),2.3*s,6.7*s,.65*s,i%2?0x497453:0x879e61,0,[.88,u,.31])
   }
   if(flowers&&i%2===0){
    for(let j=0;j<6;j++)orb(xx+2.1*s*cos(j*PI/3),y+h,zz+2.1*s*sin(j*PI/3),1.6*s,1.2*s,1.6*s,i%4?0xe49746:creme)
    orb(xx,y+h+1*s,zz,1.45*s,1*s,1.45*s,0x924a24)
   }
  }
 }
 function books(x,y,z,n,flat=false){
  for(let j=0;j<n;j++){
   const c=[oliva,vinho,palha,azul,creme,cha][j%6],h=16+8*rand()
   if(flat){
    b(x,y+j*3+1.6,z,25,3,19,c,2,.4,[0,j*.135,0])
    b(x,y+j*3+1.6,z+.3,24.5,2.3,19,creme,0,0,[0,j*.135,0])
   }else{
    b(x+j*4.2,y+h/2,z,4,h,16,c,2,.5)
    for(const height of [2,4,h-3])b(x+j*4.2,y+height,z+8.05,3.6,.56,.3,ouro,11)
   }
  }
 }
 function frame(x,y,z,w,h,rot=0,frame=cedro){
  const panel=(o,W,H,d,c,k)=>b(x+sin(rot)*o,y,z+cos(rot)*o,W,H,d,c,k,.15,[0,rot,0])
  panel(0,w,h,3.3,frame,1);panel(1.85,w-5,h-5,.65,porcelana,0);panel(2.32,w-14,h-14,.52,0xffffff,13)
 }
 function pendant(x,y,z,s=1){
  cylinder(x,291,z,9*s,5,ferro,11)
  cylinder(x,(294+y)/2,z,.68*s,294-y,ferro,11)
  cylinder(x,y,z,4*s,11,ouro,11)
  shape(x,y-27*s,z,[[26*s,0],[24*s,6*s],[15*s,13*s],[8*s,19*s],[5*s,23*s],[0,23*s]],oliva,0)
  cylinder(x,y-26*s,z,25*s,1,0xffd89a,10)
  pipe(x,y-27*s,z,25.7*s,.85*s,ouro,11)
  orb(x,y-30*s,z,5*s,6*s,5*s,0xffecb6,10)
 }
 // Revestimentos, divisórias, rodapés e marcenaria de portas e janelas.
 b(0,-1.55,-467,900,3,686,0xcf9969,7)
 b(-19,.02,-404,174,.16,220,0xf2e8cf,6)
 b(-19,.02,-665,174,.16,290,0xe0e3d8,4)
 b(265,.01,-656,370,.16,308,0xf5e8cc,6)
 group='forro';b(0,297,-467,902,6,688,creme,3)
 const board=(axis,at,u,y,w,h,d,c,k=0,r=0)=>axis==='x'?b(at,y,u,d,h,w,c,k,r):b(u,y,at,w,h,d,c,k,r)
 for(const wall of paredes){
  const {id,axis,at,x,z,w,d,base,top}=wall
  group=id
  const u=axis==='x'?z:x,a=axis==='x'?d:w
  const color=id==='quartos'?0x99a99a:id==='suite'||id==='oeste'?0xe5c9a9:clara
  b(x,(base+top)/2,z,w,top-base,d,color,3)
  if(!base){
   board(axis,at,u,6,a,12,14,creme,1,.6)
   board(axis,at,u,13,a,2,15,0xe7d3ad,1,.3)
   if(id==='cozinha'){
    // Lambril com almofadas, moldura superior e quina de nogueira.
    const nogueira=0x5b3422,petroleo=0x294940
    const face=(z,y,w,h,d,c,r=0)=>b(at+5+d/2,y,z,d,h,w,c,1,r)
    face(-403,45,219,79,1.2,petroleo)
    for(let j=0;j<5;j++){
     const z=-315-j*44
     face(z,45,40,61,1.7,0x486352)
     face(z,45,36,57,2.2,0x385548)
     for(const side of [-1,1]){
      face(z+side*19,45,1.9,60,2.7,0x57735d,.38)
      face(z,45+side*29,39,2,2.7,0x57735d,.38)
     }
    }
    face(-403,81,220,8,3.6,petroleo,.6)
    face(-403,85,220,2.6,6,nogueira,.69)
    face(-403,7,220,14,4.1,nogueira,.57)
    face(-403,14,220,1.8,5.4,0x9e6940,.45)
    b(73,146,-293,18,292,12,nogueira,1,.57)
    b(73,147,-286,14,294,2.2,0x835537,1,.44)
    for(const h of [9,79,222,281])b(73,h,-292,19.5,3.3,15,ouro,11,.52)
   }
   if(id==='passagem'||id==='quartos'){
    board(axis,at,u,41,a,72,13,0x63806c,1)
    const n=max(1,Math.round(a/37))
    for(let j=0;j<=n;j++)board(axis,at,u-a/2+a*j/n,44,3.5,70,15,0x789584,1,.36)
    board(axis,at,u,78,a,4.1,18,creme,1,.56)
   }
  }
  if(top===294)board(axis,at,u,286,a,11,21,creme,1,1.1)
 }
 for(const {id,axis,at,mid,width,door,base,top} of vaos){
  group=id
  const p=(u,y,w,h,d,c=creme,k=1,r=.3,e=0)=>board(axis,at+e,mid+u,y,w,h,d,c,k,r)
  for(const side of [-1,1]){
   p(side*width/2,(base+top)/2,8,top-base,17)
   p(side*(width/2+4.5),(base+top)/2,2,top-base,19,palha)
   if(door)p(side*width/2,10,11,20,20)
  }
  p(0,top,width+16,10,18);p(0,top+5,width+20,3.5,21,palha)
  if(door){p(0,.12,width,.34,12,caramelo);continue}
  p(0,base,width+17,5,27,caramelo,1,.7)
  p(0,base+6,width,6,12)
  const midY=(base+top)/2
  if(id!=='passagem'){
   p(0,midY,width,top-base,.2,0xffffff,9,0,(id==='leste'?1:-1)*10)
   for(let i=-1;i<=1;i++)p(i*width/4,midY,3.5,top-base,11)
   p(0,midY+13,width,4,12)
   const side=id==='leste'?-1:1
   p(0,top+17,width+55,2.3,2.8,ouro,11,.5,side*16)
   if(width>120)for(const sign of [-1,1])for(let k=0;k<8;k++){
    const u=mid+sign*(width/2+19-k*4.5),q=at+side*(15+3*cos(k*2))
    const hh=top+11-(id==='janelas'?base+3:5)
    cylinder(axis==='x'?q:u,top+10-hh/2,axis==='x'?u:q,2.65,hh,0xffefd4,2,3.8,null,10)
   }
  }else p(0,midY,4,top-base,9)
 }


 // Portas almofadadas, fechos e puxadores seguem o plano local de cada móvel.
 function cabinet(x,z,w,d,y,c,angle=0,n=2,y0=0){
  const loc=(u,v)=>[x+cos(angle)*u+sin(angle)*v,z-sin(angle)*u+cos(angle)*v]
  const box=(u,h,v,W,H,D,C,k=1,r=.5)=>{
   const [xx,zz]=loc(u,v)
   return b(xx,h+y0,zz,W,H,D,C,k,r,[0,angle,0])
  }
  box(0,4,0,w-6,8,d-9,escuro)
  box(0,(y+6)/2,-2,w-1,y-6,d-4,c)
  for(let i=0;i<n;i++){
   const xx=(i+.5)*w/n-w*.5,ww=w/n-1.22
   box(xx,(y+6)/2,d/2-2.4,ww,y-8,3,c)
   for(const a of [-1,1]){
    box(xx+a*(ww/2-3.1),(y+6)/2,d/2-.6,5.5,y-8,2,c)
    box(xx,(y+6)/2+a*(y/2-7),d/2-.55,ww-8,5.5,2,c)
   }
   const [hx,hz]=loc(xx,y>95?d/2+2:d/2+1.6)
   orb(hx,y0+y-11,hz,2.1,2.1,2.1,ouro,11)
   box(xx,y-11,d/2,2,2,4,ouro,11)
  }
 }
 function tap(x,y,z,angle=0){
  const p=(h,d)=>[x+sin(angle)*d,y+h,z+cos(angle)*d]
  cylinder(x,y+12,z,1.65,24,ouro,11)
  for(let j=0;j<8;j++){
   const f=k=>p(24+sin(k*PI/8)*10,10-10*cos(k*PI/8))
   line(f(j),f(j+1),1.25,ouro,11)
  }
  line(p(24,20),p(20,20),1.6,ouro,11)
  for(const i of [-1,1])cylinder(x+cos(angle)*i*12,y+3,z-sin(angle)*i*12,2.65,6,ouro,11)
 }
 function bench(x,z,w,d,h,c){
  for(let i of [-1,1])for(let j of [-1,1]){
   const xx=x+i*(w/2-6),zz=z+j*(d/2-5)
   line([xx+i*2,.5,zz+j*2],[xx,h-4,zz],2.9,cedro,1,1.95)
   cylinder(xx+i*2,1.8,zz+j*2,2.14,3.6,ouro,11)
  }
  b(x,h-8,z,w-1,6,d-2,cedro,1,1.5)
  b(x,h-3.6,z,w,7.2,d,c,2,3.4)
  b(x,h-4,z,w+.1,.67,d+.1,palha,2,.31)
 }
 function lamp(x,y,z){
  orb(x,y+12,z,10,13,10,azul)
  cylinder(x,y+24,z,1.7,18,ouro,11)
  cylinder(x,y+38,z,13,21,0xffcf80,10,17)
  for(const [j,r] of [[28,17],[48,13]])pipe(x,y+j,z,r,.57,ouro,11)
 }
 function plate(x,y,z,c){
  shape(x,y,z,[[0,0],[8,0],[12,1.5],[12,2.15],[7,.69],[0,.69]],creme)
  pipe(x,y+2,z,11.7,.34,c)
 }
 const place=(id)=>{group=id;return apoiosCasa.find(a=>a[6]===id)}
 // Cozinha. Frente do fogão voltada à copa, pia embutida sob a janela.
 place('balcao')
 cabinet(217,-780,276,59,88,oliva,0,6)
 b(217,90,-779,279,4,63,0xe8ded0,8,.8)
 b(217,96,-807,276,10,4,clara,8,.5)
 b(153,149,-807,146,115,3,0xe3ecdb,4)
 b(153,52,-747,72,74,5,ferro,11,1.8)
 b(153,43,-743,61,45,4,0x1b2829,11,2)
 for(const h of [36,42,48])b(153,h,-740.9,49,.78,.5,0x475156,11)
 b(153,69,-739,61,2.8,4,0xbaad97,11,1)
 for(let i=-2;i<=2;i++)cylinder(153+i*13,81,-742,3.15,4,0xb5afa1,11,3.15,[PI/2,0,0])
 b(153,92.4,-777,74,1.5,52,ferro,11,1.3)
 for(const j of [-1,1])for(const i of [-1,1]){
  pipe(153+j*17,93.6,-777+i*12,10,.57,0x9b917f,11)
  cylinder(153+j*17,93.5,-777+i*12,6,1.1,0x141616,11)
 }
 cylinder(136,101,-769,11.5,14,vinho,0,10.8)
 pipe(136,108,-769,11.35,.59,ouro,11)
 orb(136,108,-769,11,2.6,11,vinho)
 orb(136,112,-769,2,2,2,preto)
 b(136,104,-769,32,2,3,preto,11,1)
 b(153,183,-791,98,11,38,0x344c42,11,1.5)
 b(153,234,-800,52,92,20,0x375449,11,1)
 b(153,180,-772,93,1.6,1,ouro,11)
 b(153,177.4,-778,72,1.1,4,0xffcd89,10,.46)
 for(const z of [-745,-738])b(153,66,z,62,.57,.7,0x2b1f1b,11)
 for(let j=0;j<8;j++)b(153,55+j*1.15,-740.75,49,.26,.3,0x4c4843,11)
 for(let j=0;j<4;j++){
  const x=182+j*17
  b(x,120,-804,2.2,54,2,0x423b2d,11)
  pipe(x,115,-803,3.8,.46,0xa07541,11,[0,0,0])
 }
 b(268,92.2,-775,70,2,46,0xc7c9bc,11,1)
 b(268,93.35,-775,63,.41,40,0x5c6664,11,.19)
 b(268,88,-748,69,20,8,porcelana,0,3)
 tap(268,93,-801)
 b(208,98,-756,16,12,14,clara,6,1)
 for(let j=-1;j<=1;j++)line([209,103,-756],[209+6*j,128,-756+j*3],1.1,caramelo,1,.71)
 vase(332,92,-783,.83,creme,true)
 group='frio'
 b(398,97,-772,77,192,75,0xeae6cc,0,7)
 for(const [y,h] of [[35,67],[131,120]]){
  b(398,y,-733,77,h,13,0xf4efd9,0,5)
  b(371,y,-725,3,h*.46,5,0xb7a580,11,1.3)
 }
 for(let j=0;j<3;j++){
  const x=399+12*sin(j*4),y=144+j*14
  b(x,y,-725,13,15,.9,[0xe08a52,0xe5dbc0,0x64978d][j],0,.25,[0,0,j*.21])
  orb(x,y+5,-724,1.8,1.8,1,vinho)
 }
 place('armario')
 cabinet(110,-687,122,58,87,oliva,PI/2,3)
 b(110,89,-687,61,4,124,clara,8,.85)
 for(let j=0;j<3;j++){
  const z=-697+j*19,y=14+j%2*7
  cylinder(98,91+y/2,z,7.1,y,creme,4)
  cylinder(98,92+y,z,7.65,2.5,caramelo,1)
 }
 group='dispensa';cabinet(110,-532,56,60,222,verde,PI/2)
 for(let h of [139,179]){
  b(96,h,-676,33,4,140,caramelo,1,1)
  for(let j=0;j<6;j++)cup(96,h+2,-721+j*20,1.2,[azul,creme,vinho][(j+(h>160?1:0))%3])
 }
 for(const z of [-702,-639])for(const h of [125,165])line([80,h-9,z],[108,h+13,z],1.4,ouro,11)
 place('mesa')
 b(304,73.2,-400,116,5.6,142,0xc28a50,1,1.8)
 b(304,66,-400,100,11,127,cedro,1,1.3)
 for(let i of [-1,1])for(let j of [-1,1]){
  const x=304+i*45,z=-400+j*58
  cylinder(x,33,z,4.7,66,cedro,1,2.75)
  for(const h of [5,57,60])pipe(x,h,z,h===5?3.1:4.6,.72,caramelo,1)
 }
 b(304,76.25,-400,36,.47,141,0xf0d9ae,14)
 for(const i of [-1,1])b(304,65,-400+i*71,36,23,1,0xf0d9ae,14)
 vase(304,76.55,-441,.89,0x598877,true)
 plate(339,76,-398,azul);cup(343,76,-417,1.1,creme)
 for(const i of [-1,1])b(339,76.9,-398+16*i,19,.63,1.68,ouro,11,.3)
 shape(304,76.5,-395,[[0,0],[7,0],[13,8],[12,8],[7,1],[0,1]],0xc47245)
 for(let i=0;i<6;i++)orb(304+6*sin(i*2.4),84+i*.68,-395+6*cos(i*2.4),4.1,4,4,i%3?0xe5932e:0xa3421e)
 for(const id of ['cadeira','cadeira2']){
  const [,x,z,w,d,h]=place(id),side=x<304?-1:1
  bench(x,z,w,d,h,verde)
  for(let i=-2;i<=2;i++)line([x+side*20,40,z+i*9],[x+side*25,92,z+i*9],abs(i)===2?2.14:1.16,cedro,1)
  b(x+side*25,91,z,5.2,13,47,0x99522b,1,1.8)
 }
 place('banco2');bench(302,-289,78,38,44,0xbd6747)
 group='pendente';pendant(304,191,-400,1.21)
 for(const [y,r] of [[165,22],[168,18],[170,15],[187,6.3]])pipe(304,y,-400,r,.59,ouro,11)
 for(const side of [-1,1]){
  const x=304+side*17.6
  for(let j=0;j<16;j++){
   const y=54+j*1.42
   b(x,y,-328.3,.52,1.44,.55,0xae824d,2)
  }
 }
 for(let i=0;i<114;i++){
  const x=195+i*2.02
  line([x,.39,-256],[x+1.15*sin(i*3.61),.38,-252.7+sin(i*1.22)],.24,0xceb58a,2)
 }
 b(310,.2,-397,234,.36,283,0xe9d8c2,5)
 place('cristaleira');cabinet(414,-209,111,57,78,azul,-PI/2,3)
 b(414,80.5,-209,60,5,113,caramelo,1,1)
 vase(412,83,-178,1.08,vinho)
 for(let j=0;j<4;j++)plate(396,83+j*1.94,-235,oliva)
 group='leste';frame(446,161,-211,78,100,-PI/2)
 // Hall e suíte.
 place('entrada2');bench(-408,-204,57,111,48,0xc38552)
 group='oeste';b(-441,152,-210,6,12,117,cedro,1,1)
 for(let j=-2;j<=2;j++)orb(-434,152,-210+j*22,6,2,2,ouro,11)
 b(-427,115,-231,12,64,31,0x698377,2,5)
 group='hall';b(-159,.19,-214,384,.3,102,0xffffff,5);pendant(-239,258,-210,.75)
 group='passagem'
 for(const [x,y,w,h] of [[-412,149,46,78],[-143,168,54,68],[-56,157,61,88],[112,198,47,58],[415,165,50,73]]){
  frame(x,y,-120,w,h,0,cedro);frame(x,y,-138,w,h,PI,ouro)
 }
 place('cama')
 for(let i of [-1,1])for(let j of [-1,1])cylinder(-277+i*74,10,-697+j*94,4.5,20,cedro,1)
 b(-277,22,-697,164,21,210,cedro,1,4)
 b(-277,44,-697,162,27,207,creme,2,10)
 b(-277,55,-670,166,12,156,0xe5c7a2,2,5.8)
 for(let j=-1;j<=1;j+=2){
  b(-277+j*83,42,-671,9,37,152,0xe5c7a2,2,4)
  b(-277+j*38,64,-757,71,17,42,creme,2,8,[.12,j*.04,j*.03])
  b(-277+j*28,74,-737,45,33,16,j===1?0xcb7855:verde,2,7,[-.34,j*.17,j*.08])
 }
 b(-277,62,-624,179,5,50,0x537769,14,2.3)
 for(const j of [-1,1])b(-277+89*j,40,-624,3.6,44,50,0x537769,14,1)
 for(let i=-5;i<=5;i++)b(-277+14*i,61.1,-690,1.35,.43,74,0xd8b994,2)
 group='janelas'
 b(-277,70,-798,180,105,17,oliva,2,8)
 for(let i=-4;i<=4;i++)b(-277+18.7*i,74,-788,18.2,94,8,0x557461,2,3.9)
 for(const k of ['criado','criado2']){
  const [,x,z]=place(k)
  cabinet(x,z,52,65,58,caramelo,0,1)
  b(x,60,z,54,4,65,cedro,1,.8)
  if(k==='criado')lamp(x,62,z);else {books(x,62,z+5,3,true);cup(x-8,71,z+4,1.04,creme)}
 }
 place('bancoCama');bench(-276,-556,134,49,39,0xb8633e)
 group='quarto';b(-275,.2,-606,269,.37,262,0xffffff,5)
 group='roupeiro';cabinet(-313,-331,100,61,228,0x7a917a,PI,2)
 place('comoda');cabinet(-407,-357,104,72,73,caramelo,PI/2,3)
 b(-407,75.5,-357,74,5,107,cedro,1,1)
 vase(-416,78,-382,.94,oliva,true);books(-410,78,-338,3,true)
 group='suite';frame(-118,149,-412,87,123,-PI/2)


 // Área de serviço. Os tampos, o cesto e a bancada do banheiro recebem pouso.
 group='banho';b(-19,108,-513,173,216,1.8,0xf7f5e7,4)
 b(-19,153,-494,163,5,34,caramelo,1,1.2)
 for(let i=0;i<4;i++)b(15,158+5*i,-493,52,5,30,i%2?creme:verde,2,2)
 for(let i=0;i<3;i++){
  const x=-85+20*i
  cylinder(x,167,-491,6.1,23,i===0?azul:creme)
  cylinder(x,181,-491,4,6,ouro,11)
 }
 place('maquina')
 b(-64,46,-478,70,90,65,0xf9f5e6,0,3)
 b(-64,79,-445,66,13,2,clara,0,.8)
 b(-46,80,-443,21,8,2,preto,11)
 for(let i=0;i<5;i++)b(-54+4*i,80,-442,2,2,.6,i>1?0x616a65:0x95dfd4,10)
 cylinder(-71,79,-442,5,5,palha,11,5,[PI/2,0,0])
 cylinder(-64,42,-444,25,7,ferro,11,25,[PI/2,0,0],32)
 pipe(-64,42,-439,23,2.9,0xc6c3bf,11,[0,0,0])
 pipe(-64,42,-438,17,1.18,0x42646d,11,[0,0,0])
 orb(-64,42,-437,16,16,3,0x25343f,15)
 place('tanque');cabinet(21,-478,91,64,87,verde)
 b(21,89,-478,93,6,64,creme,8,2)
 b(21,92.2,-476,65,.95,42,0x838e8b,0,.44)
 tap(21,93,-503)
 place('cesto')
 cylinder(38,24,-354,22,48,0xc8905d,2,18)
 for(let i=0;i<18;i++)pipe(38,2.65*i+2,-354,18+4*i/17,1.32,i%2?caramelo:palha,1)
 for(let i=0;i<24;i++)line([38+18*cos(i*PI/12),1,-354+18*sin(i*PI/12)],[38+22*cos(i*PI/12),47,-354+22*sin(i*PI/12)],.61,cedro,1)
 orb(38,47,-354,22,6,19,0xece8d6,14)
 group='lavar';pendant(-24,266,-411,.63)
 group='cozinha'
 b(67,101,-665,1.5,202,287,0xbad0c6,4)
 b(79,155,-423,1.3,144,191,0x36554a,1)
 for(let i=0;i<13;i++)b(80,155,-511+i*14.6,1.2,140,.62,0x21382e,1)
 for(const z of [-503,-338]){
   for(let h of [90,140,190]){
    line([82,h-24,z],[82,h,z],1.3,ouro,11)
    line([82,h-23,z],[101,h-2,z],1.08,ouro,11)
   }
 }
 for(const h of [90,140,190]){
  b(106.4,h,-423,1.5,4.3,184,0x67432c,1,.44)
  b(107.2,h-.67,-423,.35,.43,182,ouro,11)
 }
 b(102,137.5,-415,1.6,1.1,154,0xffc474,10,.4)
 b(102,187.5,-415,1.6,1.1,154,0xffc474,10,.4)
 for(let i=0;i<3;i++){
  b(92,90+i*50,-423,29,4.1,183,0xc1864d,1,.8)
  const y=92+i*50
  for(let j=0;j<6;j++)b(95,y+11,-493+j*4.3,19,22+3*sin(j),4,[vinho,palha,azul,creme][(i+j)%4],2,.37)
  for(let j=0;j<5;j++)cup(96,y,-440+j*16,1.17,[creme,azul,palha][(i+j)%3])
  if(i!==1)vase(94,y,-346,.68,vinho)
 }
 group='espelho'
 cylinder(61,147,-601,43,6,ouro,11,43,[0,0,PI/2],48)
 cylinder(57,147,-601,40.6,4,0xb8d2d1,15,40.6,[0,0,PI/2],48)
 b(53,199,-601,5,5,72,0xffe7b5,10,1.7)
 place('gabinete')
 cabinet(38,-602,111,55,79,0x556d5c,-PI/2,3)
 b(38,81.5,-602,59,5,114,0xf9e9ce,8,1)
 shape(35,84,-602,[[0,0],[14,0],[21,12],[20,12],[13,2],[0,2]],porcelana)
 tap(58,84,-602,-PI/2);cup(33,84,-639,1.58,verde,false)
 for(let i=-1;i<=1;i++)line([33,89,-639],[33+4*i,109,-637],.68,i===1?azul:vinho)
 place('sanitario')
 orb(-67,22,-757,20,19,27,porcelana)
 cylinder(-67,12,-767,15,24,porcelana,0,17)
 b(-67,52,-793,41,66,19,porcelana,0,4)
 b(-67,85,-793,42,3,20,creme,0,1)
 orb(-67,42,-756,21,3,28,0xf5eee0)
 group='box'
 b(28,.5,-762,78,1,94,clara,8)
 b(-10,103,-763,1.2,205,95,0xa6d0cf,12)
 for(let z of [-810,-717])b(-10,106,z,3,212,3,ouro,11,.6)
 line([54,17,-805],[54,229,-805],1.52,ouro,11)
 line([54,228,-805],[54,228,-767],1.62,ouro,11)
 cylinder(54,226,-767,12,3,0xb4b0a2,11)
 b(27,1.4,-764,18,1,12,0x434341,11)
 b(-42,.26,-623,70,.5,108,0x8fada0,14)
 group='banhoLuz';pendant(-16,252,-673,.64)
 const kit={grupo:id=>{group=id},b,cylinder,line,pipe,orb,shape,frame,pendant,vase,books,plate,cup,bench,put,cabinet,rand}
 convivio(kit);patio(kit)
 // Empacotamento determinístico. Atributo uv exclusivo da luz, st do acabamento.
 let density=1.04,ok=false
 for(;density>.16;density*=.94){
  let cols=[],bottom=0
  for(const p of patches){
   p.W=Math.max(3,Math.ceil(p.w*density*p.weight))+6
   p.H=Math.max(3,Math.ceil(p.h*density*p.weight))+6
  }
  patches.sort((a,b)=>b.H-a.H||b.W-a.W)
  for(const p of patches){
   let row=cols.find(c=>c.x+p.W<=atlasSize&&c.h>=p.H)
   if(!row){row={x:0,y:bottom,h:p.H};bottom+=p.H;cols.push(row)}
   p.x=row.x+3.5;p.y=row.y+3.5;row.x+=p.W
  }
  if(bottom<=atlasSize){ok=true;break}
 }
 if(!ok)throw Error('A luz excedeu o atlas.')
 for(const {x,y,W,H,uv,first,end,lm} of patches)for(let i=first;i<end;i++){
  lm[2*i]=(x+uv.getX(i)*(W-7))/atlasSize
  lm[2*i+1]=(y+uv.getY(i)*(H-7))/atlasSize
 }
 const batches=new Map()
 for(const [id,geos] of bins){
  const g=mergeGeometries(geos)
  g.computeBoundingBox()
  batches.set(id,g)
 }
 for(const a of apoiosCasa)if(!batches.has(a[6]))throw Error(a[0])
 return {batches,density,charts:patches.map(p=>[p.x-1.5,p.y-1.5,p.W-4,p.H-4])}
}


