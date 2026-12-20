import {pontos,localDaCasa} from './planta.js'
import {V,S} from './rig.js'
import {via} from './percurso.js'
import {estado,duracaoAviso} from './vida.js'
const $=q=>document.querySelector(q)
const text=(s,v)=>{const el=$(s);if(el.textContent!==v)el.textContent=v}
// O relógio é o da simulação, inclusive na pausa e na câmera lenta.
export function balao(){
 const el=$('#need'),art=$('#need use')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const names={hunger:'Fome',thirst:'Sede',stress:'Estresse',litter:'Caixa de areia'}
 const head=V()
 return (note,now,rig,actor,camera,screen)=>{
  if(!note){el.hidden=true;return}
  head.copy(rig.head).applyMatrix4(actor.matrixWorld)
  const p=screen(head)
  const radius=innerHeight*13.8/Math.max(12,head.distanceTo(camera.position))
  const y=p.y-radius-11
  if(!p.inside||y<81||p.x<34||p.x>innerWidth-34){el.hidden=true;return}
  const {id,start}=note
  if(el.dataset.id!==id){
   el.dataset.id=id
   el.setAttribute('aria-label',names[id])
   art.setAttribute('href','#n-'+id)
  }
  const t=now-start,enter=S(t/.24),out=S((duracaoAviso-t)/.36)
  const bob=reduced.matches?0:Math.sin(4.1*t)
  const scale=reduced.matches?1:.78+.22*enter+.07*Math.sin(13*t)*Math.exp(-3*t)+.025*bob
  const angle=reduced.matches?0:id==='stress'?Math.sin(24*t)*4:id==='hunger'?bob*4:id==='litter'?-bob*6:0
  art.setAttribute('transform','rotate('+angle+' 30 27) translate(0 '+(id==='thirst'?bob*1.9:0)+')')
  el.style.transform='translate3d('+p.x+'px,'+(y+3*bob)+'px,0) translate(-50%,-100%) scale('+scale+')'
  el.style.opacity=enter*out
  el.hidden=false
 }
}
export function interfaceCasa(){
 const labels=Object.entries({Cozinha:{x:258,z:-667},Copa:{x:272,z:-374},Hall:{x:-227,z:-214},Quarto:{x:-278,z:-619},Banheiro:{x:-20,z:-663},Lavanderia:{x:-20,z:-402},
  Sala:{x:-226,z:60},Potes:{x:447,z:280},Caixa:pontos.areia,Sisal:{x:377,z:64},Brinquedos:{x:215,z:171},Portinha:{x:465,z:174},Quintal:{x:732,z:85},Prateleiras:{x:5,z:277},Janela:{x:212,z:-61}}).map(([name,q])=>{
  const el=document.createElement('span');el.className='local';el.textContent=name;$('#mapa').appendChild(el)
  return {el,q}
 })
 const track=[...document.querySelectorAll('.track i')],stats=[...document.querySelectorAll('#care [data-v]')]
 return (game,life,screen,info,wide,paused,label)=>{
  const name=life.mode?estado[life.mode]:label
  text('#status',paused?'Pausa':name+'  ·  '+(life.out?'Quintal':game.surface.id?game.surface.name:localDaCasa(game.p)))
  $('#goal').hidden=game.p.z< -129||game.p.x>450||wide
  const park=game.chain||via.includes(game.surface)||game.p.z>143
  text('#route',park?'Prateleiras':'Caminho da janela')
  text('#score',park?(game.chain?game.chain+' em série':game.shelves.size+' / 7'):game.visited.size+' / 6')
  track.forEach((el,j)=>{
   el.hidden=!park&&j===6
   el.classList.toggle('done',park?game.shelves.has(via[j].id):game.visited.has(j+1))
  })
  $('#care').hidden=!info||wide
  if(info)for(const el of stats){
   const v=Math.round(life[el.dataset.v])
   el.querySelector('i').style.width=v+'%';el.querySelector('small').textContent=String(v)
  }
  $('#mapa').hidden=!wide
  if(wide)for(const {el,q} of labels){
   const p=screen(V(q.x,10,q.z));el.style.left=p.x+'px';el.style.top=p.y+'px'
  }
  const n=life.closest(game),a=life.act
  return a?(['rato','bola'].includes(a.id)?a.title:'Mantenha E pressionado · '+a.title):
   life.mode==='pet'?'Carinho · Estresse '+Math.round(life.stress):
   n?((n.id==='rato'||n.id==='bola'?'E':'Segure E')+'  ·  '+n.title):
   Math.abs(game.p.x-450)<95&&Math.abs(game.p.z-192)<51?'Avance pela portinha':''
 }
}
export function feedback(life,audio,say,time,delta){
 for(const e of life.events){
  const msgs={start:'O ratinho disparou! Vá atrás dele.',caught:'Pegou o ratinho!',home:'De volta a casa',yard:'Quintal',areia:'Caixa usada',comida:'Barriguinha cheia',agua:'Sede saciada',sisal:'Relaxada'}
  if(msgs[e])say(msgs[e],1.66)
  if(e==='start'||e==='caught')audio.voice()
  else audio.cue(e==='ball'?'touch':'collect')
 }
 life.events.length=0
 if(life.mode==='scratch'&&delta&&Math.floor(time*5)!==Math.floor((time-delta)*5))audio.cue('scratch')
}

