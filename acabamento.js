import {material,prepararLuz} from './superficies.js'
import * as T from 'three'
import {construir,atlasSize} from './ambientes.js'
import {paredes} from './planta.js'
import {surfaces} from './percurso.js'
const {sin,cos,PI,abs,max,min}=Math
// Atlas de acabamentos sem iluminação. As fibras seguem o eixo de cada peça.
function acabamentos(){
 const N=512,canvas=document.createElement('canvas')
 canvas.width=canvas.height=N*4
 const g=canvas.getContext('2d')
 let seed=3121
 const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
 const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
 const oval=(x,y,w,h,c,r=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,r,0,2*PI);g.fill()}
 const stroke=(x,y,X,Y,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
 const diamond=(x,y,w,h,c)=>{g.beginPath();g.moveTo(x,y-h);g.lineTo(x+w,y);g.lineTo(x,y+h);g.lineTo(x-w,y);g.fillStyle=c;g.fill()}
 for(let k=0;k<16;k++){
  g.save();g.translate(k%4*N,Math.floor(k/4)*N);g.beginPath();g.rect(0,0,N,N);g.clip()
  box(0,0,N,N,'#fbfaf6')
  if(k===4||k===6){
   const cream='#fcf1d5',blue='#41737a'
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    const x=256*i,y=256*j,h=x+128,v=y+128
    box(x,y,256,256,'#948777');box(x+4,y+4,249,249,k===6?cream:i===j?'#f4f7f1':'#ebebe7')
    if(k===4){
     box(x+6,y+6,244,3,'#fff');box(x+5,y+5,3,246,'#fff')
     box(x+7,y+248,241,2,'#c3bab0')
    }else{
     diamond(h,v,123,123,blue);diamond(h,v,108,108,'#dce5d7')
     for(let z=0;z<4;z++){
      const a=z*PI/2
      oval(h+47*cos(a),v+47*sin(a),44,19,blue,a)
      oval(h+50*cos(a),v+50*sin(a),25,7,cream,a)
      oval(h+91*cos(a+.785)*1.46,v+91*sin(a+.785)*1.46,22,22,'#c17747')
      diamond(h+(z%2?1:-1)*98,v+(z>1?1:-1)*98,22,22,'#6b9186')
     }
     oval(h,v,20,20,'#ac5b38')
    }
   }
  }else if(k===5){
   const navy='#344f4d',cream='#ecd4a1',rust='#b65e3e',saffron='#d89549'
   for(const [d,c] of [[0,navy],[4,cream],[7,rust],[14,navy],[32,cream],[36,rust],[46,cream],[49,navy],[52,rust]])box(d,d,N-d*2,N-d*2,c)
   for(let i=0;i<29;i++)for(let j of [23,489]){
    diamond(18+i*17,j,7,8,i%2?saffron:cream)
    diamond(j,18+i*17,8,7,i%2?saffron:cream)
   }
   for(let i=0;i<13;i++)for(let j=0;j<13;j++){
    const x=76+30*i,y=76+30*j
    diamond(x,y,10,13,navy);diamond(x,y,7,9,(i+j)%2?cream:saffron)
    diamond(x,y,3,6,rust)
   }
   for(let [r,c] of [[199,navy],[193,cream],[174,navy],[153,saffron],[141,navy],[103,rust],[93,cream],[76,navy],[55,rust],[43,saffron],[24,navy]])diamond(256,256,r*.83,r,c)
   for(let j=0;j<12;j++)oval(256+105*cos(j*PI/6),256+123*sin(j*PI/6),7,11,cream,j*PI/6)
  }else if(k===8){
   for(let i=0;i<6800;i++)oval(N*rnd(),N*rnd(),.5+rnd()*1.65,.3+rnd()*.75,rnd()>.5?'#7b74632e':'#52493722',rnd()*6)
   for(let i=0;i<4;i++)for(let l=0;l<16;l++){
    g.beginPath();g.strokeStyle='#54453508';g.lineWidth=.6+rnd()*2
    for(let j=0;j<512;j+=2)g.lineTo(j,i*131+sin(j*.012+i)*55+12*sin(i+j*.045)+rnd()*11+4*sin(j*.23))
    g.stroke()
   }
  }else if(k===13){
   box(0,0,N,N,'#f1dcad');oval(305,153,92,92,'#d36a39')
   for(let i=0;i<4;i++){
    g.beginPath();g.moveTo(0,N)
    for(let j=0;j<=N;j+=2)g.lineTo(j,236+i*61+35*sin(j*.013+i*3.1)+16*cos(.021*j+i))
    g.lineTo(N,N);g.fillStyle=['#c5995d','#af5a3d','#55736b','#234646'][i];g.fill()
   }
   for(let j=0;j<13;j++)oval(76+j*8,435-j*23,43,11,'#283f37',j%2?-.51:.54)
  }else if(k===14){
   for(let x=0;x<512;x+=128){
    box(x,0,35,N,'#8d7662');box(x+44,0,6,N,'#897866');box(x+113,0,7,N,'#745c4a')
   }
  }else if(k===15){
   const mir=g.createLinearGradient(100,0,370,512)
   mir.addColorStop(0,'#739699');mir.addColorStop(.48,'#fff7db');mir.addColorStop(.5,'#aec1b5');mir.addColorStop(1,'#4a6764')
   box(0,0,N,N,mir)
  }
  if(k===2||k===14||k===5)for(let j=0;j<512;j+=3){
   box(j,0,1,N,'#512f202d');box(0,j,N,1,'#80684a30')
  }
  const sx=k%4*N,sy=Math.floor(k/4)*N,im=g.getImageData(sx,sy,N,N)
  const amp=[6,18,39,19,9,42,17,22,18,6,0,8,4,28,40,4][k]
  for(let j=0;j<im.data.length;j+=4){
   const a=(rnd()-.48)*amp
   im.data[j]+=a;im.data[j+1]+=a;im.data[j+2]+=a
  }
  g.putImageData(im,sx,sy)
  g.restore()
 }
 const t=new T.CanvasTexture(canvas);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}


