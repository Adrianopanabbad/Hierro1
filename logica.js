// Lógica de entrenamiento y cálculos. Sin pantalla ni almacenamiento: se puede probar sola.
(function(G){
const D=typeof module!=='undefined'?require('./datos.js'):{EX,DIAS,PLANES,MODOS,objetivo};
const porId=new Map(D.EX.map(e=>[e.id,e]));
const ejercicio=id=>porId.get(id);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);

// ----- Validación -----
function numero(v){ if(v===''||v===null||v===undefined)return null; const n=Number(String(v).replace(',','.').trim()); return Number.isFinite(n)?n:null }
const enRango=(n,a,b)=>n!==null&&n>=a&&n<=b;
function validaSerie(s,e){
  let kg=numero(s.kg); const reps=numero(s.reps), rir=numero(s.rir);
  if(!e.inc&&(s.kg===''||s.kg===null||s.kg===undefined))kg=0;
  if(!enRango(kg,0,500))return {error:'Kilos: escribe un número entre 0 y 500.'};
  if(!enRango(reps,1,100)||!Number.isInteger(reps))return {error:'Repeticiones: un número entero entre 1 y 100.'};
  if(!enRango(rir,0,5)||!Number.isInteger(rir))return {error:'RIR: un número entero entre 0 y 5.'};
  return {serie:{kg,reps,rir}};
}

// ----- Fechas -----
function lunes(t,atras=0){const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7-7*atras);return d.getTime()}
function sumaDias(t,n){const d=new Date(t);d.setDate(d.getDate()+n);return d.getTime()}
const diaKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};

// ----- Historial y marcas -----
const historial=(hist,id,conDescarga=false)=>hist.filter(s=>conDescarga||!s.descarga).flatMap(s=>s.ejercicios.filter(x=>x.ex===id&&x.sets.length).map(x=>({...x,fecha:s.fecha,sesion:s.id}))).sort((a,b)=>a.fecha-b.fecha);
// Fuerza ESTIMADA (Epley). Sin peso, la marca son las repeticiones.
const marca=s=>s.kg>0?s.kg*(1+Math.min(s.reps,30)/30):s.reps;
const comparables=(sets,conPeso)=>sets.filter(x=>(x.kg>0)===!!conPeso);
const mejorSerie=sets=>sets.reduce((m,x)=>!m||marca(x)>marca(m)?x:m,null);
const tipoCarga=h=>h.some(x=>x.sets.some(s=>s.kg>0));
function esRecord(hist,id,serie){
  const antes=comparables(historial(hist,id,true).flatMap(h=>h.sets),serie.kg>0);
  return antes.length>0&&marca(serie)>Math.max(...antes.map(marca))+0.01;
}
const mejorMarca=(h,conPeso)=>{const s=comparables(h.sets,conPeso);return s.length?Math.max(...s.map(marca)):null};

