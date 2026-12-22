# Arquitectura

## Límites

| Pieza | Responsable de |
|---|---|
| **Este repositorio** | Pantallas de caja, atajos, lector, cola de ventas sin red |
| **Core (`atlas-one`)** | Usuarios, permisos, precios, existencias, folios, ventas, cortes y clientes |
| **Agente de impresión** | Impresora y cajón, desde el equipo de la caja |

No hay base de datos ni secretos aquí. El navegador llama al core en el mismo dominio, por `/api` y `/static`, así que tampoco hay un intermediario que pueda fallar al cobrar.

## Rutas y permisos

`src/rutasCaja.ts` es la única lista de pantallas. De ella salen el menú, los enlaces y el inicio de cada rol:

- El inicio es la primera pantalla de la lista que el rol puede abrir.
- Una dirección que no está en la lista regresa al inicio.
- Un rol sin pantallas de caja ve un aviso y puede entrar con otro usuario.

Los permisos por rol están en `src/components/layout/navConfig.ts`. Solo deciden qué se muestra: el core autoriza cada llamada.

Para agregar una pantalla: ruta en `App.tsx`, dirección en `RUTAS_CAJA` y permiso en `navConfig.ts`.

## Sesión

El login es el del core. La sesión se guarda en el navegador por dominio: entrar en `app.` no abre `pos.`. Un 401 regresa al login, salvo en el propio login, donde significa contraseña incorrecta.

## Ventas sin red

1. Cada venta lleva un `client_uuid`; reenviarla no la duplica.
2. Si la red falla al cobrar, la venta se guarda en IndexedDB y se envía al volver la conexión.
3. Una venta rechazada por el core se conserva hasta que alguien la atiende.
4. Sin red solo se acepta efectivo, y el turno no se cierra con ventas pendientes.

El código está en `src/utils/offlineQueue.ts`. Borrar los datos del navegador con ventas pendientes las pierde: hasta enviarse, esa es la única copia.

## Ticket guardado

`src/utils/ticketGuardado.ts` guarda el ticket abierto en el navegador, separado por organización, usuario y sucursal.

- Antes de enviar una venta se guarda también su contenido completo. Si la página se cierra sin conocer el resultado, esa venta pasa a la cola con el mismo `client_uuid` y **no vuelve al carrito**. Así no se cobra dos veces.
- Se reenvía cuando cumple 2 minutos, para no cruzarse con el envío original.
- Solo una pestaña guarda y recupera; usa Web Locks. Sin esa función del navegador, el ticket no se guarda.
- Un ticket caduca a las 12 horas. Un cobro sin confirmar no caduca.
- Un vale aplicado no se recupera: hay que volver a capturarlo.

## Teléfono y tableta

Las reglas están al final de `src/index.css`, en «Caja en teléfono y tableta».

- `useCarritoEnHoja()` decide entre hoja y dos columnas. Un teléfono acostado cuenta como teléfono.
- El buscador, las tarjetas y los renglones se miden contra su columna (`@container`), no contra la pantalla.
- `esTactil()` evita enfocar campos solos: en pantalla táctil eso abre el teclado.
- `LectorCamara.tsx` usa el lector del navegador si existe; si no, descarga ZXing solo en ese momento.
- Las fuentes y los iconos se sirven desde este dominio.

## Servidor

`servidor/index.mjs` lee `dist/` al arrancar y solo entrega esos archivos.

| Petición | Respuesta |
|---|---|
| `/salud` | Estado y commit publicado |
| `/assets/*` | Caché de un año; el nombre cambia con el contenido |
| Archivo inexistente | 404 |
| Cualquier otra ruta | `index.html`, sin caché |

## Relación con `atlas-one`

`src/` partió de `atlas-one/frontend` en el commit `5a07ec99`, solo con los archivos que la caja usa. Son copias: un cambio de caja en `atlas-one` hay que traerlo aquí, y al revés.

Regla de diseño: la caja es fiel a la que ya existe. Botones, nombres, colores y lugares no cambian sin aprobación.
