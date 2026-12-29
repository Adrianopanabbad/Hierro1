// Ejercicios: [id, nombre, patrón, modos, principal, secundarios, incremento_kg (0 = peso corporal), cuidaHombro, técnica]
// modos: g = gimnasio, c = casa (solo tu cuerpo), k = calistenia (parque con barras)
const EX = [
['press_inc','Press inclinado con mancuernas','empinc','g','Pecho',['Hombro','Tríceps'],2,1,'Banco a unos 30°. Escápulas apoyadas y firmes, codos a unos 45° del torso. Baja controlado.'],
['press_inc_multi','Press inclinado en multipower','empinc','g','Pecho',['Hombro','Tríceps'],2.5,1,'Banco a 30°, barra hacia el pecho alto, codos a unos 45°. Pon los topes de seguridad.'],
['press_inc_maq','Press inclinado en máquina','empinc','g','Pecho',['Hombro','Tríceps'],2.5,1,'Ajusta el asiento para que el agarre quede a la altura del pecho alto.'],
['flex_pies','Flexiones con pies elevados','empinc','ck','Pecho',['Hombro','Tríceps'],0,1,'Pies en un banco o silla firme. Cuerpo recto, baja en 2-3 segundos.'],
['press_banca','Press banca con mancuernas','emph','g','Pecho',['Tríceps','Hombro'],2,1,'Junta y baja las escápulas, codos a 45°. Baja hasta donde no moleste el hombro.'],
['press_barra','Press banca con barra','emph','g','Pecho',['Tríceps','Hombro'],2.5,1,'Escápulas juntas, pies firmes, barra a la parte baja del pecho. Usa topes o pide ayuda.'],
['press_maq','Press de pecho en máquina','emph','g','Pecho',['Tríceps','Hombro'],2.5,1,'Espalda pegada al respaldo, no adelantes los hombros al final.'],
['flex','Flexiones','emph','ck','Pecho',['Tríceps','Hombro'],0,1,'Manos algo más abiertas que los hombros, pecho casi al suelo. Deja que las escápulas se muevan.'],
['fondos','Fondos en paralelas','emph','k','Pecho',['Tríceps','Hombro'],0,1,'Baja solo hasta donde el hombro vaya cómodo. Torso algo inclinado.'],
['cruce','Cruces en polea','aper','g','Pecho',[],2.5,1,'Codos semiflexionados. Estira el pecho sin forzar y junta delante.'],
['pecdeck','Contractora (pec deck)','aper','g','Pecho',[],2.5,1,'Recorrido cómodo, sin abrir más de lo que tu hombro tolere.'],
['flex_def','Flexiones con manos en libros','aper','ck','Pecho',['Tríceps'],0,1,'Manos sobre dos apoyos estables para bajar un poco más, despacio.'],
['press_hombro','Press de hombro con mancuernas','empv','g','Hombro',['Tríceps'],1,1,'Sentado, palmas enfrentadas o a 45°, codos algo por delante.'],
['press_hombro_maq','Press de hombro en máquina','empv','g','Hombro',['Tríceps'],2.5,1,'Agarre neutro si lo hay. No arquees la zona lumbar.'],
['pike','Flexiones en pica','empv','ck','Hombro',['Tríceps'],0,1,'Caderas arriba, la cabeza baja por delante de las manos.'],
['elev_lat','Elevaciones laterales en polea','lat','g','Hombro',[],1,1,'Sube hasta la altura del hombro, ligeramente por delante del cuerpo.'],
['elev_lat_m','Elevaciones laterales con mancuernas','lat','g','Hombro',[],1,1,'Sin impulso. Codo algo flexionado, hasta la altura del hombro.'],
['lat_iso','Elevación lateral contra la pared (isométrica)','lat','ck','Hombro',[],0,1,'Empuja la pared con el dorso de la muñeca. Cada repetición son 3 s de empuje.'],
['jalon','Jalón al pecho agarre neutro','tirv','g','Espalda',['Bíceps'],2.5,1,'Baja primero las escápulas y lleva los codos a las costillas. Siempre por delante.'],
['jalon_ancho','Jalón al pecho agarre ancho','tirv','g','Espalda',['Bíceps'],2.5,1,'Algo más abierto que los hombros, siempre por delante.'],
['dom','Dominadas','tirv','gk','Espalda',['Bíceps'],0,1,'Empieza bajando las escápulas. Sube sin balanceo, baja controlado.'],
['toalla','Jalón con toalla en el suelo','tirv','c','Espalda',['Bíceps'],0,1,'Boca abajo, tensa una toalla y llévala al pecho juntando escápulas. 2 s por repetición.'],
['remo_apoyo','Remo con pecho apoyado','tirh','g','Espalda',['Bíceps','Hombro'],2,0,'Pecho en el banco inclinado, lleva los codos atrás sin encoger los hombros.'],
['remo_polea','Remo sentado en polea','tirh','g','Espalda',['Bíceps'],2.5,0,'Deja que las escápulas se abran al estirar y júntalas al tirar.'],
['remo_t','Remo en barra T','tirh','g','Espalda',['Bíceps'],2.5,0,'Espalda neutra, tira hacia el abdomen sin impulso.'],
['remo_inv','Remo invertido en barra','tirh','k','Espalda',['Bíceps','Hombro'],0,0,'Cuerpo recto, pecho a la barra. Cuanto más horizontal, más difícil.'],
['remo_mesa','Remo invertido bajo una mesa','tirh','c','Espalda',['Bíceps'],0,0,'SOLO con una mesa muy pesada y estable que no vuelque.'],
['facepull','Face pull en polea','escap','g','Hombro',['Espalda'],2.5,1,'Tira hacia la frente abriendo las manos. Peso ligero y control.'],
['rot_ext','Rotación externa en polea','escap','g','Hombro',['Espalda'],1,1,'Codo pegado al costado a 90°, gira hacia fuera con poco peso.'],
['pajaro','Pájaros en máquina (pec deck inverso)','escap','g','Hombro',['Espalda'],2.5,1,'Brazos casi estirados, abre sin tirar con el cuello.'],
['ytw','Elevaciones en Y tumbado boca abajo','escap','ck','Hombro',['Espalda'],0,1,'Pulgares arriba, levanta poco y aguanta 1 s.'],
['curl_inc','Curl en banco inclinado','curl','g','Bíceps',[],1,0,'Deja el brazo estirado atrás y sube sin mover el hombro.'],
['curl_polea','Curl en polea','curl','g','Bíceps',[],2.5,0,'Codos quietos junto al cuerpo.'],
['curl_z','Curl con barra Z','curl','g','Bíceps',[],2.5,0,'Codos quietos, sin balancear el cuerpo.'],
['chin','Dominadas supinas','curl','k','Bíceps',['Espalda'],0,1,'Palmas hacia ti, ancho de hombros.'],
['curl_toalla','Curl isométrico con toalla','curl','c','Bíceps',[],0,0,'Pisa la toalla y tira con fuerza. Cada repetición, 3 s.'],
['ext_tri','Extensión de tríceps sobre la cabeza en polea','tri','g','Tríceps',[],2.5,1,'Codos apuntando al frente. Si molesta el hombro, cambia a empuje abajo.'],
['push_tri','Extensión de tríceps en polea hacia abajo','tri','g','Tríceps',[],2.5,0,'Codos pegados, extiende del todo.'],
['flex_dia','Flexiones diamante','tri','ck','Tríceps',['Pecho'],0,1,'Manos juntas bajo el pecho, codos cerca del cuerpo.'],
['sent_barra','Sentadilla con barra','sent','g','Cuádriceps',['Glúteos'],2.5,1,'En rack con topes. Tronco firme, baja al menos hasta el paralelo si puedes. Si la posición de la barra molesta al hombro, cambia a prensa o hack.'],
['prensa','Prensa de piernas','sent','g','Cuádriceps',['Glúteos'],5,0,'Recorrido amplio, sin bloquear las rodillas con golpe.'],
['hack','Sentadilla hack','sent','g','Cuádriceps',['Glúteos'],5,0,'Baja todo lo que puedas sin despegar la zona lumbar.'],
['sent_multi','Sentadilla en multipower','sent','g','Cuádriceps',['Glúteos'],2.5,1,'Pies algo adelantados, baja controlado y pon los topes.'],
['sent_peso','Sentadilla lenta','sent','ck','Cuádriceps',['Glúteos'],0,0,'3 s bajando, pausa abajo. Talones apoyados.'],
['bulgara','Sentadilla búlgara','uni','gck','Glúteos',['Cuádriceps'],2,0,'Pie de atrás elevado, torso algo inclinado. Las repeticiones son por pierna.'],
['zancada','Zancadas hacia atrás','uni','gck','Glúteos',['Cuádriceps'],2,0,'Paso largo y controlado. Repeticiones por pierna.'],
['rdl_barra','Peso muerto rumano con barra','cad','g','Isquios',['Glúteos'],2.5,0,'Barra pegada a las piernas, cadera atrás, espalda neutra.'],
['rdl','Peso muerto rumano con mancuernas','cad','g','Isquios',['Glúteos'],2,0,'Cadera atrás, espalda neutra, baja hasta notar estiramiento.'],
['rdl_1','Peso muerto rumano a una pierna','cad','ck','Isquios',['Glúteos'],0,0,'Apóyate en la pared. Repeticiones por pierna.'],
['hip','Hip thrust','puente','g','Glúteos',['Isquios'],5,0,'Barbilla recogida, sube hasta alinear cadera y aprieta 1 s.'],
['puente_1','Puente de glúteo a una pierna','puente','ck','Glúteos',['Isquios'],0,0,'Espalda alta en el sofá o banco. Repeticiones por pierna.'],
['ext_cuad','Extensión de cuádriceps','cuad','g','Cuádriceps',[],2.5,0,'Aprieta arriba 1 s y baja despacio.'],
['sissy','Sentadilla sissy asistida','cuad','ck','Cuádriceps',[],0,0,'Sujétate y lleva las rodillas adelante. Empieza con poco recorrido.'],
['curl_fem','Curl femoral sentado','femo','g','Isquios',[],2.5,0,'Inclina un poco el torso hacia delante y controla la vuelta.'],
['curl_tumb','Curl femoral tumbado','femo','g','Isquios',[],2.5,0,'Cadera pegada al banco.'],
['nordico','Curl nórdico','femo','ck','Isquios',[],0,0,'Pies bien sujetos. Frena la bajada y ayúdate con las manos.'],
['gemelo','Gemelos de pie (máquina o multipower)','gem','g','Gemelos',[],5,0,'Rodillas estiradas, baja el talón a fondo y pausa 1 s.'],
['gemelo_sent','Gemelos sentado','gem','g','Gemelos',[],5,0,'Pausa abajo. Trabaja sobre todo el sóleo.'],
['gemelo_1','Gemelo a una pierna en escalón','gem','ck','Gemelos',[],0,0,'Talón bien abajo, pausa y sube. Por pierna.'],
['crunch','Crunch en polea','abs','g','Abdomen',[],2.5,0,'Enrolla la columna, no tires con los brazos.'],
['elev_pier','Elevaciones de piernas','abs','gck','Abdomen',[],0,0,'Tumbado o colgado. Sube la pelvis, sin balanceo.']
].map(e=>({id:e[0],nombre:e[1],pat:e[2],modos:e[3],mus:e[4],sec:e[5],inc:e[6],hombro:!!e[7],tec:e[8]}));

