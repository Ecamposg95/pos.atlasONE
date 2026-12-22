import { rolesConAcceso } from './components/layout/navConfig'
import type { Role } from './types/auth'

/** Las pantallas que existen aquí. El menú y los enlaces solo muestran estas. */
export const RUTAS_CAJA = ['/pos', '/atlas-pos', '/sales', '/cash-history', '/returns', '/configuracion', '/customers'] as const

export const esRutaDeCaja = (url: string) =>
  (RUTAS_CAJA as readonly string[]).includes(url.split(/[?#]/)[0].replace(/(.)\/$/, '$1'))

/** A dónde llega cada rol al entrar; null si no tiene ninguna pantalla de caja.
 *  Clientes no cuenta: depende de un módulo que la tienda puede tener apagado. */
export const inicioDe = (rol: Role): string | null =>
  RUTAS_CAJA.find((url) => url !== '/customers' && rolesConAcceso(url).includes(rol)) ?? null
