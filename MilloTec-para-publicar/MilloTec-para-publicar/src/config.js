"use strict";
/* Configuración: lee el archivo .env (si existe) y expone los ajustes de la tienda. */
const fs = require("node:fs"), path = require("node:path");

const RAIZ = path.join(__dirname, "..");

try {
  for (const linea of fs.readFileSync(path.join(RAIZ, ".env"), "utf8").split(/\r?\n/)) {
    const m = linea.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch { /* sin .env: se usan los valores por defecto */ }

const E = process.env;
const PORT = +E.PORT || 3000;

module.exports = {
  RAIZ,
  PUBLICO: path.join(RAIZ, "public"),
  PORT,
  BASE_URL: E.BASE_URL || E.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`,
  DB_FILE: path.resolve(RAIZ, E.DB_FILE || "tienda.db"),
  ADMIN_EMAIL: (E.ADMIN_EMAIL || "admin@millotec.local").toLowerCase(),
  ADMIN_PASSWORD: E.ADMIN_PASSWORD || "",
  STRIPE_KEY: E.STRIPE_SECRET_KEY || "",
  RESEND_KEY: E.RESEND_API_KEY || "",
  EMAIL_FROM: E.EMAIL_FROM || "",
  SITE_PASSWORD: E.SITE_PASSWORD || "",
  CATEGORIAS: ["movil", "portatil", "tablet", "audio", "reloj", "gaming", "tv", "foto", "hogar", "accesorios"],
  ENVIO_GRATIS_DESDE: 5000, // céntimos
  COSTE_ENVIO: 495,         // céntimos
};
