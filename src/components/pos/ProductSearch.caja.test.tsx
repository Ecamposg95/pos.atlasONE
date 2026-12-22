// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { productsApi } from '../../api/products'
import { buildSaleItems } from '../../pages/pos/saleItems'
import { usePOSStore } from '../../store/posStore'
import { ProductSearch } from './ProductSearch'

const producto = (stock: number, piezas = 12) => ({
  id: 'p1', sku: 'PLA-M', name: 'Playera', price: 100, stock_total: stock, matched_variant_id: 'v2',
  prices: [{ id: 't1', price_name: 'Caja', min_quantity: 12, unit_price: 80, linked_package_id: 'k1' }],
  packaging_units: [{ id: 'k1', name: 'Caja', barcode: '17501', units_per_package: piezas, package_price: 960 }],
  variants: [{ id: 'v1', variant_name: 'CH' }, { id: 'v2', variant_name: 'M' }],
})
const escanear = async (codigo: string, p: unknown) => {
  vi.spyOn(productsApi, 'posSearch').mockImplementation(async (q: string) => (q ? [p] : []) as any)
  render(<ProductSearch />)
  const campo = screen.getByPlaceholderText(/Buscar/)
  fireEvent.change(campo, { target: { value: codigo } })
  fireEvent.keyDown(campo, { key: 'Enter' })
}
beforeEach(() => usePOSStore.getState().clearCart())
afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('el código de la caja agrega la caja, de la talla escaneada', async () => {
  await escanear('17501', producto(40))
  await waitFor(() => expect(usePOSStore.getState().cart).toHaveLength(1))
  expect(buildSaleItems(usePOSStore.getState().cart, 0)[0]).toMatchObject({ variant_id: 'v2', quantity: 12, unit_price: 80, subtotal: 960 })
})
it('el código de la pieza agrega una pieza', async () => {
  await escanear('PLA-M', producto(40))
  await waitFor(() => expect(usePOSStore.getState().cart).toHaveLength(1))
  expect(buildSaleItems(usePOSStore.getState().cart, 0)[0]).toMatchObject({ variant_id: 'v2', quantity: 1, unit_price: 100 })
})
it('sin existencia para la caja completa no agrega nada', async () => {
  await escanear('17501', producto(5))
  await waitFor(() => expect(productsApi.posSearch).toHaveBeenCalledWith('17501', expect.anything()))
  await new Promise((r) => setTimeout(r, 30))
  expect(usePOSStore.getState().cart).toHaveLength(0)
})
