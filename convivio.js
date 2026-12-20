import {casca,pontos,arvores,vasos,pilares} from './planta.js'
import {surfaces} from './percurso.js'
const {PI,sin,cos,abs}=Math
// Todos os volumes fixos usam o mesmo sistema de medidas, UVs e luz da copa.
export function convivio(lib){
 const {grupo,b,cylinder:rod,line,pipe,orb,shape,frame,pendant,vase,books,plate,cup,bench,put,cabinet,rand}=lib
 const mel=0xba834e,nogueira=0x663c2a,pinho=0x335247,ouro=0xc49251,osso=0xffead1,areia=0xdaaf83,acafrão=0xdaa456,preto=0x272523
 const barro=0xb15639,espuma=0xf4dbb1
 const lamp=(x,y,z,s=1)=>{
  rod(x,y+s,z,11*s,2*s,ouro,11);rod(x,y+23*s,z,1.33*s,44*s,ouro,11)
  rod(x,y+43*s,z,12*s,22*s,0xffc476,10,18*s)
  for(const [a,t] of [[32,18],[54,12]])pipe(x,y+a*s,z,t*s,.55*s,mel,1)
 }
 grupo('piso');b(0,-1.55,91,900,3,430,0xd4a773,7)
 grupo('tapeteSala');b(-213,.10,82,272,.27,235,0xe4c9b4,5)
 for(let i=0;i<104;i++)line([-77,.18,-34+i*2.23],[-73+rand()*2,.18,-34+i*2.23],.18,areia,2)
 for(const p of casca){
  grupo(p.g==='teto'?'forro':p.g)
  b(p.x,p.y,p.z,p.w,p.h,p.d,p.mat==='parede'?0xe8d6b8:p.mat==='azul'?pinho:osso,p.mat==='parede'||p.g==='teto'?3:1)
 }
 grupo('esquerda')
 b(-465,170,87,1,140,164,0xffffff,9)
 for(let j=-2;j<=2;j++)b(-453,170,87+j*40,17,143,j%2===0?6:3,osso,1,.42)
 for(let j of [100,166,240])b(-450,j,87,22,6,172,osso,1,.6)
 b(-442,98,87,29,4,185,mel,1,.86)
 line([-437,252,-5],[-437,252,180],1.25,ouro,11)
 for(const side of [-1,1])for(let j=0;j<9;j++)rod(-438+cos(j*2)*3.2,168,87+side*(92-j*3.6),2.8,166,osso,2,4.1)
 // Porta principal e guarnições. A entrada para o jardim fica na face oposta.
 b(-449,113,-64,6,226,103,pinho,1,1)
 for(const z of [-116,-12])b(-445,114,z,12,230,8,mel,1,.78)
 b(-445,227,-64,12,9,115,mel,1,.6)
 for(let y of [56,163])for(let z of [-85,-43]){
  b(-445,y,z,4,92,38,0x294438,1,.65);b(-442,y,z,3,82,30,0x466151,1,1.35)
 }
 b(-441,97,-97,5,17,8,ouro,11,.63);orb(-434,99,-97,5,4,4,ouro,11)
 grupo('capacho');b(-401,.16,-63,77,.35,99,0xb87b4a,14)
 grupo('fundos')
 b(0,50,303,904,99,5,0x38594f,1)
 for(let j=0;j<33;j++)b(-447+j*28,50,300,3.4,93,3.8,0x527062,1,.35)
 for(const y of [7,97,101,283])b(0,y,300,907,y===7?13:5,9,y<100?pinho:mel,1,.65)
 for(const [x,y,w,h] of [[-284,167,88,105],[-168,188,69,82],[223,182,86,105],[334,159,65,78]]){
  frame(x,y,302,w,h,PI,nogueira)
  b(x,y+h*.5+4,293,w*.72,2.6,5,ouro,11,.78)
  b(x,y+h*.5+2.6,293,w*.62,.8,3,0xffce82,10)
 }
 grupo('estarLuz')
 pendant(-225,202,94,1.41)
 for(let j=0;j<24;j++){
  const a=j*PI/12
  line([-225+31*cos(a),166,94+31*sin(a)],[-225+18*cos(a),184,94+18*sin(a)],.73,mel,1)
 }
 grupo('leitura')
 rod(-402,19,255,2.7,38,nogueira,1,4)
 rod(-402,38,255,24,4,mel,1);rod(-402,2,255,13,4,ouro,11)
 lamp(-402,40,255,1.33)
 // Batente, almofadas externas, ferragens e passagem móvel.
 grupo('entrada')
 for(let side of [-1,1]){
  let x=450+side*5
  for(let z of [134,250])b(x,115,z,12,233,12,osso,1,.68)
  for(let y of [52,103,221])b(x,y,192,3,6,103,0x1e3a33,1,.74)
  for(const [y,h] of [[77,36],[161,105]])for(let z of [171,213]){
   b(x,y,z,3,h,38,0x162f30,1,.6)
   b(x+side,y,z,3,h-6,34,0x45756a,1,.9)
   b(x+side*2,y,z,3,h-11,28,0x285144,1,.84)
  }
  b(x,231,192,16,9,139,osso,1,.53)
  for(let z of [168,216]){
   b(x,25,z,7,50,6,nogueira,1,.8);b(x+side*4,25,z,2,49,3,ouro,11,.28)
   for(let h of [5,45])orb(x+side*5,h,z,.44,.72,.72,preto,11)
  }
  b(x,48.4,192,8,5.3,53,ouro,11,.9)
  b(x+side*2,105,233,4,22,7,ouro,11,1.4);b(x+side*6,108,225,4,4,19,ouro,11,1.6)
  for(const h of [21,101,206])rod(x,h,141,1.62,13,ouro,11)
  rod(x+side*3,73,192,10,1.8,nogueira,1,10,[0,0,PI/2])
  pipe(x+side*4.5,73,192,9,.55,ouro,11,[0,PI/2,0])
  orb(x+side*4.7,71,192,.73,3,4,ouro,11)
  for(let j of [-1.5,-.5,.5,1.5])orb(x+side*5,76-abs(j)*1.22,192+j*3,.5,1.55,1.14,ouro,11)
  const xx=450+side*23
  line([450,182,273],[xx,182,273],1.39,preto,11)
  rod(xx,168,273,8,21,0xffd298,10)
  for(let y of [156,179])rod(xx,y,273,10.2,3,preto,11)
  for(let j=0;j<6;j++)rod(xx+8*cos(j*PI/3),168,273+8*sin(j*PI/3),.52,24,ouro,11)
 }
 b(450,.2,192,21,.54,52,ouro,11,.19)
 grupo('capacho');b(402,.14,192,68,.38,93,0xca9c6c,14)
 // Cada peça é vinculada ao mesmo apoio de salto pelo seu ID.
 for(const s of surfaces.slice(1,20)){
  const {id,x,z,w,d,y:h,style}=s
  grupo('apoio'+id)
  const box=(a,y,t,W,H,D,c,k=1,r=0,rot)=>b(x+a,y,z+t,W,H,D,c,k,r,rot)
  if(style==='shelf'){
   box(0,h-5,0,w,7,d,nogueira,1,1.15)
   box(0,h-1.5,0,w-1,3,d-2,id%2?barro:0x779483,2,1.4)
   for(let i of [-1,1]){
    box(i*(w/2-9),h-19,20,4,25,4,ouro,11,.5)
    box(i*(w/2-9),h-18,7,4,4,36,ouro,11,.67,[.61,0,0])
    box(i*(w/2-6),h,0,1.45,.27,d-3,osso,2)
   }
  }else if(style==='sofa'){
   for(const i of [-1,1])for(const j of [-1,1])rod(x+i*32,6,z+j*84,3,12,nogueira,1,2)
   box(0,18,0,w,18,d,nogueira,1,3)
   box(-37,47,0,16,73,d,barro,2,6)
   for(let j=-1;j<2;j++){
    box(4,34,j*57,77,18,56.8,0xb65b3a,2,8)
    box(4,36,j*57,77.4,1,56.95,0xd48356,2,.42)
    box(-27,60,j*56,25,54,57,barro,2,10,[0,0,.15])
   }
   for(let i of [-1,1]){
    box(1,40,i*(d/2-6),w,39,13,barro,2,6)
    box(-8,61,i*63,21,42,42,i<0?acafrão:espuma,i<0?2:14,9,[i*.17,i*.17,.3])
   }
   box(19,44,22,51,2,40,0x4d7669,14,.89)
   box(44,30,22,2,28,40,0x4d7669,14,.88)
  }else if(id===8){
   for(let i of [-1,1])for(let j of [-1,1])rod(x+i*39,18,z+j*20,3.4,36,nogueira,1,2.5)
   box(0,13,0,85,3,43,mel,1,.9);box(0,37.3,0,w,5.4,d,nogueira,1,2)
   books(x-25,40,z-8,2,true);cup(x-36,46,z,1.15,osso)
   vase(x+33,40,z-12,.56,0x668c79,true)
  }else if(id===16){
   cabinet(x,z,d,w,39,pinho,-PI/2,3)
   box(0,43.5,0,w,9,d,0xca995b,2,4.2)
   for(let j of [-1,1])box(24,62,j*37,16,34,38,j<0?osso:barro,2,7,[0,0,-.16])
  }else if(id===18){
   for(let i of [-1,1])for(let j of [-1,1])box(i*26,20,j*77,7,40,7,nogueira,1,1)
   for(let j=0;j<7;j++)box(-30+j*10,38,0,9,6,d,mel,1,.87)
   for(let j=0;j<4;j++)box(33,53+j*11,0,5,9,d,mel,1,.88)
   for(let j of [-1,1]){
    box(0,42,j*42,67,4,82,0x55786d,2,1.85)
    box(15,59,j*63,16,35,35,j===1?acafrão:osso,14,7,[0,0,-.3])
   }
  }else if(id===19){
   box(0,37,0,w-6,74,d-5,0xb16137,17,1.5)
   box(0,74,0,w,6,d,mel,1,1)
   for(let j of [-1,1])vase(x+j*47,77,z-10,.88,barro,true)
  }else if(id===1||id===7){
   bench(x,z,w,d,h,id===1?0xc27b42:0x577267)
  }else if(id===2){
   cabinet(x,z,w,d,h-3,pinho,0,2)
   box(0,h-1.5,0,w,3,d,mel,1,.68)
  }else if(id===3){
   box(0,21,0,w,42,d,mel,1,3)
   rod(x,23,z+31,14,1,preto,0,14,[PI/2,0,0])
   pipe(x,23,z+32,14.5,1.2,espuma,2,[0,0,0])
   for(let j of [-1,1]){
    rod(x+22*j,61,z,7,41,areia,2)
    for(let i=0;i<20;i++)pipe(x+22*j,43+i*2,z,7,.8,espuma,2)
   }
   box(0,83,0,w,8,d,mel,1,2)
  }else if(id===4){
   box(13,86,0,37,172,d,nogueira,1,2)
   for(let j of [-1,1])box(0,86,j*26,62,172,7,mel,1,1.2)
   box(-30,86,0,6,172,47,0xd6b683,14,1.45)
   for(let i=0;i<55;i++)box(-33,2+i*3,0,1.35,1.45,46,areia,2,.55)
   box(0,175,0,w,6,d,0x668e78,2,2)
  }else if(id===5){
   cabinet(x,z,w,d,61,pinho,0,2)
   box(0,95,-32,w,60,5,nogueira)
   for(let j of [-1,1])box(37*j,94,0,4,62,d,mel)
   for(let h of [63,95,124])box(0,h,0,w,4,d,mel,1,.57)
   books(x-32,65,z+21,13);books(x-22,97,z+21,5,true);cup(x+22,97,z+18,1.6,osso)
  }else{
   cabinet(x,z,w,d,67,pinho)
   box(0,72,0,w,12,d,acafrão,2,5)
  }
 }
 for(const [i,[x,z,r]] of vasos.entries()){
  grupo('vaso'+i)
  if(i===0)continue
  vase(x,0,z,r/9,barro,i===2)
 }
}

