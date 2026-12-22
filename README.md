# Atlas ONE · Punto de venta

La caja de [Atlas ONE](https://atlasone.com.mx) como aplicación propia: solo lo que se usa en el mostrador, con las mismas pantallas que las cajeras ya conocen.

**Producción:** [pos.atlasone.com.mx](https://pos.atlasone.com.mx)

![Pantalla de cobro](docs/img/cobrar.png)

<table><tr>
<td width="25%"><img src="docs/img/telefono.png" alt="Cobrar en teléfono"></td>
<td><img src="docs/img/tableta.png" alt="Cobrar en tableta"></td>
</tr></table>

<sub>Datos ficticios.</sub>

## Qué hace

| Pantalla | Para qué |
|---|---|
| **Cobrar** | Buscar o escanear, armar el ticket y cobrar en efectivo, tarjeta, transferencia o mixto |
| **Mi día** | Resumen del turno y avisos |
| **Ventas** | Historial, reimpresión y detalle |
| **Corte de caja** | Entradas, salidas y cierre con conteo ciego |
| **Devoluciones** | Devolver por ticket, en efectivo o vale |
| **Clientes** | Datos, saldo y abonos, si la tienda tiene el módulo |
| **Configuración** | Impresora del equipo; el administrador ve también los ajustes de la tienda |

Cada persona entra con su usuario de Atlas ONE y ve lo que su rol permite. Cualquier otra dirección regresa a su pantalla de inicio.

### Atajos

| Tecla | Acción |
|---|---|
| `F2` | Buscar producto |
| `F4` | Elegir cliente |
| `F8` | Pausar el ticket |
| `F9` | Cobrar en efectivo; `Enter` con el importe vacío cobra exacto |

Escanear el código de una pieza agrega una pieza; el de una caja agrega la caja completa. El lector nunca confirma un cobro.

### Teléfono y tableta

- **Teléfono:** productos en lista y el ticket como hoja. Acostado, el ticket y el cobro van lado a lado.
- **Tableta:** productos y ticket en dos columnas; acostada, el menú empieza en iconos.
- **Cámara:** el botón junto al buscador lee códigos de barras y QR, uno tras otro.
- **Teclado:** solo aparece cuando tocas un campo. Un lector Bluetooth funciona sin tocar nada.
- **Ticket guardado:** si el equipo cierra la página, el ticket abierto se recupera al volver, hasta 12 horas después.
- **Instalable:** Chrome en Android, Safari en iPhone y iPad, Chrome o Edge en computadora. Los pasos están en la [guía de caja](docs/GUIA-DE-CAJA.md#instalarla-como-aplicación).

## Cómo está construida

```mermaid
flowchart LR
  N[Navegador de la caja] -->|pantallas| P[pos-atlasone<br/>Node, sin base ni secretos]
  N -->|/api y /static| C[Core de Atlas ONE<br/>FastAPI y Postgres]
  N -->|impresión local| I[Agente de impresión]
```

Caddy recibe todo en un solo dominio y lo reparte. Este repositorio entrega pantallas; precios, existencias, folios y dinero son del core.

**Stack:** React 18, TypeScript, Vite, Tailwind, Zustand y Vitest. El servidor de producción es un archivo de Node sin dependencias.

## Desarrollo

Requiere Node 24 y un core de Atlas ONE accesible.

```bash
npm ci
CORE_URL=http://localhost:8000 npm run dev   # http://localhost:5178
```

> **No apuntes `CORE_URL` a producción:** lo que cobres será una venta real.

| Comando | Qué hace |
|---|---|
| `npm run build` | Revisa tipos y compila en `dist/` |
| `NODE_OPTIONS=--no-experimental-webstorage npm test` | Corre las pruebas |
| `deploy/desplegar.sh` | Publica el commit actual |

La opción de `NODE_OPTIONS` evita que el `localStorage` de Node tape el de las pruebas.

## Estructura

```
src/
  App.tsx          rutas de la caja
  rutasCaja.ts     qué pantallas existen y dónde inicia cada rol
  pages/           pantallas
  components/      piezas de venta, turno y menú
  store/           sesión, carrito y módulos
  utils/           cola sin red, dinero, impresión
servidor/          servidor de archivos y /salud
deploy/            Docker Compose y despliegue
docs/              documentación
```

## Límites conocidos

- **Sin internet:** se puede terminar en efectivo una venta con los productos ya en pantalla; se envía sola al volver la red. Buscar en el catálogo o recargar la página requiere conexión.
- **Impresora:** se elige en cada equipo y no se hereda de `app.atlasone.com.mx`.
- **Pendiente de validar en tienda:** impresora, cajón y lector físicos, y la cámara en iPhone, iPad y Android reales.

## Documentación

- [Arquitectura](docs/ARQUITECTURA.md): límites, sesión, ventas sin red y relación con `atlas-one`.
- [Operación](docs/OPERACION.md): publicar, verificar, volver atrás y resolver fallas.
- [Guía de caja](docs/GUIA-DE-CAJA.md): para quien cobra.
- [Prototipo](docs/prototipo/index.html): descárgalo y ábrelo en el navegador; usa datos ficticios.

Desarrollado por [Atlas Tech](https://atlastech.mx).
