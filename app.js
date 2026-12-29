const KEY='hierro_v1';
const DEF={perfil:{peso:82,altura:183,dias:5,min:60,modo:'g'},idx:0,swaps:{},hist:[],activa:null,copia:null};
let S=load(), tab='inicio', verEx=null, timer={end:0,id:null}, audio=null, lock=null, guardaOk=true;
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));return d?{...DEF,...d,perfil:{...DEF.perfil,...d.perfil}}:structuredClone(DEF)}catch(e){return structuredClone(DEF)}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));guardaOk=true}catch(e){guardaOk=false;alert('No se ha podido guardar en el móvil. Exporta una copia desde Perfil.')}}
const $=s=>document.querySelector(s), ex=id=>EX.find(e=>e.id===id);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)&&n>=0?n:null};
const fmtF=d=>new Date(d).toLocaleDateString('es-ES',{day:'numeric',month:'short'});

// ---------- Rutina ----------
const plan=()=>PLANES[S.perfil.dias];
function opciones(pat){return EX.filter(e=>e.pat===pat&&e.modos.includes(S.perfil.modo))}
function huecos(dia){
  const usados=[];
  return DIAS[dia][1].map((h,i)=>{
    const [pat,series,min,max,desc]=h, ops=opciones(pat); if(!ops.length)return null;
    const key=S.perfil.modo+':'+dia+':'+i;
    let e=ops.find(o=>o.id===S.swaps[key]);
    if(!e){const libres=ops.filter(o=>!usados.includes(o.id));const l=libres.length?libres:ops;
      // en el segundo día que se repite un patrón se usa otra variante
      e=l[(dia==='piernaB'&&(pat==='sent'||pat==='femo'))?Math.min(1,l.length-1):0]}
    usados.push(e.id);
    const r=e.inc?[min,max]:[Math.max(min,8),Math.max(max+5,15)];
    return {key,ex:e.id,series,min:r[0],max:r[1],desc};
  }).filter(Boolean);
}
const minutos=l=>Math.round(5+l.reduce((t,h)=>t+1+h.series*(45+h.desc)/60,0));
// Recorta: primero series de los accesorios, luego descansos cortos, luego ejercicios del final
function ajustar(lista,max){
  const l=lista.map(h=>({...h}));
  for(let i=l.length-1;i>=0&&minutos(l)>max;i--) if(l[i].series>2&&i>1) l[i].series=2;
  if(minutos(l)>max) l.forEach(h=>h.desc=Math.max(60,h.desc-30));
  while(minutos(l)>max&&l.length>3) l.pop();
  for(let i=l.length-1;i>=0&&minutos(l)>max;i--) l[i].series=2;
  return l;
}
function sumaMusculos(v,id,n){
  const e=ex(id), parte=m=>m!=='Hombro'?m:e.pat==='lat'?'Hombro lateral':(e.pat==='escap'||e.pat==='tirh')?'Hombro posterior':'Hombro anterior';
  const a=parte(e.mus);v[a]=(v[a]||0)+n;e.sec.forEach(m=>{const b=parte(m);v[b]=(v[b]||0)+n/2});
}
const ordena=v=>Object.entries(v).sort((a,b)=>b[1]-a[1]);
function volumen(){const v={};plan().forEach(d=>huecos(d).forEach(h=>sumaMusculos(v,h.ex,h.series)));return ordena(v)}

