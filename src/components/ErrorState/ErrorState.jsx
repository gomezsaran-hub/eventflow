import Alert from '../Alert/Alert.jsx'
import Button from '../Button/Button.jsx'
import './ErrorState.css'

function ErrorState({
  title = 'No se pudo cargar la información',
  message = 'Ocurrió un error inesperado. Inténtalo de nuevo.',
  onRetry,
  retrying = false,
}) {
  return (
    <section className="error-state" aria-label={title}>
      <Alert variant="error" title={title}>
        {message}
      </Alert>
      {onRetry && (
        <Button onClick={onRetry} loading={retrying} variant="secondary">
          Reintentar
        </Button>
      )}
    </section>
  )
}

export default ErrorState
