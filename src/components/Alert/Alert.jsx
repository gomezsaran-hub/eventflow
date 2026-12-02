import './Alert.css'

const iconByVariant = {
  info: 'i',
  success: '✓',
  warning: '!',
  error: '!',
}

function Alert({
  variant = 'info',
  title,
  children,
  dismissible = false,
  onDismiss,
  className = '',
}) {
  const role = variant === 'error' ? 'alert' : 'status'

  return (
    <div className={`alert alert--${variant} ${className}`.trim()} role={role}>
      <span className="alert__icon" aria-hidden="true">{iconByVariant[variant]}</span>
      <div className="alert__content">
        {title && <strong className="alert__title">{title}</strong>}
        <div className="alert__message">{children}</div>
      </div>
      {dismissible && (
        <button
          className="alert__dismiss"
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar aviso"
        >
          <span aria-hidden="true">×</span>
        </button>
      )}
    </div>
  )
}

export default Alert