export function montarAla(scene,bake,pick,maps,renderer){
 if(bake.image.width!==atlasSize)throw Error('Verifique o mapa da casa')
 // Não misturar a luz de ilhas vizinhas em mipmaps distantes.
 bake.minFilter=T.LinearFilter;bake.generateMipmaps=false
 const tiles=acabamentos(),{batches}=construir(),parts=[]
 const light=prepararLuz(renderer,scene,batches,maps)
 const standard=material(bake,tiles,maps,light),dim=material(bake,tiles,maps,light,.145),glass=material(bake,tiles,maps,light,.24)
 const sections=new Map(paredes.map(w=>[w.id,w]))
 for(const [id,axis,at] of [['entrada','x',450],['fundos','z',310],['esquerda','x',-455],['cerca','x',1063],['muroN','z',-125],['muroS','z',310]])sections.set(id,{axis,at})
 const vector=new T.Vector3()
 const props=new Map(surfaces.filter(s=>s.part).map(s=>[s.part,s]))
 for(const [key,geometry] of batches){
  const [id,extra]=key.split('~')
  const group=new T.Group();group.name=id
  const obj=new T.Mesh(geometry,extra==='glass'?glass:standard)
  obj.name=key;group.add(obj);scene.add(group)
  if(id!=='piso')obj.layers.enable(3)
  const s=props.get(id)||(id.startsWith("apoio")?surfaces[Number(id.slice(5))]:null)
  if(s&&!extra){obj.userData.surface=s;pick.push(obj)}
  parts.push({obj,id,group,extra,s,box:geometry.boundingBox,section:sections.get(id)})
 }
 const cut=new T.Group(),ink=new T.MeshBasicMaterial({color:0x442e26})
 for(const {x,z,w,d,base} of paredes){
  if(base!==0)continue
  const wall=new T.Mesh(new T.BoxGeometry(w,14,d),ink)
  wall.position.set(x,7,z);cut.add(wall)
 }
 for(const [x,z,w,d] of [[-455,91,12,434],[0,310,903,12],[450,3,12,260],[450,278,12,59],[1063,91,10,432],[755,-125,611,10],[755,310,611,10]]){
  const wall=new T.Mesh(new T.BoxGeometry(w,14,d),ink)
  wall.position.set(x,7,z);cut.add(wall)
 }
 scene.add(cut)
 const path=new T.Ray(),hit=new T.Vector3()
 return {visibility:()=>({wall:parts.find(o=>o.id==='passagem').group.visible,plants:parts.filter(o=>o.id.startsWith('vaso')||o.id==='leitura').length,faded:parts.filter(o=>o.obj.material===dim).map(o=>o.s?.name||o.id)}),telemetry:light.telemetry,reflection:light.update,update:(camera,game,wide)=>{
  cut.visible=wide
  const eye=camera.position,p=game.p
  vector.copy(p);vector.y+=19
  const d=eye.distanceTo(vector)
  path.origin.copy(vector);path.direction.subVectors(eye,vector).normalize()
  for(const {obj,group,id,extra,s,box,section} of parts){
   if(id==='forro'){group.visible=!wide&&eye.y<288;continue}
   if(section){
    const {axis,at}=section
    const sign=p[axis]>=at?1:-1
    group.visible=wide?false:(eye[axis]-at)*sign>9
    continue
   }
   group.visible=true
   if(extra==='glass')continue
   if(wide){
    group.visible=!['pendente','hall','lavar','banhoLuz','espelho','estarLuz','guirlanda','pergola'].includes(id)
    obj.material=standard
    continue
   }
   const occludes=!['piso','tapeteSala','caminho','guirlanda','capacho','canteiros'].includes(id)&&(!s||game.surface!==s&&game.active?.s!==s)&&
     path.intersectBox(box,hit)&&hit.distanceTo(vector)<d&&box.max.y>p.y+13
   obj.material=occludes?dim:standard
  }
 }
}}

