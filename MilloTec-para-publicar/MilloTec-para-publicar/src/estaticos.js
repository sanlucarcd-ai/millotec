"use strict";
/* Sirve los archivos de la carpeta public/ (HTML, CSS, JS, imágenes). */
const fs = require("node:fs"), path = require("node:path");
const { PUBLICO } = require("./config");

const TIPOS = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2",
};

function servir(res, archivo, codigo, cabeza) {
  fs.readFile(archivo, (e, datos) => {
    if (e) {
      if (codigo === 404) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("No encontrado"); }
      return servir(res, path.join(PUBLICO, "404.html"), 404, cabeza);
    }
    res.writeHead(codigo, { "Content-Type": TIPOS[path.extname(archivo)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(cabeza ? undefined : datos);
  });
}

function estaticos(req, res, url) {
  let ruta;
  try { ruta = decodeURIComponent(url.pathname); } catch { res.writeHead(400); return res.end(); }
  let f = path.normalize(path.join(PUBLICO, ruta));
  if (f !== PUBLICO && !f.startsWith(PUBLICO + path.sep)) { res.writeHead(403); return res.end("Prohibido"); }
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); } catch {}
  servir(res, f, 200, req.method === "HEAD");
}

module.exports = { estaticos };
