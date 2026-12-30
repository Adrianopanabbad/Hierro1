// Estado y acciones
const VERSION='5.2';
let S=null, tab='inicio', verEx=null, verMus=null, verSesion=null, editDia=null, busca='', filtro='', mesVer=0, fotos=[], menu=false, reloj=null, audio=null, lock=null;

function save(){ if(!Almacen.guardar(S)) aviso('No se ha podido guardar en el móvil. Libera espacio y exporta una copia desde Perfil.') }
function aviso(t){const b=$('#aviso');b.textContent=t;b.style.display='block';clearTimeout(aviso.t);aviso.t=setTimeout(()=>b.style.display='none',4500)}
function ir(t){tab=t;menu=false;render();window.scrollTo(0,0)}
function render(){
  const rest=$('#rest'), antes=$('.cuerpo'), clave=antes?.dataset.clave, y=antes?.scrollTop||0, x=$('.tramos')?.scrollLeft||0, hoja=$('.hoja')?.scrollTop||0;
  document.body.insertBefore(rest,$('#nav'));   // sacarla antes de repintar, para no perderla
  $('#app').innerHTML=V[tab]();
  const enSesion=tab==='entrenar'&&!!S.activa&&!S.activa.pausa;
  document.body.classList.toggle('sesion',enSesion);
  document.body.classList.toggle('entrenar',tab==='entrenar');
  if(enSesion){
    $('#huecoDesc')?.replaceWith(rest);          // barra fina bajo la cabecera, en su propio sitio
    const c=$('.cuerpo'), tira=$('.tramos'), act=tira?.querySelector('.on');
    if(c&&c.dataset.clave===clave)c.scrollTop=y;
    if(tira){tira.scrollLeft=x;if(act&&(act.offsetLeft<tira.scrollLeft||act.offsetLeft+act.offsetWidth>tira.scrollLeft+tira.clientWidth))tira.scrollLeft=act.offsetLeft-16}
    if($('.hoja'))$('.hoja').scrollTop=hoja;
  }
  const raiz={progreso:'inicio',historial:'inicio',detalle:'inicio',rutina:'entrenar',editor:'entrenar',criterios:'entrenar',cuerpo:'perfil',fin:'inicio'}[tab]||tab;
  const ICO={
  inicio:'<path class="f" d="M4 10.5 12 4l8 6.5V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M2.5 11.5 12 3.8l9.500 7.700M4.5 10.5V19a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-8.500M9.5 21v-5a2.500 2.500 0 0 1 5 0v5"/>',
  entrenar:'<rect class="f" x="4.5" y="6" width="3.5" height="12" rx="1.5"/><rect class="f" x="16" y="6" width="3.500" height="12" rx="1.5"/><rect x="4.5" y="6" width="3.5" height="12" rx="1.5"/><rect x="16" y="6" width="3.5" height="12" rx="1.5"/><path d="M2 10v4M22 10v4M8 12h8"/>',
  rangos:'<path class="f" d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H3.500v1.500A3.500 3.500 0 0 0 7 11M17 6h3.500v1.500A3.500 3.500 0 0 1 17 11M12 14v3.500M8 21h8M9.500 21c0-2.300 1-3.500 2.500-3.500s2.500 1.200 2.500 3.500"/>',
  biblioteca:'<path class="f" d="M12 6.500C10 4.800 7 4.500 3 5v13c4-.5 7-.2 9 1.500z"/><path d="M12 6.500C10 4.800 7 4.500 3 5v13c4-.5 7-.2 9 1.500 2-1.700 5-2 9-1.500V5c-4-.5-7-.2-9 1.500zM12 6.500v13"/>',
  perfil:'<circle class="f" cx="12" cy="8" r="4.2"/><circle cx="12" cy="8" r="4.2"/><path d="M4 21c.6-4.2 4-6.2 8-6.2s7.400 2 8 6.200"/>'};
  $('#nav').innerHTML=Object.keys(ICO).map(k=>`<button class="${raiz===k?'on':''}" data-go="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>${k[0].toUpperCase()+k.slice(1)}</button>`).join('');
}

