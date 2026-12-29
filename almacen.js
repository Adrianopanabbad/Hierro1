// Guardado en el móvil: copia principal (localStorage) y copia espejo (IndexedDB).
const Almacen=(()=>{
const KEY='hierro_v2', VIEJA='hierro_v1';
let base=null;
function db(){
  if(!base)base=new Promise((ok,mal)=>{const r=indexedDB.open('hierro',1);
    r.onupgradeneeded=()=>{r.result.createObjectStore('datos');r.result.createObjectStore('fotos',{keyPath:'id'})};
    r.onsuccess=()=>ok(r.result);r.onerror=()=>mal(r.error)});
  return base;
}
async function op(tienda,modo,fn){const d=await db();return new Promise((ok,mal)=>{const t=d.transaction(tienda,modo),r=fn(t.objectStore(tienda));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>mal(t.error)})}
const leeLocal=k=>{try{const t=localStorage.getItem(k);if(!t)return null;try{return JSON.parse(t)}catch(e){localStorage.setItem(k+'_danado',t);return null}}catch(e){return null}};
return {
  async cargar(){
    const local=leeLocal(KEY);let espejo=null;
    try{espejo=await op('datos','readonly',s=>s.get('estado'))}catch(e){console.warn('Sin copia espejo',e)}
    let d=[local,espejo].filter(Boolean).sort((a,b)=>(b.guardado||0)-(a.guardado||0))[0];
    // La versión anterior se lee y nunca se borra: queda como respaldo
    if(!d)d=leeLocal(VIEJA);
    return d?migrar(d):vacio();
  },
  // Devuelve false si no se pudo guardar en el sitio principal
  guardar(S){
    S.guardado=Date.now();
    const copia=JSON.parse(JSON.stringify(S));
    op('datos','readwrite',s=>s.put(copia,'estado')).catch(e=>console.warn('Fallo en copia espejo',e));
    try{localStorage.setItem(KEY,JSON.stringify(copia));return true}catch(e){return false}
  },
  fotos:()=>op('fotos','readonly',s=>s.getAll()),
  ponFoto:f=>op('fotos','readwrite',s=>s.put(f)),
  borraFoto:id=>op('fotos','readwrite',s=>s.delete(id))
};
})();
