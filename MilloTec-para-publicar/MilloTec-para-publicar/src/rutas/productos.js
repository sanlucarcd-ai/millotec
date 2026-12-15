"use strict";
/* Catálogo: lectura pública y gestión solo para administradores. */
const { db, aProducto } = require("../db");
const cfg = require("../config");
const { ErrorHttp, enviar, leerJson, texto } = require("../utils");
const { soloAdmin } = require("./permisos");

function validar(b) {
  const n = texto(b.n, 120), c = String(b.c || ""), precio = Math.round(+b.p * 100);
  const d = texto(b.d, 200), l = texto(b.l, 2000), img = String(b.img || "");
  if (!n) throw new ErrorHttp(400, "Escribe el nombre del producto.");
  if (!cfg.CATEGORIAS.includes(c)) throw new ErrorHttp(400, "Elige una categoría.");
  if (!(precio >= 0 && precio <= 1e8)) throw new ErrorHttp(400, "El precio no es válido.");
  if (!d || !l) throw new ErrorHttp(400, "Escribe el resumen y la descripción.");
  if (img && (img.length > 1.5e6 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img)))
    throw new ErrorHttp(400, "La imagen no es válida (JPG, PNG o WEBP de menos de 1 MB).");
  const specs = (Array.isArray(b.s) ? b.s : []).map(x => texto(x, 100)).filter(Boolean).slice(0, 12);
  return [n, c, precio, d, l, JSON.stringify(specs), texto(b.i || "📦", 8), img];
}

const buscar = id => db.prepare("SELECT * FROM productos WHERE id=?").get(id);

module.exports = [
  { m: "GET", p: "/api/productos", h: ({ res }) =>
      enviar(res, 200, db.prepare("SELECT * FROM productos ORDER BY id").all().map(aProducto)) },

  { m: "GET", p: /^\/api\/productos\/(\d+)$/, h: ({ res, params }) => {
    const r = buscar(+params[0]);
    if (!r) throw new ErrorHttp(404, "Producto no encontrado.");
    enviar(res, 200, aProducto(r));
  } },

  { m: "POST", p: "/api/productos", h: async ({ req, res, usuario }) => {
    soloAdmin(usuario);
    const v = validar(await leerJson(req));
    const id = Number(db.prepare("INSERT INTO productos(nombre,categoria,precio_cent,descripcion,detalle,specs,emoji,img) VALUES(?,?,?,?,?,?,?,?)").run(...v).lastInsertRowid);
    enviar(res, 201, aProducto(buscar(id)));
  } },

  { m: "PUT", p: /^\/api\/productos\/(\d+)$/, h: async ({ req, res, usuario, params }) => {
    soloAdmin(usuario);
    const id = +params[0];
    if (!buscar(id)) throw new ErrorHttp(404, "Producto no encontrado.");
    db.prepare("UPDATE productos SET nombre=?,categoria=?,precio_cent=?,descripcion=?,detalle=?,specs=?,emoji=?,img=? WHERE id=?")
      .run(...validar(await leerJson(req)), id);
    enviar(res, 200, aProducto(buscar(id)));
  } },

  { m: "DELETE", p: /^\/api\/productos\/(\d+)$/, h: ({ res, usuario, params }) => {
    soloAdmin(usuario);
    if (!db.prepare("DELETE FROM productos WHERE id=?").run(+params[0]).changes) throw new ErrorHttp(404, "Producto no encontrado.");
    enviar(res, 200, { ok: true });
  } },
];
