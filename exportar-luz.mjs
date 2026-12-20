// A geometria é gerada uma única vez por fonte em JS. O GLB fica em metros.
import {writeFileSync} from 'node:fs'
import * as T from 'three'
import {mergeVertices,mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {construir,atlasSize} from './ambientes.js'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const {batches,density,charts}=construir()
const glb={asset:{version:'2.0',generator:'Morgana · Casa'},scenes:[{nodes:[]}],scene:0,nodes:[],meshes:[],materials:[{name:'Acabamento',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.65}}],accessors:[],bufferViews:[],buffers:[]}
let bytes=0,parts=[]
function buffer(arr,size,vec=false){
 const u=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength)
 const id=glb.bufferViews.length
 glb.bufferViews.push({buffer:0,byteLength:u.byteLength,byteOffset:bytes})
 const attr={bufferView:id,componentType:size===1?5125:5126,count:u.byteLength/(size*4),type:size===1?'SCALAR':'VEC'+size}
 if(vec){
  const bounds=new T.Box3().setFromBufferAttribute(new T.BufferAttribute(arr,3))
  attr.min=bounds.min.toArray();attr.max=bounds.max.toArray()
 }
 glb.accessors.push(attr);parts.push(u);bytes+=u.byteLength;return id
}
function mesh(name,g,light){
 const v=mergeVertices(g,.00001)
 const {position,normal,tint,uv}=v.attributes
 const attributes={POSITION:buffer(position.array,3,true),NORMAL:buffer(normal.array,3),COLOR_0:buffer(tint.array,3)}
 if(light){for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i));attributes.TEXCOORD_0=buffer(uv.array,2)}
 const id=glb.nodes.length
 glb.scenes[0].nodes.push(id);glb.nodes.push({name,mesh:id})
 glb.meshes.push({name,primitives:[{attributes,indices:buffer(Uint32Array.from(v.index.array),1),material:0}]})
}
for(const [id,g] of batches){
 g.deleteAttribute('st');g.scale(.01,.01,.01)
 mesh('Casa.'+id,g,true)
}
glb.buffers=[{byteLength:bytes}]
let json=Buffer.from(JSON.stringify(glb)),pad=Buffer.alloc((4-json.length%4)%4,32);json=Buffer.concat([json,pad])
const header=arr=>Buffer.from(new Uint32Array(arr).buffer)
const out=Buffer.concat([header([0x46546c67,2,28+json.length+bytes,json.length,0x4e4f534a]),json,header([bytes,0x004e4942]),...parts])
writeFileSync('estatica.glb',out)
writeFileSync('ilhas.json',JSON.stringify(charts))
writeFileSync('luz.json',JSON.stringify({atlasSize,density,meshes:glb.nodes.map(n=>n.name),bytes:out.length}))
console.log(glb.nodes.length,'grupos',density,'px/cm',out.length,'bytes')

