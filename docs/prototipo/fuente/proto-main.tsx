import { createRoot } from 'react-dom/client'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import './styles/atlas-one.css'
import './styles/motion.css'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import './proto.css'
import { pedidas, ponRed, productos, red } from './proto-api'
import { ConfirmDialogProvider } from './components/ui/ConfirmDialog'
import { ThemeProvider } from './context/ThemeContext'
import { Layout } from './components/layout/Layout'
import { POS } from './pages/pos/POS'
import { useAuthStore } from './store/authStore'
import { useEnabledModulesStore } from './store/enabledModulesStore'
useAuthStore.getState().hydrate()
;(useEnabledModulesStore.getState() as any).load?.()
;(window as any).__pedidas = pedidas
const escanea = (c: string) => window.dispatchEvent(new CustomEvent('pos:escaneo', { detail: c }))
let n = 0
const suelto = productos.filter(p => p.variants.length === 1)
function Demo() {
  const [on, setOn] = useState(red.on); const { pathname } = useLocation()
  useEffect(() => { const f = () => setOn(red.on); red.subs.add(f); return () => { red.subs.delete(f) } }, [])
  if (pathname !== '/pos') return null
  const B = ({ children, ...p }: any) => <button type="button" className="text-xs font-semibold px-3 rounded-lg border border-dax-border text-dax-text flex-shrink-0" style={{ minHeight: 36 }} {...p}>{children}</button>
  return <div className="demo-barra flex items-center gap-2 px-3 overflow-x-auto" style={{ height: 48, background: 'var(--dax-surface)', borderTop: '1px dashed var(--dax-border)' }}>
    <span className="text-xs text-dax-muted flex-shrink-0">Demostración, datos ficticios:</span>
    <B onClick={() => escanea(suelto[n++ % suelto.length].variants[0].barcode)}>Escanear pieza</B>
    <B onClick={() => escanea(productos[4].packaging_units[0].barcode)}>Escanear caja de 12</B>
    <B onClick={() => ponRed(!red.on)}>{on ? 'Cortar internet' : 'Volver el internet'}</B>
  </div>
}
const Otra = () => <div className="flex flex-col items-center gap-4 py-24 text-center"><p className="text-dax-text text-lg">Esta pantalla sigue en Atlas ONE.</p><p className="text-dax-muted text-sm">El prototipo solo cubre la caja.</p><Link to="/pos" className="dax-btn-primary">Volver a cobrar</Link></div>
createRoot(document.getElementById('root')!).render(<ThemeProvider><ConfirmDialogProvider><MemoryRouter initialEntries={['/pos']}><Routes><Route element={<Layout />}><Route path="/pos" element={<POS />} /><Route path="*" element={<Otra />} /></Route></Routes><Demo /></MemoryRouter></ConfirmDialogProvider></ThemeProvider>)
