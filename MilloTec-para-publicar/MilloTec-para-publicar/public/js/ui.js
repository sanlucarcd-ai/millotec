/* Piezas comunes a todas las páginas: cabecera, pie, usuario actual, avisos y formato. */
import { api } from "./api.js";
import * as carrito from "./carrito.js";

export const CATEGORIAS = {
  movil: { nombre: "Móviles", icono: "📱", frase: "Smartphones libres" },
  portatil: { nombre: "Portátiles", icono: "💻", frase: "Para trabajar y jugar" },
  tablet: { nombre: "Tablets", icono: "📲", frase: "Para leer, ver y crear" },
  audio: { nombre: "Audio", icono: "🎧", frase: "Auriculares y altavoces" },
  reloj: { nombre: "Relojes y pulseras", icono: "⌚", frase: "Deporte y salud" },
  gaming: { nombre: "Gaming", icono: "🎮", frase: "Consolas y mandos" },
  tv: { nombre: "TV y monitores", icono: "📺", frase: "Pantallas 4K y OLED" },
  foto: { nombre: "Fotografía y drones", icono: "📸", frase: "Cámaras y drones" },
  hogar: { nombre: "Hogar inteligente", icono: "🏠", frase: "Robots, luces y cámaras" },
  accesorios: { nombre: "Accesorios", icono: "🔋", frase: "Cargadores, fundas y más" },
};
export const ENVIO_GRATIS = 50, COSTE_ENVIO = 4.95;

const fmt = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
export const euros = n => fmt.format(n);
export const escapar = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const fecha = iso => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
export const $ = (sel, raiz = document) => raiz.querySelector(sel);

/* ---------- Usuario actual (se pide una sola vez por página) ---------- */
let usuarioPromesa;
export function usuarioActual(refrescar = false) {
  if (!usuarioPromesa || refrescar) usuarioPromesa = api("/api/yo").then(r => r.usuario).catch(() => null);
  return usuarioPromesa;
}
export async function cerrarSesion() {
  await api("/api/logout", { metodo: "POST" }).catch(() => {});
  location.href = "/";
}
/* Para páginas privadas: si no hay sesión, manda a /login.html y vuelve aquí después */
export async function exigirSesion({ admin = false } = {}) {
  const u = await usuarioActual();
  if (!u) { location.replace("/login.html?volver=" + encodeURIComponent(location.pathname + location.search)); return null; }
  if (admin && u.rol !== "admin") { location.replace("/cuenta.html"); return null; }
  return u;
}

/* ---------- Iconos ---------- */
const ICONOS = {
  marca: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M11.5 1.5 4 11h5l-1 7.5L16 9h-5z" fill="#f5a400"/></svg>',
  usuario: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  bolsa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>',
};
export const icono = n => ICONOS[n];

/* ---------- Cabecera y pie ---------- */
const ENLACES = [
  { href: "/", texto: "Inicio", id: "inicio" },
  { href: "/tienda.html", texto: "Tienda", id: "tienda" },
  { href: "/contacto.html", texto: "Contacto", id: "contacto" },
];

function pintarCabecera(activa) {
  const nav = ENLACES.map(e => `<a href="${e.href}"${e.id === activa ? ' aria-current="page"' : ""}>${e.texto}</a>`).join("");
  return `
  <a class="oculto-visual" href="#contenido">Saltar al contenido</a>
  <div class="franja">Envío gratis en pedidos desde ${euros(ENVIO_GRATIS)} · 3 años de garantía en todo</div>
  <header class="cabecera">
    <div class="contenedor cabecera__fila">
      <button class="accion boton-menu" type="button" aria-expanded="false" aria-controls="menu-principal" aria-label="Abrir menú">${ICONOS.menu}</button>
      <a class="logo" href="/" aria-label="MilloTec, ir al inicio"><span class="logo__marca">${ICONOS.marca}</span><span>Millo<b>Tec</b></span></a>
      <nav class="menu" id="menu-principal" aria-label="Principal">${nav}</nav>
      <div class="acciones">
        <div class="menu-usuario" id="zona-usuario">
          <a class="accion" href="/login.html">${ICONOS.usuario}<span class="accion__texto">Entrar</span></a>
        </div>
        <a class="accion" href="/carrito.html" aria-label="Carrito">${ICONOS.bolsa}<span class="accion__texto">Carrito</span><span class="accion__num" id="num-carrito">0</span></a>
      </div>
    </div>
  </header>`;
}