// Pátio de tijolos, pomar e pérgola sobre o banco. As folhagens flexíveis
// são instanciadas no jogo. Troncos, alvenaria e estrutura entram no Cycles.
export function patio({grupo,b,cylinder:rod,line,pipe,orb,rand,vase}){
 const mel=0xac7143,nogueira=0x69412d,pinho=0x2d5147,ouro=0xce9551,preto=0x252628
 grupo('piso')
 b(755,-1.91,91,610,3,430,0xb5c27c,16)
 b(494,-.4,91,87,.75,430,0xaa6943,17)
 b(950,-.4,77,216,.75,299,0xb67c56,17)
 // Caminho de placas de arenito e borda de tijolo.
 grupo('caminho')
 for(let i=0;i<7;i++){
  const x=561+i*44,z=192-30*(i/6)**2
  b(x,-.29,z,41,.94,76,i%2?0xbda581:0xd4b990,8,.46,[0,.011*i,0])
  for(let s of [-1,1])for(let a of [-1,1])b(x+a*10.5,-.37,z+s*45,19.5,1,11,0x995131,1,.48)
 }
 for(const [name,x,z,w,d] of [['cerca',1063,91,13,443],['muroN',755,-125,610,14],['muroS',755,310,610,14]]){
  grupo(name)
  const side=w<d,n=side?d:w
  const panel=(u,y,l,h,t,c,k=1,r=0)=>b(x+(side?0:u),y,z+(side?u:0),side?t:l,h,side?l:t,c,k,r)
  panel(0,42,n,84,13,0xb87355,17)
  panel(0,84,n,6,19,0xcbac87,8,.68)
  for(let j=0;j<n/10;j++)panel(-n*.5+5+j*10,125,9.3,79,6,j%3?0x865136:0x754633,1,.62)
  panel(0,166,n,5,13,nogueira,1,.77)
  for(let i=0;i<=4;i++)panel(n*(i/4-.5),90,16,180,19,pinho,1,.6)
 }
 grupo('pergola')
 for(let [x,z] of pilares){
  b(x,12,z,18,24,18,0xbaa489,8,1)
  b(x,124,z,13,211,13,nogueira,1,.72)
  for(let y of [27,186,215])b(x,y,z,14,4,14,ouro,11,.5)
  let a=x>900?-1:1,c=z>0?-1:1
  line([x,174,z],[x+42*a,221,z],5,mel,1)
  line([x,174,z],[x,221,z+42*c],5,mel,1)
 }
 for(let x of [881,1033])b(x,224,74,16,17,271,mel,1,.7)
 for(let i=0;i<10;i++)b(957,237,-46+i*27,215,14,7,nogueira,1,.7)
 for(let j=0;j<10;j++)b(1039,125,-12+j*19,3.2,191,2.1,nogueira)
 for(let j=0;j<6;j++)b(1038,97+j*20,75,3,2,193,nogueira)
 for(let q of [-1,1]){
  let z=q<0?-32:180
  b(867,139,z,22,4,19,preto,11,.7);b(867,166,z,22,4,19,preto,11,.7)
  rod(867,152,z,7,25,0xffb266,10)
  for(let s of [-1,1])for(let t of [-1,1])rod(867+s*8,152,z+t*8,.76,25,preto,11)
 }
 // Guirlandas e suportes de luz.
 grupo('guirlanda')
 for(let [a,b0] of [[[459,207,-79],[880,219,180]],[[459,229,263],[880,219,180]],[[881,211,-33],[881,211,180]]]){
  let p=a
  for(let j=1;j<=16;j++){
   const t=j/16,n=a.map((v,i)=>v+(b0[i]-v)*t-(i===1?sin(t*PI)*36:0))
   line(p,n,.36,preto,11)
   if(j%2===1){
    let [x,y,z]=n
    rod(x,y-3,z,1.45,6,preto,11)
    orb(x,y-8,z,2.57,3.57,2.57,0xffcd7e,10)
   }
   p=n
  }
 }
 for(const [i,[x,z,r]] of arvores.entries()){
  grupo('tronco'+i)
  line([x,0,z],[x-6,75,z+3],r*1.02,nogueira,1,r*.59)
  for(let j=0;j<9;j++){
   const a=j*2.4,d=39+rand()*35,q=[x+d*.52*cos(a),118+rand()*42,z+d*.48*sin(a)]
   line([x-5,53+j*2,z+3],q,6.4,0x74442b,1,3.7)
   for(let h of [-1,1])line(q,[x+d*cos(a+h*.25),188+rand()*45,z+d*sin(a+h*.25)],3.6,nogueira,1,.86)
   line([x,12,z],[x+21*sin(a),.34,z+22*cos(a)],4,nogueira,1,.68)
  }
 }
 grupo('canteiros')
 for(const [x,z,length] of [[620,-92,282],[659,275,282],[959,260,149]]){
  const s=z<0?1:-1
  for(let i=0;i<length-8;i+=22)b(x-length/2+10+i,4,z+6*s,20,9,8,0x925232,1,1)
  b(x,1,z-8*s,length,3,37,0x654027,8)
 }
 for(const [x,z] of [[493,-68],[494,268],[998,228],[820,-56]]){
  if(x!==820)vase(x,0,z,1.52,0xc67849,true)
 }
}
