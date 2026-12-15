import { api } from "../api.js";
import { iniciarPagina, CATEGORIAS, tarjetaProducto, activarAnadir, usuarioActual, escapar, $ } from "../ui.js";

iniciarPagina("inicio");

// Estantería de categorías con el número de productos de cada una
const productos = await api("/api/productos").catch(() => []);
$("#estanteria").innerHTML = Object.entries(CATEGORIAS).map(([k, c]) => {
  const n = productos.filter(p => p.c === k).length;
  return `<a class="estante cat-${k}" href="/tienda.html?cat=${k}">
    <span class="estante__icono" aria-hidden="true">${c.icono}</span>
    <span><strong>${escapar(c.nombre)}</strong><small>${c.frase} · ${n} ${n === 1 ? "modelo" : "modelos"}</small></span>
  </a>`;
}).join("");

// Destacados: uno de cada categoría
const destacados = Object.keys(CATEGORIAS).map(k => productos.find(p => p.c === k)).filter(Boolean);
const caja = $("#destacados");
caja.innerHTML = destacados.length ? destacados.map(tarjetaProducto).join("")
  : '<div class="vacio"><p>Todavía no hay productos en la tienda.</p></div>';
activarAnadir(caja, productos);

// Con sesión iniciada, el segundo botón lleva a la cuenta
const u = await usuarioActual();
if (u) { const b = $("#cta-cuenta"); b.textContent = "Ver mis pedidos"; b.href = "/cuenta.html#pedidos"; }
