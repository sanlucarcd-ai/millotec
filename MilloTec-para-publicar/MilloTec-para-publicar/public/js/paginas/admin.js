import { api } from "../api.js";
import { iniciarPagina, exigirSesion, CATEGORIAS, euros, escapar, fecha, imagenProducto, avisar, $ } from "../ui.js";
import { alEnviar, limpiarErrores } from "../formularios.js";

iniciarPagina("");
const admin = await exigirSesion({ admin: true });

let productos = [], pedidos = [], clientes = [], mensajes = [];


async function cargar() {
  [productos, pedidos, clientes, mensajes] = await Promise.all([
    api("/api/productos"), api("/api/pedidos"), api("/api/usuarios"), api("/api/mensajes"),
  ]);
  pintarResumen(); pintarProductos(); pintarPedidos(); pintarClientes(); pintarMensajes();
}

/* Muestra solo la sección elegida en el menú lateral */
function mostrarVista() {
  const id = (location.hash || "#resumen").slice(1);
  const existe = !!document.querySelector(`[data-vista]#${CSS.escape(id)}`);
  const vista = existe ? id : "resumen";
  document.querySelectorAll("[data-vista]").forEach(s => s.hidden = s.id !== vista);
  document.querySelectorAll('.lateral a[href^="#"]').forEach(a => a.setAttribute("aria-current", a.getAttribute("href") === "#" + vista));
}

const filaPedido = p => `<tr>
  <td><strong>${escapar(p.id)}</strong></td>
  <td>${fecha(p.fecha)}</td>
  <td>${escapar(p.nombre)}<br><span class="texto-suave">${escapar(p.email)}</span></td>
  <td>${p.lineas.map(l => `${l.cant} × ${escapar(l.n)}`).join("<br>")}</td>
  <td class="precio">${euros(p.total)}</td>
  <td><span class="estado estado--${p.estado}">${p.estado === "pagado" ? "Pagado" : "Pendiente"}</span></td></tr>`;
const tablaVacia = (cols, texto) => `<tr><td colspan="${cols}" class="texto-suave">${texto}</td></tr>`;

function pintarResumen() {
  const pagados = pedidos.filter(p => p.estado === "pagado");
  const ventas = pagados.reduce((s, p) => s + p.total, 0);
  $("#cifras").innerHTML = [
    ["Ventas", euros(ventas)], ["Pedidos pagados", pagados.length],
    ["Clientes", clientes.filter(c => c.rol !== "admin").length], ["Mensajes", mensajes.length],
  ].map(([t, v]) => `<div class="cifra"><span>${t}</span><strong>${v}</strong></div>`).join("");
  $("#ultimos").innerHTML = pedidos.length
    ? `<div class="tabla-envoltorio"><table><tbody>${pedidos.slice(0, 5).map(filaPedido).join("")}</tbody></table></div>`
    : '<p class="texto-suave">Todavía no hay pedidos.</p>';
}

