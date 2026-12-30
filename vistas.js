// Pantallas. Solo leen el estado; los cambios se hacen en app.js
// ----- Utilidades de pantalla -----
const $=s=>document.querySelector(s);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtF=d=>new Date(d).toLocaleDateString('es-ES',{day:'numeric',month:'short'});
const fmtL=d=>new Date(d).toLocaleDateString('es-ES',{weekday:'short',day:'numeric',month:'long'});
const n1=n=>(Math.round(n*10)/10).toLocaleString('es-ES');
const textoSerie=x=>x.kg>0?`${n1(x.kg)} kg × ${x.reps}`:`${x.reps} reps`;
const unidadKg=e=>!e.inc?'lastre kg':/mancuernas/.test(e.nombre)?'kg/mano':/barra|multipower/i.test(e.nombre)?'kg total':'kg';
// Etiqueta que dice de dónde sale cada dato
const tipo=t=>`<span class="tipo">${t}</span>`;
const volver=(a,t='Volver')=>`<button class="volver" data-go="${a}">‹ ${t}</button>`;
const opcion=(v,t,sel)=>`<option value="${esc(v)}" ${String(v)===String(sel)?'selected':''}>${esc(t)}</option>`;
const porMusculo=()=>{const g={};EX.forEach(e=>(g[e.mus]=g[e.mus]||[]).push(e));return Object.entries(g).map(([m,l])=>`<optgroup label="${m}">${l.map(e=>opcion(e.id,e.nombre)).join('')}</optgroup>`).join('')};
const fichaTexto=e=>`<p>${e.tec}</p><p><b>Errores habituales</b></p>${ERRORES[e.pat].map(x=>`<p>✕ ${x}</p>`).join('')}${e.hombro?'<p class="mu">Carga el hombro: progresa despacio y para si hay dolor.</p>':''}`;
const HOMBRO={g:'2 × 15 rotación externa con polea o goma, muy ligera<br>2 × 10 flexiones de escápulas',c:'2 × 10 flexiones de escápulas<br>2 × 10 elevaciones en Y boca abajo',k:'2 × 10 flexiones de escápulas<br>2 × 8 retracciones de escápulas colgado'};
const enDescarga=()=>!!S.descarga&&Date.now()-S.descarga<7*864e5;
const tocaDescarga=()=>S.hist.length>=20&&!enDescarga()&&Date.now()-Math.max(S.descarga||0,S.hist[0].fecha)>42*864e5;
const diaHoy=()=>S.rutina.dias[S.idx%S.rutina.dias.length];
const filasDia=l=>l.map(h=>`<p>${ejercicio(h.ex).nombre}<br><span class="mu">${h.series} × ${h.min}-${h.max} · RIR ${h.rir} · descanso ${h.desc} s</span></p>`).join('')||'<p class="mu">Sin ejercicios.</p>';

// Nombre abreviado para la tira de ejercicios
const CORTOS={press_inc:'Press inclinado',press_inc_multi:'Inclinado multi',press_inc_maq:'Inclinado máq.',flex_pies:'Flex. pies alto',press_banca:'Press banca',press_barra:'Banca barra',press_maq:'Press máquina',flex:'Flexiones',fondos:'Fondos',cruce:'Cruces',pecdeck:'Contractora',flex_def:'Flex. déficit',press_hombro:'Press hombro',press_hombro_maq:'Hombro máq.',pike:'Flex. pica',elev_lat:'Lateral polea',elev_lat_m:'Laterales',lat_iso:'Lateral pared',jalon:'Jalón neutro',jalon_ancho:'Jalón ancho',dom:'Dominadas',toalla:'Jalón toalla',remo_apoyo:'Remo apoyado',remo_polea:'Remo polea',remo_t:'Remo T',remo_inv:'Remo invertido',remo_mesa:'Remo mesa',facepull:'Face pull',rot_ext:'Rotación ext.',pajaro:'Pájaros',ytw:'Elevación en Y',curl_inc:'Curl inclinado',curl_polea:'Curl polea',curl_z:'Curl Z',chin:'Dom. supinas',curl_toalla:'Curl toalla',ext_tri:'Tríceps cabeza',push_tri:'Tríceps polea',flex_dia:'Flex. diamante',sent_barra:'Sentadilla',prensa:'Prensa',hack:'Hack',sent_multi:'Sentadilla multi',sent_peso:'Sent. lenta',bulgara:'Búlgara',zancada:'Zancadas',rdl_barra:'Rumano barra',rdl:'Rumano',rdl_1:'Rumano 1 pierna',hip:'Hip thrust',puente_1:'Puente glúteo',ext_cuad:'Ext. cuádriceps',sissy:'Sissy',curl_fem:'Femoral sentado',curl_tumb:'Femoral tumbado',nordico:'Nórdico',gemelo:'Gemelos de pie',gemelo_sent:'Gemelos sentado',gemelo_1:'Gemelo 1 pierna',crunch:'Crunch',elev_pier:'Elev. piernas'};
const nombreCorto=e=>CORTOS[e.id]||e.nombre;

// Series efectivas de esta semana frente a las que prevé la rutina, por músculo
function musculosSemana(){
  const plan=volumenRutina(S.rutina.dias), hecho=resumen(S.hist,lunes(Date.now()),Infinity).mus;
  const filas=Object.entries(plan).sort((a,b)=>b[1]-a[1]);
  if(!filas.length)return '';
  const fila=([m,p])=>{const h=hecho[m]||0;return `<div class="musculo"><p><span>${m}</span><span class="mu">${n1(h)} de ${n1(p)}</span></p><div class="barra"><i style="width:${Math.min(100,h/p*100)}%"></i></div></div>`};
  return `<div class="card"><h2>Series por músculo</h2><p class="mu">Esta semana, frente a tu plan. Cuentan las series con RIR 4 o menos.</p>${filas.slice(0,5).map(fila).join('')}${filas.length>5?`<details><summary>Ver todos</summary>${filas.slice(5).map(fila).join('')}</details>`:''}</div>`;
}
// Cuánto falta para el siguiente rango
function barraRango(p){
  const actual=rangoDe(p), sig=RANGOS.find(r=>r[1]>actual[1]);
  if(!sig)return '<div class="barra"><i style="width:100%"></i></div><p class="mu">Rango máximo.</p>';
  const tramo=Math.max(0,Math.min(1,(p-actual[1])/(sig[1]-actual[1])));
  return `<div class="barra"><i style="width:${tramo*100}%;background:${sig[2]}"></i></div><p class="mu">Te falta un ${n1(Math.max(0.1,sig[1]-p))} % de mejora para ${sig[0]}.</p>`;
}

