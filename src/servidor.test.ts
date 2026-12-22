import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, expect, it } from 'vitest'
// @ts-expect-error módulo JS sin tipos
import { crearServidor } from '../servidor/index.mjs'

let s: any, base = ''
beforeAll(async () => {
  const d = mkdtempSync(join(tmpdir(), 'pos-'))
  mkdirSync(join(d, 'assets')); writeFileSync(join(d, 'index.html'), 'INICIO'); writeFileSync(join(d, 'assets/a.js'), 'x')
  s = crearServidor(d, 'v1').listen(0)
  await new Promise((r) => s.once('listening', r))
  base = `http://127.0.0.1:${(s.address() as AddressInfo).port}`
})
afterAll(() => { s.close() })

it('las rutas de la app entregan el inicio sin caché', async () => {
  const r = await fetch(base + '/pos?x=1')
  expect(await r.text()).toBe('INICIO')
  expect(r.headers.get('cache-control')).toBe('no-cache')
})
it('dice su versión', async () => expect(await (await fetch(base + '/salud')).json()).toEqual({ ok: true, version: 'v1' }))
it.each(['/assets/viejo.js', '/api/users/me', '/%2e%2e/package.json', '/..%2fpackage.json'])('%s no existe', async (u) => {
  expect((await fetch(base + u)).status).toBe(404)
})
it('no acepta escrituras', async () => expect((await fetch(base + '/', { method: 'POST' })).status).toBe(405))
