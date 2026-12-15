import { api } from "../api.js";
import { iniciarPagina, CATEGORIAS, tarjetaProducto, activarAnadir, $ } from "../ui.js";

iniciarPagina("tienda");

const params = new URLSearchParams(location.search);
const estado = { cat: CATEGORIAS[params.get("cat")] ? params.get("cat") : "", texto: params.get("q") || "", orden: "relevancia" };
const productos = await api("/api/productos").catch(() => []);
const rejilla = $("#productos");
activarAnadir(rejilla, productos);

function pintarCategorias() {
  const opciones = [["", "Todas", productos.length],
    ...Object.entries(CATEGORIAS).map(([k, c]) => [k, c.nombre, productos.filter(p => p.c === k).length])];
  $("#categorias").innerHTML = opciones.map(([k, n, cuenta]) =>
    `<li><button type="button" data-cat="${k}" aria-pressed="${k === estado.cat}">${n}<span class="num-cat">${cuenta}</span></button></li>`).join("");
}

function pintar() {
  const t = estado.texto.toLowerCase();
  let lista = productos.filter(p => (!estado.cat || p.c === estado.cat) &&
    (!t || [p.n, p.d, p.l, ...p.s].join(" ").toLowerCase().includes(t)));
  if (estado.orden === "precio-asc") lista.sort((a, b) => a.p - b.p);
  if (estado.orden === "precio-desc") lista.sort((a, b) => b.p - a.p);
  if (estado.orden === "nombre") lista.sort((a, b) => a.n.localeCompare(b.n, "es"));

  $("#titulo").textContent = estado.cat ? CATEGORIAS[estado.cat].nombre : "Todos los productos";
  document.title = `${$("#titulo").textContent} · MilloTec`;
  $("#contador").textContent = `${lista.length} ${lista.length === 1 ? "producto" : "productos"}`;
  rejilla.innerHTML = lista.length ? lista.map(tarjetaProducto).join("") :
    `<div class="vacio"><p>No hay productos que coincidan con tu búsqueda.</p>
     <button class="boton boton--secundario" type="button" id="limpiar">Quitar filtros</button></div>`;

  // Mantiene los filtros en la dirección para poder compartirla
  const q = new URLSearchParams();
  if (estado.cat) q.set("cat", estado.cat);
  if (estado.texto) q.set("q", estado.texto);
  history.replaceState(null, "", "/tienda.html" + (q.size ? "?" + q : ""));
}

$("#categorias").addEventListener("click", e => {
  const b = e.target.closest("[data-cat]"); if (!b) return;
  estado.cat = b.dataset.cat; pintarCategorias(); pintar();
});
$("#buscar").value = estado.texto;
$("#buscar").addEventListener("input", e => { estado.texto = e.target.value.trim(); pintar(); });
$("#orden").addEventListener("change", e => { estado.orden = e.target.value; pintar(); });
rejilla.addEventListener("click", e => {
  if (e.target.id !== "limpiar") return;
  Object.assign(estado, { cat: "", texto: "" }); $("#buscar").value = ""; pintarCategorias(); pintar();
});

pintarCategorias();
pintar();
