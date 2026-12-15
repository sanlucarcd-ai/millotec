import { api } from "../api.js";
import { iniciarPagina, usuarioActual, $ } from "../ui.js";
import { alEnviar, activarOjos, destinoTrasEntrar } from "../formularios.js";
import { pintarVentajas, conservarDestino } from "./acceso-comun.js";

iniciarPagina("");
pintarVentajas();
conservarDestino($("#ir-registro"));

if (await usuarioActual()) location.replace(destinoTrasEntrar());

const form = $("#form-login");
activarOjos(form);

alEnviar(form, async d => {
  const { usuario } = await api("/api/login", { metodo: "POST", datos: {
    email: d.email, pass: form.elements.pass.value, recordar: d.recordar,
  } });
  location.href = destinoTrasEntrar(usuario.rol === "admin" ? "/admin.html" : "/cuenta.html");
});
