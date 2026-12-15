/* Carrito guardado en el navegador: [{ id, cant }]. Avisa con el evento "carrito" cada vez que cambia. */
const CLAVE = "millotec-carrito";
export const MAX_UNIDADES = 10;

export function leer() {
  try { const c = JSON.parse(localStorage.getItem(CLAVE) || "[]"); return Array.isArray(c) ? c : []; }
  catch { return []; }
}
function guardar(c) {
  try { localStorage.setItem(CLAVE, JSON.stringify(c)); } catch {}
  window.dispatchEvent(new CustomEvent("carrito"));
}

export function anadir(id, cant = 1) {
  const c = leer(), l = c.find(x => x.id === id);
  if (l) l.cant = Math.min(MAX_UNIDADES, l.cant + cant); else c.push({ id, cant: Math.min(MAX_UNIDADES, cant) });
  guardar(c);
}
export function cambiar(id, cant) {
  const c = leer().map(x => x.id === id ? { ...x, cant: Math.max(1, Math.min(MAX_UNIDADES, cant)) } : x);
  guardar(c);
}
export const quitar = id => guardar(leer().filter(x => x.id !== id));
export const vaciar = () => guardar([]);
export const unidades = () => leer().reduce((n, x) => n + x.cant, 0);

/* Cambios hechos en otra pestaña */
window.addEventListener("storage", e => { if (e.key === CLAVE) window.dispatchEvent(new CustomEvent("carrito")); });
