// Materiais da casa. Luz estável em UV própria, relevo em escala física,
// brilho dependente da câmera e sombra do sol pela mesma janela que o ilumina.
import * as T from 'three'
import {plantar} from './jardim.js'
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js'
const V=(...p)=>new T.Vector3(...p)
export async function texturasCasa(renderer){
 const n=document.getElementById('superficies')
 const files=JSON.parse(n.textContent);n.remove()
 const maps={},loader=new T.TextureLoader()
 await Promise.all(Object.entries(files).map(async ([key,uri])=>{
  let t
  if(key==='parque'){
   t=await new HDRLoader().loadAsync(uri)
   t.wrapS=T.RepeatWrapping
   t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true
  }else{
   t=await loader.loadAsync(uri)
   if(key.endsWith('_base'))t.colorSpace=T.SRGBColorSpace
   t.wrapS=t.wrapT=T.RepeatWrapping
   t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  }
  t.name=key;t.needsUpdate=true;maps[key]={value:t}
 }))
 // Duas lâminas por textura. As UVs repetem dentro de sua própria camada.
 // Cinco amostradores de cena + oito de interior + dois de exterior.
 for(const channel of ['base','nR']){
  const width=1024,slice=4*width*width,bytes=new Uint8Array(slice*2)
  const sheet=document.createElement('canvas');sheet.width=sheet.height=width
  const ctx=sheet.getContext('2d',{willReadFrequently:true})
  ctx.translate(0,width);ctx.scale(1,-1)
  for(const [i,key] of ['grama','tijolo'].entries()){
   const t=maps[key+'_'+channel].value
   ctx.drawImage(t.image,0,0,width,width)
   bytes.set(ctx.getImageData(0,0,width,width).data,i*slice)
   t.dispose();delete maps[key+'_'+channel]
  }
  const array=new T.DataArrayTexture(bytes,width,width,2)
  if(channel==='base')array.colorSpace=T.SRGBColorSpace
  array.wrapS=array.wrapT=T.RepeatWrapping
  array.magFilter=T.LinearFilter;array.minFilter=T.LinearMipmapLinearFilter
  array.generateMipmaps=true;array.needsUpdate=true
  maps['jardim_'+channel]={value:array}
 }
 return maps
}

