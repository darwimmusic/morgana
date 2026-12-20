import {Vida,Avisos} from './vida.js'
import {pontos,inicioCasa,localDaCasa,vistas} from './planta.js'
import {interfaceCasa,feedback,balao} from './casa-ui.js'
import {luzPiso} from './lar.js'
import {Expressao} from './expressao.js'
import * as T from 'three'
import {Rig,V,mix,S,sat} from './rig.js'
import {Circuit,surfaces,wrap,clamp} from './percurso.js'
import {texturasCasa} from './superficies.js'
import {room} from './sala.js'
import {skeleton} from './raiox.js'
import {Descanso} from './descanso.js'
import {AudioGata} from './som.js'
import {loadModel,coat} from './casaco.js'
import {face} from './rosto.js'
const {sin,cos,abs,exp,min,max,sqrt,PI}=Math
const $=q=>document.querySelector(q),$$=q=>Array.from(document.querySelectorAll(q))
const title={idle:'Em pé',walk:'Caminhando',turn:'Virando',reverse:'Recuando',drop:'Descendo',run:'Correndo',claw:'Escalando o sisal',climb:'Subindo',jump:'Saltando',sit:'Sentada',lie:'Deitada',groom:'Tomando banho'}
let seed=3381424
const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
async function start(){
 const canvas=$('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 renderer.debug.onShaderError=(gl,p,a,b)=>{throw Error([gl.getProgramInfoLog(p),gl.getShaderInfoLog(a),gl.getShaderInfoLog(b)].join(' '))}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.48,6500)
 const actor=new T.Group(),rig=new Rig(),game=new Circuit(),rest=new Descanso(),audio=new AudioGata()
 scene.add(actor);actor.rotation.order='YXZ'
 const uniforms={alertHair:{value:0},joint:{value:rig.m},elapsed:{value:0},pace:{value:0},turn:{value:0},accel:{value:0}}
 const src=await loadModel($('#asset').textContent.trim());$('#asset').remove()
 const strands=coat(actor,src,uniforms,rnd)
 seed=1145035328
 const expressions=face(actor,rig,src,rnd)
 actor.add(rest.tongue)
 const anim=new Expressao(),life=new Vida(),interiorMap=await luzPiso(),indicate=interfaceCasa()
 actor.add(anim.root)
 const xray=skeleton(actor,rig),stage=room(scene,renderer,interiorMap,await texturasCasa(renderer))
 const alerts=new Avisos(),showNeed=balao()
 let care=false,infoUntil=0
 const canvasKeys=new Set(),keys=(...ks)=>ks.some(k=>canvasKeys.has(k))
 let lastSide=1,jumpButton=null
 const poses=$('#poses'),manual=$('#manual')
 const slots=['auto','idle','sit','groom','lie'],listeners=[]
 let time=0,paused=false,rate=1,xOn=false,wide=false,theta,elev,az,el,zoom,zWant,look,last,frame=0,queue=null,pointed=null,toast=0,tip=0,current='idle',animRequest
 let cursor=false,previousMouse=null,unlocking=false
 const locked=()=>document.pointerLockElement===canvas
 const cursorMode=()=>cursor||paused||wide||manual.open||!poses.hidden
 let center=V(),dist=0,presentation=0
 function on(obj,k,f,opts){obj.addEventListener(k,f,opts);listeners.push(()=>obj.removeEventListener(k,f,opts))}
 function text(q,v){const n=typeof q==='string'?$(q):q;if(n.textContent!==v)n.textContent=v}
 function say(msg,seconds=2.4){text('#message',msg);$('#message').hidden=false;toast=performance.now()+seconds*1000}
 function fit(){
  renderer.setPixelRatio(min(1.8,max(1,devicePixelRatio),sqrt(3600000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 }
 function buttons(){
  syncMouse()
  for(let [s,v] of [['#xray',xOn],['#wide',wide],['#pause',paused],['#slow',rate!==1],['#sound',audio.mute],['#rest',!poses.hidden]])$(s).setAttribute('aria-pressed',String(v))
  $('#pause path').setAttribute('d',paused?'M7 5L18 12L7 19Z':'M8 5V19M16 5V19')
  $('#sound path').setAttribute('d',audio.mute?'M4 9h4l5-5v16l-5-5H4zM17 9l5 6M22 9l-5 6':'M4 9h4l5-5v16l-5-5H4zM16 8q4 4 0 8M19 5q7 7 0 14')
  text('#slow',rate===1?'1×':'0,35×')
  $$('[data-rest]').forEach(b=>b.setAttribute('aria-pressed',String(rest.mode===b.dataset.rest)))
 }
 function reset(){
  const origin=vistas[location.hash.slice(1)]||inicioCasa
  game.reset();game.motion.world.set(origin.x,0,origin.z);game.motion.heading=origin.heading;game.sync();life.reset();life.out=origin.x>450;anim.reset();rest.reset()
  care=false;infoUntil=0;time=0;rate=1;frame=0;canvasKeys.clear()
  presentation=origin.z<0?1:0;dist=0;theta=az=PI-game.heading-.095+.33*presentation;elev=el=origin.z<0?.067:.16;zoom=zWant=1;look=-.08;paused=xOn=wide=false
  cursor=false;alerts.reset();cancel();following=true;toast=0;tip=performance.now()+8200;poses.hidden=true;buttons();last=performance.now()
 }
 function choosePose(v){
  if(game.active)return
  canvasKeys.clear();cancel();paused=false;game.sync()
  life.stop();rest.select(v);poses.hidden=true
  if(v!=='auto'){wide=false;zWant=.54}
  else zWant=1
  buttons()
 }
 function command(k){
  switch(k){
   case 'KeyQ':care=!care;infoUntil=0;break
   case 'KeyX':xOn=!xOn;if(xOn)say('Rig de animação · 42 ossos');break
   case 'KeyP':paused=!paused;canvasKeys.clear();cancel();break
   case 'KeyT':presentation=0;following=true;wide=cursor=false;zWant=1;break
   case 'Tab':cursor=!cursor;break
   case 'KeyV':zWant=zWant<.77?1:.43;wide=false;break
   case 'KeyF':wide=!wide;if(!wide)zWant=1;break
   case 'KeyI':poses.hidden=!poses.hidden;break
   case 'KeyN':audio.mute=!audio.mute;break
   case 'KeyL':rate=rate===1?.35:1;break
   case 'KeyR':reset();break
   case 'KeyH':document.body.classList.toggle('clean');break
   case 'KeyM':audio.voice();break
   case 'Slash':manual.showModal();canvasKeys.clear();cancel();break
   case 'KeyC':{
    if(paused||game.active?.air)return
    cancel();rest.select('auto');poses.hidden=true
    if(!game.grip())say('Aproxime-se do pufe ou do sisal.')
    else if(game.active&&!game.active.release)say('W sobe · S desce · Solte para parar · C solta as patas',2.9)
    break
   }
  }
  buttons()
 }
 let marks=[],pointer=null,following=true
 const pins=surfaces.map(s=>{
  const mark=document.createElement('div')
  mark.className='pin';mark.hidden=true
  mark.innerHTML='<span></span><b></b>'
  mark.lastChild.textContent=s.name
  $('#pins').appendChild(mark)
  return mark
 })
 function cancel(){
  queue=pointed=pointer=null
 }
 function syncMouse(){
  if(document.body.classList.contains('cursor')!==cursorMode()){
   previousMouse=null;pointer=pointed=null
  }
  document.body.classList.toggle('cursor',cursorMode())
  text('#mouseLabel',cursorMode()?'Câmera':'Cursor')
  if(cursorMode()&&locked()){
   unlocking=true;document.exitPointerLock()
  }
 }
 function captureMouse(){
  if(locked()||cursorMode()||!canvas.requestPointerLock)return
  // A captura é opcional. O movimento sobre a tela também funciona sem ela.
  try{canvas.requestPointerLock()?.catch(()=>{previousMouse=null})}
  catch{previousMouse=null}
 }
 function mouseMotion(e){
  if(manual.open||document.hidden||paused||wide||!poses.hidden)return
  if(cursor){
   if(abs(e.movementX)+abs(e.movementY)>1&&pat(e.clientX,e.clientY)){pointer=null;return}
   const hit=marks.find(o=>Math.hypot(o.x-e.clientX,o.y-e.clientY)<18)
   pointer=hit?{x:e.clientX,y:e.clientY,id:hit.plan.s.id}:null
   return
  }
  const prev=previousMouse
  previousMouse={x:e.clientX,y:e.clientY}
  if(!prev&&!locked())return
  const dx=locked()?e.movementX:e.clientX-prev.x
  const dy=locked()?e.movementY:e.clientY-prev.y
  if(!dx&&!dy)return
  following=false;presentation=0
  const sensitivity=.00425*mix(.55,1,sat(zoom))
  az=wrap(az+dx*sensitivity)
  el=clamp(el+dy*sensitivity*.84,-.275,1.36)
 }
 function jumpKey(button){
  if(paused||manual.open)return
  const a=game.active
  if(a){
   if(a.kind==='climb'&&a.time<.2)game.clearGrip(a.fromSurface)
   else if(a.fall&&a.free&&a.time<a.wind+.045){
    // Pequena tolerância ao apertar Espaço na saída da borda.
    game.active=null;game.body=null;game.motion.pose=a.old
   }
   else if(!a.air||a.time<a.wind+a.path.air-.14)return
  }
  // O teclado só usa a assistência se o mouse entrou na marca alta.
  const high=pointer&&marks.find(o=>o.plan.s.id===pointer.id&&Math.hypot(o.x-pointer.x,o.y-pointer.y)<19)
  queue={target:high?.plan||null,shift:keys('ShiftLeft','ShiftRight'),button}
  pointer=pointed=null
  rest.select('auto');poses.hidden=true;tip=toast=0
  buttons()
 }
 function guides(){
  for(const el of pins)el.hidden=true
  marks=[];pointed=null;canvas.style.cursor=''
  if(!cursor||wide||paused||game.active||queue||manual.open||!poses.hidden||zoom<.71||document.body.classList.contains('clean')){
   pointer=null;return
  }
  for(const plan of game.highTargets()){
   const p=screen(plan.q)
   if(!p.inside||p.y<54||p.y>innerHeight-66)continue
   if(!stage.pick.find(o=>o.userData.surface===plan.s)?.parent.visible)continue
   marks.push({...p,plan})
   const el=pins[plan.s.id]
   const over=pointer&&pointer.id===plan.s.id&&Math.hypot(pointer.x-p.x,pointer.y-p.y)<19
   if(over)pointed=plan
   el.hidden=false
   el.style.left=p.x+'px';el.style.top=p.y+'px'
   el.classList.toggle('chosen',!!over)
  }
  if(!pointed)pointer=null
  else canvas.style.cursor='crosshair'
 }
 function screen(pt){
   let n=pt.clone().project(camera)
   return {x:(n.x+1)*innerWidth/2,y:(1-n.y)*innerHeight/2,inside:n.z<1&&n.z> -1&&abs(n.x)<.97&&abs(n.y)<.95}
 }
 function pat(x,y){
  if(wide||game.active||paused||game.motion.speed>.04||!poses.hidden||life.act)return false
  for(const j of [1,2,3,4,5]){
   const p=V().setFromMatrixPosition(rig.bind[j]).applyMatrix4(rig.m[j]).applyMatrix4(actor.matrixWorld)
   const q=screen(p),r=innerHeight*(j===5?7.4:8.6)/max(9,p.distanceTo(camera.position))
   if(q.inside&&Math.hypot(q.x-x,q.y-y)<r){
    life.stroke(x>=q.x?1:-1);infoUntil=performance.now()+1800
    return true
   }
  }
  return false
 }
 function ctl(){
  for(const [id,k] of Object.entries({voice:'KeyM',xray:'KeyX',rest:'KeyI',wide:'KeyF',pause:'KeyP',home:'KeyR',help:'Slash',sound:'KeyN',slow:'KeyL'}))
   on($('#'+id),'click',()=>command(k))
  on($('#close'),'click',()=>manual.close())
  on(manual,'close',syncMouse)
  for(const b of $$('#care [data-v]'))on(b,'click',()=>{
   if(!wide&&!paused)alerts.preview(b.dataset.v,life.now)
   b.blur()
  })
  on(window,'resize',fit)
  on(window,'pointerdown',()=>audio.unlock(),{capture:true})
  on(window,'keydown',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||manual.open)return
   if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
   if(e.repeat)return
   audio.unlock()
   const k=e.code
   canvasKeys.add(k)
   if(k==='KeyD'||k==='ArrowRight')lastSide=-1
   if(k==='KeyA'||k==='ArrowLeft')lastSide=1
   if(/^Digit[0-4]$/.test(k)){choosePose(slots[Number(k.at(-1))]);return}
   if(k==='Escape'){cursor=true;cancel();poses.hidden=true;buttons();return}
   if(k==='Tab'&&(paused||wide||!poses.hidden))return
   if(['ArrowUp','ArrowDown','KeyS','KeyW','KeyA','KeyD','ArrowRight','ArrowLeft','ShiftLeft','ShiftRight'].includes(k)){
    paused=false;poses.hidden=true;tip=0
    if(rest.mode!=='auto'){rest.select('auto');zWant=1}
   }
   if(k==='KeyE'&&!paused&&!game.active){
    // Um toque rápido pode começar e acabar antes do próximo quadro.
    canvasKeys.add('interactOnce')
    rest.select('auto');poses.hidden=true;infoUntil=performance.now()+2800;buttons()
   }
   if(k==='Space'||k==='KeyJ')jumpKey(k)
   else command(k)
  })
  on(window,'keyup',e=>canvasKeys.delete(e.code))
  on(window,'blur',()=>{canvasKeys.clear();previousMouse=null;cancel()})
  on(document,'visibilitychange',()=>{last=performance.now();if(document.hidden)audio.ctx?.suspend();else audio.ctx?.resume()})
  for(let b of $$('[data-rest]'))on(b,'click',()=>choosePose(b.dataset.rest))
  on(canvas,'pointerleave',()=>{previousMouse=null;pointer=pointed=null})
  on(canvas,'contextmenu',e=>{e.preventDefault();cancel()})
  on(document,'pointerlockchange',()=>{
   if(!locked()&&!unlocking)cursor=true
   unlocking=false;syncMouse()
  })
  on(canvas,'click',e=>{
   if(!poses.hidden){poses.hidden=true;buttons();return}
   if(e.button===0)captureMouse()
  })
  on(canvas,'mousemove',mouseMotion)
  on(canvas,'pointermove',e=>{if(e.pointerType==='touch')mouseMotion(e)})
  on(canvas,'pointerup',e=>{if(e.pointerType==='touch')previousMouse=null})
  on(canvas,'wheel',e=>{
    e.preventDefault();wide=false
    zWant=clamp(zWant*exp(clamp(e.deltaY,-146,146)*.0014),.171,2.14);buttons()
  },{passive:false})
 }
 function hud(){
  const a=game.active,k=game.name
  current=k==='idle'?rest.state:k
  const now=performance.now(),grip=game.gripPoint(),climbing=a&&!a.air
  const hint=indicate(game,life,screen,care||wide||!!life.act||now<infoUntil||!!life.mode,wide,paused,title[current])
  $('#message').hidden=now>toast
  $('#hint').hidden=(!hint&&!pointed&&now>tip&&!grip&&!climbing)||!!a?.air||wide||!poses.hidden
  text('#hint',climbing?'W sobe · S desce · C solta':pointed?'Espaço para saltar até '+pointed.s.name:hint||(
    grip?(grip==='down'?'C e S para descer pelo sisal':grip==='climb'?'Avance para subir no pufe':'Avance até o sisal para subir'):
    'WASD para explorar  ·  Mouse gira a câmera  ·  F abre a planta'))
 }
 function draw(dt){
  const delta=(paused||document.hidden||manual.open)?0:dt*rate
  const left=keys('KeyA','ArrowLeft'),right=keys('KeyD','ArrowRight')
  const turn=left&&right?lastSide:Number(left)-Number(right)
  const run=keys('ShiftLeft','ShiftRight')
  const axis=Number(keys('KeyW','ArrowUp'))-Number(keys('KeyS','ArrowDown'))
  const m=game.motion
  const beforeHeading=m.heading
  const wants=queue!==null||!!game.active||!!axis||!!turn
  const press=canvasKeys.delete('interactOnce')
  life.pre(game,delta,press||keys('KeyE'),!!wants,rest.blend<.01)
  const steps=Math.ceil(delta*120)
  for(let i=0;i<steps;i++){
   const h=delta/steps
   if(rest.blend<.01&&!life.act){
    if(queue&&!game.active){
     jumpButton=queue.button
     if(!queue.target||!game.jump(queue.target))game.freeJump(axis,turn,queue.shift||run)
     queue=null
    }
    game.move(h,axis,turn,run,keys(jumpButton))
   }
   time+=h
   const rel=wrap(theta+game.heading)
   const target=game.active?0:-clamp(sin(rel)*1.08,-.876,.876)
   look=mix(look,target,1-exp(-h*2.95))
  }
  const a=game.active,body=game.body,phase=m.phase
  actor.position.copy(game.p);actor.rotation.set(0,m.heading,game.roll,'YXZ')
  const litterHeight=max(0,1-Math.pow(Math.hypot(game.p.x-pontos.areia.x,game.p.z-pontos.areia.z)/35,4))
  if(!game.surface.id&&!a)actor.position.y+=3.15*litterHeight
  rig.pose(time,phase,m.speed,life.mode?0:look,m.turn,body?.pose||m.pose,m.run,body)
  rest.apply(rig,delta,!wants&&!life.act&&(!life.mode||life.mode==='pet')&&m.speed===0&&m.rest>.4,clamp(look*1.24,-1.09,1.09))
  if(rest.mode==='auto'&&$('[data-rest=auto]').getAttribute('aria-pressed')!=='true')buttons()
  anim.apply(rig,delta,life.mode,life.side);uniforms.alertHair.value=anim.fur
  life.post(game,delta,anim)
  xray(xOn);expressions(time)
  uniforms.elapsed.value=time;uniforms.turn.value=m.turn
  uniforms.pace.value=m.speed+.58*m.run+.62*(body?.active||0);uniforms.accel.value=m.accel
  if(!following&&turn&&!wide)az=wrap(az-wrap(m.heading-beforeHeading))
  const indoor=1
  if(following&&!wide){
   if(wants||presentation<1)presentation*=exp(-dt*3.8)
   const desired=PI-game.heading-.095+.33*presentation
   az+=wrap(desired-az)*(1-exp(-dt*(a?.air?8:turn?15:11)))
   el=mix(el,.43-.27*indoor-.093*presentation,1-exp(-dt*4))
  }
  const ease=1-exp(-dt*(!following?30:turn?23:15))
  theta+=wrap(az-theta)*ease;elev=mix(elev,el,ease);zoom=mix(zoom,zWant,ease)
  const pos=game.p,near=S((.93-zoom)/.46),focus=S((.45-zoom)/.25)
  const tgt=pos.clone()
  const lookAt=rig.head.clone().applyQuaternion(actor.quaternion).add(pos)
  const above=game.surface.id===3||a?.kind==='claw'
  let extra=above?1.18:1
  const trail=following
  const lead=(1-near)*(trail?(m.velocity<0?12:32+12*m.run-abs(m.turn)*(axis?8:18)):7)
  tgt.x+=cos(game.heading)*lead;tgt.z-=sin(game.heading)*lead
  const fov=42+(wide?0:(10+4*presentation)*indoor*(1-near))
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  let height=above?42:21+16*indoor
  if(a?.kind==='climb')tgt.y+=body?.camera||0
  if(a?.air){
   const apex=max(0,pos.y-max(a.from.y,a.q.y))
   tgt.y-=apex*.55
   extra=max(extra,1+min(.32,a.d/510))
   if(trail){
    tgt.x+=.13*(a.q.x-pos.x);tgt.z+=.13*(a.q.z-pos.z)
    tgt.y+=(a.fall?.27:.16)*(a.q.y-pos.y)
   }
  }
  tgt.y+=mix(height,rest.state==='lie'?12:18.5,near)
  tgt.lerp(lookAt,focus)
  if(wide)tgt.set(295,5,-248)
  const targetDist=wide?max(1770,2310/camera.aspect):max(177,183/camera.aspect)*zoom*mix(extra,1,near)
  const cameraA=wide?PI/2:theta,cameraE=wide?1.53:elev
  const smooth=dist?1-exp(-dt*(a?.air?12:10)):1
  const y=center.y
  center.lerp(tgt,smooth)
  center.y=mix(y,tgt.y,dist?1-exp(-dt*(a?.air?9:7)):1)
  dist=mix(dist,targetDist,dist?1-exp(-dt*6):1)
  camera.position.copy(center).addScaledVector(V(cos(cameraA)*cos(cameraE),sin(cameraE),sin(cameraA)*cos(cameraE)),dist)
  // Ao olhar para cima, a câmera chega perto do piso e o alvo sobe.
  // Evita atravessar o chão ou a superfície de apoio da Morgana.
  const aim=center.clone()
  const lower=Math.max(8,center.y-13)
  if(!wide&&camera.position.y<lower){
   aim.y+=lower-camera.position.y;camera.position.y=lower
  }
  camera.lookAt(aim);camera.updateMatrixWorld(true)
  stage.update(camera,game,actor,rig,life,time,wide)
  guides();hud()
  const available=!game.active&&!game.chain&&m.run<.35&&!life.mode&&!life.act&&
    !wide&&!manual.open&&!document.hidden&&!document.body.classList.contains('clean')
  const alert=paused?alerts.current:alerts.update(life,available)
  showNeed(available?alert:null,life.now,rig,actor,camera,screen)
  stage.trail(pointed?.path.points)
  stage.reflection?.(camera,game,actor,wide,xOn,time)
  for(const e of game.events){
   audio.cue(e)
   if(e==='parkour'||e==='streak'){
    audio.cue(e==='parkour'?'collect':'finish')
    say(e==='streak'?'Sete prateleiras seguidas!':game.surface.name+'  ·  Sequência '+game.chain,1.5)
   }
   if(e==='collect')say(game.surface.name+'  ·  '+game.visited.size+' de 6',1.21)
   if(e==='finish')say('Percurso completo! A janela é sua, Morgana.',5)
  }
  game.events.length=0
  feedback(life,audio,say,time,delta)
  audio.update(!delta,life.mode==='pet'||rest.blend>.62&&rest.state!=='groom')
  renderer.render(scene,camera);frame++
 }
 fit();reset();ctl();draw(0)
 $('#load').hidden=true
 window.morgana={state:()=>({frame,time,materials:stage.telemetry?.(),room:localDaCasa(game.p),mapSize:interiorMap.image.width,life:life.info(),mood:anim.state,fur:anim.fur,hit:anim.hit,licking:anim.lick,light:interiorMap.image.width,bodySpot:screen(V(0,21,0).applyMatrix4(actor.matrixWorld)),near:life.closest(game)?.id,chain:game.chain,best:game.best,shelves:game.shelves.size,world:game.p.toArray(),heading:game.heading,action:current,level:game.surface.name,visited:[...game.visited],
  complete:game.finish,rest:rest.mode,pose:rest.state,blend:rest.blend,lick:rest.tongue.visible,rate,paused,xray:xOn,wide,zoom,yaw:theta,feet:rig.feet,visibility:stage.visibility(),
  cursor:cursorMode(),locked:locked(),cameraY:camera.position.y,notice:alerts.current?.id||null,
  jumpPreview:pointed&&{distance:pointed.d,height:pointed.path.peak,end:pointed.q.toArray(),name:pointed.s.name},lastJump:game.lastJump,grip:game.gripPoint(),climbing:game.active&&!game.active.air?game.active.time/game.active.end:null,velocity:game.motion.velocity,ready:true,strands,bones:rig.bones.length,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,
  targets:surfaces.slice(1).map(s=>({name:s.name,...screen(V(s.x,s.y,s.z))})),audio:audio.ctx?.state,clips:Object.keys(audio.buf),meow:audio.notes,muted:audio.mute,following,pitch:elev,marks:marks.map(o=>({name:o.plan.s.name,x:o.x,y:o.y})),target:pointed?.s.name,free:!!game.active?.free,phase:game.active?.state,roll:game.roll,head:screen(rig.head.clone().applyQuaternion(actor.quaternion).add(game.p))})}
 last=performance.now()
 function loop(now){let dt=clamp((now-last)/1000,0,.06);last=now;draw(dt);animRequest=requestAnimationFrame(loop)}
 animRequest=requestAnimationFrame(loop)
 on(window,'pagehide',evt=>{
  if(evt.persisted)return
  cancelAnimationFrame(animRequest);listeners.forEach(f=>f());audio.dispose()
  scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});renderer.dispose()
 })
}
start().catch(e=>{console.error(e);$('#load').hidden=false;$('#load').textContent='É necessário WebGL 2 no Chrome ou Edge. '+e.message})