// ----- Sesión -----
function nuevoEj(h){
  let p=propuesta(ejercicio(h.ex),historial(S.hist,h.ex),h);
  let series=h.series;
  if(enDescarga()){
    const u=historial(S.hist,h.ex).pop();
    p={accion:'descarga',kg:u?Math.max(...u.sets.map(s=>s.kg)):null,reps:h.min,por:'Semana de descarga: mismo peso, menos series y deja 3-4 repeticiones sin hacer.'};
    series=Math.max(1,Math.round(series*0.6));
  }
  return {...h,series,dolor:false,prop:p,sets:Array.from({length:series},()=>({kg:p.kg??(ejercicio(h.ex).inc?'':0),reps:p.reps,rir:'',ok:false}))};
}
function empezar(nombre,diaId,lista){
  if(S.activa&&!confirm('Hay un entreno a medias. ¿Descartarlo?'))return ir('entrenar');
  marcar.t=0;
  if(!lista.length)return aviso('Ese día no tiene ejercicios. Edita la rutina.');
  S.activa={diaId,nombre,inicio:Date.now(),pausa:null,pausaTotal:0,descarga:enDescarga(),actual:0,descansoFin:0,ejercicios:lista.map(nuevoEj)};
  parar();save();ir('entrenar');despierto();
}
const empezarDia=(id,max)=>{const d=S.rutina.dias.find(x=>x.id===id);if(d)empezar(d.nombre,d.id,max?ajustar(d.ejercicios,max):d.ejercicios)};
const actual=()=>S.activa.ejercicios[S.activa.actual];
// Un toque: valida, guarda la serie y arranca el descanso. Sobre una serie ya hecha, guarda la corrección.
function marcar(i,j){
  const h=S.activa.ejercicios[i], s=h.sets[j];
  if(!s.ok&&Date.now()-marcar.t<600)return; // evita marcar dos series con un doble toque
  if(s.rir==='')return aviso('Marca cuántas repeticiones te quedaban.');
  const r=validaSerie(s,ejercicio(h.ex));if(r.error)return aviso(r.error);
  const eraCorreccion=s.ok;
  const previas=h.sets.filter((x,k)=>k!==j&&x.ok).map(x=>validaSerie(x,ejercicio(h.ex)).serie).filter(Boolean);
  s.record=!S.activa.descarga&&esRecord(S.hist,h.ex,r.serie)&&!previas.some(x=>marca(x)>=marca(r.serie));
  Object.assign(s,r.serie,{ok:true});h.sel=null;
  if(!eraCorreccion){
    marcar.t=Date.now();
    S.activa.descansoEx=h.ex;descansar(h.desc);if(s.record)aviso('Récord personal.');
  }
  prefill(h);
  save();render();
  // Deja a la vista la serie guardada, con su recomendación y la siguiente serie
  const c=$('.cuerpo'), fila=c?.querySelector(`[data-sel="${j}"]`);
  if(fila)c.scrollTop=fila.offsetTop-12;
}
marcar.t=0;
// Objetivo del ejercicio en la sesión (rango y RIR)
const objOf=h=>({series:h.series,min:h.min,max:h.max,rir:h.rir});
// Rellena peso y repeticiones de las series pendientes según la última serie hecha (se puede cambiar)
function prefill(h){
  const e=ejercicio(h.ex), ult=h.sets.map((x,k)=>x.ok?k:-1).filter(k=>k>=0).pop();
  if(ult==null){
    // Sin series aún: la molestia baja el peso al momento; al desmarcarla vuelve el de antes
    if(h.dolor){
      h.antes=h.sets.map(x=>({kg:x.kg,reps:x.reps}));
      h.sets.forEach(x=>{if(e.inc&&numero(x.kg)>0)x.kg=evaluaSerie(e,objOf(h),{kg:numero(x.kg),reps:h.min,rir:2},true).kg;x.reps=h.min});
    }else if(h.antes){h.sets.forEach((x,k)=>{if(h.antes[k])Object.assign(x,h.antes[k])});delete h.antes}
    return;
  }
  const u=h.sets[ult], r=S.activa.descarga?{accion:'mantener',kg:u.kg}:consejoSerie(e,objOf(h),u,h.dolor,historial(S.hist,h.ex));
  // Mismo peso: se copian las repeticiones. Si cambia el peso, se parte del mínimo del rango.
  const reps=r.accion==='mantener'?u.reps:h.min;
  h.sets.forEach(x=>{if(!x.ok){x.reps=reps;if(e.inc)x.kg=r.kg}});
}
function paso(clave,signo){
  const h=actual(), j=h.sel!=null?h.sel:h.sets.findIndex(x=>!x.ok), s=h.sets[j], e=ejercicio(h.ex);if(!s)return;
  const salto=clave==='kg'?(e.inc||2.5):1, min=clave==='kg'?0:1, max=clave==='kg'?500:100;
  s[clave]=Math.round(Math.max(min,Math.min(max,(numero(s[clave])||0)+signo*salto))*100)/100;
  save();render();
}
function terminar(){
  if(menu){menu=false;render()}
  const a=S.activa, ejs=[];
  for(const h of a.ejercicios){
    const sets=h.sets.filter(s=>s.ok).map(s=>validaSerie(s,ejercicio(h.ex)).serie).filter(Boolean);
    if(sets.length)ejs.push({ex:h.ex,plan:h.series,dolor:h.dolor,sets});
  }
  if(!ejs.length)return descartar('No has marcado ninguna serie. ¿Descartar el entreno?');
  const pendientes=a.ejercicios.reduce((n,h)=>n+h.sets.filter(s=>!s.ok).length,0);
  if(pendientes&&!confirm(`Quedan ${pendientes} series sin marcar y no se guardarán. ¿Terminar?`))return;
  const fin=a.pausa||Date.now();
  S.hist.push({id:uid(),fecha:fin,diaId:a.diaId,nombre:a.nombre,min:Math.min(600,Math.round((fin-a.inicio-a.pausaTotal)/60000)),descarga:a.descarga,ejercicios:ejs});
  const k=S.rutina.dias.findIndex(d=>d.id===a.diaId);if(k>=0)S.idx=(k+1)%S.rutina.dias.length;
  verSesion=S.hist[S.hist.length-1].id;cerrar('fin');
}
function descartar(t){if(confirm(t))cerrar()}
function cerrar(destino='inicio'){S.activa=null;parar();if(lock){lock.release().catch(()=>{});lock=null}save();ir(destino)}
async function despierto(){try{lock=await navigator.wakeLock.request('screen')}catch(e){}}

