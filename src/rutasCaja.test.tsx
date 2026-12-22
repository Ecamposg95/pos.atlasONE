// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import { CockpitAlerts } from './components/branch/CockpitAlerts'
import { esRutaDeCaja, inicioDe } from './rutasCaja'

afterEach(cleanup)

it.each(['/pos', '/sales?hoy=1', '/configuracion?tab=impresoras', '/returns/'])('%s es de la caja', (u) => expect(esRutaDeCaja(u)).toBe(true))
it.each(['/products', '/inventory?low=1', '/customers/cobranza', '/hr/me', '/reports', '/'])('%s no es de la caja', (u) => expect(esRutaDeCaja(u)).toBe(false))
it('cada rol llega a una pantalla suya', () => {
  expect(inicioDe('CAJERO')).toBe('/pos')
  expect(inicioDe('DUEÑO')).toBe('/pos')
  expect(inicioDe('ADMINISTRADOR')).toBe('/sales')
  expect(inicioDe('BODEGUERO')).toBeNull()
})
it('una alerta de fuera de la caja se lee, pero no enlaza', () => {
  render(<MemoryRouter><CockpitAlerts alerts={[{ kind: 'low_stock', count: 3, deeplink: '/inventory' }, { kind: 'cash_variance', amount: '10', deeplink: '/cash-history' }]} /></MemoryRouter>)
  expect(screen.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/cash-history'])
  expect(screen.getByText(/3/)).toBeTruthy()
})
