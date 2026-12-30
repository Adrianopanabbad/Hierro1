// Pruebas de la lógica de entrenamiento:  node --test tests/
const test=require('node:test'), assert=require('node:assert');
const L=require('../logica.js'), {EX}=require('../datos.js');
const e=id=>L.ejercicio(id);
const ses=(fecha,ex,sets,extra={})=>({id:'s'+fecha,fecha,ejercicios:[{ex,plan:sets.length,sets:sets.map(([kg,reps,rir])=>({kg,reps,rir})),...extra}],min:50,nombre:'x'});
const o={series:3,min:8,max:12,rir:2};
const DIA=864e5, lun=L.lunes(new Date('2026-12-07T12:00').getTime());

test('catálogo sin duplicados y completo',()=>{
  assert.equal(new Set(EX.map(x=>x.id)).size,EX.length);
  assert.equal(new Set(EX.map(x=>x.nombre)).size,EX.length);
  EX.forEach(x=>assert.ok(x.tipo&&x.equipo&&x.tec&&x.mus,x.id));
});
test('validación de series',()=>{
  assert.ok(L.validaSerie({kg:'22,5',reps:'10',rir:2},e('press_inc')).serie.kg===22.5);
  for(const malo of [{kg:'',reps:10,rir:2},{kg:-1,reps:10,rir:2},{kg:20,reps:0,rir:2},{kg:20,reps:8.5,rir:2},{kg:20,reps:8,rir:9},{kg:'abc',reps:8,rir:1}])
    assert.ok(L.validaSerie(malo,e('press_inc')).error,JSON.stringify(malo));
});
test('progresión doble',()=>{
  const p=(h,id='remo_apoyo')=>L.propuesta(e(id),L.historial(h,id),o);
  assert.equal(p([]).accion,'inicio');
  let r=p([ses(1,'remo_apoyo',[[20,10,2],[20,9,2],[20,9,1]])]);assert.deepEqual([r.accion,r.kg,r.reps],['mantener',20,10]);
  r=p([ses(1,'remo_apoyo',[[20,12,2],[20,12,2],[20,12,2]])]);assert.deepEqual([r.accion,r.kg,r.reps],['subir',22,8]);
  assert.equal(p([ses(1,'remo_apoyo',[[20,12,2],[20,12,1],[20,12,1]])]).accion,'mantener','una serie sin margen frena la subida');
  // al tope pero sin margen, o sin completar las series: no sube
  assert.equal(p([ses(1,'remo_apoyo',[[20,12,0],[20,12,0],[20,12,0]])]).accion,'mantener');
  assert.equal(p([ses(1,'remo_apoyo',[[20,12,2],[20,12,2]])]).accion,'mantener');
  assert.equal(p([ses(1,'remo_apoyo',[[20,6,0],[20,6,0],[20,8,0]])]).accion,'bajar');
  assert.equal(p([ses(1,'remo_apoyo',[[20,9,1],[20,9,1],[20,9,1]],{dolor:true})]).accion,'bajar');
  r=p([ses(1,'remo_apoyo',[[20,12,2]])]);assert.match(r.por,/completa las 3 series/);
  const igual=[1,2,3].map(f=>ses(f,'remo_apoyo',[[20,9,1],[20,9,1],[20,9,1]]));assert.equal(p(igual).accion,'revisar');
});
test('hombro: dos sesiones al tope antes de subir',()=>{
  const top=f=>ses(f,'press_inc',[[20,12,3],[20,12,3],[20,12,3]]);
  assert.equal(L.propuesta(e('press_inc'),L.historial([top(1)],'press_inc'),o).accion,'mantener');
  assert.equal(L.propuesta(e('press_inc'),L.historial([top(1),top(2)],'press_inc'),o).accion,'subir');
  assert.equal(L.propuesta(e('press_inc'),L.historial([top(1),ses(2,'press_inc',[[20,12,2],[20,12,2],[20,12,2]])],'press_inc'),o).accion,'mantener','con 2 de margen no basta');
});
test('volumen: principal 1, secundario 0,5 y RIR > 4 no cuenta',()=>{
  const r=L.resumen([ses(lun+DIA,'remo_polea',[[40,10,2],[40,10,2],[40,10,5]])],lun,lun+7*DIA);
  assert.deepEqual([r.series,r.efectivas,r.mus.Espalda,r.mus['Bíceps'],r.kilos,r.freq.Espalda],[3,2,2,1,1200,1]);
  assert.equal(L.resumen([ses(lun,'press_inc',[[20,10,2]])],lun,lun+DIA).kilos,400,'dos mancuernas');
});
test('récords y rangos',()=>{
  const h=[ses(1,'remo_polea',[[40,10,2]]),ses(2,'remo_polea',[[50,10,2]])];
  assert.ok(L.esRecord(h,'remo_polea',{kg:55,reps:10}));assert.ok(!L.esRecord(h,'remo_polea',{kg:45,reps:10}));
  assert.equal(Math.round(L.mejora(h,'remo_polea')),25);assert.equal(L.rangoDe(25)[0],'Oro');
});
test('racha: los descansos previstos no la rompen',()=>{
  const h=[0,1,2,3,4].map(i=>({fecha:lun+i*DIA+3600e3}));
  assert.equal(L.racha(h,5,lun+9*DIA).entrenos,5);
  assert.equal(L.racha(h,5,lun+15*DIA).entrenos,0);
});
test('rutinas: todas las combinaciones caben en el tiempo',()=>{
  for(const m of ['g','c','k'])for(const d of [3,4,5,6])for(const t of [45,60]){
    const r=L.generaRutina(d,m,t);assert.equal(r.dias.length,d);
    r.dias.forEach(x=>{assert.ok(x.ejercicios.length>=3);assert.ok(L.minutos(x.ejercicios)<=t+3,`${m}${d} ${t} ${L.minutos(x.ejercicios)}`)});
  }
});
test('migración desde la versión anterior sin perder registros',()=>{
  const v1={perfil:{peso:82,altura:183,dias:5,min:60,modo:'g'},idx:1,swaps:{},activa:null,hist:[{fecha:5,dia:'torso',min:55,ejercicios:[{ex:'press_inc',plan:3,sets:[{kg:20,reps:8,rir:2},{kg:0,reps:5}]}]}]};
  const n=L.migrar(v1);
  assert.equal(n.v,2);assert.equal(n.hist.length,1);assert.equal(n.hist[0].ejercicios[0].sets.length,2);assert.equal(n.hist[0].nombre,'Torso');assert.equal(n.idx,1);assert.equal(n.rutina.dias.length,5);
  assert.deepEqual(L.migrar(JSON.parse(JSON.stringify(n))).hist,n.hist,'estable al volver a cargar');
  assert.throws(()=>L.migrar({a:1}));
});