// Ajustes que solo viven en este móvil
const leeAjuste=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}};
// Toca informe si hay al menos 2 semanas de datos y no se ha preparado ninguno en 30 días
const tocaInforme=()=>S.hist.length>1&&Date.now()-S.hist[0].fecha>=14*864e5&&Date.now()-(+leeAjuste('hierro_informe')||0)>30*864e5;

// ----- Vistas -----
const V={
fin(){
  const s=S.hist.find(x=>x.id===verSesion);if(!s)return V.inicio();
  const antes=S.hist.filter(x=>x.fecha<s.fecha), r=resumen([s],0,Infinity);
  const records=s.ejercicios.filter(x=>x.sets.some(y=>esRecord(antes,x.ex,y)));
  return `<h1>Entreno hecho</h1><div class="card hero"><p class="eyebrow">${esc(s.nombre)}</p><div class="cifras"><div><b>${s.min}</b><span>minutos</span></div><div><b>${r.series}</b><span>series</span></div><div><b>${Math.round(r.kilos).toLocaleString('es-ES')}</b><span>kg totales</span></div></div></div>
  ${records.length?`<div class="card"><h2>Récords de hoy</h2>${records.map(x=>`<p>${ejercicio(x.ex).nombre}: <b>${textoSerie(mejorSerie(x.sets))}</b></p>`).join('')}</div>`:''}
  <button class="pri" data-go="inicio">Listo</button><button data-ses="${s.id}">Revisar o corregir</button>`;
},
inicio(){
  const d=diaHoy(), w=S.hist.filter(s=>s.fecha>=lunes(Date.now())), r=racha(S.hist,S.perfil.dias,Date.now());
  const av=avisos(S.hist,S.rutina,Date.now());
  const copia=S.hist.length&&(!S.copia||Date.now()-S.copia>14*864e5);
  return `<h1>Hierro</h1>
  ${copia?`<div class="card warn"><h2>Guarda una copia</h2><p class="mu">${S.copia?`La última es del ${fmtF(S.copia)}.`:'Todavía no tienes ninguna.'} Tus datos solo están en este móvil.</p><button data-act="exp">Exportar copia</button></div>`:''}
  ${tocaInforme()?'<div class="card"><h2>Informe del mes</h2><p class="mu">Ya toca. Se abre en Mail, listo para enviar.</p><button data-act="informe">Preparar informe</button></div>':''}
  ${S.activa?`<div class="card hero"><p class="eyebrow">Entreno a medias</p><h2>${esc(S.activa.nombre)}</h2><button class="pri" data-go="entrenar">Continuar</button></div>`
  :`<div class="card hero"><p class="eyebrow">Te toca · Día ${S.idx%S.rutina.dias.length+1}</p><h2>${esc(d.partes||d.nombre)}</h2><button class="pri" data-start="${d.id}">Empezar</button></div>`}
  <div class="card"><h2>Esta semana</h2><div class="dots">${Array.from({length:S.perfil.dias},(_,i)=>`<i class="${i<w.length?'ok':''}"></i>`).join('')}</div><p class="mu">${w.length} de ${S.perfil.dias} entrenos · ${w.reduce((a,s)=>a+s.ejercicios.reduce((b,x)=>b+x.sets.length,0),0)} series · racha: ${r.entrenos} ${r.entrenos===1?'entreno':'entrenos'}</p></div>
  ${musculosSemana()}
  ${av.length?`<div class="card warn">${tipo('Recomendación')}${av.map(a=>`<p><b>${a.titulo}</b><br><span class="mu">${esc(a.texto)}</span></p>`).join('')}</div>`:''}
  ${tocaDescarga()?`<div class="card"><h2>¿Semana de descarga?</h2><p class="mu">Llevas unas 6 semanas seguidas. Una semana con menos series ayuda a soltar fatiga.</p><button data-act="descarga">Activar 7 días</button></div>`:''}
  ${enDescarga()?`<div class="card"><p>Semana de descarga activa.</p><button data-act="findescarga">Desactivar</button></div>`:''}
  <div class="lista-ios"><button data-go="progreso">Ver mi progreso</button><button data-go="historial">Historial de entrenos</button></div>
  ${calendario()}`;
},
entrenar(){
  if(S.activa)return sesion();
  const dias=S.rutina.dias, hoy=S.idx%dias.length, d=dias[hoy], min=minutos(d.ejercicios);
  return `<h1>Entrenar</h1>
  <div class="card hoy"><p class="mu">Te toca hoy · Día ${hoy+1} de ${dias.length}</p><h2>${esc(d.nombre)}</h2><p class="mu">${esc(d.partes)}<br>${d.ejercicios.length} ejercicios · unos ${min} min</p>
  <button class="pri" data-start="${d.id}">Empezar</button>${min>40?`<button class="enlace" data-corto="${d.id}">Hoy tengo poco tiempo (40 min)</button>`:''}</div>
  <details class="plegado"><summary>Ver ejercicios</summary>${porGrupo(d.ejercicios)}</details>
  <div class="secundario">
  <details class="plegado"><summary>Tu semana</summary>${dias.map((x,i)=>`<details class="plegado dentro"><summary>Día ${i+1} · ${esc(x.partes||x.nombre)}${i===hoy?' (hoy)':''}</summary>${porGrupo(x.ejercicios)}<button data-start="${x.id}">Entrenar este día</button></details>`).join('')}</details>
  <button class="enlace" data-go="rutina">Editar mi rutina</button><button class="enlace" data-go="criterios">Criterios</button></div>`;
},
rutina(){
  const v=Object.entries(volumenRutina(S.rutina.dias)).sort((a,b)=>b[1]-a[1]);
  return `${volver('entrenar')}<h1>Mi rutina</h1>
  ${S.rutina.dias.map((d,i)=>`<div class="card"><p class="eyebrow">Día ${i+1}</p><h2>${esc(d.nombre)}</h2><p class="mu">${esc(d.partes)} · ${d.ejercicios.length} ejercicios · ${minutos(d.ejercicios)} min</p>
   <button data-editar="${d.id}">Editar</button><div class="fila"><button data-dia="up,${i}" aria-label="Subir">↑</button><button data-dia="down,${i}" aria-label="Bajar">↓</button><button data-dia="del,${i}">Borrar</button></div></div>`).join('')}
  <button data-act="nuevodia">+ Añadir día</button>
  <div class="card">${tipo('Calculado')}<h2>Series previstas por semana</h2>${v.map(([m,n])=>`<span class="tag">${m} ${n1(n)}${n>20?' ▲':n<8&&!/Gemelos|Abdomen|Hombro/.test(m)?' ▼':''}</span>`).join('')}<p class="mu">▲ más de 20: revisa si te recuperas. ▼ menos de 8: poco para un músculo grande. Orientativo, no es una regla.</p></div>
  <div class="card"><h2>Plantillas</h2>${S.plantillas.map(t=>`<p><b>${esc(t.nombre)}</b> · ${t.dias.length} días</p><div class="fila"><button data-plant="usar,${t.id}">Usar</button><button data-plant="del,${t.id}">Borrar</button></div>`).join('')||'<p class="mu">Aún no has guardado ninguna.</p>'}<button data-act="guardaplantilla">Guardar rutina actual como plantilla</button></div>
  <div class="card"><h2>Rutina recomendada</h2><p class="mu">Se crea con tus días (${S.perfil.dias}), tiempo (${S.perfil.min} min) y material (${MODOS[S.perfil.modo]}). Sustituye la actual, no el historial.</p><button data-act="generar">Generar de nuevo</button></div>`;
},
editor(){
  const d=S.rutina.dias.find(x=>x.id===editDia);if(!d)return V.rutina();
  const campo=(h,k,t)=>`<label>${t}<input inputmode="numeric" value="${h[k]}" data-h="${h.uid},${k}"></label>`;
  return `${volver('rutina')}<h1>Editar día</h1><div class="card"><label>Nombre<input value="${esc(d.nombre)}" data-d="nombre"></label><label>Músculos<input value="${esc(d.partes)}" data-d="partes"></label></div>
  ${d.ejercicios.map((h,i)=>{const e=ejercicio(h.ex);return `<div class="card"><h2>${e.nombre}</h2><p class="mu">${e.mus} · ${e.tipo} · ${e.equipo}</p>
   <div class="rejilla">${campo(h,'series','Series')}${campo(h,'min','Reps mín.')}${campo(h,'max','Reps máx.')}${campo(h,'rir','RIR')}${campo(h,'desc','Descanso s')}</div>
   <label>Sustituir por<select data-sust="${h.uid}">${EX.filter(o=>o.pat===e.pat).map(o=>opcion(o.id,o.nombre,e.id)).join('')}</select></label>
   <div class="fila"><button data-ej="up,${i}" aria-label="Subir">↑</button><button data-ej="down,${i}" aria-label="Bajar">↓</button><button data-ej="del,${i}">Quitar</button></div></div>`}).join('')}
  <div class="card"><label>Añadir ejercicio<select id="anadir"><option value="">Elegir…</option>${porMusculo()}</select></label></div>`;
},
historial(){
  return `${volver('inicio')}<h1>Historial</h1>${S.hist.slice().reverse().map(s=>`<button class="card lista" data-ses="${s.id}"><b>${fmtL(s.fecha)}</b><br><span class="mu">${esc(s.nombre)} · ${s.ejercicios.reduce((a,x)=>a+x.sets.length,0)} series · ${s.min} min${s.descarga?' · descarga':''}</span></button>`).join('')||'<div class="card"><p>Aún no hay entrenos guardados.</p></div>'}`;
},
detalle(){
  const s=S.hist.find(x=>x.id===verSesion);if(!s)return V.historial();
  return `${volver('historial','Historial')}<h1>${esc(s.nombre)}</h1><p class="mu">${fmtL(s.fecha)} · ${s.min} min · ${tipo('Registrado')}</p><p class="mu">Puedes corregir cualquier cifra; se guarda al salir de la casilla.</p>
  ${s.ejercicios.map((x,i)=>{const e=ejercicio(x.ex);return `<div class="card"><h2>${e.nombre}</h2><div class="set"><span></span><span class="hd">${unidadKg(e)}</span><span class="hd">reps</span><span class="hd">RIR</span><span></span></div>
   ${x.sets.map((y,j)=>`<div class="set"><span class="mu">${j+1}</span><input inputmode="decimal" value="${y.kg}" data-r="${i},${j},kg"><input inputmode="numeric" value="${y.reps}" data-r="${i},${j},reps"><input inputmode="numeric" value="${y.rir}" data-r="${i},${j},rir"><button data-borraserie="${i},${j}" aria-label="Borrar serie">✕</button></div>`).join('')}</div>`}).join('')}
  <button data-act="repetir">Repetir este entreno</button><button data-act="borrarsesion">Borrar entreno</button>`;
},
progreso(){
  if(!S.hist.length)return `${volver('inicio')}<h1>Progreso</h1><div class="card"><p>Cuando termines tu primer entreno verás aquí tus datos reales.</p></div>`;
  const ahora=Date.now(), a=resumen(S.hist,lunes(ahora),Infinity), b=resumen(S.hist,lunes(ahora,1),lunes(ahora));
  const fila=(n,x,y,u='')=>`<tr><td>${n}</td><td><b>${x.toLocaleString('es-ES')}${u}</b></td><td class="mu">${y.toLocaleString('es-ES')}${u}</td></tr>`;
  const ids=[...new Set(S.hist.slice().reverse().flatMap(s=>s.ejercicios.map(x=>x.ex)))];
  const id=ids.includes(verEx)?verEx:ids[0], h=historial(S.hist,id,true), conPeso=tipoCarga(h);
  const ses=h.map(x=>({fecha:x.fecha,sets:comparables(x.sets,conPeso)})).filter(x=>x.sets.length);
  const rec=mejorSerie(ses.flatMap(x=>x.sets)), reps=ses.map(x=>({fecha:x.fecha,v:x.sets.reduce((t,s)=>t+s.reps,0)}));
  const musculos=Object.keys({...b.mus,...a.mus}).sort((x,y)=>(a.mus[y]||0)-(a.mus[x]||0));
  const semanas=[7,6,5,4,3,2,1,0].map(k=>({fecha:lunes(ahora,k),r:resumen(S.hist,lunes(ahora,k),k?lunes(ahora,k-1):Infinity)})).filter(x=>x.r.entrenos);
  const mv=musculos.includes(verMus)?verMus:musculos[0];
  return `${volver('inicio')}<h1>Progreso</h1>
  <div class="card">${tipo('Calculado')}<h2>Esta semana</h2><table><tr><th></th><th>Ahora</th><th class="mu">Anterior</th></tr>
  ${fila('Entrenos',a.entrenos,b.entrenos)}${fila('Series',a.series,b.series)}${fila('Series efectivas',a.efectivas,b.efectivas)}${fila('Tiempo',a.min,b.min,' min')}${fila('Kilos totales',Math.round(a.kilos),Math.round(b.kilos),' kg')}</table></div>
  <div class="card">${tipo('Calculado')}<h2>Por músculo</h2><p class="mu">Series efectivas (RIR 4 o menos) y días por semana.</p>${musculos.map(m=>`<p>${m}: <b>${n1(a.mus[m]||0)}</b> <span class="mu">(antes ${n1(b.mus[m]||0)}) · ${a.freq[m]||0} días</span></p>`).join('')}
  ${mv?`<label>Evolución del volumen<select id="verMus">${musculos.map(m=>opcion(m,m,mv)).join('')}</select></label>${grafica(semanas.map(x=>({fecha:x.fecha,v:x.r.mus[mv]||0})),'series')}`:''}</div>
  <div class="card"><h2>Por ejercicio</h2><select id="verEx">${ids.map(i=>opcion(i,ejercicio(i).nombre,id)).join('')}</select>
  <p>Récord ${tipo('Registrado')}<br><b>${textoSerie(rec)}</b></p>
  <p>${conPeso?'Fuerza máxima estimada '+tipo('Estimación'):'Mejor serie, repeticiones '+tipo('Registrado')}</p>${grafica(ses.map(x=>({fecha:x.fecha,v:Math.max(...x.sets.map(marca))})),conPeso?'kg estimados':'repeticiones')}
  ${conPeso?'<p class="mu">Fórmula de Epley: kg × (1 + reps/30). Es orientativa, sobre todo con muchas repeticiones.</p>':''}
  <p>Repeticiones totales por sesión ${tipo('Calculado')}</p>${grafica(reps,'repeticiones')}
  ${ses.slice(-10).reverse().map(x=>`<p><span class="mu">${fmtF(x.fecha)}</span> · ${x.sets.map(textoSerie).join(', ')}</p>`).join('')}</div>`;
},
rangos(){
  const ids=[...new Set(S.hist.flatMap(h=>h.ejercicios.map(x=>x.ex)))];
  const lista=ids.map(id=>({e:ejercicio(id),p:mejora(S.hist,id)})).filter(x=>x.p!==null).sort((a,b)=>b.p-a.p);
  const mus={};lista.forEach(x=>(mus[x.e.mus]=mus[x.e.mus]||[]).push(x.p));
  const medias=Object.entries(mus).map(([m,v])=>[m,v.reduce((a,b)=>a+b,0)/v.length]).sort((a,b)=>b[1]-a[1]);
  const chip=p=>{const r=rangoDe(p);return `<b style="color:${r[2]}">${r[0]}</b> <span class="mu">+${Math.round(p)} %</span>`};
  return `<h1>Rangos</h1><div class="card">${mapaCuerpo(Object.fromEntries(medias.map(([m,p])=>[m,rangoDe(p)[2]])))}
  <p>${RANGOS.map(r=>`<span class="tag"><span style="color:${r[2]}">●</span> ${r[0]} +${r[1]} %</span>`).join('')}</p>
  <p class="mu">Mide cuánto has mejorado desde tu primer registro. Es una escala propia para motivarte, no una medida científica de músculo. Gris: sin datos.</p></div>
  ${lista.length?`<div class="card"><h2>Por músculo</h2>${medias.map(([m,p])=>`<p>${m} · ${chip(p)}</p>`).join('')}</div><div class="card"><h2>Por ejercicio</h2>${lista.map(x=>`<div class="rango"><p><span>${x.e.nombre}</span><span class="nivel">${chip(x.p)}</span></p>${barraRango(x.p)}</div>`).join('')}</div>`:'<div class="card"><p>Registra tu primer entreno. Todo empieza en Hierro.</p></div>'}`;
},
biblioteca(){
  return `<h1>Biblioteca</h1><input id="busca" placeholder="Buscar ejercicio o músculo" value="${esc(busca)}">
  <select id="filtro" style="margin:10px 0 14px"><option value="">Todos los músculos</option>${[...new Set(EX.map(e=>e.mus))].map(m=>opcion(m,m,filtro)).join('')}</select><div id="resultados">${listaBiblio()}</div>`;
},
perfil(){
  const p=S.perfil, sel=(k,vals,f)=>`<select data-p="${k}">${vals.map(v=>opcion(v,f(v),p[k])).join('')}</select>`;
  const enApp=window.navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  const aviso=enApp?'':`<div class="card warn"><h2>Estás en el navegador</h2><p>Hierro en el navegador guarda sus datos aparte de la app de la pantalla de inicio. Para usar solo la app: pasa tus datos con <b>Exportar copia</b> (si la app está vacía) o con el código de hoy, y a partir de ahí usa únicamente la app.</p></div>`;
  return `<h1>Perfil</h1>${aviso}<div class="card">
  <label>Peso (kg)<input inputmode="decimal" data-p="peso" value="${p.peso}"></label><label>Altura (cm)<input inputmode="numeric" data-p="altura" value="${p.altura}"></label>
  <label>Días por semana${sel('dias',[3,4,5,6],v=>v+' días')}</label><label>Tiempo por sesión${sel('min',[30,45,60,75,90],v=>v+' min')}</label>
  <label>Material${sel('modo',['g','c','k'],v=>({g:'Gimnasio completo',c:'Casa: solo mi cuerpo',k:'Parque: barras y paralelas'}[v]))}</label>
  <button data-go="rutina">Editar rutina</button></div>
  <button data-go="cuerpo">Peso, medidas y fotos</button><button data-go="criterios">Criterios de la app</button>
  <div class="card"><h2>Copia de seguridad</h2><p class="mu">Última: ${S.copia?fmtF(S.copia):'nunca'}. Guárdala en Archivos o iCloud.</p>
  <button data-act="exp">Exportar copia</button><label class="file">Restaurar copia<input type="file" accept=".json,application/json" id="imp" hidden></label></div>
  <div class="card"><h2>Informe mensual</h2><p class="mu">Hierro lo calcula y lo abre en Mail. Tú solo pulsas enviar.</p>
  <label>Enviar a<input id="correo" type="email" autocapitalize="off" value="${esc(leeAjuste('hierro_correo'))}" placeholder="tu@correo.com"></label>
  <button data-act="informe">Preparar informe</button></div>
  <div class="card"><h2>Pasar el entreno de hoy</h2><p class="mu">Para llevar lo que has registrado de hoy de un sitio a otro (navegador o app del móvil). Solo añade lo que falte; no borra nada.</p>
  <button data-act="codigo">Crear código de hoy</button>
  ${codigoSalida?`<textarea id="codigoOut" readonly rows="4">${esc(codigoSalida)}</textarea><button data-act="copiar">Copiar código</button>`:''}
  <label>Pegar código recibido<textarea id="codigoIn" rows="3" placeholder="HIERRO-HOY1:…"></textarea></label>
  <button data-act="recibir">Añadir los entrenos de hoy</button></div>
  <p class="mu">Versión ${VERSION} · ${S.hist.length} entrenos guardados</p>`;
},
cuerpo(){
  const M=[['peso','Peso (kg)'],['cintura','Cintura (cm)'],['pecho','Pecho (cm)'],['brazo','Brazo (cm)'],['muslo','Muslo (cm)'],['cadera','Cadera (cm)']];
  const reg=S.cuerpo.slice().sort((a,b)=>a.fecha-b.fecha);
  return `${volver('perfil')}<h1>Mi cuerpo</h1><div class="card"><h2>Apuntar hoy</h2><p class="mu">Rellena solo lo que hayas medido.</p><div class="rejilla">${M.map(([k,t])=>`<label>${t}<input inputmode="decimal" id="m_${k}"></label>`).join('')}</div><button class="pri" data-act="medir">Guardar</button></div>
  ${M.map(([k,t])=>{const s=reg.filter(c=>k in c);return s.length?`<div class="card">${tipo('Registrado')}<h2>${t}</h2><p><b>${n1(s[s.length-1][k])}</b> <span class="mu">${fmtF(s[s.length-1].fecha)}</span></p>${grafica(s.map(c=>({fecha:c.fecha,v:c[k]})),t)}</div>`:''}).join('')}
  ${reg.length?`<div class="card"><h2>Registros</h2>${reg.slice().reverse().slice(0,20).map(c=>`<p>${fmtF(c.fecha)} · ${M.filter(([k])=>k in c).map(([k])=>k+' '+n1(c[k])).join(', ')}</p><button data-borramedida="${c.id}">Borrar</button>`).join('')}</div>`:''}
  <div class="card"><h2>Fotos de evolución</h2><p class="mu">Se quedan en este móvil. No se suben a ningún sitio.</p><label class="file">Añadir foto<input type="file" accept="image/*" id="foto" hidden></label>
  ${fotos.length>1?`<p><b>Primera y última</b></p><div class="fotos"><figure><img src="${fotos[0].img}" alt="Primera foto"><figcaption>${fmtF(fotos[0].fecha)}</figcaption></figure><figure><img src="${fotos[fotos.length-1].img}" alt="Última foto"><figcaption>${fmtF(fotos[fotos.length-1].fecha)}</figcaption></figure></div>`:''}
  <div class="fotos">${fotos.slice().reverse().map(f=>`<figure><img src="${f.img}" alt="Foto del ${fmtF(f.fecha)}"><figcaption>${fmtF(f.fecha)}</figcaption><button data-borrafoto="${f.id}">Borrar</button></figure>`).join('')}</div></div>`;
},
criterios(){
  return `${volver('entrenar')}<h1>Criterios</h1>
  <div class="card"><h2>Volumen</h2><p>Punto de partida: unas 10-16 series semanales por músculo grande; se ajusta según recuperación y rendimiento. Más series suelen dar más músculo, cada vez con menos beneficio. El músculo principal cuenta 1 y el secundario 0,5. Es efectiva la serie completada con RIR 4 o menos.</p></div>
  <div class="card"><h2>Esfuerzo (RIR)</h2><p>RIR son las repeticiones que te quedaban. Objetivo: 2 en los básicos y 1 en los aislamientos. No hace falta llegar al fallo.</p></div>
  <div class="card"><h2>Descanso</h2><p>150-120 s en los multiarticulares y 75-90 s en los aislamientos. Descansar más de 60 s parece ayudar un poco.</p></div>
  <div class="card"><h2>Progresión doble</h2><p><b>Subir peso:</b> todas las series al tope de repeticiones, mismo peso y RIR 1 o más. En ejercicios de hombro, dos sesiones seguidas.</p><p><b>Mantener:</b> en el resto de casos, buscando 1 repetición más.</p><p><b>Bajar:</b> mayoría de series bajo el mínimo, o molestia marcada (10 % menos).</p><p><b>Revisar:</b> 3 sesiones sin mejorar.</p></div>
  <div class="card"><h2>Avisos</h2><p>Fatiga: el rendimiento cae más de un 3 % dos sesiones seguidas en 2 ejercicios o más. Volumen: menos del 70 % de lo previsto en dos semanas. Descarga: se ofrece tras unas 6 semanas. Son orientaciones prácticas, no reglas científicas cerradas.</p></div>
  <div class="card"><h2>Frecuencia y reparto</h2><p>La rutina recomendada toca casi todos los músculos unas dos veces por semana, para repartir las series.</p></div>`;
}};

