"use strict";
/* Utilidades HTTP compartidas por todas las rutas. */

class ErrorHttp extends Error {
  constructor(codigo, mensaje, campo) { super(mensaje); this.codigo = codigo; this.campo = campo; }
}

function enviar(res, codigo, obj) {
  res.writeHead(codigo, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
}

async function leerJson(req) {
  if (!(req.headers["content-type"] || "").includes("application/json")) throw new ErrorHttp(415, "La petición debe ser JSON.");
  let n = 0; const trozos = [];
  for await (const t of req) {
    n += t.length;
    if (n > 2e6) throw new ErrorHttp(413, "Petición demasiado grande.");
    trozos.push(t);
  }
  try { return JSON.parse(Buffer.concat(trozos).toString() || "{}"); }
  catch { throw new ErrorHttp(400, "JSON no válido."); }
}

/* Límite de intentos por IP: máx. 30 peticiones sensibles cada 15 minutos */
const intentos = new Map();
function limitar(req) {
  const ip = req.headers["cf-connecting-ip"] || req.socket.remoteAddress, t = Date.now();
  const lista = (intentos.get(ip) || []).filter(x => t - x < 9e5);
  lista.push(t); intentos.set(ip, lista);
  if (lista.length > 30) throw new ErrorHttp(429, "Demasiados intentos. Espera unos minutos.");
}
setInterval(() => { const t = Date.now(); for (const [ip, l] of intentos) if (!l.some(x => t - x < 9e5)) intentos.delete(ip); }, 6e5).unref();

const escapar = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const texto = (v, max) => String(v ?? "").trim().slice(0, max);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

module.exports = { ErrorHttp, enviar, leerJson, limitar, escapar, texto, EMAIL };
