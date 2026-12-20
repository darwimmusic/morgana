"""Blender 5.3 · fonte de iluminação da casa e dois mapas difusos para o Three.js."""
from pathlib import Path
import bpy, numpy as np, gzip,json
from mathutils import Vector
wd=Path(__file__).resolve().parent
info=json.loads((wd/'luz.json').read_text(encoding='utf8'))
scene=bpy.context.scene
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene.name='Morgana | Interior e luz'
scene.unit_settings.system='METRIC'
scene.unit_settings.scale_length=1.0
scene.render.engine='CYCLES'
scene.cycles.samples=144
scene.cycles.sample_clamp_indirect=3.0
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=3
scene.render.bake.margin=2
scene.render.bake.margin_type='EXTEND'
scene.render.bake.use_clear=True
bpy.context.preferences.filepaths.save_version=0
def xyz(x,y,z):return Vector((x*.01,-z*.01,y*.01))
bpy.ops.import_scene.gltf(filepath=str(wd/'estatica.glb'),import_shading='NORMALS')
items=[o for o in scene.objects if o.type=='MESH']
assert set(o.name for o in items)==set(info['meshes']),([o.name for o in items],info['meshes'])
print('GLB importado',len(items),sum(len(o.data.polygons) for o in items),flush=True)
# As cores base do GLB são lineares por vértice. Um material comum guarda as UVs de luz.
def material(name):
 m=bpy.data.materials.new(name);m.use_nodes=True
 return m
main=material('Luz sobre pigmento')
nodes=main.node_tree.nodes;links=main.node_tree.links
base=nodes.get('Principled BSDF')
col=nodes.new('ShaderNodeVertexColor');col.location=(-650,260)
links.new(col.outputs[0],base.inputs['Base Color'])
base.inputs['Roughness'].default_value=.68
special={}
for name,cc in [('vista',(.93,1,.81,1)),('bulbo',(1,.66,.26,1)),('glass',(.5,.78,.74,1))]:
 m=material(name)
 no=m.node_tree.nodes
 shader=no.new('ShaderNodeEmission' if name!='glass' else 'ShaderNodeBsdfTransparent')
 shader.inputs[0].default_value=cc
 if name!='glass':shader.inputs[1].default_value=1.5
 m.node_tree.links.new(shader.outputs[0],no.get('Material Output').inputs['Surface'])
 special[name]=m
wing=[]
for ob in items:
 assert ob.data.color_attributes,ob.name
 ob.data.color_attributes.active_color_index=0
 ob.data.materials.clear()
 if '~' in ob.name:
  ob.data.materials.append(special[ob.name.split('~')[-1]])
  ob.hide_render=True
 else:
  ob.data.materials.append(main)
  if ob.name.startswith('Casa.'):
   assert len(ob.data.uv_layers)>0
   wing.append(ob)
assert abs(bpy.data.objects['Casa.mesa'].dimensions.z-.76)<.04 or bpy.data.objects['Casa.mesa'].dimensions.z>1
world=scene.world
world.use_nodes=True
bg=world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.32,.52,.96,1);bg.inputs[1].default_value=.66
def lamp(name,kind,point,target,power,color,size):
 l=bpy.data.lights.new(name,kind);l.energy=power;l.color=color
 if kind=='SUN':l.angle=size
 else:l.shape='DISK';l.size=size
 ob=bpy.data.objects.new(name,l);scene.collection.objects.link(ob);ob.location=xyz(*point)
 ob.rotation_euler=(xyz(*target)-ob.location).to_track_quat('-Z','Y').to_euler()
sun=(1,.555,.235);warm=(1,.49,.165);day=(.46,.68,1)
lamp('Sol de fim de tarde','SUN',(805,325,-685),(205,0,-285),4.95,sun,.029)
def area(*a):lamp(a[0],'AREA',*a[1:])
area('Clareira do quintal',(544,155,34),(226,0,128),315,day,2)
area('Luz da entrada',(426,152,269),(314,0,254),45,warm,.44)
area('Luz do salão',(-136,272,67),(-99,0,103),143,(1,.77,.51),2.45)
area('Janela da copa',(490,167,-454),(173,55,-414),247,day,2.1)
area('Janela da cozinha',(266,182,-854),(224,96,-663),236,day,1.48)
area('Mesa de jantar',(304,147,-400),(301,15,-398),50,warm,.42)
area('Cozinha',(210,265,-615),(214,0,-588),38,(1,.77,.5),1.1)
area('Fogão',(153,176,-777),(153,91,-764),20,warm,.55)
for i,h in enumerate((133,183)):
 area('Reluz '+str(i),(101,h,-415),(85,h-40,-415),6,warm,.62)