// ----- Progresión doble -----
function redondea(kg,inc){return inc?Math.max(0,Math.round(Math.round(kg/inc)*inc*100)/100):Math.max(0,kg)}
const pesoTrabajo=x=>Math.max(...x.sets.map(s=>s.kg));
// Evalúa UNA serie de trabajo y dice qué peso usar después.
// o = {min, max, rir}: rango de repeticiones y RIR objetivo del ejercicio.
const pasoPeso=(kg,inc,signo)=>inc?redondea(Math.max(0,kg+signo*inc),inc):0;
function evaluaSerie(e,o,s,dolor){
  const kg=+s.kg||0, R=+s.reps, rir=+s.rir, inc=e.inc||0, arriba=R>=o.max;
  const baja=motivo=>({accion:'bajar',kg:pasoPeso(kg,inc,-1),motivo});
  if(dolor)return baja('Te ha molestado: no subas. Baja un escalón o para si vuelve a molestar.');
  if(R<o.min)return baja(`Llegaste a ${R} repeticiones y el mínimo del rango es ${o.min}.`);
  if(rir===0&&!arriba)return baja(`Llegaste al fallo con ${R} repeticiones, sin llegar a la parte alta del rango (${o.max}).`);
  const margen=e.hombro?3:2;
  const sube=arriba?rir>=margen:(!e.hombro&&rir>=4);
  if(sube&&inc)return {accion:'subir',kg:pasoPeso(kg,inc,1),motivo:arriba?`Llegaste a ${R}, el tope del rango, con ${rir} repeticiones de sobra.`:`Dentro del rango con ${rir} repeticiones de sobra.`};
  if(sube)return {accion:'mantener',kg:0,motivo:'Con peso corporal ya tienes margen: sube la dificultad (pausa, lastre) en vez del peso.'};
  if(e.hombro&&arriba&&rir>=2)return {accion:'mantener',kg,motivo:'Carga el hombro: solo subes con 3 repeticiones de margen en la parte alta.'};
  if(arriba)return {accion:'mantener',kg,motivo:`Llegaste al tope con solo ${rir} de margen: mantén el peso.`};
  return {accion:'mantener',kg,motivo:`Dentro del rango (${o.min}-${o.max}) con buen esfuerzo: mantén el peso y busca una repetición más.`};
}
// Hombro: solo se sube si la sesión anterior ya hizo todas sus series arriba con 3 de margen y ese mismo peso
const hombroListo=(ant,o,kg)=>!!(ant&&ant.sets.length&&ant.sets.every(x=>+x.reps>=o.max&&+x.rir>=3&&+x.kg===kg));
const ESPERA_HOMBRO='Carga el hombro: sube cuando dos sesiones seguidas lleguen arriba con 3 de margen.';
// Lo que se enseña tras una serie: la regla de la serie más la prudencia de hombro, según el historial
function consejoSerie(e,o,s,dolor,h){
  const r=evaluaSerie(e,o,s,dolor);
  if(r.accion==='subir'&&e.hombro&&!hombroListo(h[h.length-1],o,+s.kg))return {accion:'mantener',kg:+s.kg,motivo:ESPERA_HOMBRO};
  return r;
}
// Decide el peso de la próxima sesión a partir de las series hechas (sin calentamiento).
// Manda la última serie; si alguna serie pidió bajar, se baja.
function evaluaEjercicio(e,o,sets,dolor){
  const hechas=sets.filter(s=>+s.reps>0&&s.kg!==''&&s.kg!=null);
  if(!hechas.length)return null;
  const ev=hechas.map(s=>evaluaSerie(e,o,s,dolor));
  const ult=ev[ev.length-1], bajas=ev.filter(x=>x.accion==='bajar');
  const ultKg=+hechas[hechas.length-1].kg||0;
  let accion=bajas.length?'bajar':ult.accion, kg, reps, motivo, por;
  if(accion==='bajar'){
    kg=Math.min(...bajas.map(x=>x.kg));reps=o.min;motivo=bajas[bajas.length-1].motivo;
    por=`${motivo} Próxima sesión: ${e.inc?kg+' kg':'una variante más fácil'} × ${reps}.`;
  }else if(accion==='subir'){
    kg=ult.kg;reps=o.min;motivo=ult.motivo;
    por=`${motivo} Próxima sesión: ${kg} kg × ${reps}.`;
  }else{
    kg=ultKg;
    const peor=Math.min(...hechas.filter(s=>(+s.kg||0)===ultKg).map(s=>+s.reps));
    reps=peor>=o.max?o.max:Math.max(o.min,peor+1);
    motivo=ult.motivo;
    por=`${motivo} Próxima sesión: ${e.inc?kg+' kg':'peso corporal'} × ${reps}.`;
  }
  return {accion,kg,reps,motivo,por};
}
// Recomendación para la próxima sesión, según la última sesión del ejercicio
function propuesta(e,h,o){
  const u=h[h.length-1];
  if(!u)return {accion:'inicio',kg:null,reps:o.min,por:e.inc?`Primera vez. Elige un peso con el que hagas ${o.min}-${o.max} repeticiones y te sobren 2-3.`:'Primera vez. Haz repeticiones limpias y deja 2 sin hacer.'};
  const r=evaluaEjercicio(e,o,u.sets,u.dolor);
  const kgU=+u.sets.at(-1).kg;
  if(r.accion==='subir'&&e.hombro&&!hombroListo(h[h.length-2],o,kgU))
    return {accion:'mantener',kg:kgU,reps:o.max,motivo:ESPERA_HOMBRO,por:`${ESPERA_HOMBRO} Próxima sesión: ${kgU} kg × ${o.max}.`};
  if(r.accion==='subir'&&u.sets.length<o.series)return {accion:'mantener',kg:r.kg,reps:r.reps,motivo:`Faltaron series: completa las ${o.series} series para decidir si subes.`,por:`Faltaron series: completa las ${o.series} series para decidir si subes. Próxima sesión: ${r.kg} kg × ${r.reps}.`};
  if(r.accion==='mantener'&&estancado(h))return {accion:'revisar',kg:r.kg,reps:Math.min(o.max,r.reps),por:'Llevas 3 sesiones sin mejorar con este peso. Revisa sueño, comida, técnica y RIR; si sigue así, quita 1 serie o cambia de variante.'};
  return r;
}
// Tres sesiones seguidas con el mismo peso y sin sumar repeticiones
function estancado(h){
  if(h.length<3)return false;
  const t=h.slice(-3), k=pesoTrabajo(t[0]); if(!t.every(x=>pesoTrabajo(x)===k))return false;
  const tot=x=>x.sets.filter(s=>s.kg===k).reduce((a,s)=>a+s.reps,0);
  return tot(t[1])<=tot(t[0])&&tot(t[2])<=tot(t[0]);
}

