import { Link } from 'react-router'
import './TicketCard.css'

function formatTicketDate(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) {
    return 'Fecha por confirmar'
  }

  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function TicketCard({ ticket }) {
  const event = ticket.event || ticket.events || {}
  const isUsed = ticket.status === 'used'

  return (
    <article className="ticket-card">
      <div className="ticket-card__mark" aria-hidden="true">EF</div>
      <div className="ticket-card__content">
        <div className="ticket-card__eyebrow">ENTRADA DIGITAL</div>
        <h3 className="ticket-card__title">{event.title || 'Evento'}</h3>
        <p className="ticket-card__date">{formatTicketDate(event.starts_at)}</p>
        <p className="ticket-card__location">{event.location || 'Ubicación por confirmar'}</p>
      </div>
      <div className="ticket-card__side">
        <span className={`ticket-card__status${isUsed ? ' ticket-card__status--used' : ''}`}>
          <span aria-hidden="true">{isUsed ? '✓' : '•'}</span>
          {isUsed ? 'Utilizada' : 'No utilizada'}
        </span>
        <Link className="ticket-card__link" to={`/entradas/${ticket.id}`}>
          Ver entrada <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  )
}

export default TicketCard
