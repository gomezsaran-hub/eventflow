import { useEffect } from 'react'
import Alert from '../Alert/Alert.jsx'
import './Toast.css'

function Toast({
  open,
  variant = 'success',
  title,
  children,
  duration = 4000,
  onClose,
}) {
  useEffect(() => {
    if (!open || duration <= 0 || !onClose) {
      return undefined
    }

    const timeoutId = window.setTimeout(onClose, duration)
    return () => window.clearTimeout(timeoutId)
  }, [duration, onClose, open])

  if (!open) {
    return null
  }

  return (
    <div className="toast" aria-live={variant === 'error' ? 'assertive' : 'polite'}>
      <Alert variant={variant} title={title} dismissible onDismiss={onClose}>
        {children}
      </Alert>
    </div>
  )
}

export default Toast
