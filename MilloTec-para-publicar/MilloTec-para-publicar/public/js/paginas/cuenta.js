import { api } from "../api.js";
import { iniciarPagina, exigirSesion, usuarioActual, cerrarSesion, euros, escapar, fecha, avisar, $ } from "../ui.js";
import { alEnviar, activarOjos, activarRequisitos, activarConfirmacion, avisoGeneral } from "../formularios.js";

iniciarPagina("");
let usuario = await exigirSesion();

if (usuario) {
  if (new URLSearchParams(location.search).has("nueva")) {
    const b = $("#bienvenida");
    b.textContent = `Cuenta creada. Bienvenido, ${usuario.nombre}. Añade tu dirección para que tus compras vayan más rápido.`;
    b.hidden = false;
    history.replaceState(null, "", "/cuenta.html");
  }
  rellenar();
  if (usuario.rol === "admin") $("#enlace-admin").hidden = false;
  $("#cerrar").addEventListener("click", cerrarSesion);
  marcarSeccion();
  cargarPedidos();

  /* Mis datos */
  const fd = $("#form-datos");
  alEnviar(fd, async d => {
    ({ usuario } = await api("/api/cuenta", { metodo: "PUT", datos: d }));
    usuarioActual(true);
    rellenar();
    avisar("Datos guardados");
  });

  /* Contraseña */
  const fp = $("#form-pass");
  activarOjos(fp);
  activarRequisitos(fp.elements.nueva, $("#requisitos"));
  activarConfirmacion(fp.elements.nueva, fp.elements.repetir);
  alEnviar(fp, async () => {
    await api("/api/cuenta/pass", { metodo: "PUT", datos: { actual: fp.elements.actual.value, nueva: fp.elements.nueva.value } });
    fp.reset(); fp.elements.nueva.dispatchEvent(new Event("input"));
    avisoGeneral(fp, "Contraseña cambiada.", "ok");
  });
}

function rellenar() {
  const f = $("#form-datos").elements;
  f.nombre.value = usuario.nombre; f.apellidos.value = usuario.apellidos;
  f.telefono.value = usuario.telefono; f.direccion.value = usuario.direccion;
  $("#email").value = usuario.email;
  $("#saludo-nombre").textContent = `${usuario.nombre} ${usuario.apellidos}`.trim();
  $("#saludo-email").textContent = usuario.email;
}

async function cargarPedidos() {
  const caja = $("#lista-pedidos");
  try {
    const pedidos = await api("/api/pedidos");
    const mios = usuario.rol === "admin" ? pedidos.filter(p => p.email === usuario.email) : pedidos;
    caja.innerHTML = mios.length ? mios.map(p => `
      <article class="pedido">
        <div class="pedido__cab">
          <strong>${escapar(p.id)}</strong>
          <span class="estado estado--${p.estado}">${p.estado === "pagado" ? "Pagado" : "Pago pendiente"}</span>
        </div>
        <span class="texto-suave">${fecha(p.fecha)} · Envío a ${escapar(p.dir)}</span>
        <ul>${p.lineas.map(l => `<li>${l.cant} × ${escapar(l.n)} (${euros(l.p)})</li>`).join("")}</ul>
        <strong class="precio">Total: ${euros(p.total)}</strong>
      </article>`).join("")
      : `<div class="vacio"><p>Aún no has hecho ningún pedido.</p><a class="boton" href="/tienda.html">Ir a la tienda</a></div>`;
  } catch (e) { caja.innerHTML = `<p class="aviso aviso--error">${escapar(e.message)}</p>`; }
}

/* Resalta en el menú lateral la sección que se está viendo */
function marcarSeccion() {
  const enlaces = [...document.querySelectorAll('.lateral a[href^="#"]')];
  const marcar = id => enlaces.forEach(a => a.setAttribute("aria-current", a.getAttribute("href") === "#" + id));
  const obs = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && marcar(e.target.id)), { rootMargin: "-40% 0px -55% 0px" });
  ["datos", "seguridad", "pedidos"].forEach(id => obs.observe(document.getElementById(id)));
  if (location.hash) marcar(location.hash.slice(1));
}
