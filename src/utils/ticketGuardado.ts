import { usePOSStore } from '../store/posStore'
import { enqueueSale } from './offlineQueue'

/**
 * El ticket abierto sobrevive a que el teléfono cierre la página.
 *
 * Cobro interrumpido: antes de enviar una venta se guarda su payload completo.
 * Si la página muere sin saber el resultado, el ticket NO vuelve al carrito (se
 * cobraría dos veces): pasa a la cola de pendientes con el MISMO `client_uuid`,
 * y el core devuelve la venta original si ya había entrado.
 *
 * Una sola pestaña guarda y recupera (Web Locks): si no, abrir otra copiaría
 * un ticket que sigue vivo. El navegador suelta el candado al morir la página.
 */
const PREFIJO = 'pos.ticket.'
/** Más viejo que un turno: precios y existencias ya no son de fiar. */
export const VIGENCIA_MS = 12 * 60 * 60 * 1000

const CAMPOS = ['cart', 'customerId', 'customerName', 'requiresInvoice', 'globalDiscount', 'tip', 'currentParkedId'] as const
type Ticket = Pick<ReturnType<typeof usePOSStore.getState>, (typeof CAMPOS)[number]>
interface Guardado { v: 1; en: number; ticket: Ticket; cobro?: { payload: unknown; en: number } }

export type Recuperado = { tipo: 'ticket' } | { tipo: 'cobro'; payload: unknown } | { tipo: 'cobro-atorado'; payload: unknown }

let dueno: string | null = null
let activo = false
let cobro: Guardado['cobro']
let candado: Promise<boolean> | null = null
let ultimaPeticion = 0

const leer = (clave: string): Guardado | null => {
  try {
    const g = JSON.parse(localStorage.getItem(clave) ?? 'null') as Guardado | null
    return g?.v === 1 && Array.isArray(g.ticket?.cart) ? g : null
  } catch { return null }
}

const guardar = () => {
  if (!activo || !dueno) return
  const s = usePOSStore.getState()
  try {
    if (s.cart.length === 0) { cobro = undefined; localStorage.removeItem(dueno); return }
    const ticket = Object.fromEntries(CAMPOS.map((c) => [c, s[c]])) as unknown as Ticket
    localStorage.setItem(dueno, JSON.stringify({ v: 1, en: Date.now(), ticket, cobro } satisfies Guardado))
  } catch { /* sin espacio o bloqueado: se vende igual, como antes */ }
}

usePOSStore.subscribe((s, antes) => { if (CAMPOS.some((c) => s[c] !== antes[c])) guardar() })

const pedirCandado = () => candado ??= new Promise<boolean>((listo) => {
  if (!navigator.locks) { listo(false); return }
  // La promesa interna nunca termina: el candado dura lo que dure la página.
  navigator.locks.request('pos-ticket', () => { listo(true); return new Promise(() => {}) }).catch(() => listo(false))
})

/** Empieza a guardar para esta persona y recupera lo que haya dejado. */
export async function iniciarTicketGuardado(org: number | undefined, usuario: number, sucursal: number | null | undefined): Promise<Recuperado | null> {
  const clave = `${PREFIJO}${org ?? 0}.${usuario}.${sucursal ?? 0}`
  if (dueno === clave) return null
  // Entró otra persona sin recargar: lo que estaba en pantalla no es suyo.
  const cambio = dueno !== null
  activo = false
  cobro = undefined
  dueno = clave
  if (cambio) usePOSStore.getState().clearCart()
  const peticion = ++ultimaPeticion

  if (!(await pedirCandado()) || peticion !== ultimaPeticion) return null
  const g = leer(clave)

  if (g?.cobro) {
    const { payload, en } = g.cobro
    try {
      await enqueueSale(payload, en)
    } catch {
      // Sin dónde encolarla: se queda guardada tal cual. Nunca vuelve al carrito.
      return { tipo: 'cobro-atorado', payload }
    }
    localStorage.removeItem(clave)
    if (peticion === ultimaPeticion) { activo = true; guardar() }
    return { tipo: 'cobro', payload }
  }

  const vigente = !!g && g.ticket.cart.length > 0 && Date.now() - g.en < VIGENCIA_MS
  // Ya empezó otra venta mientras se esperaba el candado: no se pisa ninguna.
  if (vigente && usePOSStore.getState().cart.length > 0) return null
  activo = true
  if (!vigente) { guardar(); return null }
  usePOSStore.setState(Object.fromEntries(CAMPOS.map((c) => [c, g.ticket[c]])) as unknown as Ticket)
  return { tipo: 'ticket' }
}

/** Justo antes de enviar la venta: desde aquí su resultado puede perderse. */
export function marcarCobro(payload: unknown) { cobro = { payload, en: Date.now() }; guardar() }
/** El servidor contestó que no: la venta no existe y el ticket sigue abierto. */
export function desmarcarCobro() { cobro = undefined; guardar() }
