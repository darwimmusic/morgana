// Converter normais tangentes GL e rugosidade nos três canais lineares de um mapa.
// Os arquivos originais CC0 e as escalas de conversão ficam separados.
import {execFileSync} from 'node:child_process'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('materiais/',import.meta.url)))
const call=(args,input)=>execFileSync('ffmpeg',['-loglevel','error','-nostdin','-y',...args],{input,maxBuffer:32000000})
const raw=(key,w)=>call(['-i',key+'.jpg','-vf','scale='+w+':'+w+':flags=lanczos','-pix_fmt','rgb24','-f','rawvideo','-'])
for(const [key,width,strength,mean,gain] of [['tabuas',1536,3.3,166,2.8],['marcenaria',1024,6.2,227,5],['parede',768,1.3,231,3.3],['linho',768,1.52,183,1.43],['grama',768,1.4,190,1.26],['tijolo',1024,1.45,186,1.56]]){
 const rgb=raw(key+'_nor_gl',width),r=raw(key+'_Rough',width)
 const byte=x=>Math.min(255,Math.max(0,Math.round(x)))
 for(let i=0;i<rgb.length;i+=3){
  rgb[i]=byte(128+(rgb[i]-127.5)*strength);rgb[i+1]=byte(128+(rgb[i+1]-127.5)*strength)
  rgb[i+2]=byte(128+(r[i]-mean)*gain)
 }
 call(['-f','rawvideo','-pix_fmt','rgb24','-s',width+'x'+width,'-i','-','-frames:v','1','-q:v','3','-pix_fmt','yuvj444p',key+'_nR.jpg'],rgb)
 call(['-i',key+'_Diffuse.jpg','-frames:v','1','-q:v',key==='tabuas'?'2':'3','-pix_fmt','yuvj420p',key+'_base.jpg'])
 console.log(key,read(key+'_nR.jpg').length,read(key+'_base.jpg').length)
}