test('por serie: subir, mantener y bajar',()=>{
  const eq=L.evaluaSerie, E={inc:2.5}, O={min:8,max:12,rir:2};
  assert.deepEqual([eq(E,O,{kg:20,reps:12,rir:2},false).accion,eq(E,O,{kg:20,reps:12,rir:2},false).kg],['subir',22.5]);
  assert.equal(eq(E,O,{kg:20,reps:10,rir:2},false).accion,'mantener');
  assert.equal(eq(E,O,{kg:20,reps:10,rir:4},false).accion,'subir','dentro del rango con 4 de sobra');
  assert.equal(eq(E,O,{kg:20,reps:7,rir:2},false).accion,'bajar','por debajo del mínimo');
  assert.equal(eq(E,O,{kg:20,reps:9,rir:0},false).kg,17.5,'fallo fuera de la parte alta');
  assert.equal(eq(E,O,{kg:20,reps:12,rir:0},false).accion,'mantener','fallo en la parte alta');
  assert.equal(eq(E,O,{kg:20,reps:12,rir:2},true).accion,'bajar','molestia nunca sube');
  assert.equal(eq({inc:0},O,{kg:0,reps:12,rir:3},false).accion,'mantener','peso corporal no sube kilos');
  assert.equal(eq({inc:2.5,hombro:true},O,{kg:10,reps:12,rir:2},false).accion,'mantener','hombro necesita 3 de margen');
});