export function prepararLuz(renderer,scene,batches,maps){
 const sun=V(600,325,-400).normalize()
 const jardin=plantar(scene)
 const spot=V(302,66,-94)
 const eye=new T.OrthographicCamera(-928,928,668,-668,10,3180)
 eye.position.copy(spot).addScaledVector(sun,1570);eye.lookAt(spot);eye.updateMatrixWorld()
 const shade=new T.WebGLRenderTarget(2048,2048,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 shade.depthTexture=new T.DepthTexture(2048,2048,T.UnsignedIntType)
 const casters=new T.Scene(),mask=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 for(const [key,g] of batches)if(!key.includes('~')&&key!=='piso'){
  casters.add(new T.Mesh(g,mask))
 }
 for(const g of jardin.shadow)casters.add(new T.Mesh(g,mask))
 const draw=(target,world,cam)=>{
  const last=renderer.getRenderTarget(),dirty=renderer.shadowMap.needsUpdate
  renderer.shadowMap.needsUpdate=false
  renderer.setRenderTarget(target);renderer.render(world,cam)
  renderer.setRenderTarget(last);renderer.shadowMap.needsUpdate=dirty
 }
 draw(shade,casters,eye)
 mask.dispose();casters.clear()
 const plane=new T.WebGLRenderTarget(640,384,{
  type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
  minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true
 })
 const view=new T.PerspectiveCamera(),up=V(0,1,0),target=V(),prev=new T.Matrix4()
 view.layers.set(3)
 const data={
  ...maps,solProf:{value:shade.depthTexture},solVP:{value:new T.Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)},
  reflexo:{value:null},vidroVP:{value:new T.Matrix4()},passagem:{value:0},
  onde:{value:V()},rumo:{value:V()},mapa:{value:0},tick:{value:0}
 }
 const fx=poeira(scene)
 const sky=new T.Mesh(new T.SphereGeometry(2900,24,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{parque:maps.parque},
  vertexShader:`varying vec3 eyeRay;
   void main(){eyeRay=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 eyeRay;
  uniform sampler2D parque;
  void main(){
    vec3 r=normalize(eyeRay);
    vec2 uv=vec2(.574+.159155*atan(r.z,r.x),.5+.31831*asin(clamp(r.y,-1.,1.)));
    vec3 bg=textureLod(parque,uv,1.6).rgb;
    vec3 c=mix(vec3(.94,.689,.45),vec3(.22,.53,.85),smoothstep(.04,.53,r.y));
    c+=vec3(.93,.49,.16)*pow(max(0.,dot(normalize(vec3(.76,.41,-.51)),r)),16.);
    gl_FragColor=vec4(mix(bg/(bg+.5),c,.72),1.);
    #include <colorspace_fragment>
  }`
 }))
 scene.add(sky)
 let prevFov=0,prevAspect=0,passes=0
 function update(camera,game,actor,wide,xray,time){
  jardin.update(camera,game,wide,time)
  sky.visible=!wide
  fx.visible=!wide&&game.p.z< -62
  fx.material.uniforms.clock.value=time
  data.onde.value.copy(game.p);data.rumo.value.set(Math.cos(game.heading),0,-Math.sin(game.heading))
  data.mapa.value=wide?1:0;data.tick.value=time
  if(wide||camera.position.y<.2||game.p.x>456){
   data.passagem.value=0
   prevFov=0
   return
  }
  // A camada 3 tem só a arquitetura e os props. O mapa pode ficar
  // parado quando a câmera para. A silhueta da gata não duplica os fios.
  if(camera.matrixWorld.equals(prev)&&prevFov===camera.fov&&prevAspect===camera.aspect)return
  prev.copy(camera.matrixWorld);prevFov=camera.fov;prevAspect=camera.aspect
  view.position.copy(camera.position);view.position.y=-view.position.y
  view.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(up)
  camera.getWorldDirection(target).reflect(up).add(view.position)
  view.lookAt(target);view.projectionMatrix.copy(camera.projectionMatrix)
  view.updateMatrixWorld()
  data.vidroVP.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
  data.passagem.value=-1;data.reflexo.value=null
  draw(plane,scene,view);passes++
  data.reflexo.value=plane.texture;data.passagem.value=1
 }
 return {data,update,telemetry:()=>({surfaceMaps:Object.keys(maps).length+1,dimensions:maps.tabuas_base.value.image.width,reflections:passes,shadow:shade.width,mirror:plane.width})}
}
function poeira(scene){
 const positions=[]
 let s=9139
 const rand=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
 for(let i=0;i<740;i++){
  let x=88+rand()*352
  positions.push(x,rand()*171+72-(450-x)*.53,-570+rand()*214+(450-x)*.66)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 const mat=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{clock:{value:0}},
 vertexShader:`
 uniform float clock;varying float energy;
 void main(){
  vec3 p=position+vec3(3.7*sin(clock*.43+position.z),6.*sin(clock*.54+position.x),4.7*cos(clock*.27+position.y));
  vec4 c=modelViewMatrix*vec4(p,1.);
  energy=.42*smoothstep(20.,100.,-c.z)*(1.-smoothstep(255.,466.,-c.z))*(.7+.3*sin(1.5*clock+p.z));
  gl_PointSize=clamp(385./max(12.,-c.z),1.,3.1);
  gl_Position=projectionMatrix*c;
 }`,
 fragmentShader:`varying float energy;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.76,.44,energy*(1.-smoothstep(.08,.5,r)));}`})
 const fx=new T.Points(geo,mat)
 scene.add(fx)
 return fx
}