// ---------- Progreso ----------
// Marca de una serie: fuerza estimada (fórmula de Epley) o repeticiones si no hay peso
const marca=s=>s.kg>0?+s.kg*(1+(+s.reps)/30):+s.reps;
const mejorSerie=sets=>sets.reduce((m,x)=>!m||(+x.kg>+m.kg&&+x.kg>0&&!(+m.kg>0))||marca(x)>marca(m)?x:m,null);
const textoSerie=x=>+x.kg>0?`${+x.kg} kg × ${+x.reps}`:`${+x.reps} reps`;
// Con lastre y sin lastre no se comparan entre sí
const comparables=(sets,kg)=>sets.filter(x=>(+x.kg>0)===(kg>0));
function esRecord(id,serie){
  const antes=comparables(historial(id).flatMap(h=>h.sets),+serie.kg);
  return antes.length>0&&marca(serie)>Math.max(...antes.map(marca))+0.01;
}
const lunes=(atras=0)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7-7*atras);return d.getTime()};
function resumen(desde,hasta){
  const ses=S.hist.filter(s=>s.fecha>=desde&&s.fecha<hasta), r={entrenos:ses.length,series:0,min:0,kilos:0,mus:{}};
  ses.forEach(s=>{r.min+=+s.min||0;s.ejercicios.forEach(x=>{const mano=ex(x.ex).nombre.includes('mancuerna')?2:1;r.series+=x.sets.length;sumaMusculos(r.mus,x.ex,x.sets.length);x.sets.forEach(y=>r.kilos+=(+y.kg||0)*(+y.reps||0)*mano)})});
  return r;
}
function grafica(pts,uni){
  const W=320,H=170,v=pts.map(p=>p.v);let lo=Math.min(...v),hi=Math.max(...v);if(hi===lo){hi+=1;lo=Math.max(0,lo-1)}
  const x=i=>pts.length===1?W/2:44+i*(W-56)/(pts.length-1), y=n=>16+(hi-n)/(hi-lo)*(H-44), f=n=>Math.round(n*10)/10;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Evolución en ${uni}">
  ${[hi,lo].map(n=>`<line x1="40" x2="${W-6}" y1="${y(n)}" y2="${y(n)}" stroke="#262a31"/><text x="0" y="${y(n)+4}" fill="#98a1a9" font-size="11">${f(n)}</text>`).join('')}
  <polyline fill="none" stroke="#d4ff3f" stroke-width="2.5" points="${pts.map((p,i)=>x(i)+','+y(p.v)).join(' ')}"/>
  ${pts.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.v)}" r="4" fill="#d4ff3f"/>`).join('')}
  <text x="40" y="${H-6}" fill="#98a1a9" font-size="11">${fmtF(pts[0].fecha)}</text>${pts.length>1?`<text x="${W-6}" y="${H-6}" text-anchor="end" fill="#98a1a9" font-size="11">${fmtF(pts[pts.length-1].fecha)}</text>`:''}</svg>`;
}

// ---------- Sobrecarga progresiva ----------
const historial=id=>S.hist.filter(s=>!s.descarga).flatMap(s=>s.ejercicios.filter(x=>x.ex===id&&x.sets.length).map(x=>({...x,fecha:s.fecha})));
function propuesta(id,min,max,nSeries){
  const e=ex(id), h=historial(id), u=h[h.length-1];
  if(!u) return {kg:null,reps:min,por:e.inc?`Primera vez: elige un peso con el que hagas ${min}-${max} repeticiones dejando 2-3 sin hacer.`:`Primera vez: haz repeticiones limpias dejando 2 sin hacer.`};
  const kg=Math.max(...u.sets.map(s=>s.kg||0)), top=u.sets.filter(s=>(s.kg||0)===kg);
  const peor=Math.min(...top.map(s=>s.reps));
  const red=x=>e.inc?Math.max(0,Math.round(x/e.inc)*e.inc):0;
  if(u.dolor) return {kg:e.inc?red(kg*0.9):0,reps:min,por:'La última vez marcaste molestia. Bajo un 10 % (o haz menos repeticiones), recorrido cómodo. Si vuelve a doler, cambia de ejercicio y consulta a un fisio.'};
  const arriba=x=>{const k=Math.max(...x.sets.map(s=>s.kg||0));return x.sets.length>=Math.min(nSeries,x.plan||nSeries)&&x.sets.every(s=>(s.kg||0)===k&&s.reps>=max&&s.rir>=1)};
  if(arriba(u)){
    const p=h[h.length-2];
    if(e.hombro&&!(p&&arriba(p)&&Math.max(...p.sets.map(s=>s.kg||0))===kg))
      return {kg,reps:max,por:`Llegaste a ${max} en todo. Como este ejercicio pide hombro, confírmalo una sesión más antes de subir.`};
    return e.inc?{kg:red(kg+e.inc),reps:min,por:`Completaste ${max} repeticiones en todas las series con margen: sube ${e.inc} kg y vuelve a ${min}.`}
      :{kg:0,reps:max,por:'Ya llegas al tope: hazlo más difícil (baja en 3-4 s, pausa de 2 s) o cambia a una variante más dura.'};
  }
  if(peor<min&&e.inc&&kg>0) return {kg:red(Math.min(kg-e.inc,kg*0.93)),reps:min,por:`Alguna serie quedó por debajo de ${min}: baja un poco el peso para trabajar en el rango.`};
  return {kg,reps:Math.min(max,peor+1),por:`Mismo peso y busca 1 repetición más (la peor serie fue de ${peor}).`};
}

// ---------- Sesión ----------
function empezar(dia){
  if(S.activa&&!confirm('Hay un entreno a medias. ¿Descartarlo?'))return;
  const lista=ajustar(huecos(dia),S.perfil.min);
  const descarga=enDescarga();
  if(descarga) lista.forEach(h=>h.series=Math.max(1,Math.round(h.series*.6)));
  S.activa={dia,inicio:Date.now(),descarga,ejercicios:lista.map(nuevoEj)};
  if(descarga) S.activa.ejercicios.forEach(h=>{h.prop.por='Semana de descarga: mismo peso que la última vez, menos series y deja 3-4 repeticiones sin hacer.';h.sets.forEach(s=>s.rir=3)});
  save();tab='entrenar';render();window.scrollTo(0,0);despierto();
}
const enDescarga=()=>S.descarga&&Date.now()-S.descarga<7*864e5;
const tocaDescarga=()=>S.hist.length>=20&&!enDescarga()&&Date.now()-Math.max(S.descarga||0,S.hist[0].fecha)>42*864e5;
function nuevoEj(h){
  let p=propuesta(h.ex,h.min,h.max,h.series);
  if(enDescarga()){const u=historial(h.ex).pop();if(u)p={...p,kg:Math.max(...u.sets.map(s=>s.kg||0)),reps:h.min}}
  return {...h,plan:h.series,dolor:false,prop:p,sets:Array.from({length:h.series},()=>({kg:p.kg??'',reps:p.reps,rir:2,ok:false}))};
}
function cambiar(i,id){
  const h=S.activa?S.activa.ejercicios[i]:null;
  if(h.sets.some(s=>s.ok)&&!confirm('Se perderán las series de este ejercicio. ¿Cambiar?'))return render();
  S.swaps[h.key]=id;
  const n=huecos(S.activa.dia).find(x=>x.key===h.key);
  S.activa.ejercicios[i]=nuevoEj({...n,series:h.plan,desc:h.desc});save();render();
}
function marcar(i,j){
  const h=S.activa.ejercicios[i], s=h.sets[j], e=ex(h.ex);
  if(!s.ok){
    if(!num(s.reps)) return alert('Escribe las repeticiones.');
    if(e.inc&&num(s.kg)===null) return alert('Escribe los kilos (0 si es sin peso).');
    s.record=!S.activa.descarga&&esRecord(h.ex,{kg:num(s.kg)||0,reps:num(s.reps)});
    s.ok=true;descansar(h.desc);
    const sig=h.sets[j+1]; if(sig&&!sig.ok) sig.kg=s.kg;
  } else s.ok=false;
  save();render();
}
function terminar(){
  const a=S.activa;
  const ejs=a.ejercicios.map(h=>({ex:h.ex,plan:h.plan,dolor:h.dolor,sets:h.sets.filter(s=>s.ok).map(s=>({kg:num(s.kg)||0,reps:num(s.reps),rir:s.rir}))})).filter(x=>x.sets.length);
  if(!ejs.length){if(!confirm('No has marcado ninguna serie. ¿Descartar el entreno?'))return}
  else{
    S.hist.push({fecha:Date.now(),dia:a.dia,descarga:!!a.descarga,min:Math.round((Date.now()-a.inicio)/60000),ejercicios:ejs});
    const p=plan();let k=p.indexOf(a.dia,S.idx%p.length);if(k<0)k=p.indexOf(a.dia);S.idx=(k+1)%p.length;
  }
  S.activa=null;parar();if(lock){lock.release().catch(()=>{});lock=null}
  save();tab='inicio';render();window.scrollTo(0,0);
}
async function despierto(){try{lock=await navigator.wakeLock.request('screen')}catch(e){}}

// ---------- Descanso ----------
function pitido(){try{for(let i=0;i<3;i++){const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=880;o.connect(g);g.connect(audio.destination);g.gain.value=.3;o.start(audio.currentTime+i*.3);o.stop(audio.currentTime+i*.3+.18)}}catch(e){}}
function descansar(seg){
  try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume()}catch(e){}
  timer.end=Date.now()+seg*1000;clearInterval(timer.id);timer.id=setInterval(tic,250);$('#rest').style.display='flex';tic();
}
function tic(){
  const r=Math.ceil((timer.end-Date.now())/1000);
  if(r<=0){parar();pitido();return}
  $('#clock').textContent=Math.floor(r/60)+':'+String(r%60).padStart(2,'0');
}
function parar(){clearInterval(timer.id);$('#rest').style.display='none'}
$('#plus').onclick=()=>{timer.end+=30000;tic()};$('#skip').onclick=parar;
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.activa)despierto()});

// ---------- Copia de seguridad ----------
async function exportar(){
  const f=new File([JSON.stringify(S)],'hierro-copia-'+new Date().toISOString().slice(0,10)+'.json',{type:'application/json'});
  try{
    if(navigator.canShare&&navigator.canShare({files:[f]})) await navigator.share({files:[f]});
    else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click()}
    S.copia=Date.now();save();render();
  }catch(e){}
}
function importar(file){
  file.text().then(t=>{
    const d=JSON.parse(t);
    if(!d.perfil||!Array.isArray(d.hist)||!d.hist.every(s=>Array.isArray(s.ejercicios)&&s.ejercicios.every(x=>ex(x.ex)&&Array.isArray(x.sets)))||!PLANES[d.perfil.dias]||!MODOS[d.perfil.modo]) throw 0;
    if(!confirm('Esto sustituye los datos actuales. ¿Continuar?'))return;
    S={...structuredClone(DEF),...d,activa:null};save();render();
  }).catch(()=>alert('Ese archivo no es una copia válida de Hierro.'));
}

const HOMBRO={g:'2 × 15 rotación externa con polea o goma, muy ligera<br>2 × 10 flexiones de escápulas (brazos rectos)',c:'2 × 10 flexiones de escápulas (brazos rectos)<br>2 × 10 elevaciones en Y boca abajo',k:'2 × 10 flexiones de escápulas<br>2 × 8 retracciones de escápulas colgado, sin doblar codos'};

// ---------- Vistas ----------
const siguiente=()=>plan()[S.idx%plan().length];
const semana=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return S.hist.filter(s=>s.fecha>=d.getTime())};
const pronto=(t,x)=>`<h1>${t}</h1><div class="card"><h2>Llega en la siguiente parte</h2><p class="mu">${x}</p></div>`;
const V={
progreso(){
  const a=resumen(lunes(),Infinity), b=resumen(lunes(1),lunes());
  const fila=(n,x,y,u='')=>`<tr><td>${n}</td><td><b>${x.toLocaleString('es-ES')}${u}</b></td><td class="mu">${y.toLocaleString('es-ES')}${u}</td></tr>`;
  const ids=[...new Set(S.hist.slice().reverse().flatMap(s=>s.ejercicios.map(x=>x.ex)))];
  if(!ids.length) return `<h1>Progreso</h1><div class="card"><p>Cuando termines tu primer entreno verás aquí gráficas, récords y el resumen semanal.</p></div>`;
  const id=ids.includes(verEx)?verEx:ids[0];
  const todo=historial(id).concat(S.hist.filter(s=>s.descarga).flatMap(s=>s.ejercicios.filter(x=>x.ex===id).map(x=>({...x,fecha:s.fecha})))).sort((p,q)=>p.fecha-q.fecha);
  const conPeso=todo.some(h=>h.sets.some(x=>+x.kg>0));
  const ses=todo.map(h=>({fecha:h.fecha,sets:comparables(h.sets,conPeso?1:0)})).filter(h=>h.sets.length);
  const rec=mejorSerie(ses.flatMap(h=>h.sets));
  return `<h1>Progreso</h1>
  <div class="card"><h2>Esta semana</h2><table style="width:100%;text-align:left"><tr><th></th><th>Ahora</th><th class="mu">Anterior</th></tr>
  ${fila('Entrenos',a.entrenos,b.entrenos)}${fila('Series',a.series,b.series)}${fila('Tiempo',a.min,b.min,' min')}${fila('Kilos totales',Math.round(a.kilos),Math.round(b.kilos),' kg')}</table>
  <details><summary>Series por músculo</summary>${ordena({...b.mus,...a.mus}).map(([m])=>`<p>${m}: <b>${a.mus[m]||0}</b> <span class="mu">(antes ${b.mus[m]||0})</span></p>`).join('')}</details></div>
  <div class="card"><h2>Por ejercicio</h2><select id="verEx">${ids.map(i=>`<option value="${i}" ${i===id?'selected':''}>${ex(i).nombre}</option>`).join('')}</select>
  <p>🏆 Récord: <b>${textoSerie(rec)}</b></p>
  <p class="mu">${conPeso?'Fuerza estimada (kg): combina peso y repeticiones de tu mejor serie.':'Repeticiones de tu mejor serie.'}</p>
  ${grafica(ses.map(h=>({fecha:h.fecha,v:Math.max(...h.sets.map(marca))})),conPeso?'kg':'repeticiones')}
  ${ses.slice(-8).reverse().map(h=>`<p><span class="mu">${fmtF(h.fecha)}</span> · ${h.sets.map(textoSerie).join(', ')}</p>`).join('')}</div>`;
},
inicio(){
  const d=siguiente(), w=semana();
  const copia=S.hist.length&&(!S.copia||Date.now()-S.copia>14*864e5);
  return `<h1>Hierro</h1>
  ${S.activa?`<div class="card"><h2>Entreno a medias</h2><button class="pri" data-go="entrenar">Continuar</button></div>`
  :`<div class="card hero"><p class="eyebrow">Te toca · Día ${S.idx%plan().length+1}</p><h2>${PARTES[d]}</h2><button class="pri" data-go="entrenar">Ver y empezar</button></div>`}
  <div class="card"><h2>Esta semana</h2> <div class="dots">${Array.from({length:S.perfil.dias},(_,i)=>`<i class="${i<w.length?'ok':''}"></i>`).join('')}</div><p class="mu">${w.length} de ${S.perfil.dias} entrenos · ${w.reduce((a,s)=>a+s.ejercicios.reduce((b,x)=>b+x.sets.length,0),0)} series</p></div>
  ${S.hist.slice(-5).reverse().map(s=>`<div class="card"><b>${fmtF(s.fecha)} · ${DIAS[s.dia]?esc(DIAS[s.dia][0]):''}</b><p class="mu">${s.ejercicios.length} ejercicios · ${+s.min||0} min</p></div>`).join('')}
  <button data-go="progreso">📈 Ver mi progreso</button><br>
  ${tocaDescarga()?`<div class="card"><h2>¿Semana de descarga?</h2><p class="mu">Llevas unas 6 semanas seguidas. Una semana con menos series ayuda a soltar fatiga.</p><button data-act="descarga">Activar 7 días</button></div>`:''}
  ${enDescarga()?`<div class="card"><p>Semana de descarga activa.</p></div>`:''}
  ${copia?`<div class="card warn"><p>Hace tiempo que no guardas una copia.</p><button data-act="exp">Exportar copia</button></div>`:''}`;
},
entrenar(){
  if(S.activa) return sesion();
  const p=plan(), hoy=S.idx%p.length;
  const lista=d=>ajustar(huecos(d),S.perfil.min);
  const filas=l=>l.map(h=>`<p>${ex(h.ex).nombre}<br><span class="mu">${h.series} × ${h.min}-${h.max} · descanso ${h.desc} s</span></p>`).join('');
  const l=lista(p[hoy]);
  return `<h1>Entrenar</h1>
  <div class="card hero"><p class="eyebrow">Te toca · Día ${hoy+1} de ${p.length}</p><h2>${DIAS[p[hoy]][0]}</h2><p>${PARTES[p[hoy]]}</p><p class="mu">unos ${minutos(l)} min</p>${filas(l)}<button class="pri" data-start="${p[hoy]}">Empezar</button></div>
  <div class="card"><h2>Tu plan</h2>${p.map((d,i)=>`<details><summary>Día ${i+1} · ${PARTES[d]}${i===hoy?' (te toca)':''}</summary>${filas(lista(d))}</details>`).join('')}</div>
  ${porque()}`;
},
rangos(){return pronto('Rangos','Rangos por ejercicio y músculo con mapa del cuerpo. Se calcularán con lo que registres desde ya.')},
biblioteca(){return pronto('Biblioteca','Buscador, técnica y errores comunes. Mientras, cada ejercicio trae su técnica dentro del entreno.')},
perfil(){
  const p=S.perfil, sel=(k,vals,f)=>`<select data-p="${k}">${vals.map(v=>`<option value="${v}" ${p[k]==v?'selected':''}>${f(v)}</option>`).join('')}</select>`;
  return `<h1>Perfil</h1><div class="card">
  <label>Peso (kg)</label><input inputmode="decimal" data-p="peso" value="${esc(p.peso)}">
  <label>Altura (cm)</label><input inputmode="numeric" data-p="altura" value="${esc(p.altura)}">
  <label>Días por semana</label>${sel('dias',[3,4,5,6],v=>v+' días')}
  <label>Tiempo por sesión</label>${sel('min',[30,45,60,75],v=>v+' min')}
  <label>Material</label>${sel('modo',['g','c','k'],v=>({g:'Gimnasio completo',c:'Casa: solo mi cuerpo',k:'Parque: barras y paralelas'}[v]))}</div>
  <div class="card"><h2>Copia de seguridad</h2><p class="mu">Última: ${S.copia?fmtF(S.copia):'nunca'}. Guárdala en Archivos o iCloud.</p>
  <button data-act="exp">Exportar copia</button><label class="file">Restaurar copia<input type="file" accept=".json,application/json" id="imp" hidden></label></div>`;
}};
function porque(){
  return `<div class="card"><h2>Por qué esta rutina</h2>
  <details><summary>Reparto</summary><p>Con ${S.perfil.dias} días, los músculos grandes se trabajan unas dos veces por semana o más. Lo que más pesa es el total de series semanales; repartirlo permite hacer series de más calidad. Al ser flexible, las sesiones van en orden: haz la que toque el día que puedas.</p></details>
  <details><summary>Volumen semanal por músculo</summary><p>Más series dan más músculo, pero cada serie extra aporta menos. Orientación para los grandes: unas 10-20 por semana. Gemelos y abdomen quedan por debajo para que la sesión quepa en tu tiempo. Una serie de un músculo que solo ayuda cuenta como media.</p>${volumen().map(([m,v])=>`<span class="tag">${m} ${v}</span>`).join('')}</details>
  <details><summary>Repeticiones y esfuerzo</summary><p>Se crece en rangos muy variados si te esfuerzas. Ejercicios grandes 6-12, pequeños 10-20. "RIR" son las repeticiones que te quedaban: apunta a 1-2. Acercarse al fallo estimula más, sin necesidad de llegar siempre.</p></details>
  <details><summary>Descansos</summary><p>Descansar más de 60 s parece ayudar un poco, sobre todo porque rindes más en la serie siguiente. Por eso 2-2,5 min en los grandes y 75-90 s en los pequeños.</p></details>
  <details><summary>Elección de ejercicios</summary><p>Básicos con barra, mancuerna y prensa para cargar; poleas y máquinas para aislar. Priorizo los que trabajan el músculo estirado: tríceps sobre la cabeza, curl femoral sentado, gemelo de pie y curl inclinado.</p></details>
  <details><summary>Descarga</summary><p>Cada 6 semanas aprox. la app te ofrece una semana con menos series. Se basa sobre todo en la opinión de entrenadores expertos, no en ensayos sólidos.</p></details>
  <details><summary>Progresión</summary><p>Primero subes repeticiones dentro del rango y, al llegar arriba en todas las series, subes peso.</p></details>
  <details><summary>Hombro y escápulas</summary><p>En los ejercicios que cargan el hombro, la app pide dos sesiones seguidas al tope antes de subir. Hay trabajo de escápulas 2-3 veces por semana. Haz 2 series ligeras antes del primer press. Esto no sustituye a un fisio: si hay dolor, para.</p></details></div>`;
}
function sesion(){
  const a=S.activa;
  return `<h1>${DIAS[a.dia][0]}</h1><div class="card"><h2>Calentamiento</h2>${a.dia.startsWith('pierna')?'<p>10 sentadillas sin peso<br>10 puentes de glúteo</p>':a.dia.startsWith('full')?'<p>10 sentadillas sin peso<br>'+HOMBRO[S.perfil.modo]+'</p>':'<p>'+HOMBRO[S.perfil.modo]+'</p>'}<p class="mu">Antes de cada primer ejercicio pesado: 8 reps con la mitad del peso y 4 con tres cuartos. No cuentan ni se apuntan.</p></div>
  ${a.ejercicios.map((h,i)=>{const e=ex(h.ex), u=historial(h.ex).pop();
  return `<div class="card"><h2>${e.nombre}</h2><p class="mu">${e.mus} · ${h.plan} × ${h.min}-${h.max} · descanso ${h.desc} s</p>
  <p class="mu">${u?`Última vez (${fmtF(u.fecha)}): ${u.sets.map(s=>(e.inc?(+s.kg)+' kg × ':'')+(+s.reps)).join(' · ')}`:'Sin registros todavía'}</p>
  <div class="tip">${h.prop.kg?`<b>Hoy: ${h.prop.kg} kg × ${h.prop.reps}</b><br>`:`<b>Hoy: ${h.prop.reps} repeticiones</b><br>`}<span class="mu">${h.prop.por}</span></div>
  <div class="set"><span></span><span class="hd">${e.inc?(e.nombre.includes('mancuerna')?'kg/mano':/barra|multipower/.test(e.nombre)?'kg total':'kg'):'lastre kg'}</span><span class="hd">reps</span><span class="hd">RIR</span><span></span></div>
  ${h.sets.map((s,j)=>`<div class="set ${s.ok?'done':''}"><span class="mu">${j+1}</span>
   <input inputmode="decimal" value="${esc(s.kg)}" data-s="${i},${j},kg"><input inputmode="numeric" value="${esc(s.reps)}" data-s="${i},${j},reps">
   <select data-s="${i},${j},rir">${[0,1,2,3,4].map(r=>`<option ${s.rir===r?'selected':''}>${r}</option>`).join('')}</select><button data-ok="${i},${j}" aria-label="Serie hecha">✓</button></div>${s.ok&&s.record?'<p class="mu">🏆 ¡Récord personal en esta serie!</p>':''}`).join('')}
  <button class="${h.dolor?'on':''}" data-dolor="${i}">${h.dolor?'⚠️ Marcado: me ha molestado':'Me ha molestado'}</button>
  <details><summary>Técnica y cambiar ejercicio</summary><p>${e.tec}</p><label>Cambiar por un equivalente</label><select data-swap="${i}">${opciones(e.pat).map(o=>`<option value="${o.id}" ${o.id===e.id?'selected':''}>${o.nombre}</option>`).join('')}</select></details></div>`}).join('')}
  <div class="card"><p class="mu">¿Vas justo de tiempo?</p><button data-act="corto">Dejar 2 series en lo que falta</button></div>
  <button class="pri" data-act="fin">Terminar entreno</button>`;
}
function render(){
  $('#app').innerHTML=V[tab]();
  const ICO={inicio:'M3 11l9-8 9 8M5 10v10h14V10',entrenar:'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12',rangos:'M5 20v-6M12 20V4M19 20v-10',biblioteca:'M4 5a2 2 0 012-2h13v18H6a2 2 0 01-2-2zM4 18h15',perfil:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6'};
  $('#nav').innerHTML=Object.keys(ICO).map(k=>`<button class="${tab===k?'on':''}" data-go="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg>${k[0].toUpperCase()+k.slice(1)}</button>`).join('');
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('button'); if(!b)return; const d=b.dataset;
  if(d.go){tab=d.go;render();window.scrollTo(0,0)}
  else if(d.start)empezar(d.start);
  else if(d.ok)marcar(...d.ok.split(',').map(Number));
  else if(d.dolor){const h=S.activa.ejercicios[+d.dolor];h.dolor=!h.dolor;save();render()}
  else if(d.act==='fin')terminar();
  else if(d.act==='corto'){S.activa.ejercicios.forEach(h=>{const hechas=h.sets.filter(s=>s.ok).length;h.sets.length=Math.min(h.sets.length,Math.max(2,hechas));h.plan=h.sets.length});save();render()}
  else if(d.act==='exp')exportar();
  else if(d.act==='descarga'){S.descarga=Date.now();save();render()}
});
document.addEventListener('input',ev=>{
  const d=ev.target.dataset; if(d.s){const [i,j,k]=d.s.split(',');S.activa.ejercicios[i].sets[j][k]=k==='rir'?+ev.target.value:ev.target.value;save()}
});
document.addEventListener('change',ev=>{
  const t=ev.target;
  if(t.id==='verEx'){verEx=t.value;return render()}
  if(t.id==='imp'&&t.files[0])return importar(t.files[0]);
  if(t.dataset.swap!==undefined)return cambiar(+t.dataset.swap,t.value);
  const k=t.dataset.p; if(!k)return;
  if(k==='modo')S.perfil.modo=t.value;else{const n=num(t.value);if(n)S.perfil[k]=n}
  if(k==='dias')S.idx=0; save();render();
});
render();
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
if(navigator.storage&&navigator.storage.persist) navigator.storage.persist();
