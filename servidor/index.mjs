// Entrega las pantallas ya compiladas y /salud. Sin base, sin secretos y sin
// dependencias: /api y /static los manda Caddy directo al core.
import { createServer } from 'node:http'
import { readdirSync, readFileSync } from 'node:fs'
import { extname, join, relative, sep } from 'node:path'

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
}

export function crearServidor(dir, version = 'desconocida') {
  // Los archivos se leen al arrancar: una URL solo puede pedir uno de esta lista.
  const archivos = new Map(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => {
        const ruta = join(f.parentPath, f.name)
        return ['/' + relative(dir, ruta).split(sep).join('/'), { cuerpo: readFileSync(ruta), tipo: TIPOS[extname(f.name)] ?? 'application/octet-stream' }]
      }),
  )
  const inicio = archivos.get('/index.html')
  if (!inicio) throw new Error(`Falta index.html en ${dir}`)

  return createServer((req, res) => {
    const responder = (estado, tipo, cuerpo, cache = 'no-cache') => {
      res.writeHead(estado, { 'Content-Type': tipo, 'Content-Length': Buffer.byteLength(cuerpo), 'Cache-Control': cache })
      res.end(req.method === 'HEAD' ? undefined : cuerpo)
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return responder(405, 'text/plain', 'Método no permitido')
    const ruta = req.url.split('?')[0]
    if (ruta === '/salud') return responder(200, TIPOS['.json'], JSON.stringify({ ok: true, version }), 'no-store')
    const archivo = archivos.get(ruta)
    if (archivo) {
      return responder(200, archivo.tipo, archivo.cuerpo, ruta.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache')
    }
    // Un archivo que ya no existe es 404; así la app detecta que hay versión nueva.
    if (/^\/(assets|api|static)\//.test(ruta) || extname(ruta)) return responder(404, 'text/plain', 'No encontrado')
    return responder(200, inicio.tipo, inicio.cuerpo)
  })
}

if (process.argv[1] === import.meta.filename) {
  const puerto = Number(process.env.PORT ?? 8789)
  const servidor = crearServidor(process.env.POS_DIR ?? 'dist', process.env.POS_VERSION)
  servidor.listen(puerto, () => console.log(`Caja en :${puerto}`))
  process.on('SIGTERM', () => servidor.close(() => process.exit(0)))
}
