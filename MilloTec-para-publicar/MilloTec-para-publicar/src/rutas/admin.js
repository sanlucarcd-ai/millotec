"use strict";
/* Contacto público y consultas del panel de administración. */
const { db, ahora, aUsuario } = require("../db");
const pagos = require("../servicios/pagos");
const { ErrorHttp, enviar, leerJson, limitar, texto, EMAIL } = require("../utils");
const { soloAdmin } = require("./permisos");

module.exports = [
  { m: "GET", p: "/api/config", h: ({ res }) => enviar(res, 200, { pagoReal: pagos.activo }) },

  { m: "POST", p: "/api/contacto", h: async ({ req, res }) => {
    limitar(req);
    const b = await leerJson(req);
    const n = texto(b.nombre, 80), e = texto(b.email, 120), t = texto(b.texto, 3000);
    if (!n) throw new ErrorHttp(400, "Escribe tu nombre.", "nombre");
    if (!EMAIL.test(e)) throw new ErrorHttp(400, "El correo no es válido.", "email");
    if (!t) throw new ErrorHttp(400, "Escribe tu mensaje.", "texto");
    db.prepare("INSERT INTO mensajes(nombre,email,texto,creado) VALUES(?,?,?,?)").run(n, e, t, ahora());
    enviar(res, 201, { ok: true });
  } },

  { m: "GET", p: "/api/mensajes", h: ({ res, usuario }) => {
    soloAdmin(usuario);
    enviar(res, 200, db.prepare("SELECT * FROM mensajes ORDER BY id DESC LIMIT 200").all());
  } },

  { m: "GET", p: "/api/usuarios", h: ({ res, usuario }) => {
    soloAdmin(usuario);
    const filas = db.prepare(`SELECT u.*, (SELECT COUNT(*) FROM pedidos p WHERE p.usuario_id=u.id) AS pedidos
                              FROM usuarios u ORDER BY u.id DESC`).all();
    enviar(res, 200, filas.map(r => ({ ...aUsuario(r), pedidos: r.pedidos })));
  } },
];
