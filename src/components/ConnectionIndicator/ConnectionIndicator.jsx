import './ConnectionIndicator.css'

function ConnectionIndicator({ isOnline = true }) {
  return (
    <span
      className={`connection-indicator${isOnline ? ' connection-indicator--online' : ' connection-indicator--offline'}`}
      role="status"
    >
      <span className="connection-indicator__dot" aria-hidden="true" />
      {isOnline ? 'En línea' : 'Sin conexión'}
    </span>
  )
}

export default ConnectionIndicator
