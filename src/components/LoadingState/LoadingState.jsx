import './LoadingState.css'

function LoadingState({ label = 'Cargando contenido', lines = 3 }) {
  return (
    <div className="loading-state" role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div className="loading-state__skeleton" aria-hidden="true">
        <span className="loading-state__block loading-state__block--title" />
        {Array.from({ length: lines }, (_, index) => (
          <span
            className={`loading-state__block loading-state__block--line${index === lines - 1 ? ' loading-state__block--short' : ''}`}
            key={index}
          />
        ))}
      </div>
    </div>
  )
}

export default LoadingState
