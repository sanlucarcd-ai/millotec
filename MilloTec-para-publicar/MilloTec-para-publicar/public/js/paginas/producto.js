import { api } from "../api.js";
import * as carrito from "../carrito.js";
import { iniciarPagina, CATEGORIAS, euros, escapar, imagenProducto, tarjetaProducto, activarAnadir, avisar, ENVIO_GRATIS, $ } from "../ui.js";

iniciarPagina("tienda");

const id = +new URLSearchParams(location.search).get("id");
const ficha = $("#ficha");
let p;
try { p = await api(`/api/productos/${id}`); }
catch {
  ficha.innerHTML = `<div class="vacio"><h1>Este producto ya no está disponible</h1>
    <p>Puede que se haya retirado de la tienda.</p><a class="boton" href="/tienda.html">Ver la tienda</a></div>`;
}

if (p) {
  const cat = CATEGORIAS[p.c] || { nombre: p.c };
  document.title = `${p.n} · MilloTec`;
  ficha.innerHTML = `
    <nav class="miga" aria-label="Estás aquí"><a href="/tienda.html">Tienda</a> / <a href="/tienda.html?cat=${p.c}">${cat.nombre}</a> / ${escapar(p.n)}</nav>
    <div class="ficha">
      <div class="ficha__imagen cat-${p.c}">${imagenProducto(p)}</div>
      <div>
        <span class="etiqueta-cat cat-${p.c}">${cat.nombre}</span>
        <h1>${escapar(p.n)}</h1>
        <p class="texto-suave">${escapar(p.d)}</p>
        <p class="precio ficha__precio">${euros(p.p)}</p>
        <p class="texto-suave">IVA incluido · ${p.p >= ENVIO_GRATIS ? "Envío gratis" : `Envío gratis desde ${euros(ENVIO_GRATIS)}`}</p>
        <form class="ficha__compra" id="compra">
          <div class="campo">
            <label for="cant">Cantidad</label>
            <select id="cant">${Array.from({ length: carrito.MAX_UNIDADES }, (_, i) => `<option>${i + 1}</option>`).join("")}</select>
          </div>
          <button class="boton" type="submit">Añadir al carrito</button>
        </form>
        <p>${escapar(p.l)}</p>
        <h2 class="oculto-visual">Características</h2>
        <ul class="specs">${p.s.map(s => `<li>${escapar(s)}</li>`).join("")}</ul>
      </div>
    </div>`;

  $("#compra").addEventListener("submit", e => {
    e.preventDefault();
    carrito.anadir(p.id, +$("#cant").value);
    avisar(`${p.n} añadido al carrito`);
  });

  const todos = await api("/api/productos").catch(() => []);
  const otros = todos.filter(x => x.c === p.c && x.id !== p.id).concat(todos.filter(x => x.c !== p.c)).slice(0, 4);
  if (otros.length) {
    $("#relacionados").innerHTML = otros.map(tarjetaProducto).join("");
    $("#relacionados-seccion").hidden = false;
    activarAnadir($("#relacionados"), todos);
  }
}