// ----- Descanso (la hora de fin se guarda: sobrevive a cerrar la app) -----
function pitido(){try{for(let i=0;i<3;i++){const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=880;o.connect(g);g.connect(audio.destination);g.gain.value=.3;o.start(audio.currentTime+i*.3);o.stop(audio.currentTime+i*.3+.18)}}catch(e){}}
function descansar(seg){
  try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume()}catch(e){}
  S.activa.descansoFin=Date.now()+seg*1000;save();seguirReloj();
}
function seguirReloj(){clearInterval(reloj);reloj=setInterval(tic,250);$('#rest').style.display='flex';tic()}
function tic(){
  const r=Math.ceil(((S.activa?.descansoFin||0)-Date.now())/1000);
  if(r<=0){const sonar=r>-3;parar();if(sonar){pitido();aviso('Descanso terminado.')}return}
  const ej=ejercicio(S.activa.descansoEx);$('#ejDesc').textContent=ej?nombreCorto(ej):'Descanso';
  $('#clock').textContent=Math.floor(r/60)+':'+String(r%60).padStart(2,'0');
}
function parar(){clearInterval(reloj);$('#rest').style.display='none';if(S?.activa)S.activa.descansoFin=0}

// ----- Copia de seguridad y fotos -----
let codigoSalida='';
async function exportar(){
  let f2=[];try{f2=await Almacen.fotos()}catch(e){}
  const f=new File([JSON.stringify({...S,fotos:f2})],'hierro-copia-'+new Date().toISOString().slice(0,10)+'.json',{type:'application/json'});
  try{
    if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f]});
    else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click()}
    S.copia=Date.now();save();render();
  }catch(e){if(e.name!=='AbortError')aviso('No se pudo exportar la copia.')}
}
async function importar(file){
  let d,n;
  try{d=JSON.parse(await file.text());n=migrar(d)}catch(e){return aviso('Ese archivo no es una copia válida de Hierro.')}
  if(!confirm(`La copia tiene ${n.hist.length} entrenos y sustituye los ${S.hist.length} actuales. ¿Continuar?`))return;
  try{for(const f of d.fotos||[])if(esFoto(f))await Almacen.ponFoto({id:String(f.id),fecha:+f.fecha,img:f.img})}catch(e){aviso('No se pudieron restaurar las fotos.')}
  delete n.perdidos;n.activa=null;S=n;save();await cargarFotos();ir('inicio');aviso('Copia restaurada.');
}
const esFoto=f=>f&&+f.fecha>0&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f.img);
async function cargarFotos(){try{fotos=(await Almacen.fotos()).filter(esFoto).sort((a,b)=>a.fecha-b.fecha)}catch(e){fotos=[]}}
async function nuevaFoto(file){
  try{
    const url=URL.createObjectURL(file), im=new Image();im.src=url;await im.decode();
    const k=Math.min(1,1280/Math.max(im.width,im.height)), c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);
    await Almacen.ponFoto({id:uid(),fecha:Date.now(),img:c.toDataURL('image/jpeg',0.82)});
    await cargarFotos();render();aviso('Foto guardada.');
  }catch(e){aviso('No se pudo guardar la foto.')}
}

