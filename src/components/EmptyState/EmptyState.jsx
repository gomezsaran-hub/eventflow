import { useId } from 'react'
import Button from '../Button/Button.jsx'
import './EmptyState.css'

function EmptyState({
  title = 'Todavía no hay contenido',
  description = 'Cuando haya información disponible, aparecerá aquí.',
  actionLabel,
  onAction,
}) {
  const titleId = useId()

  return (
    <section className="empty-state" aria-labelledby={titleId}>
      <div className="empty-state__mark" aria-hidden="true">EF</div>
      <h2 id={titleId}>{title}</h2>
      <p>{description}</p>
      {actionLabel && onAction && <Button onClick={onAction}>{actionLabel}</Button>}
    </section>
  )
}

export default EmptyState
