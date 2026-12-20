"""Obter mapas CC0 e verificar os bytes contra o catálogo da Poly Haven."""
from pathlib import Path
import requests, hashlib, json, concurrent.futures
wd=Path(__file__).resolve().parent/"materiais"
wd.mkdir(exist_ok=True)
headers={"User-Agent":"Morgana-local-material-study/1.0"}
sets=dict(tabuas=('wooden_floor_02','2k'),marcenaria=('fine_grained_wood','1k'),parede=('white_plaster_02','1k'),linho=('rough_linen','1k'),grama=('leafy_grass','1k'),tijolo=('brick_pavement_04','1k'),parque=('autumn_forest_04','1k'))
def get(name):
 slug,size=sets[name]
 j=requests.get("https://api.polyhaven.com/files/"+slug,headers=headers,timeout=22)
 j.raise_for_status()
 data=j.json()
 entries={}
 for f in (['hdri'] if name=='parque' else ['Diffuse','nor_gl','Rough']):
  ext='hdr' if name=='parque' else 'jpg'
  info=data[f][size][ext]
  path=wd/(name+'_'+f+'.'+ext)
  if not path.exists() or hashlib.md5(path.read_bytes()).hexdigest()!=info['md5']:
   r=requests.get(info['url'],headers=headers,timeout=50)
   r.raise_for_status()
   assert hashlib.md5(r.content).hexdigest()==info['md5'],path
   path.write_bytes(r.content)
  entries[path.name]=info
  print(path.name,path.stat().st_size,flush=True)
 return {'id':slug,'licence':'CC0','source':'https://polyhaven.com/a/'+slug,'maps':entries}
with concurrent.futures.ThreadPoolExecutor(3) as e:
 result=list(e.map(get,sets))
(wd/'fontes.json').write_text(json.dumps(result,indent=2),encoding='utf-8')

