// A casa, em cm. A planta alimenta o jogo e a cena de iluminação no Blender.
export const casa={minX:-450,x:450,z:192,r:23,maxZ:306,minZ:-124,end:1060}
export const pontos={
 comida:{x:414,z:257},agua:{x:414,z:284},areia:{x:-67,z:-373},
 sisal:{x:379,z:95},bola:{x:278,z:224},rato:{x:322,z:161}
}
export const prateleiras=[
 ['Degrau',317,268,66,60,33],['Nicho',217,277,76,52,70],
 ['Ponte',114,277,87,52,108],['Cume',9,277,84,52,145],
 ['Varanda',-97,277,84,52,107],['Rede',-202,277,80,52,70],['Banco',-305,269,73,59,34]
]
export const extras=[
 ['Banco da janela',409,0,65,130,48,'banco'],
 ['Sofá',-392,84,92,198,43,'sofa'],
 ['Banco do jardim',984,75,71,174,44,'banco'],
 ['Jardineira',786,-61,124,54,77,'box']
]
export const casca=[]
function bloco(g,id,x,y,z,w,h,d,mat){casca.push({g,id,x,y,z,w,h,d,mat})}
for(let i of [-1,1])bloco('entrada','alvenaria',450,147,i<0?-102:281,12,294,i<0?48:58,'parede')
bloco('entrada','sob a janela',450,33,29,12,66,214,'parede')
bloco('entrada','verga',450,262,88,12,64,328,'parede')
for(const z of [-78,-26,26,78,133])bloco('entrada','caixilho',450,148,z,9,166,6,'creme')
for(const y of [68,124,180,229])bloco('entrada','travessa',450,y,27,9,4,212,'creme')
bloco('entrada','peitoril',441,65,27,23,6,220,'creme')
for(const z of [136,248])bloco('entrada','ombreira',450,115,z,14,230,9,'creme')
for(const z of [154,230])bloco('entrada','lateral-portinhola',450,25,z,7,50,30,'azul')
bloco('entrada','folha',450,140,192,7,180,104,'azul')
bloco('fundos','parede com percurso',0,147,310,910,294,10,'parede')
for(const [z,d] of [[-59,130],[238,138]])bloco('esquerda','alvenaria',-455,147,z,10,294,d,'parede')
bloco('esquerda','peitoril',-455,50,87,10,100,164,'parede')
bloco('esquerda','verga',-455,267,87,10,54,164,'parede')
bloco('teto','teto',0,297,92,910,6,435,'creme')
export const arvores=[[619,19,14],[806,258,11]]
export const pilares=[[881,-32],[881,180],[1033,-32],[1033,180]]
export const vasos=[[-402,255,14],[289,-78,11],[384,-92,16],[-148,-100,12]]
export const salaApoios=[
 ['Pufe',-179,32,62,62,18.5,'pouf'],
 ['Aparador',-98,-61,73,64,56,'cabinet'],
 ['Torre',-13,-86,74,62,87,'tower'],
 ['Mirante',57,-86,66,62,178,'post'],
 ['Estante',147,-85,79,70,126,'desk'],
 ['Janela',225,-78,73,76,78,'bed'],
 ['Banquinho',283,96,63,62,36,'bench'],
 ['Mesa de centro',-231,105,96,56,40,'chest']
]
export const inicioSala={x:239,z:192,heading:0}
export const vistas={sala:inicioSala,estar:{x:-57,z:49,heading:Math.PI+.18},quintal:{x:606,z:186,heading:.29}}


// Ampliação para o lado -Z. Posições do eixo central dos vãos e dos panos.
export const paredes=[],vaos=[]
function muro(id,axis,at,a,b,doors=[],windows=[]){
 const spans=[...doors.map(([mid,width])=>({mid,width,door:true,base:0,top:223})),
   ...windows.map(([mid,width,base,top])=>({mid,width,base,top,door:false}))].sort((a,b)=>a.mid-b.mid)
 let start=a
 const part=(from,to,base,top)=>{
  if(to<=from||top<=base)return
  const center=(from+to)*.5,n=to-from,X=axis==='x'
  paredes.push({id,axis,at,x:X?at:center,z:X?center:at,w:X?10:n,d:X?n:10,base,top,y:top})
 }
 for(const v of spans){
  const lo=v.mid-v.width/2,hi=lo+v.width
  if(lo<start||hi>b)throw Error(id)
  part(start,lo,0,294);part(lo,hi,0,v.base);part(lo,hi,v.top,294)
  vaos.push({...v,id,axis,at})
  start=hi
 }
 part(start,b,0,294)
}
muro('passagem','z',-129,-450,450,[[-308,132],[325,100]],[[222,88,85,211]])
muro('quartos','z',-293,-450,73,[[-197,100],[-19,90]])
muro('banho','z',-519,-112,73)
muro('suite','x',-111,-810,-293,[[-592,92]])
muro('cozinha','x',73,-810,-293)
muro('janelas','z',-815,-460,460,[],[[-270,188,133,254],[-20,95,180,249],[264,161,112,251]])
muro('oeste','x',-455,-810,-123,[],[[-506,157,80,248]])
muro('leste','x',455,-810,-123,[],[[-465,242,70,248]])
// Tampo e área ocupada em centímetros. Mesma fonte para a cena e o controle.
export const apoiosCasa=[
 ['Mesa da copa',304,-400,116,142,76,'mesa'],
 ['Cadeira da copa',220,-390,46,49,45,'cadeira'],
 ['Cadeira da janela',390,-408,46,49,45,'cadeira2'],
 ['Banqueta',302,-289,78,38,44,'banco2'],
 ['Bancada',217,-779,276,61,92,'balcao'],
 ['Apoio de cozinha',111,-686,58,121,91,'armario'],
 ['Aparador da copa',414,-209,57,111,83,'cristaleira'],
 ['Banco da entrada',-408,-204,57,111,48,'entrada2'],
 ['Cama',-277,-697,163,210,61,'cama'],
 ['Recamier',-276,-556,134,49,39,'bancoCama'],
 ['Criado-mudo',-392,-769,52,65,62,'criado'],
 ['Mesinha',-162,-769,52,65,62,'criado2'],
 ['Cômoda',-407,-357,72,104,78,'comoda'],
 ['Máquina de lavar',-64,-478,71,65,91,'maquina'],
 ['Tanque',21,-478,91,65,92,'tanque'],
 ['Cesto',38,-354,43,44,49,'cesto'],
 ['Gabinete',38,-602,56,111,84,'gabinete'],
 ['Vaso sanitário',-67,-766,43,71,43,'sanitario']
]
export const fixos=[
 ['Geladeira',399,-771,79,76,193],['Armário alto',111,-532,61,56,224],
 ['Cabeceira',-277,-797,174,15,120],['Roupeiro',-313,-331,99,61,228],
 ['Box',-10,-763,3,95,205],...pilares.map(([x,z])=>['Coluna',x,z,13,13,231])
].map(([name,x,z,w,d,y])=>({name,x,z,w,d,y}))
export const barreiras=[...paredes.filter(p=>p.base===0),...fixos]
export const localDaCasa=({x,z})=>x>450?'Quintal':z>=-129?'Sala':x>73?(z< -500?'Cozinha':'Copa'):z> -293?'Hall':x< -111?'Quarto':z< -519?'Banheiro':'Lavanderia'
export const inicioCasa={x:161,z:-212,heading:Math.PI/2}




