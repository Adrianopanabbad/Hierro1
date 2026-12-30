# En tamaño de iPhone: tres ejercicios (subir, mantener, bajar), una sola recomendación y nada tapado:  python3 tests/e2e_progresion.py
import http.server, threading, functools, os
from playwright.sync_api import sync_playwright
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=RAIZ)); threading.Thread(target=s.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{s.server_address[1]}/'
errores=[]
def check(n,c): print(('OK   ' if c else 'FALLA ')+n)
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    g=c.new_page()
    g.on('pageerror',lambda e:errores.append(str(e))); g.on('console',lambda m:m.type=='error' and errores.append(m.text))
    g.on('dialog',lambda d:d.accept())
    g.goto(URL); g.wait_for_selector('nav button'); ev=g.evaluate
    ev("()=>{localStorage.clear()}"); g.reload(); g.wait_for_selector('nav button')
    g.click('nav [data-go=entrenar]')
    check('antes de entrenar hay una sola acción principal', g.locator('#app button.pri').count()==1)
    check('los ejercicios salen plegados', not g.locator('.linea').first.is_visible())
    g.click('[data-start] >> nth=0')
    con=ev("S.activa.ejercicios.map((h,i)=>[i,ejercicio(h.ex)]).filter(([i,e])=>e.inc>0).map(x=>[x[0],!!x[1].hombro])")
    libre=next(i for i,hombro in con if not hombro); tres=[libre]+[i for i,_ in con if i!=libre][:2]
    check('hay tres ejercicios para probar',len(tres)==3)
    def caja(sel): return g.locator(sel).first.bounding_box()
    def nada_tapado(donde):
        cu,dock,rest,cab=caja('.cuerpo'),caja('.dock'),caja('#rest') if g.is_visible('#rest') else None,caja('.cab')
        bien=cu['y']+cu['height']<=dock['y']+0.5 and dock['y']+dock['height']<=844.5
        if rest: bien=bien and rest['y']>=cab['y']+cab['height'] and rest['y']+rest['height']<=cu['y']+0.5
        check(f'{donde}: el botón de abajo y el descanso no tapan nada',bien)
    def serie(i,j,reps,rir,kg=None):
        g.wait_for_timeout(650)
        if kg is not None: g.fill(f'[data-s="{i},{j},kg"]',str(kg))
        g.fill(f'[data-s="{i},{j},reps"]',str(reps)); g.click(f'[data-rir="{rir}"]'); g.click(f'[data-ok="{i},{j}"]')
    def tarjeta():
        n=g.locator('.evalua').count(); return n, g.inner_text('.evalua').replace('\n',' | ') if n==1 else ''
    for nombre,i in zip(['subir','mantener','bajar'],tres):
        g.click(f'.tramos [data-ir="{i}"]')
        while ev(f'S.activa.ejercicios[{i}].sets.length')<3: g.click('[data-act=menu]'); g.click('[data-act=masserie]')
        h=ev(f"({{min:S.activa.ejercicios[{i}].min,max:S.activa.ejercicios[{i}].max,inc:ejercicio(S.activa.ejercicios[{i}].ex).inc}})")
        K=20; inc=h['inc']
        reps,rir,texto,kg={'subir':(h['max'],2,'Sube a',K+inc),'mantener':(h['min']+1,2,'Mantén',K),'bajar':(h['min']-1,0,'Baja a',K-inc)}[nombre]
        serie(i,0,reps,rir,K); n,t=tarjeta()
        sig=float(ev(f"S.activa.ejercicios[{i}].sets[1].kg"))
        check(f'{nombre}: una tarjeta, "{t}", serie 2 con {sig} kg', n==1 and texto in t and abs(sig-kg)<0.01)
        fila,card,ed=caja('[data-sel="0"]'),caja('.evalua'),caja('.editor')
        check(f'{nombre}: la recomendación va justo debajo de la serie guardada', 0<=card['y']-(fila['y']+fila['height'])<=20 and ed['y']>card['y'] and caja('.cuerpo')['y']<=fila['y'])
        nada_tapado(nombre); g.screenshot(path=f'/tmp/p_{nombre}.png')
        for j in (1,2):
            serie(i,j,reps,rir)
        n,t=tarjeta()
        check(f'{nombre}: al terminar, solo la de la próxima sesión: "{t}"', n==1 and 'Próxima sesión' in t)
        check(f'{nombre}: abajo solo "Siguiente ejercicio" o "Terminar"', g.locator('.dock button').count()==1 and g.locator('.dock button').inner_text() in ('Siguiente ejercicio','Terminar entreno'))
        g.screenshot(path=f'/tmp/p_{nombre}_fin.png')
    # hombro sin sesión anterior que lo respalde: ni la serie ni la próxima sesión piden subir
    hom=next(i for i,hombro in con if hombro and i not in tres)
    g.click(f'.tramos [data-ir="{hom}"]'); mx=ev(f"S.activa.ejercicios[{hom}].max"); serie(hom,0,mx,3,20); n,t=tarjeta()
    sig=float(ev(f"S.activa.ejercicios[{hom}].sets[1].kg"))
    check(f'hombro: mantiene, "{t}"', n==1 and 'Mantén 20' in t and sig==20)
    g.click(f'.tramos [data-ir="{tres[2]}"]')
    # RIR sin marcar y repeticiones copiadas
    k=next(i for i,_ in con if i not in tres and i!=hom); g.click(f'.tramos [data-ir="{k}"]')
    check('el RIR no viene marcado', g.locator('.rir .on').count()==0)
    g.wait_for_timeout(650); g.fill(f'[data-s="{k},0,kg"]','20'); mn=ev(f"S.activa.ejercicios[{k}].min"); g.fill(f'[data-s="{k},0,reps"]',str(mn+2)); g.click(f'[data-ok="{k},0"]')
    check('sin RIR no se guarda la serie', not ev(f"S.activa.ejercicios[{k}].sets[0].ok"))
    g.click('[data-rir="2"]'); g.click(f'[data-ok="{k},0"]')
    check('la serie 2 copia las repeticiones y sigue sin RIR', int(ev(f"S.activa.ejercicios[{k}].sets[1].reps"))==mn+2 and g.locator('.rir .on').count()==0)
    g.click(f'.tramos [data-ir="{tres[2]}"]')
    # molestia antes de la primera serie
    d=ev("S.activa.ejercicios.findIndex((h,i)=>i>2&&ejercicio(h.ex).inc>0&&!h.sets.some(x=>x.ok))")
    g.click(f'.tramos [data-ir="{d}"]'); g.wait_for_timeout(200); g.fill(f'[data-s="{d},0,kg"]','20')
    g.click('[data-act=menu]'); g.click('[data-dolor]'); inc=ev(f"ejercicio(S.activa.ejercicios[{d}].ex).inc")
    kg=float(ev(f"S.activa.ejercicios[{d}].sets[0].kg")); n,t=tarjeta()
    check(f'molestia sin series: baja al momento, "{t}"', n==1 and 'Baja a' in t and abs(kg-(20-inc))<0.01)
    g.click('[data-act=menu]'); g.click('[data-dolor]')
    check('al desmarcarla vuelve el peso anterior', float(ev(f"S.activa.ejercicios[{d}].sets[0].kg"))==20)
    g.click(f'.tramos [data-ir="{tres[2]}"]')
    # corregir recalcula
    i=tres[2]; g.click('[data-sel="2"]'); h=ev(f"S.activa.ejercicios[{i}].max"); serie(i,2,h,2)
    check('corregir una serie recalcula', 'Baja a' not in g.inner_text('.evalua'))
    # menú
    g.click('[data-act=menu]'); g.screenshot(path='/tmp/p_menu.png')
    check('el menú reúne + Serie, − Serie y Técnica', all(g.locator(x).count()==1 for x in ['.hoja [data-act=masserie]','.hoja [data-act=menosserie]','.hoja #tecnica']))
    g.click('.velo',position={'x':20,'y':20}); check('el menú se cierra tocando fuera', g.locator('.hoja').count()==0)
    pequenos=ev("[...document.querySelectorAll('button,summary')].filter(b=>b.offsetParent&&b.getBoundingClientRect().height<44).map(b=>b.textContent.trim())")
    check(f'todos los botones miden 44 px o más {pequenos}', not pequenos)
    check('sin desbordar a lo ancho', ev('document.documentElement.scrollWidth')<=390)
    print('errores de consola:',errores or 'ninguno')
    b.close()
