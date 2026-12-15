import { api } from "../api.js";
import { iniciarPagina, usuarioActual, $ } from "../ui.js";
import { alEnviar, avisoGeneral } from "../formularios.js";

iniciarPagina("contacto");
const form = $("#form-contacto");

const u = await usuarioActual();
if (u) { form.elements.nombre.value = `${u.nombre} ${u.apellidos}`.trim(); form.elements.email.value = u.email; }

alEnviar(form, async d => {
  await api("/api/contacto", { metodo: "POST", datos: d });
  form.elements.texto.value = "";
  avisoGeneral(form, "Mensaje enviado. Te responderemos al correo que has indicado.", "ok");
});
