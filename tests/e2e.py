# Recorre los escenarios reales en un navegador con tamaño de iPhone:  python3 tests/e2e.py
import http.server, threading, functools, os, json, base64
from playwright.sync_api import sync_playwright
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=RAIZ)); threading.Thread(target=s.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{s.server_address[1]}/'
errores=[]; ok=[]
def check(n,c):
    ok.append(c); print(('OK   ' if c else 'FALLA ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,accept_downloads=True)
    def pagina():
        g=c.new_page()
        g.on('pageerror',lambda e:errores.append(str(e))); g.on('console',lambda m:m.type=='error' and errores.append(m.text))
        g.on('dialog',lambda d:d.accept('Plantilla A') if d.type=='prompt' else d.accept())
        g.goto(URL); g.wait_for_selector('nav button'); return g
    g=pagina()
    ev=g.evaluate
    # Datos de la versión anterior
    ev("""()=>{localStorage.clear();localStorage.setItem('hierro_v1',JSON.stringify({perfil:{peso:82,altura:183,dias:5,min:60,modo:'g'},idx:0,swaps:{},activa:null,hist:[{fecha:Date.now()-7*864e5,dia:'torso',min:50,ejercicios:[{ex:'press_inc',plan:3,sets:[{kg:20,reps:10,rir:2},{kg:20,reps:9,rir:1},{kg:20,reps:9,rir:1}]}]}]}))}""")
    ev("()=>new Promise(r=>{const q=indexedDB.deleteDatabase('hierro');q.onsuccess=q.onerror=q.onblocked=()=>r()})")
    g.close(); g=pagina(); ev=g.evaluate
    check('migra los datos anteriores',ev('S.hist.length')==1 and ev("!!localStorage.getItem('hierro_v1')"))
    # 1 crear rutina
    g.click('nav [data-go=entrenar]'); g.click('[data-go=rutina]'); g.click('[data-act=nuevodia]')
    g.fill('[data-d=nombre]','Mi día'); g.press('[data-d=nombre]','Tab')
    for x in ['press_inc','remo_polea','curl_z']: g.select_option('#anadir',x)
    g.click('[data-ej="up,2"]')
    uid=ev('S.rutina.dias.at(-1).ejercicios[0].uid'); g.fill(f'[data-h="{uid},series"]','2'); g.press(f'[data-h="{uid},series"]','Tab')
    g.select_option(f'[data-sust="{uid}"]','press_inc_multi'); g.select_option(f'[data-sust="{uid}"]','press_inc')
    g.close(); g=pagina(); ev=g.evaluate
    d=ev('S.rutina.dias.at(-1)')
    check('1 crear y guardar rutina',d['nombre']=='Mi día' and [x['ex'] for x in d['ejercicios']]==['press_inc','curl_z','remo_polea'] and d['ejercicios'][0]['series']==2)
    g.click('nav [data-go=entrenar]'); g.click('[data-go=rutina]'); g.click('[data-act=guardaplantilla]')
    check('plantilla guardada',ev('S.plantillas.length')==1)
    # 2 iniciar desde la rutina
    g.click('nav [data-go=entrenar]'); g.locator('summary',has_text='Tu semana').click(); g.locator('summary',has_text='Día 6').click(); g.click(f'details [data-start="{d["id"]}"]')
    check('2 iniciar entreno desde la rutina',ev('S.activa.nombre')=='Mi día' and ev('S.activa.ejercicios.length')==3)
    check('propone con datos reales','20 kg' in g.inner_text('.evalua') and 'Última vez (' in g.inner_text('#app'))
    # 3 y 4 registrar y descanso
    g.fill('[data-s="0,0,reps"]','0'); g.click('[data-ok="0,0"]')
    check('rechaza datos no válidos',ev('S.activa.ejercicios[0].sets[0].ok')==False)
    g.fill('[data-s="0,0,kg"]','22,5'); g.fill('[data-s="0,0,reps"]','10'); g.click('[data-rir="1"]'); g.click('[data-ok="0,0"]')
    x=ev('S.activa.ejercicios[0].sets[0]')
    check('3 registra peso, reps y RIR',x['ok'] and x['kg']==22.5 and x['reps']==10 and x['rir']==1)
    check('4 temporizador',g.is_visible('#rest'))
    g.click('[data-sel="0"]'); g.fill('[data-s="0,0,reps"]','9'); g.click('[data-ok="0,0"]'); x=ev('S.activa.ejercicios[0].sets[0]'); check('corregir una serie',x['ok'] and x['reps']==9)
    g.click('[data-sel="0"]'); g.fill('[data-s="0,0,reps"]','10'); g.click('[data-ok="0,0"]')
    # un solo toque por serie, con los botones grandes
    antes_kg=ev('numero(S.activa.ejercicios[0].sets[1].kg)'); g.click('[data-paso="kg,1"]'); g.click('[data-paso="kg,-1"]'); g.click('[data-rir="3"]')
    check('botones de más, menos y RIR',ev('numero(S.activa.ejercicios[0].sets[1].kg)')==antes_kg and ev('S.activa.ejercicios[0].sets[1].rir')==3)
    caja=g.locator('.dock button').bounding_box(); check(f'botón principal al alcance del pulgar ({int(caja["height"])}px)',caja['y']>650 and caja['height']>=60)
    # 5 cerrar y recuperar
    g.close(); g=pagina(); ev=g.evaluate
    g.click('nav [data-go=entrenar]')
    check('5 recupera sesión y descanso',ev('S.activa.ejercicios[0].sets[0].kg')==22.5 and g.is_visible('#rest'))
    ev('localStorage.removeItem("hierro_v2")'); g.close(); g=pagina(); ev=g.evaluate
    check('copia espejo si falla la principal',ev('S.activa && S.activa.ejercicios[0].sets[0].kg')==22.5)
    g.click('nav [data-go=entrenar]'); g.click('[data-act=pausar]'); g.click('[data-act=reanudar]')
    g.wait_for_timeout(700); g.click('[data-rir="2"]'); g.click('[data-ok="0,1"]'); g.click('[data-ir="1"] >> nth=0'); g.fill('[data-s="1,0,kg"]','25'); g.wait_for_timeout(700); g.click('[data-rir="2"]'); g.click('[data-ok="1,0"]')
    # sustituir a mitad de sesión
    g.click('[data-ir="2"] >> nth=0'); g.click('[data-act=menu]'); g.select_option('[data-swap="2"]','remo_t'); g.fill('[data-s="2,0,kg"]','30'); g.wait_for_timeout(700); g.click('[data-rir="2"]'); g.click('[data-ok="2,0"]')
    # 6 finalizar
    g.click('[data-act=menu]'); g.click('[data-act=fin] >> nth=0')
    check('resumen al terminar','Entreno hecho' in g.inner_text('#app'))
    check('6 finaliza y guarda',ev('S.hist.length')==2 and ev('S.activa')==None)
    g.click('[data-go=inicio]'); g.click('[data-go=historial]'); g.click('[data-ses] >> nth=0')
    check('6 historial consultable','Mi día' in g.inner_text('#app'))
    # 7 estadísticas
    g.click('nav [data-go=inicio]'); g.click('[data-go=progreso]')
    k=ev('resumen(S.hist,lunes(Date.now()),Infinity)')
    esperado=ev("S.hist.at(-1).ejercicios.reduce((t,x)=>t+x.sets.reduce((a,y)=>a+y.kg*y.reps,0)*(x.ex==='press_inc'?2:1),0)")
    check('7 estadísticas',k['series']==4 and k['kilos']==esperado and str(round(esperado)) in g.inner_text('#app').replace('.',''))
    # editar historial actualiza cálculos
    g.click('nav [data-go=inicio]'); g.click('[data-go=historial]'); g.click('[data-ses] >> nth=0')
    g.fill('[data-r="0,0,kg"]','24'); g.press('[data-r="0,0,kg"]','Tab')
    check('editar historial',ev('S.hist.at(-1).ejercicios[0].sets[0].kg')==24 and ev("mejorSerie(historial(S.hist,'press_inc').at(-1).sets).kg")==24)
    # 8 progresión con datos reales
    check('8 progresión usa lo registrado',ev("propuesta(ejercicio('press_inc'),historial(S.hist,'press_inc'),{series:2,min:6,max:10,rir:2}).kg")==22.5)  # hombro: una sola sesión arriba no basta para subir
    # 9 modificar rutina no toca historial
    antes=ev('JSON.stringify(S.hist)')
    g.click('nav [data-go=entrenar]'); g.click('[data-go=rutina]'); g.click(f'[data-editar="{d["id"]}"]'); g.click('[data-ej="del,0"]')
    check('9 editar ejercicios no altera registros',ev('JSON.stringify(S.hist)')==antes)
    g.click('[data-go=rutina]'); g.click('[data-plant^="usar"]'); check('usar plantilla',ev('S.rutina.dias.at(-1).ejercicios.length')==3)
    # repetir entreno anterior
    g.click('nav [data-go=inicio]'); g.click('[data-go=historial]'); g.click('[data-ses] >> nth=0'); g.click('[data-act=repetir]')
    check('repetir entreno',ev('S.activa.ejercicios.map(x=>x.ex).join()')=='press_inc,curl_z,remo_t'); g.click('[data-act=menu]'); g.click('[data-act=descartar]')
    # cuerpo y fotos
    g.click('nav [data-go=perfil]'); g.click('[data-go=cuerpo]'); g.fill('#m_peso','81,5'); g.fill('#m_brazo','37'); g.click('[data-act=medir]')
    g.set_input_files('#foto',os.path.join(RAIZ,'icon.png')); g.wait_for_selector('.fotos img')
    check('peso, medidas y foto',ev('S.cuerpo[0].peso')==81.5 and ev('fotos.length')==1)
    # copia: exportar, borrar y restaurar
    g.click('nav [data-go=perfil]')
    with g.expect_download() as dl: g.click('[data-act=exp]')
    ruta=dl.value.path(); copia=json.load(open(ruta))
    ev('S.hist=[];save()'); g.set_input_files('#imp',ruta); g.wait_for_timeout(800)
    check('copia de seguridad ida y vuelta',ev('S.hist.length')==2 and len(copia['fotos'])==1)
    # 10 persisten al actualizar
    g.reload(); g.wait_for_selector('nav button'); check('10 persisten al recargar',ev('S.hist.length')==2)
    # resto de pantallas, y sin conexión
    g.wait_for_timeout(1000); c.set_offline(True); g.reload(); g.wait_for_selector('nav button')
    for t in ['inicio','entrenar','rangos','biblioteca','perfil']:
        g.click(f'nav [data-go={t}]'); sobra=ev('document.documentElement.scrollWidth')
        check(f'11 {t} sin conexión y sin desbordar ({sobra}px)',sobra<=390); g.screenshot(path=f'/tmp/e_{t}.png')
    g.click('nav [data-go=biblioteca]'); g.fill('#busca','triceps cabeza'); check('buscador',g.locator('#resultados .card').count()==1)
    g.click('nav [data-go=entrenar]'); g.click('[data-start] >> nth=0'); g.wait_for_timeout(300); g.screenshot(path='/tmp/e_sesion.png')
    check('12 sin errores en consola',not errores); print(errores[:5])
print(f'{sum(ok)}/{len(ok)}'); s.shutdown()