function pintarPie() {
  const cats = Object.entries(CATEGORIAS).map(([k, c]) => `<li><a href="/tienda.html?cat=${k}">${c.nombre}</a></li>`).join("");
  return `
  <footer class="pie">
    <div class="contenedor">
      <div class="pie__columnas">
        <div class="pie__marca">
          <a class="logo" href="/"><span class="logo__marca">${ICONOS.marca}</span><span>Millo<b>Tec</b></span></a>
          <p class="texto-suave">Tienda de electrónica. Te ayudamos a elegir y respondemos en menos de 24 horas laborables.</p>
        </div>
        <div><h3>Tienda</h3><ul>${cats}</ul></div>
        <div><h3>Tu cuenta</h3><ul>
          <li><a href="/login.html">Iniciar sesión</a></li>
          <li><a href="/registro.html">Crear cuenta</a></li>
          <li><a href="/cuenta.html#pedidos">Mis pedidos</a></li>
          <li><a href="/carrito.html">Carrito</a></li>
        </ul></div>
        <div><h3>Ayuda</h3><ul>
          <li><a href="/contacto.html">Contacto</a></li>
          <li><a href="/contacto.html#envios">Envíos y devoluciones</a></li>
        </ul></div>
      </div>
      <p class="pie__legal">© ${new Date().getFullYear()} MilloTec. Precios con IVA incluido.</p>
    </div>
  </footer>`;
}

function pintarUsuario(u) {
  const zona = $("#zona-usuario");
  if (!zona || !u) return;
  const admin = u.rol === "admin" ? '<a href="/admin.html">Panel de administración</a>' : "";
  zona.innerHTML = `
    <button class="accion" type="button" aria-expanded="false" aria-haspopup="true" id="boton-usuario">
      ${ICONOS.usuario}<span class="accion__texto">${escapar(u.nombre)}</span></button>
    <div class="menu-usuario__lista" id="lista-usuario" hidden>
      <div class="menu-usuario__quien"><strong>${escapar(u.nombre)} ${escapar(u.apellidos)}</strong><span class="texto-suave">${escapar(u.email)}</span></div>
      <a href="/cuenta.html">Mis datos</a>
      <a href="/cuenta.html#pedidos">Mis pedidos</a>
      ${admin}
      <button type="button" id="salir">Cerrar sesión</button>
    </div>`;
  const boton = $("#boton-usuario"), lista = $("#lista-usuario");
  const abrir = si => { lista.hidden = !si; boton.setAttribute("aria-expanded", si); };
  boton.addEventListener("click", e => { e.stopPropagation(); abrir(lista.hidden); });
  document.addEventListener("click", e => { if (!zona.contains(e.target)) abrir(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") abrir(false); });
  $("#salir").addEventListener("click", cerrarSesion);
}

function actualizarContador() {
  const n = carrito.unidades(), el = $("#num-carrito");
  if (!el) return;
  el.textContent = n;
  el.toggleAttribute("data-vacio", n === 0);
}

/* Llamar al principio de cada página */
export function iniciarPagina(activa, { sinPie = false } = {}) {
  $("#cabecera").innerHTML = pintarCabecera(activa);
  if (!sinPie) $("#pie").innerHTML = pintarPie();
  const bm = $(".boton-menu"), menu = $("#menu-principal");
  bm.addEventListener("click", () => {
    const abierto = !menu.hasAttribute("data-abierto");
    menu.toggleAttribute("data-abierto", abierto); bm.setAttribute("aria-expanded", abierto);
  });
  actualizarContador();
  window.addEventListener("carrito", actualizarContador);
  usuarioActual().then(pintarUsuario);
}

/* ---------- Avisos breves ---------- */
let temporizador;
export function avisar(texto) {
  let t = $(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
  t.textContent = texto; t.setAttribute("data-visible", "");
  clearTimeout(temporizador); temporizador = setTimeout(() => t.removeAttribute("data-visible"), 2600);
}

/* ---------- Producto ---------- */
export function imagenProducto(p) {
  return p.img ? `<img src="${p.img}" alt="" loading="lazy">` : `<span aria-hidden="true">${escapar(p.i)}</span>`;
}
export function tarjetaProducto(p) {
  const cat = CATEGORIAS[p.c] || { nombre: p.c };
  return `
  <article class="tarjeta">
    <a class="tarjeta__imagen cat-${p.c}" href="/producto.html?id=${p.id}" tabindex="-1" aria-hidden="true">${imagenProducto(p)}</a>
    <div class="tarjeta__cuerpo">
      <span class="etiqueta-cat cat-${p.c}">${cat.nombre}</span>
      <h3><a href="/producto.html?id=${p.id}">${escapar(p.n)}</a></h3>
      <p>${escapar(p.d)}</p>
    </div>
    <div class="tarjeta__pie">
      <span class="precio">${euros(p.p)}</span>
      <button class="boton boton--peq" type="button" data-anadir="${p.id}">Añadir</button>
    </div>
  </article>`;
}
/* Activa los botones "Añadir" dentro de un contenedor */
export function activarAnadir(raiz, productos) {
  raiz.addEventListener("click", e => {
    const b = e.target.closest("[data-anadir]");
    if (!b) return;
    const p = productos.find(x => x.id === +b.dataset.anadir);
    carrito.anadir(+b.dataset.anadir);
    avisar(`${p ? p.n : "Producto"} añadido al carrito`);
  });
}
