"use strict";
/*
 * MilloTec · servidor de la tienda
 * Node.js 22.13+ y SQLite, sin dependencias externas.
 *
 *   src/config.js        ajustes y lectura del .env
 *   src/db.js            base de datos y migraciones
 *   src/auth.js          contraseñas y sesiones
 *   src/rutas/           API (cuenta, productos, pedidos, admin)
 *   src/servicios/       Stripe y correos
 *   src/estaticos.js     archivos de public/
 */
const http = require("node:http"), crypto = require("node:crypto");
const cfg = require("./src/config");
const { asegurarAdmin } = require("./src/auth");
const { api } = require("./src/rutas");
const { estaticos } = require("./src/estaticos");
const { ErrorHttp, enviar } = require("./src/utils");
const pagos = require("./src/servicios/pagos");

asegurarAdmin();

/* Acceso privado opcional: con SITE_PASSWORD en el .env el navegador pide contraseña para entrar */
const CLAVE_SITIO = cfg.SITE_PASSWORD ? crypto.createHash("sha256").update(cfg.SITE_PASSWORD).digest() : null;
function accesoPermitido(req) {
  if (!CLAVE_SITIO) return true;
  const b64 = (req.headers.authorization || "").split(" ")[1] || "";
  const pass = Buffer.from(b64, "base64").toString().split(":").slice(1).join(":");
  return crypto.timingSafeEqual(crypto.createHash("sha256").update(pass).digest(), CLAVE_SITIO);
}

const servidor = http.createServer(async (req, res) => {
  if (!accesoPermitido(req)) {
    res.writeHead(401, { "WWW-Authenticate": 'Basic realm="MilloTec - acceso privado"', "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Acceso privado");
  }
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'");
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname.startsWith("/api/")) await api(req, res, url);
    else if (req.method === "GET" || req.method === "HEAD") estaticos(req, res, url);
    else { res.writeHead(405); res.end(); }
  } catch (e) {
    if (e instanceof ErrorHttp) return enviar(res, e.codigo, { error: e.message, campo: e.campo });
    console.error(e);
    enviar(res, 500, { error: "Error interno del servidor." });
  }
});

servidor.listen(cfg.PORT, () => {
  console.log(`MilloTec funcionando en ${cfg.BASE_URL}` +
    (pagos.activo ? " (pagos reales con Stripe)" : " (pago en modo demostración)") +
    (CLAVE_SITIO ? " · acceso privado activado" : ""));
});
