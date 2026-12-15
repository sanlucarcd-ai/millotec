# MilloTec · tienda con servidor y base de datos

Servidor Node.js + base de datos SQLite, sin dependencias externas (no hay que hacer `npm install`).

## Arrancar
1. Instala **Node.js 22.13 o superior** desde nodejs.org.
2. Copia `.env.example` como `.env` y rellena lo que necesites.
3. En la terminal de VS Code (carpeta del proyecto): `npm start` (o `node server.js`).
4. Abre http://localhost:3000. El panel de administración está en `/admin.html`.

### Hacer administrador a una cuenta
```
node scripts/crear-admin.js tu-correo@gmail.com TuContraseñaNueva1
```
Si la cuenta ya existe, la convierte en administrador y le pone esa contraseña. Si no existe, la crea.

## Estructura
```
server.js                 arranque del servidor
src/
  config.js               ajustes y lectura del .env
  db.js                   base de datos, tablas y migraciones
  auth.js                 contraseñas cifradas y sesiones
  utils.js                utilidades HTTP (errores, JSON, límite de intentos)
  estaticos.js            sirve la carpeta public/
  rutas/
    index.js              enrutador: junta todas las rutas
    cuenta.js             registro, login, logout, mis datos, contraseña
    productos.js          catálogo (ver y gestionar)
    pedidos.js            crear pedidos, listarlos, verificar el pago
    admin.js              contacto, mensajes y clientes
    permisos.js           comprobación de administrador
  servicios/
    pagos.js              Stripe
    correo.js             correos con Resend
scripts/crear-admin.js    crear o recuperar un administrador
seed.json                 productos de ejemplo (solo la primera vez)
public/
  index.html              inicio
  tienda.html             catálogo con filtros, búsqueda y orden
  producto.html           ficha de producto
  carrito.html            carrito → envío y pago → confirmación
  registro.html           crear cuenta
  login.html              iniciar sesión
  cuenta.html             mis datos, contraseña y mis pedidos
  contacto.html           formulario de contacto
  admin.html              panel: resumen, productos, pedidos, clientes, mensajes
  404.html                página no encontrada
  css/base.css            colores, tipografía, reglas generales
  css/componentes.css     cabecera, pie, botones, formularios, tarjetas
  css/paginas.css         estilos propios de cada página
  js/api.js               llamadas al servidor
  js/carrito.js           carrito guardado en el navegador
  js/ui.js                cabecera, pie, usuario y piezas comunes
  js/formularios.js       validación y errores de formularios
  js/paginas/*.js         un archivo por página
```

## API
| Método | Ruta | Para qué |
|---|---|---|
| POST | /api/registro | Crear cuenta (nombre, apellidos, teléfono, email, pass, acepto) |
| POST | /api/login | Iniciar sesión (email, pass, recordar) |
| POST | /api/logout | Cerrar sesión |
| GET | /api/yo | Usuario con sesión iniciada |
| PUT | /api/cuenta | Cambiar datos personales y dirección |
| PUT | /api/cuenta/pass | Cambiar contraseña |
| GET | /api/productos · /api/productos/:id | Catálogo |
| POST/PUT/DELETE | /api/productos | Gestionar productos (admin) |
| POST | /api/pedidos | Crear pedido |
| GET | /api/pedidos | Mis pedidos (o todos, si eres admin) |
| GET | /api/usuarios · /api/mensajes | Clientes y mensajes (admin) |

## Pagos reales y correos (opcional)
- **Stripe**: pon tu clave `sk_test_...` en `STRIPE_SECRET_KEY`. El cliente paga en la página segura de Stripe. Prueba con la tarjeta 4242 4242 4242 4242. Para cobrar de verdad, usa la clave `sk_live_...`.
- **Correos**: pon `RESEND_API_KEY` y `EMAIL_FROM` (con un dominio verificado en resend.com).
- Sin estas claves, el pago es una simulación y los correos solo se anotan en la terminal.

## Publicarla en internet
Sube la carpeta a un servicio que ejecute Node.js (Railway, Render, Fly.io o un VPS). Pon `BASE_URL=https://tudominio.com` y las variables del `.env` en el panel del servicio. Usa un disco persistente para `tienda.db` y haz copias de seguridad de ese archivo. **No subas el `.env` a GitHub** (ya está en `.gitignore`).

## Seguridad incluida
Contraseñas cifradas (scrypt) con mínimo 8 caracteres, letras y números; sesiones con cookie HttpOnly; al cambiar la contraseña se cierran las demás sesiones; precios calculados siempre en el servidor; consultas SQL parametrizadas; límite de intentos; panel solo para administradores; cabeceras de seguridad.

## Antes de vender de verdad
Añade aviso legal, política de privacidad y condiciones de venta; con Stripe en producción cobra IVA según tu régimen. Verificar correos de usuarios y recuperar contraseña por correo no están incluidos.
