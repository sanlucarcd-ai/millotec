/* Partes compartidas por registro e inicio de sesión */
import { icono, $ } from "../ui.js";

const VENTAJAS = [
  ["Sigue tus pedidos", "Consulta el estado y el historial de todas tus compras."],
  ["Paga más rápido", "Tus datos de envío se rellenan solos en el carrito."],
  ["Tu carrito te espera", "Lo que añadas sigue ahí cuando vuelvas."],
];

export function pintarVentajas() {
  $("#ventajas-cuenta").innerHTML = VENTAJAS.map(([t, d]) => `<li>${icono("check")}<span><strong>${t}</strong>${d}</span></li>`).join("");
}

/* Conserva ?volver= al saltar entre registro e inicio de sesión */
export function conservarDestino(enlace) {
  if (location.search) enlace.href += location.search;
}
