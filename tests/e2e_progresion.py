# Comprueba en tamaño de iPhone los avisos de peso por serie (subir, mantener, bajar):  python3 tests/e2e_progresion.py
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
    g.click('nav [data-go=entrenar]'); g.locator('details summary').first.click()
    g.locator('details [data-start]').first.click()
    i=ev("S.activa.ejercicios.findIndex(h=>ejercicio(h.ex).inc>0&&!ejercicio(h.ex).hombro)")
    g.click(f'.tramos [data-ir="{i}"]')
    h=ev(f"({{min:S.activa.ejercicios[{i}].min,max:S.activa.ejercicios[{i}].max,inc:ejercicio(S.activa.ejercicios[{i}].ex).inc}})")
    while ev(f'S.activa.ejercicios[{i}].sets.length')<3: g.click(f'[data-act=masserie] >> nth=0'); g.wait_for_timeout(200)
    mn,mx,inc=h['min'],h['max'],h['inc']; K=20
    def serie(j,kg,reps,rir):
        g.wait_for_timeout(700)
        g.click(f'[data-sel="{j}"]')
        g.fill(f'[data-s="{i},{j},kg"]',str(kg)); g.fill(f'[data-s="{i},{j},reps"]',str(reps)); g.click(f'[data-rir="{rir}"]')
        g.click(f'[data-ok="{i},{j}"]')
    def aviso(): return g.inner_text('.evalua').replace('\n',' | ') if g.locator('.evalua').count() else ''
    def siguiente(): return float(ev(f"S.activa.ejercicios[{i}].sets.find(x=>!x.ok).kg"))
    # Serie 1: tope del rango con 2 de sobra -> sube
    serie(0,K,mx,2); t1=aviso(); p1=siguiente()
    check(f'subir: "{t1}"', 'Sube a' in t1 and abs(p1-(K+inc))<0.01)
    check(f'la serie siguiente sale con {K+inc} kg', abs(p1-(K+inc))<0.01)
    g.screenshot(path='/tmp/p_subir.png')
    # con el descanso activo, la barra no tapa los botones de serie ni el principal
    r=g.locator('#rest').bounding_box(); f=g.locator('.fila').bounding_box(); d=g.locator('.dock').bounding_box()
    check('descanso no tapa botones de serie', r and f and (r['y']+r['height']<=f['y'] or r['y']>=f['y']+f['height']))
    check('descanso no tapa el botón principal', r and d and r['y']+r['height']<=d['y']+5 or (r and d and r['y']>=d['y']+d['height']))
    # Serie 2 (con el peso que sale): dentro del rango con poca reserva -> mantiene
    serie(1,K+inc,mn+1,2); t2=aviso(); p2=siguiente()
    check(f'mantener: "{t2}"', 'Mantén' in t2 and abs(p2-(K+inc))<0.01)
    g.screenshot(path='/tmp/p_mantener.png')
    # Serie 3 por debajo del mínimo -> baja
    serie(2,K+inc,mn-1,0); t3=aviso()
    check(f'bajar: "{t3}"', 'Baja a' in t3)
    g.screenshot(path='/tmp/p_bajar.png')
    # Corrijo la serie 3 a un resultado de subir: el aviso y la siguiente serie se recalculan (ya no hay siguiente, así que se mira la corrección)
    g.wait_for_timeout(700); g.click(f'[data-sel="2"]'); g.fill(f'[data-s="{i},2,reps"]',str(mx)); g.click(f'[data-rir="2"]'); g.click(f'[data-ok="{i},2"]')
    t4=aviso()
    check(f'corregir recalcula: "{t4}"', 'Sube a' in t4)
    # Ejercicio completo: resumen de la próxima sesión (la última serie manda, y una bajada siempre cuenta)
    g.wait_for_timeout(300); g.screenshot(path='/tmp/p_resumen.png')
    check('al completar el ejercicio aparece la próxima sesión', 'Próxima sesión' in g.inner_text('.evalua >> nth=-1'))
    check('y el aviso de la última serie sigue visible', g.locator('.evalua').count()==2)
    check('la serie anterior no sigue pidiendo bajar tras corregir', 'Baja' not in t4)
    print('errores de consola:',errores or 'ninguno')
    b.close()