test('traspaso del entreno de hoy: solo suma lo que falta',()=>{
  const ahora=Date.now(), ayer=ahora-864e5;
  const sesion=(id,fecha)=>({id,fecha,dia:'torso',nombre:'Torso',min:50,descarga:false,ejercicios:[{ex:'press_inc',plan:1,dolor:false,sets:[{kg:20,reps:10,rir:2}]}]});
  const A=L.vacio(); A.hist=[sesion('hoy1',ahora)];
  const B=L.vacio(); B.hist=[sesion('ayer1',ayer)];
  const codigo=L.codigoHoy(A.hist,null,ahora);
  assert.ok(codigo.startsWith('HIERRO-HOY1:'));
  const r=L.fusionarHoy(B,L.leerCodigoHoy(codigo));
  assert.equal(r.añadidas,1);
  assert.deepEqual(r.hist.map(s=>s.id),['ayer1','hoy1'],'no borra lo que había');
  const otra=L.fusionarHoy(r,L.leerCodigoHoy(codigo));
  assert.equal(otra.añadidas,0,'si ya está, no duplica');
  assert.throws(()=>L.leerCodigoHoy('hola'));
  assert.equal(L.codigoHoy([sesion('viejo',ayer)],null,ahora).length>'HIERRO-HOY1:'.length,true);
  assert.equal(L.leerCodigoHoy(L.codigoHoy([sesion('viejo',ayer)],null,ahora)).sesiones.length,0,'ayer no entra');
});

test('hombro serie a serie: no contradice la próxima sesión',()=>{
  const E={inc:2,hombro:true},O={series:3,min:6,max:10,rir:2},S={kg:20,reps:10,rir:3};
  const ant=(kg,rir)=>({sets:[1,2,3].map(()=>({kg,reps:10,rir}))});
  assert.equal(L.consejoSerie(E,O,S,false,[]).accion,'mantener','sin sesión anterior');
  assert.equal(L.consejoSerie(E,O,S,false,[ant(20,2)]).accion,'mantener','anterior sin 3 de margen');
  assert.equal(L.consejoSerie(E,O,S,false,[ant(18,3)]).accion,'mantener','anterior con otro peso');
  assert.deepEqual([L.consejoSerie(E,O,S,false,[ant(20,3)]).accion,L.consejoSerie(E,O,S,false,[ant(20,3)]).kg],['subir',22]);
  assert.equal(L.consejoSerie(E,O,S,true,[ant(20,3)]).accion,'bajar','molestia');
  assert.equal(L.consejoSerie({inc:2},O,S,false,[]).accion,'subir','sin hombro sube normal');
});

test('informe de 30 días con datos reales',()=>{
  const ahora=Date.now(), S=L.vacio();
  const ses=(d,kg,dolor)=>({id:'i'+d,fecha:ahora-d*864e5,dia:'x',nombre:'Torso',min:50,descarga:false,ejercicios:[{ex:'press_inc',plan:3,dolor,sets:[{kg,reps:8,rir:2}]}]});
  S.hist=[ses(20,20,false),ses(3,22,true)];
  const t=L.informe(S,ahora);
  assert.match(t,/Entrenos: 2 \(30 días antes: 0\)/);
  assert.match(t,/Press inclinado con mancuernas: \+10 %/);
  assert.match(t,/Molestias marcadas: Press inclinado/);
  assert.ok(encodeURIComponent(t).length<6000);
});