// ----- Volumen -----
// Serie efectiva: completada con RIR 4 o menos. Músculo principal 1, secundario 0,5.
const efectivas=sets=>sets.filter(s=>s.rir<=4).length;
function sumaMusculos(v,id,n){
  const e=ejercicio(id);if(!e||!n)return;
  const parte=m=>m!=='Hombro'?m:e.pat==='lat'?'Hombro lateral':(e.pat==='escap'||e.pat==='tirh')?'Hombro posterior':'Hombro anterior';
  const a=parte(e.mus);v[a]=(v[a]||0)+n;e.sec.forEach(m=>{const b=parte(m);v[b]=(v[b]||0)+n/2});
}
function volumenRutina(dias){const v={};dias.forEach(d=>d.ejercicios.forEach(h=>sumaMusculos(v,h.ex,h.series)));return v}
function resumen(hist,desde,hasta){
  const ses=hist.filter(s=>s.fecha>=desde&&s.fecha<hasta), r={entrenos:ses.length,series:0,efectivas:0,min:0,kilos:0,mus:{},freq:{}};
  const dias={};
  ses.forEach(s=>{r.min+=s.min||0;s.ejercicios.forEach(x=>{
    const e=ejercicio(x.ex);if(!e)return;
    const mult=(e.equipo==='Mancuernas'&&!['bulgara','zancada'].includes(e.id)&&/mancuernas/.test(e.nombre)?2:1)*(e.porLado?2:1);
    r.series+=x.sets.length;const n=efectivas(x.sets);r.efectivas+=n;sumaMusculos(r.mus,x.ex,n);
    if(n){const v={};sumaMusculos(v,x.ex,1);Object.entries(v).forEach(([m,k])=>{if(k>=1)(dias[m]=dias[m]||new Set()).add(diaKey(s.fecha))})}
    x.sets.forEach(y=>r.kilos+=y.kg*y.reps*mult);
  })});
  Object.entries(dias).forEach(([m,d])=>r.freq[m]=d.size);
  return r;
}