function listaBiblio(){
  const limpia=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const q=limpia(busca.trim()).split(/\s+/);
  const l=EX.filter(e=>(!filtro||e.mus===filtro)&&q.every(p=>limpia(e.nombre+' '+e.mus+' '+e.sec.join(' ')+' '+e.equipo).includes(p)));
  return l.map(e=>{const h=historial(S.hist,e.id,true), o=objetivo(e), alt=EX.filter(x=>x.pat===e.pat&&x.id!==e.id);
    return `<div class="card"><h2>${e.nombre}</h2><span class="tag">${e.mus}</span>${e.sec.map(m=>`<span class="tag">+ ${m}</span>`).join('')}<span class="tag">${e.tipo}</span><span class="tag">${e.equipo}</span>
    <details><summary>Ficha completa</summary><p class="mu">Recomendado: ${o.series} × ${o.min}-${o.max} · RIR ${o.rir} · descanso ${o.desc} s</p>${fichaTexto(e)}
    <p><b>Alternativas:</b> ${alt.map(x=>x.nombre).join(', ')||'ninguna'}</p><p><b>Tu historial</b></p>${h.slice(-5).reverse().map(x=>`<p class="mu">${fmtF(x.fecha)} · ${x.sets.map(textoSerie).join(', ')}</p>`).join('')||'<p class="mu">Sin registros.</p>'}</details></div>`}).join('')||'<p class="mu">No hay ejercicios con esa búsqueda.</p>';
}
function calendario(){
  const hoy=new Date(), m=new Date(hoy.getFullYear(),hoy.getMonth()+mesVer,1), dias=new Set(S.hist.map(s=>diaKey(s.fecha))), r=racha(S.hist,S.perfil.dias,Date.now());
  const celdas=Array((m.getDay()+6)%7).fill('<span></span>').concat(Array.from({length:new Date(m.getFullYear(),m.getMonth()+1,0).getDate()},(_,i)=>{const t=new Date(m.getFullYear(),m.getMonth(),i+1);return `<span class="d ${dias.has(diaKey(t))?'si':''} ${diaKey(t)===diaKey(hoy)?'hoy':''}">${i+1}</span>`}));
  return `<div class="card"><p class="eyebrow">Racha</p><h2><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c1 3.5 4.5 5 4.5 9.5A4.5 4.5 0 0 1 7.5 12c0-2 1-3.2 2-4.5.3 1.6 1 2.5 2 3C11 7.5 11.3 5.2 12 3z"/></svg>${r.entrenos} ${r.entrenos===1?'entreno':'entrenos'} seguidos</h2><p class="mu">${r.semanas} ${r.semanas===1?'semana completa':'semanas completas'}. Tus ${7-S.perfil.dias} descansos por semana no la rompen.</p>
  <div class="mes"><button data-mes="-1" aria-label="Mes anterior">‹</button><b>${m.toLocaleDateString('es-ES',{month:'long',year:'numeric'})}</b><button data-mes="1" aria-label="Mes siguiente">›</button></div>
  <div class="cal">${['L','M','X','J','V','S','D'].map(x=>`<span class="hd">${x}</span>`).join('')}${celdas.join('')}</div></div>`;
}
function sesion(){
  const a=S.activa, n=a.ejercicios.length;
  if(a.pausa)return `<h1>En pausa</h1><div class="card"><h2>${esc(a.nombre)}</h2><p class="mu">Tu entreno está guardado.</p><button class="pri" data-act="reanudar">Reanudar</button><button data-act="fin">Terminar y guardar</button><button class="peligro" data-act="descartar">Descartar entreno</button></div>`;
  const i=Math.max(0,Math.min(a.actual,n-1)), h=a.ejercicios[i];
  const cab=`<header class="cab"><button class="icono" data-go="inicio" aria-label="Salir sin terminar">‹</button><div><b>${esc(a.nombre)}</b><br><span class="mu"><span id="transcurrido">${transcurrido()}</span> · ${seriesHechas()} ${seriesHechas()===1?'serie':'series'}</span></div><button data-act="pausar">Pausa</button><button class="icono" data-act="menu" aria-label="Más opciones">⋯</button></header>`;
  const anadir=`<label>Añadir ejercicio<select id="anadirSesion"><option value="">Elegir…</option>${porMusculo()}</select></label>`;
  const salir=`<button data-act="fin">Terminar entreno</button><button class="peligro" data-act="descartar">Descartar entreno</button>`;
  if(!h)return `${cab}<div id="huecoDesc"></div><div class="cuerpo">${anadir}${salir}</div>`;
  const e=ejercicio(h.ex), u=historial(S.hist,h.ex,true).pop();
  const pendiente=h.sets.findIndex(x=>!x.ok), j=h.sel!=null&&h.sets[h.sel]?h.sel:pendiente;
  const barra=`<div class="tramos">${a.ejercicios.map((y,k)=>{const hecho=y.sets.length&&y.sets.every(q=>q.ok);return `<button class="${k===i?'on':''} ${hecho?'hecho':''}" data-ir="${k}" ${k===i?'aria-current="step"':''}>${hecho?'✓ ':''}${esc(nombreCorto(ejercicio(y.ex)))}</button>`}).join('')}</div>`;
  const ultHecha=h.sets.map((x,k)=>x.ok?k:-1).filter(k=>k>=0).pop();
  const completo=h.sets.length&&pendiente<0;
  const kgTxt=y=>y.kg!==''&&+String(y.kg).replace(',','.')>0?esc(y.kg)+' kg × ':'';
  const fila=(y,k)=>`<button class="serie ${y.ok?'ok':''}" data-sel="${k}"><span>Serie ${k+1}</span><b>${kgTxt(y)}${esc(y.reps)}${kgTxt(y)?'':' reps'}</b><span>${y.ok?`RIR ${y.rir>=4?'4+':y.rir} ${y.record?'· Récord ':''}✓`:''}</span></button>`;
  const paso=(y,k,c,titulo,modo)=>`<div class="paso"><span class="mu">${titulo}</span><div class="pasoFila"><button data-paso="${c},-1" aria-label="Menos ${titulo}">−</button><input inputmode="${modo}" value="${esc(y[c])}" data-s="${i},${k},${c}" placeholder="—" aria-label="${titulo}"><button data-paso="${c},1" aria-label="Más ${titulo}">+</button></div></div>`;
  const editor=(y,k)=>{
    const aprox=e.tipo==='Compuesto'&&e.inc&&k===0&&!y.ok&&numero(y.kg)>0?`<p class="mu">Aproximación: ${n1(redondea(y.kg*0.5,e.inc))} kg × 8 y ${n1(redondea(y.kg*0.75,e.inc))} kg × 4 (no se apuntan).</p>`:'';
    return `<div class="card editor"><h3>Serie ${k+1}${y.ok?' · corregir':''}</h3>${paso(y,k,'kg',{'lastre kg':'Lastre (kg)','kg/mano':'Kilos por mano','kg total':'Kilos en total',kg:'Kilos'}[unidadKg(e)],'decimal')}${paso(y,k,'reps','Repeticiones','numeric')}
    <span class="mu">¿Cuántas te quedaban?</span><div class="rir">${[0,1,2,3,4].map(r=>`<button class="${y.rir!==''&&(r<4?+y.rir===r:+y.rir>=4)?'on':''}" data-rir="${r}">${r<4?r:'4+'}</button>`).join('')}</div>${y.ok?`<button class="enlace" data-desmarcar="${k}">Desmarcar serie</button>`:''}${aprox}</div>`;
  };
  const series=h.sets.map((y,k)=>(k===j?editor(y,k):fila(y,k))+(k===ultHecha?consejoHtml(h,e,completo):'')).join('');
  const calienta=i===0&&!seriesHechas()?`<details class="plegado"><summary>Calentamiento</summary><p>${/Cuádriceps|Glúteos|Isquios/.test(e.mus)?'10 sentadillas sin peso<br>10 puentes de glúteo':HOMBRO[S.perfil.modo]}</p></details>`:'';
  const principal=j>=0?`<button class="pri" data-ok="${i},${j}">${h.sets[j].ok?'Guardar corrección':'Serie hecha'}</button>`
    :i<n-1?`<button class="pri" data-ir="${i+1}">Siguiente ejercicio</button>`:`<button class="pri" data-act="fin">Terminar entreno</button>`;
  const hoja=menu?`<div class="velo" data-act="menu"></div><div class="hoja" role="dialog" aria-label="Más opciones">
   <div class="fila"><button data-act="masserie">+ Serie</button><button data-act="menosserie">− Serie</button></div>
   ${i<n-1&&pendiente>=0?'<button data-act="luego">Dejar para luego</button>':''}
   ${a.descansoFin>Date.now()?'<div class="fila"><button data-act="menos15">Descanso −15 s</button><button data-act="mas30">Descanso +30 s</button></div>':''}
   <details class="plegado" id="tecnica"><summary>Técnica</summary>${fichaTexto(e)}</details>
   <button class="${h.dolor?'on':''}" data-dolor="${i}">${h.dolor?'Molestia marcada':'Me ha molestado'}</button>
   <label>Sustituir ejercicio<select data-swap="${i}">${opciones(e.pat,S.perfil.modo).concat(e.modos.includes(S.perfil.modo)?[]:[e]).map(o=>opcion(o.id,o.nombre,e.id)).join('')}</select></label>
   ${anadir}<button data-act="quitarej">Quitar de este entreno</button>${salir}
   <button data-act="menu">Cerrar</button></div>`:'';
  return `${cab}<div id="huecoDesc"></div>${barra}
  <div class="cuerpo" data-clave="${i}-${h.ex}">
  <div class="titulo"><p class="mu">Ejercicio ${i+1} de ${n}</p><h2 class="nombre">${e.nombre}</h2><p class="dato">${h.series} series · ${h.min}-${h.max} reps · RIR ${h.rir}</p>${u?`<p class="mu">Última vez (${fmtF(u.fecha)}): ${u.sets.map(textoSerie).join(' · ')}</p>`:''}</div>
  ${calienta}${ultHecha==null?consejoInicial(h):''}
  <div class="series">${series}</div></div>
  <div class="dock">${principal}</div>${hoja}`;
}
const porGrupo=l=>{const g={};l.forEach(h=>{const m=ejercicio(h.ex).mus;(g[m]=g[m]||[]).push(h)});return Object.entries(g).map(([m,x])=>`<p class="grupo">${m}</p>${x.map(h=>`<p class="linea"><span>${ejercicio(h.ex).nombre}</span><span class="mu">${h.series} × ${h.min}-${h.max}</span></p>`).join('')}`).join('')||'<p class="mu">Sin ejercicios.</p>'};
// Una sola tarjeta de recomendación
const FLECHA={subir:'↑ ',bajar:'↓ ',mantener:'→ ',revisar:'! '};
const tarjeta=(accion,titulo,motivo)=>`<div class="evalua ${accion}"><b>${FLECHA[accion]||''}${titulo}</b><span>${motivo}</span></div>`;
const textoAccion=(r,e)=>r.accion==='subir'?`Sube a ${n1(r.kg)} kg`:r.accion==='bajar'?(e.inc?`Baja a ${n1(r.kg)} kg`:'Baja la dificultad'):r.accion==='revisar'?'Revisa este ejercicio':(e.inc?`Mantén ${n1(r.kg)} kg`:'Mantén el peso corporal');
function consejoInicial(h){
  if(h.dolor){
    const e=ejercicio(h.ex), kg=numero(h.sets[0]?.kg);
    return tarjeta('bajar',!e.inc?'Baja la dificultad':kg>0?`Baja a ${n1(kg)} kg × ${h.min}`:'Usa menos peso','Te ha molestado: empieza más ligero. Si vuelve a molestar, para este ejercicio.');
  }
  const p=h.prop;if(!p||!p.por)return '';
  const t={inicio:'Primera vez',subir:'Sube a',mantener:'Mantén',bajar:'Baja a',revisar:'Revisa',descarga:'Descarga'}[p.accion]||'Objetivo';
  return tarjeta(p.accion,p.kg?`${t} ${n1(p.kg)} kg × ${p.reps}`:`${t}: ${p.reps} reps`,p.por);
}
// Tras la última serie guardada: el peso para la siguiente o, si el ejercicio está completo, la próxima sesión
function consejoHtml(h,e,completo){
  if(S.activa.descarga)return '';
  const o=objOf(h), hechas=h.sets.filter(x=>x.ok);
  if(!completo){const r=consejoSerie(e,o,hechas[hechas.length-1],h.dolor,historial(S.hist,h.ex));return tarjeta(r.accion,textoAccion(r,e),r.motivo)}
  // Mismo cálculo que usará la app al empezar la próxima sesión, incluido este entreno
  const sets=hechas.map(x=>validaSerie(x,e).serie).filter(Boolean);
  const p=propuesta(e,[...historial(S.hist,h.ex),{sets,dolor:h.dolor,fecha:Date.now()}],o);
  const cuanto=e.inc?`${n1(p.kg)} kg × ${p.reps}`:`${p.reps} reps`;
  const verbo={subir:'sube a ',bajar:'baja a ',mantener:'mantén ',revisar:'revisa, '}[p.accion]||'';
  return tarjeta(p.accion,`Próxima sesión: ${verbo}${cuanto}`,p.motivo||p.por);
}
const seriesHechas=()=>S.activa.ejercicios.reduce((t,h)=>t+h.sets.filter(s=>s.ok).length,0);
function transcurrido(){const a=S.activa,t=Math.max(0,Math.floor(((a.pausa||Date.now())-a.inicio-a.pausaTotal)/60000));return t+' min'}
function mapaCuerpo(col){
  const c=m=>col[m]||'#d3d8df';
  const r=(m,x,y,w,h,rx=7)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c(m)}"><title>${m}</title></rect>`;
  const par=(m,x,y,w,h,rx)=>r(m,x,y,w,h,rx)+r(m,140-x-w,y,w,h,rx);
  const base=`<circle cx="70" cy="22" r="15" fill="#b9c0ca"/><rect x="62" y="36" width="16" height="10" fill="#b9c0ca"/><rect x="47" y="46" width="46" height="100" rx="14" fill="#e8ebef"/>`;
  const manos=par('Antebrazo',15,120,13,36,6).replace(/#d3d8df/g,'#b9c0ca');
  return `<svg viewBox="0 0 320 300" width="100%" role="img" aria-label="Mapa de músculos, delante y detrás">
  <g transform="translate(5,0)">${base}${manos}${par('Hombro',28,47,22,24,11)}${par('Pecho',47,50,22,28,9)}${par('Bíceps',23,73,17,44,8)}${r('Abdomen',54,82,32,58,9)}${par('Cuádriceps',46,150,22,74,11)}${par('Gemelos',49,230,17,52,8)}<text x="70" y="298" text-anchor="middle" fill="#59616d" font-size="11">Delante</text></g>
  <g transform="translate(175,0)">${base}${manos}${par('Hombro',28,47,22,24,11)}${r('Espalda',47,50,46,78,12)}${par('Tríceps',23,73,17,44,8)}${par('Glúteos',47,132,22,30,11)}${par('Isquios',47,166,21,58,10)}${par('Gemelos',49,230,17,52,8)}<text x="70" y="298" text-anchor="middle" fill="#59616d" font-size="11">Detrás</text></g></svg>`;
}

