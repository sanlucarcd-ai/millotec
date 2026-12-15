"use strict";
/* Base de datos SQLite: crea las tablas, aplica migraciones y carga los productos de ejemplo. */
const fs = require("node:fs"), path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const cfg = require("./config");

const db = new DatabaseSync(cfg.DB_FILE);

db.exec(`
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS usuarios(
  id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
  salt TEXT NOT NULL, hash TEXT NOT NULL, rol TEXT NOT NULL DEFAULT 'cliente', creado TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sesiones(
  token TEXT PRIMARY KEY, usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, expira INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS productos(
  id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, categoria TEXT NOT NULL, precio_cent INTEGER NOT NULL,
  descripcion TEXT NOT NULL, detalle TEXT NOT NULL, specs TEXT NOT NULL DEFAULT '[]',
  emoji TEXT NOT NULL DEFAULT '📦', img TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS pedidos(
  id TEXT PRIMARY KEY, usuario_id INTEGER, nombre TEXT NOT NULL, email TEXT NOT NULL, direccion TEXT NOT NULL,
  metodo TEXT NOT NULL, total_cent INTEGER NOT NULL, estado TEXT NOT NULL, stripe_session TEXT,
  lineas TEXT NOT NULL, creado TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS mensajes(id INTEGER PRIMARY KEY, nombre TEXT, email TEXT, texto TEXT, creado TEXT);
`);

/* Migraciones: añaden columnas nuevas sin tocar los datos que ya hay. */
function columna(tabla, nombre, definicion) {
  const existe = db.prepare(`PRAGMA table_info(${tabla})`).all().some(c => c.name === nombre);
  if (!existe) db.exec(`ALTER TABLE ${tabla} ADD COLUMN ${nombre} ${definicion}`);
}
columna("usuarios", "apellidos", "TEXT NOT NULL DEFAULT ''");
columna("usuarios", "telefono", "TEXT NOT NULL DEFAULT ''");
columna("usuarios", "direccion", "TEXT NOT NULL DEFAULT ''");
db.exec("CREATE INDEX IF NOT EXISTS idx_pedidos_usuario ON pedidos(usuario_id)");

const ahora = () => new Date().toISOString();

/* Productos de ejemplo la primera vez */
if (!db.prepare("SELECT 1 FROM productos").get()) {
  const ins = db.prepare("INSERT INTO productos(id,nombre,categoria,precio_cent,descripcion,detalle,specs,emoji) VALUES(?,?,?,?,?,?,?,?)");
  const seed = JSON.parse(fs.readFileSync(path.join(cfg.RAIZ, "seed.json"), "utf8"));
  for (const p of seed) ins.run(p.id, p.n, p.c, Math.round(p.p * 100), p.d, p.l, JSON.stringify(p.s), p.i);
}

/* Catálogo ampliado: añade una sola vez los productos nuevos del seed a bases de datos que ya existían.
   No toca los productos que ya hay ni duplica los que tengan el mismo nombre. */
db.exec("CREATE TABLE IF NOT EXISTS ajustes(clave TEXT PRIMARY KEY, valor TEXT)");
if (!db.prepare("SELECT 1 FROM ajustes WHERE clave='catalogo_v2'").get()) {
  const seed = JSON.parse(fs.readFileSync(path.join(cfg.RAIZ, "seed.json"), "utf8"));
  const porNombre = db.prepare("SELECT 1 FROM productos WHERE nombre=?"), porId = db.prepare("SELECT 1 FROM productos WHERE id=?");
  const conId = db.prepare("INSERT INTO productos(id,nombre,categoria,precio_cent,descripcion,detalle,specs,emoji) VALUES(?,?,?,?,?,?,?,?)");
  const sinId = db.prepare("INSERT INTO productos(nombre,categoria,precio_cent,descripcion,detalle,specs,emoji) VALUES(?,?,?,?,?,?,?)");
  for (const p of seed.filter(p => p.id > 8)) {
    if (porNombre.get(p.n)) continue;
    const v = [p.n, p.c, Math.round(p.p * 100), p.d, p.l, JSON.stringify(p.s), p.i];
    porId.get(p.id) ? sinId.run(...v) : conId.run(p.id, ...v);
  }
  db.prepare("INSERT INTO ajustes(clave,valor) VALUES('catalogo_v2',?)").run(ahora());
}

db.prepare("DELETE FROM sesiones WHERE expira<?").run(Date.now());

/* Conversión de filas de la base de datos a objetos para la web */
const aProducto = r => ({
  id: r.id, n: r.nombre, c: r.categoria, p: r.precio_cent / 100, d: r.descripcion, l: r.detalle,
  s: JSON.parse(r.specs), i: r.emoji, img: r.img || undefined,
});
const aPedido = r => ({
  id: r.id, nombre: r.nombre, email: r.email, dir: r.direccion, metodo: r.metodo, total: r.total_cent / 100,
  estado: r.estado, fecha: r.creado, lineas: JSON.parse(r.lineas),
});
const aUsuario = r => r && ({
  id: r.id, nombre: r.nombre, apellidos: r.apellidos || "", email: r.email,
  telefono: r.telefono || "", direccion: r.direccion || "", rol: r.rol, creado: r.creado,
});

module.exports = { db, ahora, aProducto, aPedido, aUsuario };