area('Hall',(-239,230,-210),(-226,0,-199),46,warm,.72)
area('Lavanderia',(-24,241,-411),(-26,36,-426),158,(1,.86,.67),.91)
area('Banheiro',(-20,226,-674),(-8,28,-649),100,(1,.89,.7),1.02)
area('Luz da pia',(49,184,-604),(-21,65,-595),29,(1,.8,.53),.39)
area('Janela do quarto',(-499,147,-525),(-178,40,-518),372,day,1.65)
area('Janela sobre a cama',(-261,188,-854),(-218,26,-642),314,day,1.4)
area('Abajur',(-381,101,-743),(-301,52,-706),36,warm,.28)
area('Corredor',(21,257,-202),(12,0,-211),29,(1,.69,.41),1.1)
area('Janela do sofá',(-493,176,89),(-180,45,90),352,day,1.8)
area('Luz sobre o sofá',(-225,153,94),(-242,0,80),64,warm,.86)
area('Canto de leitura',(-384,85,239),(-325,22,203),30,warm,.68)
area('Estante',(128,238,14),(109,85,-110),66,warm,.96)
for i,x in enumerate((-284,-168,223,334)):
 area('Gravura '+str(i),(x,216,268),(x,150,301),13,warm,.62)
for z in (-32,180):
 area('Luz da pérgola '+str(z),(850,150,z),(754,7,107),42,warm,.48)
area('Luz do jardim',(492,164,271),(544,5,212),59,warm,.44)
try:
 prefs=bpy.context.preferences.addons['cycles'].preferences
 prefs.compute_device_type='OPTIX';prefs.refresh_devices()
 for d in prefs.devices:d.use=d.type=='OPTIX'
 if any(d.use for d in prefs.devices):scene.cycles.device='GPU'
except Exception as e:print('CPU',e)
def bake(objects,material,w,h,file):
 print('CYCLES',scene.cycles.device,file,w,h,flush=True)
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0]
 im=bpy.data.images.new(file,width=w,height=h,float_buffer=True,alpha=False)
 im.colorspace_settings.name='Non-Color'
 nodes=material.node_tree.nodes
 tex=nodes.new('ShaderNodeTexImage');tex.image=im;tex.location=(-640,-40)
 nodes.active=tex
 bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'})
 buf=np.empty(w*h*4,dtype=np.float32)
 im.pixels.foreach_get(buf)
 rgb=buf.reshape((h,w,4))[:,:,:3].copy()
 print('ENERGIA',file,np.percentile(rgb,[0,15,50,80,97,100]),flush=True)
 assert np.isfinite(rgb).all() and rgb.max()>.1 and rgb.std()>.025
 # Aplicar a filtragem no domínio logarítmico por ilha do atlas.
 # As transições fortes de luz permanecem nítidas. Limites entre UVs
 # vizinhas nunca trocam amostras, mesmo nos rebordos pequenos.
 scale=181. if file=='interior' else 49.
 a=np.log1p(12*np.maximum(0,rgb))
 ids=np.zeros((h,w),np.int32)
 if file=='interior':
  for j,(x,y,c,d) in enumerate(json.loads((wd/'ilhas.json').read_text())):
   x,y=int(x),int(y)
   ids[y:y+d,x:x+c]=j+1
 else: ids.fill(1)
 for gap,inv in [(1,1.28),(1,1.8),(2,3.05),(3,5.4),(1,4.)]:
  mass=np.ones((h,w),np.float32)*1.45
  total=a*mass[:,:,None]
  v=a[:,:,0]*.31+a[:,:,1]*.55+a[:,:,2]*.14
  for axis in [0,1]:
   j=np.s_[:-gap,:] if axis==0 else np.s_[:,:-gap]
   k=np.s_[gap:,:] if axis==0 else np.s_[:,gap:]
   fac=np.exp(-inv*(v[j]-v[k])**2)*((ids[j]==ids[k])&(ids[j]>0))
   mass[j]+=fac;mass[k]+=fac
   total[j]+=a[k]*fac[:,:,None];total[k]+=a[j]*fac[:,:,None]
  a=total/mass[:,:,None]
 with gzip.open(wd/(file+'.bin.gz'),'wb',compresslevel=5) as out:
  out.write(np.uint16([w,h]).tobytes())
  out.write(np.rint(np.clip(a/np.log(scale),0,1)*255).astype(np.uint8).tobytes())
 # O Cycles gerou o mapa que vai no HTML. O arquivo Blender conserva os objetos e as luzes para edição.
 bpy.data.images.remove(im)
 nodes.remove(tex)
bake(wing,main,info['atlasSize'],info['atlasSize'],'interior')
for ob in items:ob.hide_render=False
bpy.ops.object.camera_add(location=xyz(129,56,-69))
cam=bpy.context.object;scene.camera=cam
cam.rotation_euler=(xyz(225,41,-544)-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=25;cam.data.clip_start=.025
scene.render.resolution_x=720;scene.render.resolution_y=450;scene.render.resolution_percentage=100
scene.render.engine='BLENDER_EEVEE'
bpy.ops.render.render(write_still=False)
print('EEVEE OK',flush=True)
scene.render.engine='CYCLES'
bpy.ops.wm.save_as_mainfile(filepath=str((wd.parents[1]/'outputs' if (wd/'estudio-nativo.mjs').exists() else wd)/'Casa_Morgana.blend'),compress=True)
print('FONTE OK',flush=True)

