// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { CashPaymentModal } from './CashPaymentModal'

afterEach(() => { cleanup(); vi.restoreAllMocks() })
let reloj = 0
const montar = () => {
  vi.spyOn(performance, 'now').mockImplementation(() => reloj)
  const cobrar = vi.fn().mockResolvedValue(undefined)
  render(<CashPaymentModal total={387} onClose={() => {}} onConfirm={cobrar} />)
  return { cobrar, campo: screen.getByRole('spinbutton') as HTMLInputElement }
}
const teclear = (campo: HTMLInputElement, texto: string, ms: number) => {
  for (const key of texto) { reloj += ms; fireEvent.keyDown(campo, { key }) }
  reloj += ms; fireEvent.keyDown(campo, { key: 'Enter' })
}

it('Enter con el campo vacío cobra exacto', () => {
  const { cobrar, campo } = montar()
  teclear(campo, '', 500)
  expect(cobrar).toHaveBeenCalledWith(387, true)
})
it.each(['1234', 'PLA-001', '7501012345678'])('el lector con %s no confirma', (codigo) => {
  const { cobrar, campo } = montar()
  if (/^\d+$/.test(codigo)) fireEvent.change(campo, { target: { value: codigo } })
  teclear(campo, codigo, 8)
  expect(cobrar).not.toHaveBeenCalled()
  expect(campo.value).toBe('')
})
it('a mano sí confirma, con el importe tecleado', () => {
  const { cobrar, campo } = montar()
  fireEvent.change(campo, { target: { value: '500' } })
  teclear(campo, '500', 120)
  expect(cobrar).toHaveBeenCalledWith(500, true)
})
