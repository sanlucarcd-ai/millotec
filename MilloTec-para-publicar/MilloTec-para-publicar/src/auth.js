"use strict";
/* Contraseñas (scrypt) y sesiones con cookie HttpOnly. */
const crypto = require("node:crypto");
const { db, ahora } = require("./db");
const cfg = require("./config");
const { ErrorHttp } = require("./utils");

const DIA = 864e5;

function cifrar(pass, salt = crypto.randomBytes(16).toString("hex")) {
  return { salt, hash: crypto.scryptSync(pass, salt, 64).toString("hex") };
}
function comprobar(pass, usuario) {
  const a = Buffer.from(cifrar(pass, usuario.salt).hash), b = Buffer.from(usuario.hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/* Reglas de contraseña: mínimo 8 caracteres, con al menos una letra y un número */
function validarPass(pass) {
  if (pass.length < 8) throw new ErrorHttp(400, "La contraseña debe tener al menos 8 caracteres.", "pass");
  if (pass.length > 200) throw new ErrorHttp(400, "La contraseña es demasiado larga.", "pass");
  if (!/[A-Za-zÀ-ÿ]/.test(pass) || !/\d/.test(pass)) throw new ErrorHttp(400, "La contraseña debe incluir letras y números.", "pass");
}

/* recordar = true → cookie de 30 días; si no, la sesión dura hasta cerrar el navegador (máx. 1 día) */
function abrirSesion(res, usuarioId, recordar) {
  const token = crypto.randomBytes(32).toString("hex");
  const dias = recordar ? 30 : 1;
  db.prepare("INSERT INTO sesiones VALUES(?,?,?)").run(token, usuarioId, Date.now() + dias * DIA);
  const seguro = cfg.BASE_URL.startsWith("https") ? "; Secure" : "";
  const duracion = recordar ? `; Max-Age=${30 * 86400}` : "";
  res.setHeader("Set-Cookie", `sid=${token}; HttpOnly; SameSite=Lax; Path=/${duracion}${seguro}`);
}
function cerrarSesion(req, res) {
  const t = tokenDe(req);
  if (t) db.prepare("DELETE FROM sesiones WHERE token=?").run(t);
  res.setHeader("Set-Cookie", "sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0");
}

const tokenDe = req => (/(?:^|;\s*)sid=([a-f0-9]{64})/.exec(req.headers.cookie || "") || [])[1];

function usuarioDe(req) {
  const t = tokenDe(req);
  if (!t) return null;
  return db.prepare(`SELECT u.* FROM sesiones s JOIN usuarios u ON u.id=s.usuario_id
                     WHERE s.token=? AND s.expira>?`).get(t, Date.now()) || null;
}

/* Crea el administrador inicial si todavía no hay ninguno */
function asegurarAdmin() {
  if (db.prepare("SELECT 1 FROM usuarios WHERE rol='admin'").get()) return;
  const pass = cfg.ADMIN_PASSWORD || crypto.randomBytes(9).toString("base64url");
  const h = cifrar(pass);
  db.prepare("INSERT INTO usuarios(nombre,email,salt,hash,rol,creado) VALUES(?,?,?,?,'admin',?)")
    .run("Administrador", cfg.ADMIN_EMAIL, h.salt, h.hash, ahora());
  console.log(`\nAdministrador creado.\n  Correo: ${cfg.ADMIN_EMAIL}\n  Contraseña: ${cfg.ADMIN_PASSWORD ? "(la de ADMIN_PASSWORD)" : pass}\n`);
}

setInterval(() => db.prepare("DELETE FROM sesiones WHERE expira<?").run(Date.now()), 36e5).unref();

module.exports = { cifrar, comprobar, validarPass, abrirSesion, cerrarSesion, tokenDe, usuarioDe, asegurarAdmin };
