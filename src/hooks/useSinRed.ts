import { useEffect, useState } from 'react'

/** ¿El navegador dice que no hay red? Un `false` de `onLine` es seguro; un `true` no garantiza internet. */
export function useSinRed(): boolean {
  const [sinRed, setSinRed] = useState(() => navigator.onLine === false)
  useEffect(() => {
    const revisar = () => setSinRed(navigator.onLine === false)
    window.addEventListener('online', revisar)
    window.addEventListener('offline', revisar)
    return () => { window.removeEventListener('online', revisar); window.removeEventListener('offline', revisar) }
  }, [])
  return sinRed
}
