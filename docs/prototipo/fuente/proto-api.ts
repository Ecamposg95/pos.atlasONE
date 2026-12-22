// API simulada del prototipo. Todos los datos son ficticios.
import client from './api/client'
import { AxiosError } from 'axios'
export const red = { on: true, subs: new Set<() => void>() }
export const ponRed = (v: boolean) => { red.on = v; red.subs.forEach(f => f()); window.dispatchEvent(new Event(v ? 'online' : 'offline')) }
const A: [string, string, number, number, number, number, string[], boolean?][] = [
  ['Playera básica algodón', 'PLA-001', 149, 129, 119, 86, ['CH', 'M', 'G', 'XG']], ['Playera polo', 'PLA-014', 249, 219, 199, 41, ['CH', 'M', 'G']],
  ['Mezclilla recta', 'PAN-003', 449, 399, 369, 28, ['28', '30', '32', '34'], true], ['Gorra lisa', 'GOR-001', 119, 99, 89, 64, []],
  ['Calceta deportiva', 'CAL-002', 49, 39, 34, 140, []], ['Pants deportivo', 'PAN-010', 329, 289, 265, 37, ['M', 'G', 'XG']],
  ['Bolsa de mano', 'BOL-004', 389, 339, 315, 12, [], true], ['Tenis urbano', 'TEN-021', 699, 629, 589, 17, ['24', '25', '26', '27'], true],
  ['Gorra malla', 'GOR-007', 139, 119, 109, 22, []], ['Mochila escolar', 'BOL-011', 499, 449, 415, 15, []],
  ['Tines 3 pares', 'CAL-009', 89, 75, 67, 75, []], ['Playera manga larga', 'PLA-020', 199, 179, 165, 33, ['M', 'G']],
]
const now = () => new Date().toISOString()
export const productos: any[] = A.map(([name, sku, p, may, caja, stock, tallas, iva], i) => {
  const prices = [{ id: `p${i}m`, price_name: 'Mayoreo', min_quantity: 6, unit_price: may, linked_package_id: null }, { id: `p${i}c`, price_name: 'Caja', min_quantity: 12, unit_price: caja, linked_package_id: `k${i}` }]
  const packaging_units = [{ id: `k${i}`, name: 'Caja', barcode: '1750100' + (100 + i), units_per_package: 12, package_price: caja * 12 }]
  const vs = tallas.length ? tallas : ['']
  const variants = vs.map((t, j) => ({ id: `v${i}-${j}`, product_id: `p${i}`, sku: t ? `${sku}-${t}` : sku, variant_name: t || 'Estándar', size: t || null, color: null, barcode: '75010' + (1000 + i * 10 + j), price: p, cost: 0, stock_total: Math.floor(stock / vs.length), is_active: true, prices, packaging_units }))
  return { id: `p${i}`, sku, name, sale_name: name, description: null, brand_id: null, brand_name: null, department: null, department_name: null, unit: 'pza', cost: 0, price: p, stock, stock_total: stock, image_url: null, is_active: true, has_iva: !!iva, uses_inventory: true, prices, packaging_units, variants, matched_variant_id: variants[0].id, stock_levels: [], branch_statuses: [] }
})
let session: any = { id: 1, branch_id: 2, branch_name: 'Tienda de ejemplo', user_id: 7, user_name: 'Ana', opening_balance: 500, closing_balance: null, status: 'OPEN', opened_at: now(), closed_at: null }
let parked: any[] = [], ventas: any[] = [], folio = 60128, efectivo = 1286
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export function buscar(q: string, sort?: string) {
  const t = norm(q.trim())
  const exact = productos.find(p => p.packaging_units[0].barcode === t || p.variants.some((v: any) => v.barcode === t || norm(v.sku) === t))
  if (t && exact) { const v = exact.variants.find((v: any) => v.barcode === t || norm(v.sku) === t); return [{ ...exact, matched_variant_id: (v ?? exact.variants[0]).id }] }
  const r = productos.filter(p => t.split(/\s+/).every(w => norm(p.name + ' ' + p.sku).includes(w))).map(p => p.variants.length > 1 ? { ...p, matched_variant_id: null } : p)
  if (sort === 'name_asc') r.sort((a, b) => a.name.localeCompare(b.name)); if (sort === 'price_asc') r.sort((a, b) => a.price - b.price); if (sort === 'price_desc') r.sort((a, b) => b.price - a.price)
  return r
}
export const pedidas = new Set<string>()
function rutas(m: string, u: string, c: any): any {
  const b = typeof c.data === 'string' ? JSON.parse(c.data || '{}') : c.data ?? {}
  if (u.includes('/users/me/context')) return { enabled_modules: ['pos', 'crm', 'inventory', 'products', 'cash', 'quotes'], preset: null, capacidades: ['pos', 'crm'], perfil_ui: 'completo', conteo_ciego: true, plan: null }
  if (u.includes('/products/pos/search')) return buscar(String(c.params?.q ?? c.params?.query ?? c.params?.search ?? ''), c.params?.order_by)
  if (/\/products\/p\d+$/.test(u)) return productos.find(p => u.endsWith('/' + p.id))
  if (u.includes('/cash/status')) return session
  if (u.includes('/cash/open')) return session = { ...session, id: session?.id + 1 || 2, status: 'OPEN', opening_balance: b.opening_balance ?? 0 }
  if (u.includes('/cash/close')) { const n = Number(b.closing_balance ?? b.amount ?? 0); const s = { ...session, status: 'CLOSED', closing_balance: n, difference: n - 500 - efectivo }; session = null; return s }
  if (/\/cash\/(in|out)flow/.test(u)) { efectivo += (u.includes('inflow') ? 1 : -1) * Number(b.amount); return { ok: true } }
  if (u.includes('/sales/parked')) {
    const id = u.split('/parked/')[1]?.split('/')[0]
    if (m === 'post' && !id) { const t = { id: 'e' + Date.now(), branch_id: 2, user_id: 7, user_name: 'Ana', created_by_name: 'Ana', customer_id: b.customer_id ?? null, status: 'ACTIVE', created_at: now(), expires_at: now(), cart_json: b.cart_json ?? b, note: null, total: (b.cart_json?.items ?? []).reduce((a: number, i: any) => a + i.subtotal, 0), items_count: b.cart_json?.items?.length }; parked = [t, ...parked]; return t }
    if (m === 'delete') { parked = parked.filter(p => p.id !== id); return { ok: true } }
    return id ? parked.find(p => p.id === id) : parked
  }
  if (u.includes('/sales/my-last')) return ventas[0] ?? null
  if (/\/sales\/?$/.test(u) && m === 'post') {
    const total = b.items.reduce((a: number, i: any) => a + Number(i.price ?? i.unit_price) * i.quantity * (1 - (i.discount ?? i.discount_pct ?? 0) / 100), 0)
    const paid = b.payments.reduce((a: number, p: any) => a + p.amount, 0), change = Math.max(0, Math.round((paid - total) * 100) / 100)
    const cash = b.payments.filter((p: any) => p.method === 'CASH').reduce((a: number, p: any) => a + p.amount, 0); efectivo += Math.max(0, cash - (cash ? change : 0))
    const f = 'A-' + folio++; ventas = [{ id: f, folio: f, series: 'A', total, total_amount: total, created_at: now(), items: [], payments: b.payments }, ...ventas]
    return { status: 'ok', sale_id: f, folio: f, total, paid, change, credit_debt: 0, card_surcharge_amount: 0 }
  }
  if (u.includes('/customers')) return [['Lucía Ramos', 0], ['Taller Ortega', 1250], ['Marco Díaz', 0]].map(([n, s]: any, i) => ({ id: i + 1, name: n, phone: '555000000' + i, email: null, current_balance: s, credit_limit: 5000, is_active: true }))
  if (/\/branches\/2/.test(u)) return { id: 2, name: 'Tienda de ejemplo', open_drawer_on_print: true }
  if (u.includes('/branches')) return [{ id: 2, name: 'Tienda de ejemplo', branch_type: 'STORE', is_headquarters: false }]
  if (u.includes('exchange-rate') || u.includes('surcharge')) return { rate: null, pct: 0, card_surcharge_pct: 0 }
  pedidas.add(m + ' ' + u); return []
}
client.defaults.adapter = async (c: any) => {
  await new Promise(r => setTimeout(r, red.on ? 60 : 10))
  const u = c.url!, m = c.method!.toLowerCase()
  if (!red.on && !(u.includes('/products/pos/search') || u.includes('/sales/parked') || u.includes('/cash/status') || u.includes('context'))) throw new AxiosError('Network Error', 'ERR_NETWORK', c)
  return { data: structuredClone(rutas(m, u, c)), status: 200, statusText: 'OK', headers: {}, config: c }
}
const L = (k: string, v: any) => { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)) } catch {} }
L('atlas_token', 'demo'); L('atlas_org_id', '1'); L('atlas_org', { id: 1, name: 'Tienda de ejemplo', industry_type: null, hq_branch_id: 1 })
L('atlas_user', { id: 7, username: 'ana', full_name: 'Ana (ejemplo)', email: null, role: 'CAJERO', platform_role: 'NONE', branch_id: 2, organization_id: 1, is_active: true }); L('atlas_branch', { id: 2, name: 'Tienda de ejemplo', branch_type: 'STORE', is_headquarters: false })
