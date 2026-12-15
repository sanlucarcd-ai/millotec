"use strict";
/* Enrutador de la API: junta las rutas de cada módulo y elige la que coincide. */
const { ErrorHttp } = require("../utils");
const { usuarioDe } = require("../auth");

const rutas = [
  ...require("./cuenta"),
  ...require("./productos"),
  ...require("./pedidos"),
  ...require("./admin"),
];

async function api(req, res, url) {
  for (const r of rutas) {
    if (r.m !== req.method) continue;
    let params = [];
    if (typeof r.p === "string") { if (r.p !== url.pathname) continue; }
    else { const m = r.p.exec(url.pathname); if (!m) continue; params = m.slice(1); }
    return r.h({ req, res, url, params, usuario: usuarioDe(req) });
  }
  throw new ErrorHttp(404, "Ruta no encontrada.");
}

module.exports = { api };
