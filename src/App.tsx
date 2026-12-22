import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { RequiereModulo, RutaPorRol } from './components/layout/RequireRole'
import { RedirigirConQuery } from './components/layout/RedirigirConQuery'
import { Spinner } from './components/ui/Spinner'
import { ThemeProvider } from './context/ThemeContext'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { CuentaSuspendida } from './pages/CuentaSuspendida'
import { LoginPage } from './pages/Login'
import { inicioDe } from './rutasCaja'
import { useAuthStore } from './store/authStore'
import { useEnabledModulesStore } from './store/enabledModulesStore'

const cargarPOS = () => import('./pages/pos/POS')
const POS = lazy(() => cargarPOS().then((m) => ({ default: m.POS })))
const MiDia = lazy(() => import('./pages/pos/AtlasPOS').then((m) => ({ default: m.AtlasPOS })))
const Ventas = lazy(() => import('./pages/sales/SalesHistory').then((m) => ({ default: m.SalesHistory })))
const Cortes = lazy(() => import('./pages/finance/CashHistory').then((m) => ({ default: m.CashHistory })))
const Clientes = lazy(() => import('./pages/crm/Customers').then((m) => ({ default: m.Customers })))
const Devoluciones = lazy(() => import('./pages/sales/Returns').then((m) => ({ default: m.Returns })))
const Configuracion = lazy(() => import('./pages/pos/Configuracion').then((m) => ({ default: m.Configuracion })))

const Cargando = () => <div className="flex items-center justify-center h-full"><Spinner size="lg" text="Cargando..." /></div>

function ConSesion({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, hydrated } = useAuthStore()
  const { loaded, load } = useEnabledModulesStore()
  useEffect(() => { if (isAuthenticated && !loaded) load() }, [isAuthenticated, loaded, load])
  if (!hydrated) return <Cargando />
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

function Inicio() {
  const { user, logout } = useAuthStore()
  const plataforma = !!user && ['SUPERADMIN', 'SUPPORT'].includes(user.platform_role)
  const destino = plataforma ? '/pos' : user && inicioDe(user.role)
  if (destino) return <Navigate to={destino} replace />
  return (
    <div className="flex flex-col items-center gap-3 py-24 px-4 text-center">
      <p className="text-dax-text text-xl">Tu usuario no tiene caja.</p>
      <p className="text-dax-muted text-sm max-w-md">Pide a tu gerente que te dé acceso, o entra con otro usuario.</p>
      <button type="button" onClick={logout} className="dax-btn-primary mt-2">Entrar con otro usuario</button>
    </div>
  )
}

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate)
  const [listo, setListo] = useState(false)
  useEffect(() => { hydrate(); setListo(true) }, [hydrate])
  // Cobrar se descarga mientras la persona escribe su contraseña.
  useEffect(() => { const t = setTimeout(() => { cargarPOS().catch(() => {}) }, 800); return () => clearTimeout(t) }, [])

  // Los modales se cierran con este evento (igual que en atlas-one).
  const atajos = useMemo(() => [{
    keys: 'Escape', global: true, skipInInput: false, preventDefault: false,
    handler: () => document.dispatchEvent(new CustomEvent('atlas:escape')),
  }], [])
  useKeyboardShortcuts(atajos)

  if (!listo) return <Cargando />
  return (
    <ThemeProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Suspense fallback={<Cargando />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/cuenta-suspendida" element={<CuentaSuspendida />} />
            <Route path="/" element={<ConSesion><Layout /></ConSesion>}>
              <Route index element={<Inicio />} />
              <Route path="pos" element={<RutaPorRol url="/pos"><POS /></RutaPorRol>} />
              <Route path="atlas-pos" element={<RutaPorRol url="/atlas-pos"><MiDia /></RutaPorRol>} />
              <Route path="sales" element={<RutaPorRol url="/sales"><Ventas /></RutaPorRol>} />
              <Route path="cash-history" element={<RutaPorRol url="/cash-history"><Cortes /></RutaPorRol>} />
              <Route path="customers" element={<RutaPorRol url="/customers"><RequiereModulo modulo="crm"><Clientes /></RequiereModulo></RutaPorRol>} />
              <Route path="returns" element={<RutaPorRol url="/returns"><Devoluciones /></RutaPorRol>} />
              <Route path="configuracion" element={<RutaPorRol url="/configuracion"><Configuracion /></RutaPorRol>} />
              <Route path="printer-settings" element={<RedirigirConQuery a="/configuracion?tab=impresoras" />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ThemeProvider>
  )
}
