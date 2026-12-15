/* Llamadas a la API del servidor. Lanza un Error con .campo si el servidor señala un campo concreto. */
export async function api(ruta, { metodo = "GET", datos } = {}) {
  let res;
  try {
    res = await fetch(ruta, {
      method: metodo,
      credentials: "same-origin",
      headers: datos ? { "Content-Type": "application/json" } : {},
      body: datos ? JSON.stringify(datos) : undefined,
    });
  } catch {
    throw new Error("No hay conexión con el servidor. Comprueba tu conexión y vuelve a intentarlo.");
  }
  const cuerpo = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(cuerpo.error || "Algo ha fallado. Vuelve a intentarlo.");
    e.campo = cuerpo.campo; e.codigo = res.status;
    throw e;
  }
  return cuerpo;
}