// Clasificación: compuesto (varias articulaciones) o aislamiento, y material
const COMPUESTOS=['empinc','emph','empv','tirv','tirh','sent','uni','cad','puente'];
function equipoDe(e){
  const n=e.nombre.toLowerCase();
  if(/mancuerna/.test(n))return 'Mancuernas';
  if(/multipower/.test(n)&&!/máquina o/.test(n))return 'Multipower';
  if(/polea|jalón al pecho|face pull/.test(n))return 'Polea';
  if(/barra t|con barra|barra z/.test(n))return 'Barra';
  if(/máquina|contractora|prensa|hack|pec deck|curl femoral|extensión de cuádriceps|gemelos/.test(n)&&e.modos==='g')return 'Máquina';
  if(/dominadas|fondos|invertido en barra/.test(n))return 'Barra o paralelas';
  if(e.modos==='g')return 'Banco o máquina';
  return 'Peso corporal';
}
EX.forEach(e=>{
  if(['bulgara','zancada'].includes(e.id))e.porLado=true;
  if(['rdl_1','puente_1','gemelo_1'].includes(e.id))e.porLado=true;
  e.tipo=COMPUESTOS.includes(e.pat)||['flex_def','flex_dia'].includes(e.id)?'Compuesto':'Aislamiento';
  e.equipo=equipoDe(e);
});

