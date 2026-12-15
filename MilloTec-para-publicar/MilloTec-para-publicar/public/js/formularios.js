/* Ayudas para formularios: errores por campo, botón ocupado, ver contraseña y requisitos. */

export function datosDe(form) {
  const d = {};
  for (const el of form.elements) {
    if (!el.name) continue;
    d[el.name] = el.type === "checkbox" ? el.checked : el.value.trim();
  }
  return d;
}

export function limpiarErrores(form) {
  form.querySelectorAll(".campo[data-error]").forEach(c => c.removeAttribute("data-error"));
  form.querySelectorAll(".campo__error").forEach(e => e.remove());
  form.querySelectorAll("[aria-invalid]").forEach(e => e.removeAttribute("aria-invalid"));
  const a = form.querySelector(".aviso"); if (a) a.hidden = true;
}

export function errorEnCampo(form, nombre, texto) {
  const el = form.elements[nombre];
  const campo = el && el.closest(".campo, .casilla");
  if (!campo) return false;
  campo.setAttribute("data-error", "");
  el.setAttribute("aria-invalid", "true");
  const p = document.createElement("p");
  p.className = "campo__error"; p.id = `error-${nombre}`; p.textContent = texto;
  if (campo.classList.contains("casilla")) campo.after(p); else campo.append(p);
  el.setAttribute("aria-describedby", [el.getAttribute("aria-describedby"), p.id].filter(Boolean).join(" "));
  return true;
}

export function avisoGeneral(form, texto, tipo = "error") {
  let a = form.querySelector(".aviso");
  if (!a) { a = document.createElement("div"); a.setAttribute("role", "alert"); form.prepend(a); }
  a.className = `aviso aviso--${tipo}`; a.textContent = texto; a.hidden = false;
}

/* Envía un formulario: valida en el navegador, desactiva el botón y muestra los errores del servidor */
export function alEnviar(form, accion) {
  form.addEventListener("submit", async e => {
    e.preventDefault();
    limpiarErrores(form);
    const boton = form.querySelector('[type="submit"]');
    // Validación del navegador: marca todos los campos vacíos o con formato incorrecto
    let primero = null;
    for (const el of form.elements) {
      if (el.willValidate && !el.checkValidity()) {
        errorEnCampo(form, el.name, mensajeValidacion(el));
        primero ??= el;
      }
    }
    if (primero) { primero.focus(); return; }
    boton.disabled = true; boton.setAttribute("aria-busy", "true");
    try { await accion(datosDe(form)); }
    catch (err) {
      if (!(err.campo && errorEnCampo(form, err.campo, err.message))) avisoGeneral(form, err.message);
      const el = err.campo && form.elements[err.campo]; if (el) el.focus();
    } finally { boton.disabled = false; boton.removeAttribute("aria-busy"); }
  });
}

function mensajeValidacion(el) {
  const v = el.validity;
  if (v.valueMissing) return el.type === "checkbox" ? "Marca esta casilla para continuar." : "Rellena este campo.";
  if (v.typeMismatch && el.type === "email") return "Escribe un correo válido, por ejemplo nombre@correo.com.";
  if (v.tooShort) return `Escribe al menos ${el.minLength} caracteres.`;
  if (v.patternMismatch) return el.dataset.patron || "El formato no es correcto.";
  if (v.customError) return el.validationMessage;
  return "Revisa este campo.";
}

/* Botones "Mostrar" en los campos de contraseña */
export function activarOjos(raiz = document) {
  raiz.querySelectorAll(".con-ojo").forEach(c => {
    const input = c.querySelector("input"), b = c.querySelector(".ojo");
    b.addEventListener("click", () => {
      const ver = input.type === "password";
      input.type = ver ? "text" : "password";
      b.textContent = ver ? "Ocultar" : "Mostrar";
      b.setAttribute("aria-pressed", ver);
    });
  });
}

/* Marca en vivo los requisitos de la contraseña (8 caracteres, letras y números) */
export function activarRequisitos(input, lista) {
  const reglas = {
    largo: v => v.length >= 8,
    letra: v => /[A-Za-zÀ-ÿ]/.test(v),
    numero: v => /\d/.test(v),
  };
  const revisar = () => {
    let todo = true;
    for (const li of lista.querySelectorAll("[data-regla]")) {
      const ok = reglas[li.dataset.regla](input.value);
      li.toggleAttribute("data-ok", ok); todo &&= ok;
    }
    input.setCustomValidity(todo || !input.value ? "" : "La contraseña aún no cumple los requisitos.");
  };
  input.addEventListener("input", revisar);
  revisar();
}

/* Confirmar contraseña: ambos campos deben coincidir */
export function activarConfirmacion(pass, repetir) {
  const revisar = () => repetir.setCustomValidity(repetir.value && repetir.value !== pass.value ? "Las contraseñas no coinciden." : "");
  pass.addEventListener("input", revisar); repetir.addEventListener("input", revisar);
}

/* Lleva a la dirección indicada en ?volver= (solo rutas de esta web) */
export function destinoTrasEntrar(porDefecto = "/cuenta.html") {
  const v = new URLSearchParams(location.search).get("volver") || "";
  return v.startsWith("/") && !v.startsWith("//") ? v : porDefecto;
}