export function material(bake,tiles,maps,light,alpha=1){
 return new T.ShaderMaterial({
 uniforms:{...light.data,radiance:{value:bake},surfacesTex:{value:tiles},alpha:{value:alpha}},
 transparent:alpha<1,depthWrite:alpha===1,side:T.DoubleSide,
 vertexShader:`
 attribute vec3 tint;
 attribute vec3 st;
 varying vec3 pigment,finishUV,norm,metric;
 varying vec2 lm;
 void main(){
   vec4 w=modelMatrix*vec4(position,1.);
   metric=w.xyz; pigment=tint;finishUV=st;lm=uv;norm=normal;
   gl_Position=projectionMatrix*viewMatrix*w;
 }`,
 fragmentShader:fragment
 })
}
const fragment=`
 uniform sampler2D radiance,surfacesTex,parque,solProf,reflexo;
 uniform highp sampler2DArray jardim_base,jardim_nR;
 uniform sampler2D tabuas_base,tabuas_nR,marcenaria_base,marcenaria_nR,parede_base,parede_nR,linho_base,linho_nR;
 uniform float alpha,passagem,mapa,tick;
 uniform vec3 onde,rumo;
 uniform mat4 solVP,vidroVP;
 varying vec3 pigment,finishUV,norm,metric;
 varying vec2 lm;
 const vec3 sun=vec3(.75866,.41094,-.50577);
 const vec3 gold=vec3(1.,.54,.215);
 const vec3 cool=vec3(.43,.72,1.);
 float lum(vec3 c){return dot(c,vec3(.25,.62,.13));}
 float square(float x){return x*x;}
 float sat(float u){return clamp(u,0.,1.);}
 vec3 film(vec3 rgb){
  vec3 x=pow(max(vec3(0.),rgb),vec3(1.19));
  vec3 c=x*(1.23*x+.475)/(x*(1.17*x+.82)+.49);
  return min(vec3(1.),c+vec3(.003,.0045,.01)*max(0.,1.-lum(c)*2.));
 }
 // A sombra de cada caixilho controla o facho e os reflexos diretos.
 float shaft(vec3 p,float bias){
  vec3 q=(solVP*vec4(p,1.)).xyz*.5+.5;
  if(any(greaterThan(abs(q.xy-.5),vec2(.498))))return 0.;
  return step(q.z-bias,texture2D(solProf,q.xy).r);
 }
 float sunlight(vec3 p,vec3 n){
  if(p.z< -655.||(p.z< -124.&&p.x<74.))return 0.;
  vec3 d=p+n*.64;
  float v=shaft(d,.00022)*2.;
  for(int i=0;i<8;i++){
    float a=float(i)*.78539816;
    v+=shaft(d+vec3(cos(a),0.,sin(a))*.78,.00028);
  }
  return v*.1;
 }
 // Base tangente por derivadas, acompanhando a orientação real dos veios.
 vec3 relief(vec3 base,vec3 p,vec2 tex,vec2 xy){
   vec3 a=dFdx(p),b=dFdy(p);
   vec2 stx=dFdx(tex),sty=dFdy(tex);
   vec3 t=cross(b,base),u=cross(base,a);
   vec3 T=t*stx.x+u*sty.x,B=t*stx.y+u*sty.y;
   float scale=inversesqrt(max(1e-10,max(dot(T,T),dot(B,B))));
   return normalize(base+(xy.x*T+xy.y*B)*scale);
 }
 vec3 exterior(vec3 ray,float level){
   vec2 uv=vec2(.574+.159155*atan(ray.z,ray.x),.5+.31831*asin(clamp(ray.y,-1.,1.)));
   vec3 t=min(vec3(6.),textureLod(parque,uv,level).rgb);
   return mix(t,vec3(lum(t)),.47)*vec3(.95,1.63,2.67);
 }
 float blinn(vec3 N,vec3 V,vec3 L,float rough){
   float nh=sat(dot(N,normalize(V+L)));
   float a=rough*rough;
   float den=1.+nh*nh*(a-1.);
   return min(5.,a/(.03+den*den))*sat(dot(N,L));
 }
 float halo(vec3 p,vec3 dir,vec3 center,float w){
   vec3 q=center-cameraPosition;
   float z=dot(dir,q);
   return exp(-length(q-dir*z)/w)*smoothstep(z-12.,z+1.,length(p-cameraPosition))*step(0.,z);
 }

 void main(){
  vec3 face=normalize(norm)*(gl_FrontFacing?1.:-1.);
  vec3 V=normalize(cameraPosition-metric);
  float k=floor(finishUV.z+.5);
  vec2 paper=finishUV.xy;
  vec2 card=vec2(mod(k,4.),floor(k*.25));
  bool fixedPrint=k==5.||k==13.||k==15.;
  vec2 printUV=vec2(paper.x,1.-paper.y);
  vec2 uv0=fixedPrint?clamp(printUV,0.,1.):fract(printUV);
  vec3 pattern=textureGrad(surfacesTex,(card+.004+uv0*.992)*.25,dFdx(printUV)*.248,dFdy(printUV)*.248).rgb;
  vec3 albedo=pattern*pigment,coat=vec3(.502);
  float gloss=.48,strength=0.;
  vec2 coord=paper;
  bool metal=k==11.;
  bool flooring=(k==7.||k==6.||k==4.)&&face.y>.98&&metric.y<1.;
  if(k==16.){
    albedo=texture(jardim_base,vec3(paper,0.)).rgb*vec3(.45,1.04,.43);
    coat=texture(jardim_nR,vec3(paper,0.)).rgb;gloss=.79;strength=1.27;
  }else if(k==17.){
    albedo=texture(jardim_base,vec3(paper,1.)).rgb*vec3(4.9,3.69,2.86);
    coat=texture(jardim_nR,vec3(paper,1.)).rgb;gloss=clamp(.48+.4*(coat.b-.5),.24,.71);strength=1.67;
  }else if(k==7.){
    albedo=texture2D(tabuas_base,paper).rgb*vec3(.8,.855,.97);
    coat=texture2D(tabuas_nR,paper).rgb;gloss=.303+.66*(coat.b-.5);strength=.9;
  }else if(k==1.){
    vec3 grain=texture2D(marcenaria_base,coord).rgb;
    float weave=clamp(lum(grain)*29.7,.22,1.88);
    bool painted=pigment.g>pigment.r*.87||pigment.b>.37;
    albedo=pigment*mix(.87,weave*.81,painted?.47:.96);
    coat=texture2D(marcenaria_nR,coord).rgb;
    gloss=(painted?.41:.32)+.58*(coat.b-.5);strength=.78;
  }else if(k==3.){
    vec3 base=texture2D(parede_base,coord).rgb;
    albedo=pigment*(.395+base*1.41);
    coat=texture2D(parede_nR,coord).rgb;gloss=.84;strength=.66;
  }else if(k==2.||k==5.||k==14.){
    coord=k==5.?metric.xz*.038:paper;
    vec3 yarn=texture2D(linho_base,coord).rgb;
    float fiber=clamp(lum(yarn)*2.44,.33,1.55);
    albedo*=fiber;
    if(k==5.)albedo=mix(albedo,vec3(lum(albedo)),.13)*.88;
    coat=texture2D(linho_nR,coord).rgb;gloss=.84;strength=1.38;
  }else if(metal){
    coord=paper;
    coat=texture2D(marcenaria_nR,coord*1.9).rgb;
    gloss=.235+.49*(coat.b-.5);strength=.36;
  }else if(k==4.||k==6.||k==8.){
    coat=texture2D(parede_nR,coord).rgb;gloss=.33;strength=.34;
    if(k!=8.){
      vec2 grout=abs(fract(2.*paper)-.5);
      float rim=smoothstep(.462,.498,max(grout.x,grout.y));
      gloss+=.38*rim;
      albedo*=1.-.29*rim;
    }
  }else if(k==0.){
    gloss=.315;
    coat=texture2D(parede_nR,coord).rgb;strength=.19;
  }
  gloss=clamp(gloss,.145,.96);
  vec3 N=relief(face,metric,coord,(coat.rg-.502)*strength);
  vec3 R=reflect(-V,N);
  float f=pow(1.-sat(dot(N,V)),4.);
  vec3 baked=max(vec3(.0),(pow(vec3(181.),texture2D(radiance,lm).rgb)-1.)/12.);
  bool lounge=metric.z> -123.;
  bool outside=lounge&&metric.x>456.;
  vec3 toLamp=(outside?vec3(867.,152.,180.):lounge?vec3(-225.,153.,94.):vec3(304.,152.,-400.))-metric;
  float lampRange=dot(toLamp,toLamp);
  vec3 lamp=normalize(toLamp);
  vec3 windowSide=normalize(vec3(445.,155.,lounge?28.:-465.)-metric);
  vec3 windowRear=normalize((lounge?vec3(-451.,164.,87.):vec3(266.,176.,-805.))-metric);
  float sunVis=mapa==1.?0.:sunlight(metric,face);
  float hit=sunVis*max(0.,dot(N,sun));
  float kitchen=outside?0.:lounge?1.:smoothstep(63.,91.,metric.x);
  float coatHit=clamp(1.+dot(N-face,mix(windowRear,windowSide,smoothstep(-710.,-448.,metric.z)))*1.9,.4,1.61);
  vec3 key=baked*vec3(.331,.35,.435);
  // Reforçar o recorte do sol sem repetir o termo difuso do bake.
  key=mix(key,max(key*.52,gold*(hit*2.68)),smoothstep(.03,.33,hit));
  key+=vec3(.028,.033,.052);
  if(outside){
    // Reter as sombras de contato do Cycles sob o recorte das árvores.
    key=mix(key*.58+vec3(.09,.138,.19),key*.93+gold*.52,sunVis);
  }
  key=key*coatHit;
  vec3 c=albedo*key;
  float weight=pow(1.-gloss,1.46);
  float glint=blinn(N,V,sun,gloss)*sunVis;
  vec3 stain=mix(vec3(1.),albedo,metal?.89:.035);
  vec3 rim=gold*(1.27*glint+blinn(N,V,lamp,gloss)*18200./(lampRange+1200.));
  rim+=cool*(blinn(N,V,windowRear,gloss)*.56+blinn(N,V,windowSide,gloss)*.45)*kitchen;
  vec3 sheen=stain*rim*weight*(metal?.72:.238);
  if(metal){
   vec3 incident=exterior(R,4.25+gloss*2.);
   vec3 bands=vec3(.15,.14,.14)+incident*(.21+f*.36)+gold*pow(sat(dot(R,lamp)),18.)*3.;
   c=albedo*(bands+key*.36)+.13*key*f;
  }else{
   c+=vec3(.078,.094,.119)*f*weight;
  }
  c+=sheen*clamp(lum(key)*1.66,.22,1.2);
  if(flooring&&passagem>.5){
    vec4 q=vidroVP*vec4(metric,1.);
    vec2 uv=q.xy/q.w*.5+.5;
    vec2 wobble=vec2(dot(N-face,vec3(.7,0.,.5)),N.z-face.z);
    uv+=wobble*vec2(.033,.081);
    float mip=clamp(.35+gloss*5.+length(cameraPosition-metric)*.0025,1.,5.);
    vec3 env=textureLod(reflexo,uv,mip).rgb*.69+textureLod(reflexo,uv,mip+1.5).rgb*.31;
    float varnish=clamp(.115+.57*pow(1.-sat(dot(face,V)),3.),.06,.61);
    c+=min(env,vec3(2.89))*varnish*max(.21,1.38-2.*gloss)*vec3(.87,.945,1.);
  }
  // Os apoios medem só alguns centímetros. Suavizar o contato subtexel no tapete.
  if(k==5.&&metric.x>170.){
    vec2 p=metric.xz;
    vec2 foot1=abs(p-vec2(302.,-289.))-vec2(35.,16.);
    vec2 foot2=abs(p-vec2(304.,-400.))-vec2(45.,58.);
    vec2 foot3=abs(vec2(abs(p.x-305.)-85.,p.y+(p.x<305.?390.:408.)))-vec2(19.,21.5);
    float foot=min(dot(foot1,foot1),min(dot(foot2,foot2),dot(foot3,foot3)));
    c*=1.-.57*exp(-foot*.075)-.22*exp(-foot*.007);
  }
  if((flooring||k==5.||k==16.||k==17.||k==8.&&outside)&&onde.y<45.){
    vec2 dp=metric.xz-onde.xz;
    vec2 cat=vec2(dot(dp,rumo.xz),dot(dp,vec2(-rumo.z,rumo.x)));
    float edge=exp(-square((cat.x+4.)/26.)-square(cat.y/9.));
    vec2 trail=dp+vec2(21.,-13.);
    float shadow=exp(-square(dot(trail,rumo.xz)/24.)-square(dot(trail,vec2(-rumo.z,rumo.x))/13.));
    c*=1.-(.65*edge+shadow*.5*hit)*exp(-abs(onde.y-metric.y)*.052);
  }
  if(k==9.){
    vec3 sky=exterior(-V,1.35);
    c=sky*1.61+vec3(.19,.38,.63);
  }else if(k==10.){
    c=vec3(6.2,2.3,.5)*pigment+vec3(2.,.9,.2);
  }else if(k==12.||k==15.){
    c=albedo*.48+exterior(R,4.4)*.31+f*.3+.12;
  }
  if(mapa>.5)c=albedo*(.44+key*.62);
  if(passagem>=0.&&mapa<.5){
    float d=length(metric-cameraPosition);
    float dust=0.;
    if(cameraPosition.x>5.&&metric.x>66.&&cameraPosition.z<10.){
     float range=min(500.,d);
     for(int i=0;i<12;i++){
      vec3 p=cameraPosition-V*range*((float(i)+.45)/12.);
      float z=p.z-(455.-p.x)*.666667;
      float inside=smoothstep(-598.,-547.,z)*(1.-smoothstep(-387.,-336.,z));
      dust+=inside*shaft(p,.00023);
     }
     c+=vec3(.998,.608,.325)*dust*range*.000015;
    }
    if(lounge){
     c+=vec3(1.,.38,.074)*(.71*halo(metric,-V,vec3(-225.,155.,94.),19.)+.36*halo(metric,-V,vec3(-402.,97.,255.),13.));
     if(outside)c+=vec3(1.,.36,.07)*(.54*halo(metric,-V,vec3(867.,152.,180.),14.)+.54*halo(metric,-V,vec3(867.,152.,-32.),14.));
    }
    c+=vec3(.76,.32,.078)*halo(metric,-V,vec3(304.,151.,-400.),17.);
    c+=vec3(.93,.36,.093)*halo(metric,-V,vec3(153.,175.,-772.),13.)*.4;
    c=mix(c,vec3(.139,.202,.291),smoothstep(260.,1100.,d)*.24);
  }
  gl_FragColor=vec4(passagem<0.?min(c,vec3(6.)):film(c),alpha);
  #include <colorspace_fragment>
 }
`


