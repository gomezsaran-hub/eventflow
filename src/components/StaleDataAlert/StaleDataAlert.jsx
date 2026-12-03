import Alert from '../Alert/Alert.jsx'
import './StaleDataAlert.css'

function StaleDataAlert({ message }) {
  return (
    <Alert className="stale-data-alert" variant="warning" title="Datos posiblemente desactualizados">
      {message || 'Se muestran los últimos datos guardados en este dispositivo.'}
    </Alert>
  )
}

export default StaleDataAlert