// ----- Avisos basados en datos -----
function avisos(hist,rutina,ahora){
  const out=[], ids=[...new Set(rutina.dias.flatMap(d=>d.ejercicios.map(h=>h.ex)))];
  const planos=ids.filter(id=>estancado(historial(hist,id)));
  if(planos.length)out.push({titulo:'Ejercicios estancados',texto:planos.map(id=>ejercicio(id).nombre).join(', ')+': 3 sesiones sin mejorar. Revisa recuperación, técnica y volumen.'});
  const caen=ids.filter(id=>{const h=historial(hist,id).slice(-3);if(h.length<3||ahora-h[2].fecha>21*864e5)return false;const c=tipoCarga(h),m=h.map(x=>mejorMarca(x,c));return m.every(v=>v!==null)&&m[1]<m[0]*0.97&&m[2]<m[1]*0.97});
  if(caen.length>=2)out.push({titulo:'Posible fatiga',texto:'Tu rendimiento ha bajado dos sesiones seguidas en '+caen.length+' ejercicios. Valora una semana de descarga y cuida el sueño.'});
  // Solo con dos semanas completas de historial
  if(hist.length&&Math.min(...hist.map(s=>s.fecha))<lunes(ahora,2)+864e5){
    const real=resumen(hist.filter(s=>!s.descarga),lunes(ahora,2),lunes(ahora)).mus, plan=volumenRutina(rutina.dias);
    const cortos=Object.entries(plan).filter(([m,v])=>v>=8&&(real[m]||0)/2<v*0.7).map(([m])=>m);
    if(cortos.length)out.push({titulo:'Volumen por debajo del plan',texto:'En las dos últimas semanas has hecho menos del 70 % de las series previstas de: '+cortos.join(', ')+'.'});
  }
  return out;
}

// ----- Rutinas -----
const huecoNuevo=(id,clase,series)=>{const e=ejercicio(id),o=D.objetivo(e,clase);if(series)o.series=series;return {uid:uid(),ex:id,...o}};
const opciones=(pat,modo)=>D.EX.filter(e=>e.pat===pat&&e.modos.includes(modo));
const minutos=l=>Math.round(5+l.reduce((t,h)=>t+1+h.series*(45+h.desc)/60,0));
// Para un tiempo limitado: menos series en accesorios, descansos algo menores y, al final, menos ejercicios
function ajustar(lista,max){
  const l=lista.map(h=>({...h}));
  for(let i=l.length-1;i>1&&minutos(l)>max;i--) if(l[i].series>2) l[i].series=2;
  if(minutos(l)>max) l.forEach(h=>h.desc=Math.max(Math.min(h.desc,60),h.desc-30));
  while(minutos(l)>max&&l.length>3) l.pop();
  for(let i=l.length-1;i>=0&&minutos(l)>max;i--) if(l[i].series>2) l[i].series=2;
  return l;
}
function generaRutina(dias,modo,min,swaps={}){
  return {dias:D.PLANES[dias].map((key,pos)=>{
    const [nombre,partes,hs]=D.DIAS[key], usados=[];
    const ejercicios=hs.map(([pat,clase,series],i)=>{
      const ops=opciones(pat,modo);if(!ops.length)return null;
      let e=ops.find(o=>o.id===swaps[modo+':'+key+':'+i]);
      if(!e){const libres=ops.filter(o=>!usados.includes(o.id)),l=libres.length?libres:ops;e=l[key==='piernaB'&&(pat==='sent'||pat==='femo')?Math.min(1,l.length-1):0]}
      usados.push(e.id);return huecoNuevo(e.id,clase,series);
    }).filter(Boolean);
    return {id:key+'-'+pos,clave:key,nombre,partes,ejercicios:ajustar(ejercicios,min)};
  })};
}

// ----- Racha -----
// Una semana cumple si haces tus días previstos; el resto son descansos planificados.
function racha(hist,meta,ahora){
  if(!hist.length)return {semanas:0,entrenos:0};
  const dias=new Set(hist.map(s=>diaKey(s.fecha))), primero=new Date(Math.min(...hist.map(s=>s.fecha)));primero.setHours(0,0,0,0);
  const actual=lunes(ahora), hoy=new Date(ahora).setHours(0,0,0,0);
  let semanas=0, entrenos=0;
  for(let w=lunes(primero.getTime());w<=actual;w=sumaDias(w,7)){
    const f=[0,1,2,3,4,5,6].map(i=>sumaDias(w,i)), n=f.filter(t=>dias.has(diaKey(t))).length;
    const m=Math.min(meta,f.filter(t=>t>=primero.getTime()).length);
    if(w<actual){if(n>=m){semanas++;entrenos+=n}else{semanas=0;entrenos=0}}
    else{const quedan=f.filter(t=>t>=hoy&&!dias.has(diaKey(t))).length;
      if(n+quedan<m){semanas=0;entrenos=n}else{entrenos+=n;if(n>=m)semanas++}}
  }
  return {semanas,entrenos};
}

