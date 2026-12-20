// Três miados da Morgana em um só FLAC, espaçados de 1,1 s por miados.py.
const miados=[[0,1.01],[1.1,.805],[2.2,.92]]
export class AudioGata{
 constructor(){
  this.mute=false;this.buf={};this.voices=new Set();this.notes=0;this.until=0
 }
 unlock(){
  if(this.ctx){if(this.ctx.state==='suspended'&&!document.hidden)this.ctx.resume();return}
  if(!window.AudioContext)return
  const ctx=this.ctx=new AudioContext()
  this.main=ctx.createGain();this.main.gain.value=this.mute?0:.59;this.main.connect(ctx.destination)
  this.duck=ctx.createGain();this.duck.connect(this.main)
  this.purr=ctx.createGain();this.purr.gain.value=0;this.purr.connect(this.duck)
  this.sand=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.33),ctx.sampleRate)
  let b=this.sand.getChannelData(0)
  for(let j=0;j<b.length;j++)b[j]=Math.random()*2-1
  this.ready=Promise.all(['meow','purr'].map(async name=>{
    let bytes=Uint8Array.from(atob(document.getElementById('sound-'+name).textContent.trim()),s=>s.charCodeAt(0))
    this.buf[name]=await ctx.decodeAudioData(bytes.buffer)
  })).then(()=>{
    const loop=this.loop=ctx.createBufferSource();loop.buffer=this.buf.purr;loop.loop=true;loop.connect(this.purr);loop.start()
  }).catch(()=>{this.failed=true})
 }
 update(quiet,rest){
   if(!this.ctx)return
   const t=this.ctx.currentTime
   const level=(this.mute||quiet||document.hidden)?0:.58
   if(this.level!==level){this.main.gain.setTargetAtTime(level,t,.028);this.level=level}
   let gain=rest?.68:0
   if(this.gain!==gain){this.purr.gain.setTargetAtTime(gain,t,.25);this.gain=gain}
 }
 async voice(){
  this.unlock();await this.ready
  if(!this.ctx||!this.buf.meow||this.mute||this.ctx.currentTime<this.until)return
  const t=this.ctx.currentTime,[offset,duration]=miados[this.notes%miados.length]
  this.until=t+duration
  let src=this.ctx.createBufferSource();src.buffer=this.buf.meow
  // Baixa o ronronado só durante o miado. A voz mantém a velocidade original.
  this.duck.gain.cancelScheduledValues(t)
  this.duck.gain.setTargetAtTime(.12,t,.014)
  this.duck.gain.setTargetAtTime(1,this.until-.04,.16)
  src.connect(this.main);src.start(t,offset,duration);this.notes++
  src.onended=()=>src.disconnect()
 }
 cue(id){
  if(!this.ctx||this.mute||document.hidden||this.voices.size>=8)return
  let c=this.ctx,t=c.currentTime
  const warm=id==='collect'||id==='finish'
  if(id==='land'||id==='finish'){if(id==='finish')this.voice();return}
  let src=warm?c.createOscillator():c.createBufferSource()
  const f=c.createBiquadFilter(),g=c.createGain()
  const scratch=id==='scratch',dur=warm?.31:scratch?.133:id==='touch'?.141:.074
  if(warm){src.type='sine';src.frequency.value=698.46;src.frequency.setValueAtTime(1046.5,t+.102)}
  else src.buffer=this.sand
  f.type=scratch?'bandpass':'lowpass';f.frequency.value=warm?3000:scratch?2250:id==='touch'?257:553
  const v=warm?.057:scratch?.074:id==='touch'?.35:.1
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+dur)
  src.connect(f).connect(g).connect(this.main)
  this.voices.add(src);src.onended=()=>{this.voices.delete(src);src.disconnect();f.disconnect();g.disconnect()}
  src.start();src.stop(t+dur+.01)
 }
 dispose(){this.ctx?.close()}
}
