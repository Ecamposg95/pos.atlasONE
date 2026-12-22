import { useEffect, useRef, useState } from 'react'
import { createDetector, normalizeCode } from '../../utils/barcodeReader'

export type Lectura = { ok: boolean; texto: string }

export const hayCamara = () => !!navigator.mediaDevices?.getUserMedia

/**
 * Escanear con la cámara del teléfono o tableta. Queda abierta para leer
 * varios productos seguidos; una etiqueta quieta cuenta una sola vez y se
 * puede repetir al sacarla del cuadro.
 */
export function LectorCamara({ onCodigo, onClose }: { onCodigo: (codigo: string) => Promise<Lectura>; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const onCodigoRef = useRef(onCodigo)
  onCodigoRef.current = onCodigo
  const [error, setError] = useState<string | null>(null)
  const [ultima, setUltima] = useState<Lectura | null>(null)

  useEffect(() => {
    let vivo = true
    let flujo: MediaStream | null = null
    let reloj: ReturnType<typeof setTimeout>
    const lienzo = document.createElement('canvas')
    let anterior = ''
    let vacios = 0

    const abrir = async () => {
      try {
        flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } })
        if (!vivo) { flujo.getTracks().forEach((t) => t.stop()); return }
        const video = videoRef.current!
        video.srcObject = flujo
        await video.play()
        const detector = await createDetector()
        const leer = async () => {
          if (!vivo) return
          if (video.readyState >= 2) {
            lienzo.width = video.videoWidth
            lienzo.height = video.videoHeight
            lienzo.getContext('2d')?.drawImage(video, 0, 0)
            const codigo = normalizeCode((await detector.detect(lienzo).catch(() => []))[0]?.rawValue)
            if (!vivo) return
            if (!codigo) { if (++vacios >= 2) anterior = '' }
            else {
              vacios = 0
              if (codigo !== anterior) {
                anterior = codigo
                const r = await onCodigoRef.current(codigo)
                if (!vivo) return
                navigator.vibrate?.(r.ok ? 60 : [60, 60, 60])
                setUltima(r)
              }
            }
          }
          // Se agenda al terminar: un teléfono lento nunca encima dos lecturas.
          reloj = setTimeout(leer, 200)
        }
        leer()
      } catch {
        if (vivo) setError('No se pudo abrir la cámara. Revisa el permiso del navegador para este sitio, o busca el producto por nombre.')
      }
    }
    abrir()
    const cerrar = () => onClose()
    document.addEventListener('atlas:escape', cerrar)
    return () => {
      vivo = false
      clearTimeout(reloj)
      flujo?.getTracks().forEach((t) => t.stop())
      document.removeEventListener('atlas:escape', cerrar)
    }
    // Una sola apertura por montaje: `onClose` cambia en cada render.
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black" role="dialog" aria-modal="true" aria-label="Escanear con la cámara">
      <div className="relative flex-1 min-h-0">
        <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
        {!error && <div aria-hidden="true" className="absolute inset-x-[10%] top-1/2 -translate-y-1/2 h-36 max-h-[60%] rounded-2xl border-2 border-white/80" />}
        {error && <p role="alert" className="absolute inset-0 flex items-center justify-center p-8 text-center text-white text-base">{error}</p>}
      </div>
      <div className="flex items-center gap-3 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]" style={{ background: 'var(--dax-card-solid)' }}>
        <p aria-live="polite" className={`flex-1 min-w-0 text-sm font-semibold line-clamp-2 ${ultima && !ultima.ok ? 'text-dax-danger' : 'text-dax-text'}`}>
          {ultima && <i className={`fa-solid ${ultima.ok ? 'fa-check' : 'fa-xmark'} mr-2`} aria-hidden="true" />}
          {ultima?.texto ?? 'Apunta al código de barras'}
        </p>
        <button type="button" onClick={onClose} className="dax-btn-primary min-h-[48px] px-6 flex-shrink-0">Listo</button>
      </div>
    </div>
  )
}
