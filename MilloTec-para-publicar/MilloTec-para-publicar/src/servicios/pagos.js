"use strict";
/* Pasarela de pago Stripe (opcional). Sin clave, los pedidos se marcan como pagados en modo demostración. */
const cfg = require("../config");
const { ErrorHttp } = require("../utils");

const activo = !!cfg.STRIPE_KEY;

async function stripe(ruta, params) {
  try {
    const r = await fetch("https://api.stripe.com/v1/" + ruta, {
      method: params ? "POST" : "GET",
      headers: { Authorization: "Bearer " + cfg.STRIPE_KEY, ...(params ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
      body: params ? new URLSearchParams(params) : undefined,
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error && d.error.message);
    return d;
  } catch (e) {
    console.error("Stripe:", e.message);
    throw new ErrorHttp(502, "No se pudo contactar con la pasarela de pago.");
  }
}

/* Crea la página de pago segura de Stripe y devuelve { id, url } */
function crearPago(pedidoId, email, lineas, envioCent) {
  const par = {
    mode: "payment", customer_email: email, client_reference_id: pedidoId,
    success_url: `${cfg.BASE_URL}/carrito.html?pagado=${pedidoId}`,
    cancel_url: `${cfg.BASE_URL}/carrito.html`,
  };
  const items = lineas.map(l => ({ n: l.n, c: Math.round(l.p * 100), q: l.cant }));
  if (envioCent) items.push({ n: "Envío", c: envioCent, q: 1 });
  items.forEach((x, i) => {
    par[`line_items[${i}][price_data][currency]`] = "eur";
    par[`line_items[${i}][price_data][product_data][name]`] = x.n;
    par[`line_items[${i}][price_data][unit_amount]`] = x.c;
    par[`line_items[${i}][quantity]`] = x.q;
  });
  return stripe("checkout/sessions", par);
}

const consultarPago = sesionId => stripe("checkout/sessions/" + sesionId);

module.exports = { activo, crearPago, consultarPago };
