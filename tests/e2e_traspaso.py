# Traspaso del entreno de hoy entre dos "sitios" separados (navegador y app de inicio):  python3 tests/e2e_traspaso.py
import http.server, threading, functools, os, time
from playwright.sync_api import sync_playwright
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=RAIZ)); threading.Thread(target=s.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{s.server_address[1]}/'
def check(n,c): print(('OK   ' if c else 'FALLA ')+n)
with sync_playwright() as p:
    b=p.chromium.launch()
    def nueva():
        c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        g=c.new_page(); g.on('dialog',lambda d:d.accept()); g.goto(URL); g.wait_for_selector('nav button'); return g
    A=nueva(); B=nueva()
    # En A (navegador): un entreno terminado hoy
    A.evaluate("""()=>{const ahora=Date.now();S.hist=[{id:'hoya1',fecha:ahora,dia:'torso',nombre:'Torso',min:50,descarga:false,
      ejercicios:[{ex:'press_inc',plan:1,dolor:false,sets:[{kg:20,reps:10,rir:2}]}]}];save()}""")
    A.reload(); A.wait_for_selector('nav button')
    A.click('nav [data-go=perfil]'); A.click('[data-act=codigo]')
    codigo=A.input_value('#codigoOut')
    check('se genera un código de hoy', codigo.startswith('HIERRO-HOY1:'))
    # En B (app de inicio): sin datos
    B.click('nav [data-go=perfil]')
    B.fill('#codigoIn',codigo); B.click('[data-act=recibir]')
    check('B recibe el entreno de hoy', B.evaluate('S.hist.length')==1 and B.evaluate('S.hist[0].id')=='hoya1')
    check('B muestra el aviso de lo añadido', 'Añadidos 1' in B.inner_text('#app') or 'Añadidos 1' in B.inner_text('body'))
    # Volver a pegar no duplica
    B.fill('#codigoIn',codigo); B.click('[data-act=recibir]')
    check('pegar otra vez no duplica', B.evaluate('S.hist.length')==1)
    # Un código inválido no toca nada
    B.fill('#codigoIn','hola'); B.click('[data-act=recibir]')
    check('código inválido: no cambia nada', B.evaluate('S.hist.length')==1)
    b.close()