function grafica(pts,uni){
  const W=320,H=170,v=pts.map(p=>p.v);let lo=Math.min(...v),hi=Math.max(...v);if(hi===lo){hi+=1;lo=Math.max(0,lo-1)}
  const x=i=>pts.length===1?W/2:44+i*(W-56)/(pts.length-1), y=n=>16+(hi-n)/(hi-lo)*(H-44), f=n=>Math.round(n*10)/10;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Evolución en ${uni}">
  ${[hi,lo].map(n=>`<line x1="40" x2="${W-6}" y1="${y(n)}" y2="${y(n)}" stroke="#d9dee5"/><text x="0" y="${y(n)+4}" fill="#59616d" font-size="11">${f(n)}</text>`).join('')}
  <polyline fill="none" stroke="#5b8200" stroke-width="2.5" points="${pts.map((p,i)=>x(i)+','+y(p.v)).join(' ')}"/>
  ${pts.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.v)}" r="4" fill="#5b8200"/>`).join('')}
  <text x="40" y="${H-6}" fill="#59616d" font-size="11">${fmtF(pts[0].fecha)}</text>${pts.length>1?`<text x="${W-6}" y="${H-6}" text-anchor="end" fill="#59616d" font-size="11">${fmtF(pts[pts.length-1].fecha)}</text>`:''}</svg>`;
}