// Objetivo recomendado: [series, repMin, repMax, RIR, descanso_s]
function objetivo(e,clase){
  const t={C:[3,6,10,2,150],M:[3,8,12,2,120],A:[3,10,15,1,90],P:[3,12,20,1,75]}[clase||(e.tipo==='Compuesto'?'M':'A')];
  const o={series:t[0],min:t[1],max:t[2],rir:t[3],desc:t[4]};
  if(!e.inc){o.min=Math.max(o.min,8);o.max=Math.max(o.max+5,15)}
  return o;
}
const H=(pat,clase,series=3)=>[pat,clase,series];
const DIAS={
 torso:['Torso','Pecho, espalda, hombro y brazos',[H('empinc','C'),H('tirv','C'),H('emph','M'),H('tirh','M'),H('lat','P'),H('escap','P',2),H('curl','A',2),H('tri','A',2)]],
 piernaA:['Pierna A','Cuádriceps e isquios',[H('sent','C'),H('cad','C'),H('uni','M',2),H('cuad','A'),H('femo','A'),H('gem','P'),H('abs','A',2)]],
 empuje:['Empuje','Pecho, hombro y tríceps',[H('emph','M'),H('empinc','M'),H('empv','M',2),H('aper','A',2),H('lat','P',4),H('tri','A'),H('escap','P',2)]],
 tiron:['Tirón','Espalda y bíceps',[H('tirh','M',4),H('tirv','M'),H('tirh','A',2),H('escap','P'),H('curl','A',4),H('lat','P',2)]],
 piernaB:['Pierna B','Glúteos y piernas',[H('puente','C'),H('sent','M'),H('femo','A'),H('uni','M',2),H('cuad','A',2),H('gem','P'),H('abs','A',2)]],
 fullA:['Cuerpo completo A','Sentadilla, pecho y espalda',[H('sent','C'),H('empinc','C'),H('tirh','M'),H('femo','A'),H('lat','P'),H('curl','A'),H('gem','P')]],
 fullB:['Cuerpo completo B','Cadera, espalda y pecho',[H('cad','C'),H('tirv','C'),H('emph','M'),H('uni','M'),H('escap','P'),H('tri','A'),H('abs','A')]],
 fullC:['Cuerpo completo C','Glúteo, hombro y brazos',[H('puente','C'),H('empv','M'),H('tirh','M'),H('cuad','A'),H('aper','A'),H('lat','P'),H('curl','A',2),H('tri','A',2)]]
};
const PLANES={3:['fullA','fullB','fullC'],4:['torso','piernaA','torso','piernaB'],5:['torso','piernaA','empuje','tiron','piernaB'],6:['empuje','tiron','piernaA','empuje','tiron','piernaB']};
const MODOS={g:'Gimnasio',c:'Casa',k:'Calistenia'};
const ERRORES={empinc:['Separar los codos a 90° del torso','Rebotar abajo o perder el apoyo de las escápulas'],
emph:['Adelantar los hombros al final','Acortar el recorrido para cargar más'],
aper:['Abrir más de lo que el hombro tolera','Convertirlo en un press doblando mucho los codos'],
empv:['Arquear la zona lumbar','Bajar de forma brusca'],
lat:['Coger impulso con el cuerpo','Encoger los hombros hacia las orejas'],
tirv:['Tirar solo con los brazos','Balancear el torso hacia atrás'],
tirh:['Encoger los hombros','Usar la inercia del tronco'],
escap:['Cargar demasiado peso','Tirar con el cuello'],
curl:['Mover los codos hacia delante','Balancearse para subir'],
tri:['Abrir los codos','No llegar a extender del todo'],
sent:['Que las rodillas se vayan hacia dentro','Quedarse a medio recorrido'],
uni:['Impulsarse con la pierna de atrás','Perder el equilibrio por ir rápido'],
cad:['Redondear la espalda','Doblar las rodillas como en una sentadilla'],
puente:['Arquear la espalda arriba','No completar la extensión de cadera'],
cuad:['Lanzar el peso','Bajar sin control'],
femo:['Despegar la cadera','Acortar el recorrido'],
gem:['Rebotar abajo','Recorrido muy corto'],
abs:['Tirar con los brazos o el cuello','Usar balanceo']};
if(typeof module!=='undefined')module.exports={EX,DIAS,PLANES,MODOS,ERRORES,objetivo};
