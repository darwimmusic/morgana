import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
export async function gerar(registered){
const b=await build({absWorkingDir:process.cwd(),entryPoints:['main.js'],bundle:true,write:false,format:'iife',target:'es2021',minify:true,legalComments:'inline'})
const license='Program code only. Character Morgana and original art reserved by darwimmusic. See https://github.com/darwimmusic/morgana/blob/main/DIREITOS.md and CREDITOS.md\n'+read('LICENSE','utf8')+'\n'+read(new URL('LICENSE',import.meta.resolve('three').replace('build/three.module.js','')),'utf8')
const pack={parque:'data:application/octet-stream;base64,'+read('materiais/parque_hdri.hdr').toString('base64')}
if(registered)Object.assign(pack,registered)
else for(let mat of ['tabuas','marcenaria','parede','linho','grama','tijolo'])for(let part of ['base','nR']){
 const id=mat+'_'+part;pack[id]='data:image/jpeg;base64,'+read('materiais/'+id+'.jpg').toString('base64')
}
const html=read('index.html','utf8').replace('__MATERIAIS__',()=>JSON.stringify(pack)).replace('__INTERIOR__',()=>read('interior.bin.gz').toString('base64')).replace('__MIAU__',()=>read('miados.flac').toString('base64')).replace('__PURR__',()=>read('Cat_purring.ogg').toString('base64')).replace('__GATO__',()=>read('gato.bin.gz').toString('base64')).replace('__JS__',()=>('/*\n'+license+'\n*/\n'+b.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')))
const folder=resolve(registered?'../../outputs':'dist')
mkdirSync(folder,{recursive:true})
let out=resolve(folder,'Morgana.html')
write(out,html)
console.log(out,html.length)
}
if(process.argv[1]===fileURLToPath(import.meta.url))await gerar()


