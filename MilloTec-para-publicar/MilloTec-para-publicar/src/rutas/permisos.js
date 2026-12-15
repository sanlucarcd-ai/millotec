"use strict";
const { ErrorHttp } = require("../utils");

function soloAdmin(usuario) {
  if (!usuario) throw new ErrorHttp(401, "Inicia sesión para continuar.");
  if (usuario.rol !== "admin") throw new ErrorHttp(403, "Solo para administradores.");
}

module.exports = { soloAdmin };
