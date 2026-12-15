"use strict";
/*
 * Crea un administrador o convierte en administrador una cuenta que ya existe.
 * Uso:  node scripts/crear-admin.js correo@ejemplo.com  ContraseñaNueva1
 * (Si la cuenta ya existe, también le cambia la contraseña.)
 */
const { db, ahora } = require("../src/db");
const { cifrar, validarPass } = require("../src/auth");

const [email, pass] = process.argv.slice(2);
if (!email || !pass) {
  console.log("Uso: node scripts/crear-admin.js correo@ejemplo.com ContraseñaNueva1");
  process.exit(1);
}
try { validarPass(pass); } catch (e) { console.log(e.message); process.exit(1); }

const correo = email.trim().toLowerCase(), h = cifrar(pass);
const existe = db.prepare("SELECT id FROM usuarios WHERE email=?").get(correo);
if (existe) {
  db.prepare("UPDATE usuarios SET rol='admin', salt=?, hash=? WHERE id=?").run(h.salt, h.hash, existe.id);
  console.log(`Listo: ${correo} ahora es administrador y tiene la contraseña nueva.`);
} else {
  db.prepare("INSERT INTO usuarios(nombre,email,salt,hash,rol,creado) VALUES(?,?,?,?,'admin',?)").run("Administrador", correo, h.salt, h.hash, ahora());
  console.log(`Listo: administrador ${correo} creado.`);
}
process.exit(0);
