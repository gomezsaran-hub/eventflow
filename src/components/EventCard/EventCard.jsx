import { Link } from 'react-router'
import './EventCard.css'

function formatEventDate(value) {
  if (!value) {
    return 'Fecha por confirmar'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'Fecha por confirmar'
  }

  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

function EventCard({ event }) {
  const eventPath = `/eventos/${event.id}`

  return (
    <article className="event-card">
      {event.image_url ? (
        <img className="event-card__image" src={event.image_url} alt={event.title} />
      ) : (
        <div className="event-card__artwork" aria-hidden="true">
          <span className="event-card__artwork-mark">EF</span>
          <span className="event-card__artwork-label">{event.category || 'EXPERIENCIAS'}</span>
          <span className="event-card__artwork-orb" />
          <span className="event-card__artwork-stripe" />
        </div>
      )}
      <div className="event-card__body">
        <div className="event-card__meta">
          <span className="event-card__category">{event.category || 'Evento'}</span>
          <span className="event-card__date">{formatEventDate(event.starts_at)}</span>
        </div>
        <h3 className="event-card__title">{event.title}</h3>
        <p className="event-card__description">{event.description}</p>
        <div className="event-card__footer">
          <span className="event-card__location">
            <span aria-hidden="true">⌖</span>
            {event.location}
          </span>
          <Link className="event-card__link" to={eventPath} aria-label={`Ver evento ${event.title}`}>
            Ver evento <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </article>
  )
}

export default EventCard
