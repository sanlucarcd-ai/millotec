"use strict";
/* Correos de confirmación con Resend (opcional). Sin clave, solo se anota en la terminal. */
const cfg = require("../config");
const { db } = require("../db");
const { escapar } = require("../utils");

async function avisarPedido(id) {
  const o = db.prepare("SELECT * FROM pedidos WHERE id=?").get(id);
  if (!o) return false;
  if (!cfg.RESEND_KEY || !cfg.EMAIL_FROM) { console.log(`[correo sin configurar] Pedido ${id} de ${o.email}`); return false; }
  const lineas = JSON.parse(o.lineas).map(x => `<li>${x.cant} × ${escapar(x.n)}</li>`).join("");
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + cfg.RESEND_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: cfg.EMAIL_FROM, to: [o.email], subject: `Pedido ${id} confirmado`,
        html: `<p>Hola ${escapar(o.nombre)}, hemos recibido tu pedido <b>${id}</b>.</p><ul>${lineas}</ul>
               <p>Total: ${(o.total_cent / 100).toFixed(2)} €<br>Envío a: ${escapar(o.direccion)}</p>`,
      }),
    });
    return r.ok;
  } catch { return false; }
}

module.exports = { avisarPedido };
