# Hierro
App personal de entrenamiento (web, funciona sin conexión).

- `datos.js` ejercicios y rutinas base · `logica.js` progresión, volumen y estadísticas
- `almacen.js` guardado · `vistas.js` pantallas · `app.js` acciones · `sw.js` modo sin conexión
- Pruebas: `node --test tests/*.test.js`, `python3 tests/e2e.py` (flujo completo), `python3 tests/e2e_progresion.py` (avisos de peso) y `python3 tests/e2e_traspaso.py` (traspaso de hoy entre dos navegadores)
- Al publicar cambios, subir el número de versión en `sw.js`
- Copia de la versión anterior: rama `copia-antes-fase1`
