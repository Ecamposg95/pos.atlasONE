// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest'

const encolar = vi.fn()
vi.mock('../offlineQueue', () => ({ enqueueSale: (...a: unknown[]) => encolar(...a) }))
const linea = { product_id: 'p1', sku: 'A', name: 'Gorra', price: 100, quantity: 2, discount: 0, subtotal: 200 } as any

/** Cada llamada es una página recién abierta: módulos nuevos, mismo equipo. */
const abrir = async (candado = true) => {
  vi.resetModules()
  Object.defineProperty(navigator, 'locks', { configurable: true, value: { request: (_: string, f: () => unknown) => { if (candado) f(); return new Promise(() => {}) } } })
  const t = await import('../ticketGuardado')
  const { usePOSStore } = await import('../../store/posStore')
  return { ...t, store: usePOSStore }
}
beforeEach(() => { localStorage.clear(); encolar.mockReset().mockResolvedValue({}); vi.useRealTimers() })

it('recupera ticket, cliente y descuento', async () => {
  const a = await abrir(); await a.iniciarTicketGuardado(1, 7, 2)
  a.store.getState().addItem(linea); a.store.getState().setCustomer(9, 'Eva'); a.store.getState().setGlobalDiscount(10)
  const b = await abrir()
  expect(await b.iniciarTicketGuardado(1, 7, 2)).toEqual({ tipo: 'ticket' })
  expect(b.store.getState()).toMatchObject({ customerId: 9, customerName: 'Eva', globalDiscount: 10 })
  expect(b.store.getState().total()).toBe(180)
})
it('un cobro interrumpido va a pendientes con el mismo identificador, nunca al carrito', async () => {
  const a = await abrir(); await a.iniciarTicketGuardado(1, 7, 2)
  a.store.getState().addItem(linea); a.marcarCobro({ client_uuid: 'u1' })
  const b = await abrir()
  expect(await b.iniciarTicketGuardado(1, 7, 2)).toMatchObject({ tipo: 'cobro' })
  expect(encolar).toHaveBeenCalledWith({ client_uuid: 'u1' }, expect.any(Number))
  expect(b.store.getState().cart).toHaveLength(0)
  expect(await (await abrir()).iniciarTicketGuardado(1, 7, 2)).toBeNull()
  expect(encolar).toHaveBeenCalledTimes(1)
})
it('si no se puede encolar, sigue guardado y tampoco vuelve al carrito', async () => {
  const a = await abrir(); await a.iniciarTicketGuardado(1, 7, 2)
  a.store.getState().addItem(linea); a.marcarCobro({ client_uuid: 'u1' })
  encolar.mockRejectedValueOnce(new Error('x'))
  const b = await abrir()
  expect(await b.iniciarTicketGuardado(1, 7, 2)).toMatchObject({ tipo: 'cobro-atorado' })
  b.store.getState().addItem(linea)
  expect(await (await abrir()).iniciarTicketGuardado(1, 7, 2)).toMatchObject({ tipo: 'cobro' })
})
it('un rechazo del servidor devuelve el ticket al carrito', async () => {
  const a = await abrir(); await a.iniciarTicketGuardado(1, 7, 2)
  a.store.getState().addItem(linea); a.marcarCobro({ client_uuid: 'u1' }); a.desmarcarCobro()
  expect(await (await abrir()).iniciarTicketGuardado(1, 7, 2)).toEqual({ tipo: 'ticket' })
  expect(encolar).not.toHaveBeenCalled()
})
it('venta terminada no deja nada', async () => {
  const a = await abrir(); await a.iniciarTicketGuardado(1, 7, 2)
  a.store.getState().addItem(linea); a.marcarCobro({}); a.store.getState().clearCart()
  expect(localStorage.length).toBe(0)
})
it('cada cajero ve solo el suyo, aunque entren sin recargar', async () => {
  const a = await abrir(); await a.iniciarTicketGuardado(1, 7, 2); a.store.getState().addItem(linea)
  expect(await a.iniciarTicketGuardado(1, 8, 2)).toBeNull()
  expect(a.store.getState().cart).toHaveLength(0)
  expect(await a.iniciarTicketGuardado(1, 7, 2)).toEqual({ tipo: 'ticket' })
})
it('una segunda pestaña no copia el ticket ni lo pisa', async () => {
  const a = await abrir(); await a.iniciarTicketGuardado(1, 7, 2); a.store.getState().addItem(linea)
  const antes = JSON.stringify({ ...localStorage })
  const b = await abrir(false); void b.iniciarTicketGuardado(1, 7, 2); await Promise.resolve()
  b.store.getState().addItem({ ...linea, product_id: 'p2' })
  expect(b.store.getState().cart).toHaveLength(1)
  expect(JSON.stringify({ ...localStorage })).toBe(antes)
})
it('después de 12 horas se descarta el ticket, pero no un cobro', async () => {
  const a = await abrir(); await a.iniciarTicketGuardado(1, 7, 2); a.store.getState().addItem(linea)
  const viejo = (c?: object) => { const k = localStorage.key(0)!; const g = JSON.parse(localStorage.getItem(k)!); localStorage.setItem(k, JSON.stringify({ ...g, en: 1, cobro: c })) }
  viejo({ payload: { client_uuid: 'u' }, en: 1 })
  expect(await (await abrir()).iniciarTicketGuardado(1, 7, 2)).toMatchObject({ tipo: 'cobro' })
  const c = await abrir(); await c.iniciarTicketGuardado(1, 7, 2); c.store.getState().addItem(linea); viejo()
  expect(await (await abrir()).iniciarTicketGuardado(1, 7, 2)).toBeNull()
})
