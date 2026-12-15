import { api } from "../api.js";
import * as carrito from "../carrito.js";
import { iniciarPagina, usuarioActual, euros, escapar, imagenProducto, icono, ENVIO_GRATIS, COSTE_ENVIO, $ } from "../ui.js";
import { alEnviar } from "../formularios.js";

iniciarPagina("");

const [productos, config, usuario] = await Promise.all([
  api("/api/productos").catch(() => []),
  api("/api/config").catch(() => ({ pagoReal: false })),
  usuarioActual(),
]);
const porId = new Map(productos.map(p => [p.id, p]));

/* ---------- Vuelta desde la pasarela de pago o pedido recién hecho ---------- */
function mostrarHecho(id, estado, correo) {
  $("#vista-compra").hidden = true; $("#vista-vacia").hidden = true;
  const pagado = estado === "pagado";
  $("#paso-1").setAttribute("data-hecho", ""); $("#paso-2").setAttribute("data-hecho", "");
  $("#paso-1").removeAttribute("aria-current");
  $("#paso-3").setAttribute("aria-current", "step");
  const v = $("#vista-hecho");
  v.hidden = false;
  v.innerHTML = pagado ? `
    <div class="confirmacion__sello">${icono("check")}</div>
    <h2>Pedido confirmado</h2>
    <p>Tu número de pedido es <strong>${escapar(id)}</strong>.</p>
    <p class="texto-suave">${correo ? "Te hemos enviado la confirmación por correo." : "Guarda este número por si necesitas consultarnos algo."}</p>
    <p>${usuario ? '<a class="boton" href="/cuenta.html#pedidos">Ver mis pedidos</a>' : '<a class="boton" href="/tienda.html">Volver a la tienda</a>'}</p>` : `
    <h2>Pago pendiente</h2>
    <p>El pedido <strong>${escapar(id)}</strong> todavía no consta como pagado. Si acabas de pagar, recarga la página en unos segundos.</p>
    <p><a class="boton boton--secundario" href="/carrito.html">Volver al carrito</a></p>`;
}

const pagado = new URLSearchParams(location.search).get("pagado");
if (pagado) {
  try {
    const r = await api(`/api/pedidos/${encodeURIComponent(pagado)}/verificar`);
    if (r.estado === "pagado") carrito.vaciar();
    mostrarHecho(pagado, r.estado, r.correo);
  } catch (e) { mostrarHecho(pagado, "pendiente"); }
} else {
  iniciarCompra();
}

/* ---------- Carrito y pago ---------- */
function iniciarCompra() {
  // Quita del carrito productos que ya no existen
  const validos = carrito.leer().filter(l => porId.has(l.id));
  if (validos.length !== carrito.leer().length) { carrito.vaciar(); validos.forEach(l => carrito.anadir(l.id, l.cant)); }

  pintar();
  window.addEventListener("carrito", pintar);

  $("#lineas").addEventListener("click", e => {
    const b = e.target.closest("button[data-id]"); if (!b) return;
    const id = +b.dataset.id, l = carrito.leer().find(x => x.id === id);
    if (b.dataset.accion === "quitar") carrito.quitar(id);
    if (b.dataset.accion === "mas" && l) carrito.cambiar(id, l.cant + 1);
    if (b.dataset.accion === "menos" && l) l.cant > 1 ? carrito.cambiar(id, l.cant - 1) : carrito.quitar(id);
  });

  const form = $("#form-pedido");
  if (usuario) {
    form.elements.nombre.value = [usuario.nombre, usuario.apellidos].filter(Boolean).join(" ");
    form.elements.email.value = usuario.email;
    form.elements.dir.value = usuario.direccion || "";
    $("#casilla-guardar").hidden = false;
  } else {
    $("#aviso-sesion").hidden = false;
  }
  if (config.pagoReal) {
    $("#grupo-metodo .metodos").hidden = true;
    $("#nota-pago").textContent = "Pagarás en la página segura de Stripe con tarjeta, Apple Pay o Google Pay.";
  } else {
    $("#nota-pago").textContent = "Modo demostración: no se hará ningún cargo real.";
  }

  alEnviar(form, async d => {
    const items = carrito.leer();
    if (!items.length) throw new Error("El carrito está vacío.");
    const metodo = form.querySelector('[name="metodo"]:checked')?.value;
    const r = await api("/api/pedidos", { metodo: "POST", datos: { nombre: d.nombre, email: d.email, dir: d.dir, metodo, items } });
    if (usuario && d.guardarDir && d.dir !== usuario.direccion) {
      await api("/api/cuenta", { metodo: "PUT", datos: { ...usuario, direccion: d.dir } }).catch(() => {});
    }
    if (r.url) { location.href = r.url; return; }  // pasarela de Stripe
    carrito.vaciar();
    history.replaceState(null, "", `/carrito.html?pagado=${r.id}`);
    mostrarHecho(r.id, r.estado, r.correo);
  });
}

function pintar() {
  const lineas = carrito.leer().filter(l => porId.has(l.id));
  $("#vista-compra").hidden = !lineas.length;
  $("#vista-vacia").hidden = !!lineas.length;
  if (!lineas.length) return;

  $("#lineas").innerHTML = lineas.map(l => {
    const p = porId.get(l.id);
    return `<div class="linea">
      <a class="linea__img cat-${p.c}" href="/producto.html?id=${p.id}" tabindex="-1" aria-hidden="true">${imagenProducto(p)}</a>
      <div>
        <h3><a href="/producto.html?id=${p.id}">${escapar(p.n)}</a></h3>
        <span class="texto-suave">${euros(p.p)} / unidad</span>
        <div class="linea__ctrl">
          <div class="cantidad" role="group" aria-label="Cantidad de ${escapar(p.n)}">
            <button type="button" data-id="${p.id}" data-accion="menos" aria-label="Quitar una unidad">−</button>
            <output aria-live="polite">${l.cant}</output>
            <button type="button" data-id="${p.id}" data-accion="mas" aria-label="Añadir una unidad" ${l.cant >= carrito.MAX_UNIDADES ? "disabled" : ""}>+</button>
          </div>
          <button class="quitar" type="button" data-id="${p.id}" data-accion="quitar">Quitar</button>
        </div>
      </div>
      <span class="precio">${euros(p.p * l.cant)}</span>
    </div>`;
  }).join("");

  const sub = lineas.reduce((s, l) => s + porId.get(l.id).p * l.cant, 0);
  const envio = sub >= ENVIO_GRATIS ? 0 : COSTE_ENVIO;
  const total = sub + envio, uds = lineas.reduce((n, l) => n + l.cant, 0);
  $("#totales").innerHTML = `
    <dt>Productos (${uds})</dt><dd>${euros(sub)}</dd>
    <dt>Envío</dt><dd>${envio ? euros(envio) : "Gratis"}</dd>
    <dt class="total">Total</dt><dd class="total">${euros(total)}</dd>`;
  $("#texto-envio").textContent = envio ? `Te faltan ${euros(ENVIO_GRATIS - sub)} para el envío gratis.` : "Tienes el envío gratis.";
  $("#barra-envio").style.width = Math.min(100, (sub / ENVIO_GRATIS) * 100) + "%";
  $("#boton-pagar").textContent = `Pagar ${euros(total)}`;
}
