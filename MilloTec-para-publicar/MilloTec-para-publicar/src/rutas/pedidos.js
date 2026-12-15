"use strict";
/* Pedidos: crear (con o sin cuenta), listar y verificar el pago. */
const crypto = require("node:crypto");
const { db, ahora, aPedido } = require("../db");
const cfg = require("../config");
const { ErrorHttp, enviar, leerJson, limitar, texto, EMAIL } = require("../utils");
const pagos = require("../servicios/pagos");
const { avisarPedido } = require("../servicios/correo");

module.exports = [
  { m: "POST", p: "/api/pedidos", h: async ({ req, res, usuario }) => {
    limitar(req);
    const b = await leerJson(req);
    const nombre = texto(b.nombre, 80), email = texto(b.email, 120).toLowerCase(), dir = texto(b.dir, 200);
    if (!nombre) throw new ErrorHttp(400, "Escribe el nombre de quien recibe el pedido.", "nombre");
    if (!EMAIL.test(email)) throw new ErrorHttp(400, "El correo no es válido.", "email");
    if (!dir) throw new ErrorHttp(400, "Escribe la dirección de envío.", "dir");
    if (!Array.isArray(b.items) || !b.items.length || b.items.length > 50) throw new ErrorHttp(400, "El carrito está vacío.");

    // Los precios salen SIEMPRE de la base de datos, nunca del navegador
    let subtotal = 0; const lineas = [];
    for (const it of b.items) {
      const pr = db.prepare("SELECT * FROM productos WHERE id=?").get(+it.id), cant = Math.floor(+it.cant);
      if (!pr || !(cant >= 1 && cant <= 10)) throw new ErrorHttp(400, "Hay un producto no válido en el carrito. Revísalo y vuelve a intentarlo.");
      lineas.push({ id: pr.id, n: pr.nombre, cant, p: pr.precio_cent / 100 });
      subtotal += pr.precio_cent * cant;
    }
    const envio = subtotal >= cfg.ENVIO_GRATIS_DESDE ? 0 : cfg.COSTE_ENVIO, total = subtotal + envio;
    const id = "MT-" + crypto.randomBytes(5).toString("hex").toUpperCase();
    const metodo = pagos.activo ? "stripe" : (["tarjeta", "paypal", "bizum"].includes(b.metodo) ? b.metodo : "tarjeta");

    db.prepare(`INSERT INTO pedidos(id,usuario_id,nombre,email,direccion,metodo,total_cent,estado,lineas,creado)
      VALUES(?,?,?,?,?,?,?,?,?,?)`).run(id, usuario ? usuario.id : null, nombre, email, dir, metodo, total,
      pagos.activo ? "pendiente" : "pagado", JSON.stringify(lineas), ahora());

    if (!pagos.activo) return enviar(res, 201, { id, estado: "pagado", correo: await avisarPedido(id) });
    const s = await pagos.crearPago(id, email, lineas, envio);
    db.prepare("UPDATE pedidos SET stripe_session=? WHERE id=?").run(s.id, id);
    enviar(res, 201, { id, estado: "pendiente", url: s.url });
  } },

  { m: "GET", p: "/api/pedidos", h: ({ res, usuario }) => {
    if (!usuario) throw new ErrorHttp(401, "Inicia sesión para ver tus pedidos.");
    const filas = usuario.rol === "admin"
      ? db.prepare("SELECT * FROM pedidos ORDER BY creado DESC").all()
      : db.prepare("SELECT * FROM pedidos WHERE usuario_id=? ORDER BY creado DESC").all(usuario.id);
    enviar(res, 200, filas.map(aPedido));
  } },

  { m: "GET", p: /^\/api\/pedidos\/([\w-]+)\/verificar$/, h: async ({ res, params }) => {
    const o = db.prepare("SELECT * FROM pedidos WHERE id=?").get(params[0]);
    if (!o) throw new ErrorHttp(404, "Pedido no encontrado.");
    let correo = false;
    if (o.estado === "pendiente" && o.stripe_session) {
      const s = await pagos.consultarPago(o.stripe_session);
      if (s.payment_status === "paid" && db.prepare("UPDATE pedidos SET estado='pagado' WHERE id=? AND estado='pendiente'").run(o.id).changes) {
        o.estado = "pagado"; correo = await avisarPedido(o.id);
      }
    }
    enviar(res, 200, { estado: o.estado, correo });
  } },
];
