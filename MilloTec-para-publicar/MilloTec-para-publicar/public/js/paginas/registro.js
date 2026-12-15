import { api } from "../api.js";
import { iniciarPagina, usuarioActual, $ } from "../ui.js";
import { alEnviar, activarOjos, activarRequisitos, activarConfirmacion, destinoTrasEntrar } from "../formularios.js";
import { pintarVentajas, conservarDestino } from "./acceso-comun.js";

iniciarPagina("");
pintarVentajas();
conservarDestino($("#ir-login"));

// Si ya hay sesión, no tiene sentido registrarse otra vez
if (await usuarioActual()) location.replace(destinoTrasEntrar());

const form = $("#form-registro");
activarOjos(form);
activarRequisitos(form.elements.pass, $("#requisitos"));
activarConfirmacion(form.elements.pass, form.elements.repetir);

alEnviar(form, async d => {
  await api("/api/registro", { metodo: "POST", datos: {
    nombre: d.nombre, apellidos: d.apellidos, telefono: d.telefono,
    email: d.email, pass: form.elements.pass.value, acepto: d.acepto,
  } });
  location.href = destinoTrasEntrar("/cuenta.html?nueva=1");
});
