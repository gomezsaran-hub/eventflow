import { lazy, Suspense } from 'react'
import './TicketQR.css'

const QRCodeSVG = lazy(() =>
  import('qrcode.react').then(({ QRCodeSVG: QRCode }) => ({ default: QRCode })),
)

function TicketQR({ value, size = 240, label = 'Código QR de la entrada' }) {
  if (!value) {
    return (
      <div className="ticket-qr ticket-qr--missing" role="img" aria-label="Código QR no disponible">
        QR no disponible
      </div>
    )
  }

  return (
    <div className="ticket-qr" role="img" aria-label={label}>
      <Suspense fallback={<span className="ticket-qr__loading" role="status">Cargando código QR</span>}>
        <QRCodeSVG
          value={value}
          size={size}
          level="H"
          includeMargin
          bgColor="#ffffff"
          fgColor="#192437"
        />
      </Suspense>
    </div>
  )
}

export default TicketQR