// ----- Rangos (escala propia: mejora sobre tu primer registro) -----
const RANGOS=[['Hierro',0,'#687083'],['Bronce',5,'#a4602f'],['Plata',12,'#8695ad'],['Oro',20,'#b98a0c'],['Platino',30,'#12967b'],['Diamante',45,'#3f6fd6']];
const rangoDe=p=>[...RANGOS].reverse().find(r=>p>=r[1]-0.001)||RANGOS[0];
function mejora(hist,id){
  const h=historial(hist,id);if(!h.length)return null;
  const c=h[0].sets.some(s=>s.kg>0), v=h.map(x=>mejorMarca(x,c)).filter(x=>x!==null);
  return v.length&&v[0]>0?Math.max(0,(Math.max(...v)/v[0]-1)*100):null;
}

// ----- Datos: estructura, migración y validación -----
const vacio=()=>({v:2,guardado:0,perfil:{peso:82,altura:183,dias:5,min:60,modo:'g'},rutina:generaRutina(5,'g',60),plantillas:[],idx:0,hist:[],activa:null,cuerpo:[],copia:null,descarga:null});
const limpiaSets=(sets,e)=>(Array.isArray(sets)?sets:[]).map(s=>validaSerie({rir:2,...s},e).serie).filter(Boolean);
function limpiaHueco(h){
  const e=h&&ejercicio(h.ex);if(!e)return null;const o=D.objetivo(e);
  const n=(v,a,b,def)=>{const x=numero(v);return enRango(x,a,b)?Math.round(x):def};
  const min=n(h.min,1,100,o.min);
  return {uid:String(h.uid||uid()).replace(/[^a-z0-9]/gi,''),ex:e.id,series:n(h.series,1,10,o.series),min,max:Math.max(min,n(h.max,1,100,o.max)),rir:n(h.rir,0,5,o.rir),desc:n(h.desc,15,600,o.desc)};
}
const limpiaTexto=(t,def)=>String(t||def).replace(/[<>"'&]/g,'').slice(0,60);
const limpiaRutina=r=>({dias:(r&&Array.isArray(r.dias)?r.dias:[]).map(d=>({id:String(d.id||uid()).replace(/[^\w-]/g,''),clave:D.DIAS[d.clave]?d.clave:null,nombre:limpiaTexto(d.nombre,'Día'),partes:limpiaTexto(d.partes,''),ejercicios:(d.ejercicios||[]).map(limpiaHueco).filter(Boolean)}))});
// Acepta datos de cualquier versión y devuelve la actual sin perder registros
function migrar(d){
  if(!d||typeof d!=='object'||!d.perfil||!Array.isArray(d.hist))throw new Error('No son datos de Hierro.');
  const base=vacio(), p={...base.perfil,...d.perfil};
  if(!D.PLANES[p.dias])p.dias=5;if(!D.MODOS[p.modo])p.modo='g';
  p.dias=Number(p.dias);p.min=enRango(numero(p.min),20,180)?numero(p.min):60;
  p.peso=enRango(numero(p.peso),30,300)?numero(p.peso):82;p.altura=enRango(numero(p.altura),100,250)?numero(p.altura):183;
  const rutina=d.v===2?limpiaRutina(d.rutina):generaRutina(p.dias,p.modo,p.min,d.swaps||{});
  if(!rutina.dias.length)rutina.dias=base.rutina.dias;
  let perdidos=0;
  const hist=d.hist.map(s=>{
    const fecha=numero(s.fecha);if(!fecha||!Array.isArray(s.ejercicios)){perdidos++;return null}
    const ejercicios=s.ejercicios.map(x=>{const e=ejercicio(x.ex);if(!e){perdidos++;return null}
      const sets=limpiaSets(x.sets,e);perdidos+=(x.sets||[]).length-sets.length;
      return {ex:e.id,plan:numero(x.plan)||sets.length,dolor:!!x.dolor,sets}}).filter(x=>x&&x.sets.length);
    const clave=D.DIAS[s.dia]?s.dia:null;
    return {id:String(s.id||uid()).replace(/[^a-z0-9]/gi,''),fecha,diaId:s.diaId||null,nombre:limpiaTexto(s.nombre,clave?D.DIAS[clave][0]:'Entreno'),min:enRango(numero(s.min),0,600)?numero(s.min):0,descarga:!!s.descarga,ejercicios};
  }).filter(s=>s&&s.ejercicios.length).sort((a,b)=>a.fecha-b.fecha);
  let activa=null;
  if(d.activa&&Array.isArray(d.activa.ejercicios)){
    if(d.v===2)activa=d.activa;
    else{const dia=rutina.dias.find(x=>x.clave===d.activa.dia)||rutina.dias[0];
      activa={diaId:dia.id,nombre:dia.nombre,inicio:d.activa.inicio||Date.now(),pausa:null,pausaTotal:0,descarga:!!d.activa.descarga,actual:0,descansoFin:0,
      ejercicios:d.activa.ejercicios.map(h=>{const l=limpiaHueco({...h,series:h.plan||(h.sets||[]).length});return l&&{...l,dolor:!!h.dolor,prop:h.prop||{por:''},sets:h.sets||[]}}).filter(Boolean)};}
  }
  const medidas=['peso','cintura','pecho','brazo','muslo','cadera'];
  const cuerpo=(Array.isArray(d.cuerpo)?d.cuerpo:[]).map(c=>{const o={id:String(c.id||uid()).replace(/[^a-z0-9]/gi,''),fecha:numero(c.fecha)};medidas.forEach(k=>{const n=numero(c[k]);if(enRango(n,10,300))o[k]=n});return o.fecha&&medidas.some(k=>k in o)?o:null}).filter(Boolean);
  return {v:2,guardado:d.guardado||0,perfil:p,rutina,plantillas:(d.plantillas||[]).map(t=>({id:String(t.id||uid()).replace(/[^a-z0-9]/gi,''),nombre:limpiaTexto(t.nombre,'Plantilla'),dias:limpiaRutina(t).dias})),idx:numero(d.idx)||0,hist,activa,cuerpo,copia:d.copia||null,descarga:d.descarga||null,perdidos};
}

Object.assign(G,{ejercicio,uid,numero,validaSerie,lunes,sumaDias,diaKey,historial,marca,comparables,mejorSerie,tipoCarga,esRecord,mejorMarca,propuesta,evaluaSerie,consejoSerie,evaluaEjercicio,estancado,redondea,efectivas,sumaMusculos,volumenRutina,resumen,avisos,huecoNuevo,opciones,minutos,ajustar,generaRutina,racha,RANGOS,rangoDe,mejora,vacio,migrar,limpiaHueco,limpiaTexto});
// ----- Informe en texto de los últimos 30 días, calculado solo con lo registrado -----
function informe(S,ahora){
  const DIA=864e5, desde=ahora-30*DIA, num=x=>(Math.round(x*10)/10).toLocaleString('es-ES');
  const a=resumen(S.hist,desde,ahora+1), b=resumen(S.hist,desde-30*DIA,desde), plan=volumenRutina(S.rutina.dias);
  const L=['INFORME HIERRO · últimos 30 días','',
    `Entrenos: ${a.entrenos} (30 días antes: ${b.entrenos})`,
    `Series: ${a.series}, efectivas ${a.efectivas} (antes: ${b.series}, ${b.efectivas})`,
    `Kilos totales: ${Math.round(a.kilos)} (antes: ${Math.round(b.kilos)})`];
  const recientes=S.hist.filter(s=>s.fecha>=desde&&s.fecha<=ahora);
  const ids=[...new Set(recientes.flatMap(s=>s.ejercicios.map(x=>x.ex)))];
  const prog=[], parados=[];
  ids.forEach(id=>{
    const e=ejercicio(id); if(!e)return;
    const h=historial(S.hist,id), conPeso=tipoCarga(h), v=h.map(x=>({f:x.fecha,m:mejorMarca(x,conPeso)})).filter(x=>x.m>0);
    const en=v.filter(x=>x.f>=desde);
    if(en.length>1){const d=(en[en.length-1].m/en[0].m-1)*100;prog.push([e.nombre,d])}
    if(estancado(h))parados.push(e.nombre);
  });
  if(prog.length){L.push('','Cambio de fuerza (estimación):');prog.sort((x,y)=>y[1]-x[1]).forEach(([n,d])=>L.push(`- ${n}: ${d>0?'+':''}${num(d)} %`))}
  if(parados.length)L.push('','Sin mejorar en 3 sesiones: '+parados.join(', '));
  L.push('','Series efectivas por semana (media / plan):');
  Object.entries(plan).sort((x,y)=>y[1]-x[1]).forEach(([m,p])=>L.push(`- ${m}: ${num((a.mus[m]||0)*7/30)} / ${num(p)}`));
  const molestias=recientes.flatMap(s=>s.ejercicios.filter(x=>x.dolor).map(x=>ejercicio(x.ex)?.nombre)).filter(Boolean);
  if(molestias.length)L.push('','Molestias marcadas: '+[...new Set(molestias)].join(', ')+` (${molestias.length})`);
  return L.join('\n');
}
Object.assign(G,{informe});

// ----- Traspaso del entreno de hoy (sin servidor: se copia y se pega un código) -----
const PREF_HOY='HIERRO-HOY1:';
const b64=t=>{const bytes=new TextEncoder().encode(t);let bin='';bytes.forEach(b=>bin+=String.fromCharCode(b));return btoa(bin)};
const unb64=t=>{const bin=atob(t);return new TextDecoder().decode(Uint8Array.from(bin,c=>c.charCodeAt(0)))};
// Entrenos de hoy (terminados) y el entreno en curso si se empezó hoy
function codigoHoy(hist,activa,ahora){
  const hoy=diaKey(ahora);
  const sesiones=hist.filter(x=>diaKey(x.fecha)===hoy);
  const enCurso=activa&&activa.inicio&&diaKey(activa.inicio)===hoy?activa:null;
  return PREF_HOY+b64(JSON.stringify({v:1,sesiones,activa:enCurso}));
}
function leerCodigoHoy(texto){
  const t=String(texto||'').replace(/\s+/g,'');
  if(!t.startsWith(PREF_HOY))throw new Error('no es un código de Hierro');
  const d=JSON.parse(unb64(t.slice(PREF_HOY.length)));
  if(!d||d.v!==1||!Array.isArray(d.sesiones))throw new Error('código no válido');
  return d;
}
// Suma lo que falte. No toca lo que ya hay: si una sesión ya existe (mismo id), se omite.
function fusionarHoy(S,paquete){
  const ids=new Set(S.hist.map(x=>x.id));
  const nuevas=paquete.sesiones.filter(x=>x&&!ids.has(String(x.id)));
  const limpias=nuevas.length?migrar({perfil:S.perfil,rutina:S.rutina,swaps:S.swaps,v:2,hist:nuevas}).hist:[];
  const act=paquete.activa&&!S.activa&&Array.isArray(paquete.activa.ejercicios)
    &&paquete.activa.ejercicios.every(h=>ejercicio(h.ex)&&Array.isArray(h.sets))?paquete.activa:null;
  const hist=[...S.hist,...limpias].sort((a,b)=>a.fecha-b.fecha);
  return {hist,activa:act,añadidas:limpias.length,activaAñadida:!!act};
}
Object.assign(G,{codigoHoy,leerCodigoHoy,fusionarHoy});
})(typeof module!=='undefined'?module.exports:window);