function pintarProductos() {
  $("#tabla-productos").innerHTML = productos.length ? productos.map(p => `<tr>
    <td><div class="miniatura cat-${p.c}">${imagenProducto(p)}</div></td>
    <td><a href="/producto.html?id=${p.id}">${escapar(p.n)}</a><br><span class="texto-suave">${escapar(p.d)}</span></td>
    <td>${CATEGORIAS[p.c]?.nombre || escapar(p.c)}</td>
    <td class="precio">${euros(p.p)}</td>
    <td><div class="celda-acciones">
      <button class="boton boton--secundario boton--peq" type="button" data-editar="${p.id}">Editar</button>
      <button class="boton boton--peligro boton--peq" type="button" data-borrar="${p.id}">Eliminar</button>
    </div></td></tr>`).join("") : tablaVacia(5, "No hay productos. Añade el primero.");
}
function pintarPedidos() { $("#tabla-pedidos").innerHTML = pedidos.length ? pedidos.map(filaPedido).join("") : tablaVacia(6, "Todavía no hay pedidos."); }
function pintarClientes() {
  $("#tabla-clientes").innerHTML = clientes.map(c => `<tr>
    <td>${escapar(c.nombre)} ${escapar(c.apellidos)}</td><td>${escapar(c.email)}</td><td>${escapar(c.telefono) || "—"}</td>
    <td>${fecha(c.creado)}</td><td>${c.pedidos}</td><td>${c.rol === "admin" ? "Administrador" : "Cliente"}</td></tr>`).join("");
}
function pintarMensajes() {
  $("#lista-mensajes").innerHTML = mensajes.length ? mensajes.map(m => `
    <article class="pedido panel">
      <div class="pedido__cab"><strong>${escapar(m.nombre)}</strong><span class="texto-suave">${fecha(m.creado)}</span></div>
      <a href="mailto:${escapar(m.email)}">${escapar(m.email)}</a>
      <p>${escapar(m.texto).replace(/\n/g, "<br>")}</p>
    </article>`).join("") : '<div class="vacio"><p>No hay mensajes.</p></div>';
}

/* ---------- Crear, editar y eliminar productos ---------- */
function prepararDialogo() {
  const dlg = $("#dialogo-producto"), form = $("#form-producto");
  form.elements.c.innerHTML = Object.entries(CATEGORIAS).map(([k, c]) => `<option value="${k}">${c.nombre}</option>`).join("");
  let editando = null;

  const abrir = p => {
    editando = p || null;
    form.reset(); limpiarErrores(form);
    $("#t-dialogo").textContent = p ? "Editar producto" : "Añadir producto";
    if (p) {
      const f = form.elements;
      f.n.value = p.n; f.c.value = p.c; f.p.value = p.p; f.i.value = p.i; f.d.value = p.d; f.l.value = p.l; f.s.value = p.s.join("\n");
    } else form.elements.i.value = "📦";
    $("#quitar-foto").hidden = !(p && p.img);
    dlg.showModal();
  };
  $("#nuevo").addEventListener("click", () => abrir());
  dlg.querySelectorAll("[data-cerrar]").forEach(b => b.addEventListener("click", () => dlg.close()));

  $("#tabla-productos").addEventListener("click", async e => {
    const ed = e.target.closest("[data-editar]"), bo = e.target.closest("[data-borrar]");
    if (ed) abrir(productos.find(p => p.id === +ed.dataset.editar));
    if (bo) {
      const p = productos.find(x => x.id === +bo.dataset.borrar);
      if (!confirm(`¿Eliminar «${p.n}»? No se puede deshacer.`)) return;
      try { await api(`/api/productos/${p.id}`, { metodo: "DELETE" }); avisar("Producto eliminado"); await cargar(); }
      catch (err) { avisar(err.message); }
    }
  });

  alEnviar(form, async d => {
    const archivo = $("#p-img").files[0];
    let img = editando?.img || "";
    if (d.quitarFoto) img = "";
    if (archivo) {
      if (archivo.size > 1024 * 1024) throw Object.assign(new Error("La foto pesa más de 1 MB. Redúcela y vuelve a intentarlo."), {});
      img = await new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(archivo); });
    }
    const datos = { n: d.n, c: d.c, p: +d.p, i: d.i || "📦", d: d.d, l: d.l, s: d.s.split("\n").map(x => x.trim()).filter(Boolean), img };
    await api(editando ? `/api/productos/${editando.id}` : "/api/productos", { metodo: editando ? "PUT" : "POST", datos });
    dlg.close();
    avisar(editando ? "Producto guardado" : "Producto añadido");
    await cargar();
  });
}

/* ---------- Arranque (al final, cuando ya está todo definido) ---------- */
if (admin) {
  await cargar();
  mostrarVista();
  window.addEventListener("hashchange", mostrarVista);
  prepararDialogo();
}