// ----- Eventos -----
function mueve(l,i,dir){const j=i+(dir==='up'?-1:1);if(j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]]}
const dia=()=>S.rutina.dias.find(x=>x.id===editDia);
const ACT={
  menu(){menu=!menu;render()},
  menos15(){S.activa.descansoFin-=15000;menu=false;save();tic();render()},
  mas30(){S.activa.descansoFin+=30000;menu=false;save();tic();render()},
  luego(){menu=false;const l=S.activa.ejercicios;l.push(...l.splice(S.activa.actual,1));l.forEach(x=>x.sel=null);save();render()},
  exp:exportar,
  informe(){
    const para=leeAjuste('hierro_correo');
    if(!para){ir('perfil');aviso('Escribe aquí tu correo y pulsa «Preparar informe».');return}
    try{localStorage.setItem('hierro_informe',Date.now())}catch(e){}
    const texto=informe(S,Date.now());render();
    location.href=`mailto:${encodeURIComponent(para).replace('%40','@')}?subject=${encodeURIComponent('Informe Hierro '+new Date().toLocaleDateString('es-ES'))}&body=${encodeURIComponent(texto)}`;
  },
  codigo(){codigoSalida=codigoHoy(S.hist,S.activa,Date.now());render()},
  async copiar(){const t=$('#codigoOut');try{await navigator.clipboard.writeText(t.value);aviso('Código copiado.')}catch(e){t.select();aviso('Copia el código que está seleccionado.')}},
  recibir(){
    let p;try{p=leerCodigoHoy($('#codigoIn').value)}catch(e){return aviso('Ese código no es de Hierro. Cópialo entero.')}
    const r=fusionarHoy(S,p);
    if(!p.sesiones.length&&!r.activaAñadida)return aviso('El código no tiene entrenos de hoy.');
    if(!r.añadidas&&!r.activaAñadida)return aviso('Ya estaba todo: no había nada que añadir.');
    S.hist=r.hist;if(r.activaAñadida)S.activa=r.activa;
    save();render();
    aviso(`Añadidos ${r.añadidas} entreno${r.añadidas===1?'':'s'}${r.activaAñadida?' y el entreno en curso':''}.`);
  },
  descarga(){S.descarga=Date.now();save();render()},
  findescarga(){S.descarga=null;save();render()},
  pausar(){parar();S.activa.pausa=Date.now();save();render()},
  reanudar(){S.activa.pausaTotal+=Date.now()-S.activa.pausa;S.activa.pausa=null;save();render();despierto()},
  fin:terminar,
  descartar(){descartar('¿Descartar este entreno? Se perderá lo marcado.')},
  masserie(){menu=false;const h=actual(),u=h.sets[h.sets.length-1]||{kg:'',reps:h.min};if(h.sets.length>=10)return render();h.sets.push({kg:u.kg,reps:u.reps,rir:'',ok:false});h.sel=null;save();render()},
  menosserie(){menu=false;const h=actual(),u=h.sets[h.sets.length-1];if(!u||(u.ok&&!confirm('Esa serie está marcada. ¿Borrarla?')))return render();h.sets.pop();h.sel=null;save();render()},
  descansar(){descansar(actual().desc)},
  quitarej(){menu=false;const h=actual();if(h.sets.some(s=>s.ok)&&!confirm('Perderás sus series marcadas. ¿Quitar?'))return render();S.activa.ejercicios.splice(S.activa.actual,1);S.activa.actual=Math.max(0,S.activa.actual-1);save();render()},
  nuevodia(){if(S.rutina.dias.length>=7)return aviso('Máximo 7 días.');const d={id:uid(),clave:null,nombre:'Día nuevo',partes:'',ejercicios:[]};S.rutina.dias.push(d);editDia=d.id;save();ir('editor')},
  guardaplantilla(){const n=prompt('Nombre de la plantilla','Mi rutina');if(!n)return;S.plantillas.push({id:uid(),nombre:limpiaTexto(n,'Plantilla'),dias:structuredClone(S.rutina.dias)});save();render()},
  generar(){if(!confirm('Se sustituirá tu rutina actual (tu historial no cambia). ¿Continuar?'))return;S.rutina=generaRutina(S.perfil.dias,S.perfil.modo,S.perfil.min);S.idx=0;save();render();aviso('Rutina creada.')},
  repetir(){const s=S.hist.find(x=>x.id===verSesion);empezar(s.nombre,s.diaId,s.ejercicios.map(x=>huecoNuevo(x.ex,null,Math.min(10,x.plan||x.sets.length))))},
  borrarsesion(){if(!confirm('¿Borrar este entreno del historial?'))return;S.hist=S.hist.filter(x=>x.id!==verSesion);save();ir('historial')},
  medir(){
    const o={id:uid(),fecha:Date.now()};
    for(const k of ['peso','cintura','pecho','brazo','muslo','cadera']){const t=$('#m_'+k).value;if(t==='')continue;const n=numero(t);if(n===null||n<10||n>300)return aviso('Revisa el valor de '+k+'.');o[k]=n}
    if(Object.keys(o).length<3)return aviso('Escribe al menos una medida.');
    S.cuerpo.push(o);if(o.peso)S.perfil.peso=o.peso;save();render();aviso('Guardado.');
  }
};
document.addEventListener('click',ev=>{
  const b=ev.target.closest('button,.velo');if(!b)return;const d=b.dataset, par=s=>s.split(',');
  if(d.go){if(d.go==='cuerpo')cargarFotos().then(()=>ir('cuerpo'));else ir(d.go)}
  else if(d.start)empezarDia(d.start);
  else if(d.corto)empezarDia(d.corto,40);
  else if(d.ok)marcar(...par(d.ok).map(Number));
  else if(d.paso){const [k,v]=par(d.paso);paso(k,+v)}
  else if(d.rir!==undefined){const h=actual(),j=h.sel!=null?h.sel:h.sets.findIndex(x=>!x.ok);h.sets[j].rir=+d.rir;save();render()}
  else if(d.sel!==undefined){actual().sel=+d.sel;save();render()}
  else if(d.desmarcar!==undefined){const h=actual(),x=h.sets[+d.desmarcar];x.ok=false;x.record=false;h.sel=null;save();render()}
  else if(d.ir!==undefined){S.activa.actual=+d.ir;menu=false;save();render()}
  else if(d.dolor){const h=S.activa.ejercicios[+d.dolor];h.dolor=!h.dolor;menu=false;prefill(h);save();render()}
  else if(d.editar){editDia=d.editar;ir('editor')}
  else if(d.ses){verSesion=d.ses;ir('detalle')}
  else if(d.mes){mesVer+=+d.mes;render()}
  else if(d.dia){const [a,i]=par(d.dia);if(a==='del'){if(S.rutina.dias.length<2)return aviso('La rutina necesita al menos un día.');if(!confirm('¿Borrar este día?'))return;S.rutina.dias.splice(+i,1);S.idx=0}else mueve(S.rutina.dias,+i,a);save();render()}
  else if(d.ej){const [a,i]=par(d.ej);if(a==='del')dia().ejercicios.splice(+i,1);else mueve(dia().ejercicios,+i,a);save();render()}
  else if(d.plant){const [a,id]=par(d.plant),t=S.plantillas.find(x=>x.id===id);if(a==='del'){if(!confirm('¿Borrar la plantilla?'))return;S.plantillas=S.plantillas.filter(x=>x!==t)}else{if(!confirm('¿Sustituir tu rutina por esta plantilla?'))return;S.rutina={dias:structuredClone(t.dias)};S.idx=0}save();render()}
  else if(d.borraserie){const [i,j]=par(d.borraserie).map(Number),s=S.hist.find(x=>x.id===verSesion);if(!confirm('¿Borrar esta serie?'))return;s.ejercicios[i].sets.splice(j,1);s.ejercicios=s.ejercicios.filter(x=>x.sets.length);if(!s.ejercicios.length)S.hist=S.hist.filter(x=>x!==s);save();render()}
  else if(d.borramedida){if(!confirm('¿Borrar este registro?'))return;S.cuerpo=S.cuerpo.filter(c=>c.id!==d.borramedida);save();render()}
  else if(d.borrafoto){if(!confirm('¿Borrar la foto?'))return;Almacen.borraFoto(d.borrafoto).then(cargarFotos).then(render)}
  else if(d.act)ACT[d.act]();
});
document.addEventListener('input',ev=>{
  const t=ev.target;
  if(t.id==='busca'){busca=t.value;$('#resultados').innerHTML=listaBiblio();return}
  if(t.id==='correo'){try{localStorage.setItem('hierro_correo',t.value.trim())}catch(e){}return}
  if(t.dataset.s){const [i,j,k]=t.dataset.s.split(','),s=S.activa.ejercicios[i].sets[j];s[k]=k==='rir'?+t.value:t.value;
    // Corregir una serie ya marcada: si queda inválida, se desmarca
    if(s.ok&&validaSerie(s,ejercicio(S.activa.ejercicios[i].ex)).error)s.ok=false;
    save()}
});
document.addEventListener('change',ev=>{
  const t=ev.target, d=t.dataset;
  if(t.id==='imp'&&t.files[0])return importar(t.files[0]);
  if(t.id==='foto'&&t.files[0])return nuevaFoto(t.files[0]);
  if(t.id==='filtro'){filtro=t.value;return render()}
  if(t.id==='verEx'){verEx=t.value;return render()}
  if(t.id==='verMus'){verMus=t.value;return render()}
  if(t.id==='anadir'&&t.value){dia().ejercicios.push(huecoNuevo(t.value));save();return render()}
  if(t.id==='anadirSesion'&&t.value){S.activa.ejercicios.push(nuevoEj(huecoNuevo(t.value)));S.activa.actual=S.activa.ejercicios.length-1;menu=false;save();return render()}
  if(d.swap!==undefined){
    const h=S.activa.ejercicios[+d.swap];
    if(h.sets.some(s=>s.ok)&&!confirm('Las series marcadas de este ejercicio se perderán. ¿Cambiar?'))return render();
    menu=false;
    const n=huecoNuevo(t.value);S.activa.ejercicios[+d.swap]=nuevoEj({...n,series:h.series,desc:h.desc});save();return render();
  }
  if(d.sust){const h=dia().ejercicios.find(x=>x.uid===d.sust);h.ex=t.value;save();return render()}
  if(d.h){const [id,k]=d.h.split(','),l=dia().ejercicios,i=l.findIndex(x=>x.uid===id),nuevo=limpiaHueco({...l[i],[k]:t.value});
    if(numero(t.value)===null||nuevo[k]!==numero(t.value))aviso('Valor fuera de rango.');l[i]=nuevo;save();return render()}
  if(d.d){dia()[d.d]=limpiaTexto(t.value,d.d==='nombre'?'Día':'');return save()}
  if(d.r){const [i,j,k]=d.r.split(','),s=S.hist.find(x=>x.id===verSesion),x=s.ejercicios[i],r=validaSerie({...x.sets[j],[k]:t.value},ejercicio(x.ex));
    if(r.error){aviso(r.error);return render()}x.sets[j]=r.serie;save();return aviso('Corregido.')}
  if(d.p){
    if(d.p==='modo')S.perfil.modo=t.value;
    else{const n=numero(t.value),[a,b]={peso:[30,300],altura:[100,250],dias:[3,6],min:[20,180]}[d.p];if(n===null||n<a||n>b){aviso('Valor fuera de rango.');return render()}S.perfil[d.p]=n}
    save();render();if(['dias','min','modo'].includes(d.p))aviso('Para aplicarlo a la rutina: Editar rutina → Generar de nuevo.');
  }
});
$('#skip').onclick=()=>{parar();save()};
document.addEventListener('focusin',ev=>{if(ev.target.matches('input[inputmode]'))setTimeout(()=>ev.target.select(),0)});
setInterval(()=>{const t=$('#transcurrido');if(t&&S?.activa)t.textContent=transcurrido()},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S?.activa){despierto();if(S.activa.descansoFin)seguirReloj()}});
window.addEventListener('error',e=>{console.error(e.message);if(S)aviso('Algo ha fallado. Tus datos guardados siguen ahí; si se repite, avisa.')});
window.addEventListener('unhandledrejection',e=>console.error(e.reason));

(async()=>{
  try{S=await Almacen.cargar()}
  catch(e){console.error(e);$('#app').innerHTML='<h1>Hierro</h1><div class="card warn"><p>No se han podido leer tus datos. No se ha borrado nada. Haz una captura y avisa.</p></div>';return}
  if(S.perdidos){aviso(`${S.perdidos} datos no válidos se han apartado. La versión anterior sigue intacta.`)}
  delete S.perdidos;save();
  render();
  if(S.activa?.descansoFin)seguirReloj();
  if(navigator.storage?.persist)navigator.storage.persist().catch(()=>{});
  if('serviceWorker' in navigator){
    const habia=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(habia)$('#nueva').style.display='block'});
    navigator.serviceWorker.register('sw.js').catch(e=>console.warn(e));
  }
})();
