"use strict";
/* Registro, inicio de sesión, cierre de sesión y datos de "Mi cuenta". */
const { db, ahora, aUsuario } = require("../db");
const { ErrorHttp, enviar, leerJson, limitar, texto, EMAIL } = require("../utils");
const auth = require("../auth");

function datosPersonales(b) {
  const nombre = texto(b.nombre, 60), apellidos = texto(b.apellidos, 80);
  const telefono = texto(b.telefono, 20), direccion = texto(b.direccion, 200);
  if (!nombre) throw new ErrorHttp(400, "Escribe tu nombre.", "nombre");
  if (telefono && !/^\+?[\d\s-]{9,20}$/.test(telefono)) throw new ErrorHttp(400, "El teléfono no es válido.", "telefono");
  return { nombre, apellidos, telefono, direccion };
}

const necesitaSesion = u => { if (!u) throw new ErrorHttp(401, "Inicia sesión para continuar."); };

module.exports = [
  { m: "GET", p: "/api/yo", h: ({ res, usuario }) => enviar(res, 200, { usuario: aUsuario(usuario) }) },

  { m: "POST", p: "/api/registro", h: async ({ req, res }) => {
    limitar(req);
    const b = await leerJson(req);
    const d = datosPersonales(b);
    const email = texto(b.email, 120).toLowerCase(), pass = String(b.pass || "");
    if (!EMAIL.test(email)) throw new ErrorHttp(400, "El correo no es válido.", "email");
    auth.validarPass(pass);
    if (b.acepto !== true) throw new ErrorHttp(400, "Debes aceptar las condiciones para crear la cuenta.", "acepto");
    if (db.prepare("SELECT 1 FROM usuarios WHERE email=?").get(email)) throw new ErrorHttp(409, "Ya existe una cuenta con ese correo. Inicia sesión.", "email");
    const h = auth.cifrar(pass);
    const id = Number(db.prepare(`INSERT INTO usuarios(nombre,apellidos,email,telefono,direccion,salt,hash,creado)
      VALUES(?,?,?,?,?,?,?,?)`).run(d.nombre, d.apellidos, email, d.telefono, d.direccion, h.salt, h.hash, ahora()).lastInsertRowid);
    auth.abrirSesion(res, id, true);
    enviar(res, 201, { usuario: aUsuario(db.prepare("SELECT * FROM usuarios WHERE id=?").get(id)) });
  } },

  { m: "POST", p: "/api/login", h: async ({ req, res }) => {
    limitar(req);
    const b = await leerJson(req);
    const email = texto(b.email, 120).toLowerCase(), pass = String(b.pass || "");
    if (!email || !pass) throw new ErrorHttp(400, "Escribe tu correo y tu contraseña.");
    const u = db.prepare("SELECT * FROM usuarios WHERE email=?").get(email);
    if (!u || !auth.comprobar(pass, u)) throw new ErrorHttp(401, "El correo o la contraseña no son correctos.");
    auth.abrirSesion(res, u.id, b.recordar === true);
    enviar(res, 200, { usuario: aUsuario(u) });
  } },

  { m: "POST", p: "/api/logout", h: ({ req, res }) => { auth.cerrarSesion(req, res); enviar(res, 200, { ok: true }); } },

  { m: "PUT", p: "/api/cuenta", h: async ({ req, res, usuario }) => {
    necesitaSesion(usuario);
    const d = datosPersonales(await leerJson(req));
    db.prepare("UPDATE usuarios SET nombre=?,apellidos=?,telefono=?,direccion=? WHERE id=?")
      .run(d.nombre, d.apellidos, d.telefono, d.direccion, usuario.id);
    enviar(res, 200, { usuario: aUsuario(db.prepare("SELECT * FROM usuarios WHERE id=?").get(usuario.id)) });
  } },

  { m: "PUT", p: "/api/cuenta/pass", h: async ({ req, res, usuario }) => {
    necesitaSesion(usuario); limitar(req);
    const b = await leerJson(req);
    if (!auth.comprobar(String(b.actual || ""), usuario)) throw new ErrorHttp(400, "La contraseña actual no es correcta.", "actual");
    const nueva = String(b.nueva || "");
    auth.validarPass(nueva);
    const h = auth.cifrar(nueva);
    db.prepare("UPDATE usuarios SET salt=?,hash=? WHERE id=?").run(h.salt, h.hash, usuario.id);
    // Cierra las demás sesiones abiertas en otros dispositivos
    db.prepare("DELETE FROM sesiones WHERE usuario_id=? AND token<>?").run(usuario.id, auth.tokenDe(req));
    enviar(res, 200, { ok: true });
  } },
];
