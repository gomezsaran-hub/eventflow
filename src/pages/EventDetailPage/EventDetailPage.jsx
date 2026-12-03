import { useCallback } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Alert from '../../components/Alert/Alert.jsx'
import Button from '../../components/Button/Button.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import ErrorState from '../../components/ErrorState/ErrorState.jsx'
import LoadingState from '../../components/LoadingState/LoadingState.jsx'
import StaleDataAlert from '../../components/StaleDataAlert/StaleDataAlert.jsx'
import useOfflineQuery from '../../hooks/useOfflineQuery.js'
import { getEvent } from '../../services/api/eventsService.js'
import './EventDetailPage.css'

function formatEventDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'Fecha por confirmar'
  }

  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

function EventDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const loadEvent = useCallback(() => getEvent(id), [id])
  const {
    data: event,
    isLoading,
    errorMessage,
    isStale,
    refresh,
  } = useOfflineQuery(`event:${id}`, loadEvent)

  return (
    <section className="event-detail" aria-labelledby="event-detail-title">
      <title>{event ? `${event.title} · EventFlow` : 'Detalle del evento · EventFlow'}</title>
      <div className="event-detail__toolbar">
        <Link className="event-detail__back" to="/" aria-label="Volver a eventos">
          <span aria-hidden="true">←</span> Eventos
        </Link>
        <Button variant="secondary" onClick={refresh} loading={isLoading}>
          Actualizar
        </Button>
      </div>

      {isStale && event && <StaleDataAlert message={errorMessage} />}
      {isLoading && !event && <LoadingState label="Cargando detalle del evento" lines={5} />}
      {errorMessage && !event && (
        <ErrorState message={errorMessage} onRetry={refresh} retrying={isLoading} />
      )}
      {!event && !isLoading && !errorMessage && (
        <EmptyState
          title="Evento no disponible"
          description="No encontramos este evento. Puede haber sido retirado."
          actionLabel="Ver eventos"
          onAction={() => navigate('/')}
        />
      )}

      {event && (
        <article className="event-detail__card">
          {event.image_url ? (
            <img className="event-detail__image" src={event.image_url} alt={event.title} />
          ) : (
            <div className="event-detail__artwork" aria-hidden="true">
              <span>EVENTFLOW · EXPERIENCIAS</span>
              <span className="event-detail__artwork-orb" />
              <span className="event-detail__artwork-wave" />
            </div>
          )}
          <div className="event-detail__content">
            <div className="event-detail__eyebrow">EVENTO DESTACADO</div>
            <h1 id="event-detail-title">{event.title}</h1>
            <p className="event-detail__description">{event.description || 'Más información pronto.'}</p>
            <dl className="event-detail__facts">
              <div>
                <dt>Fecha y hora</dt>
                <dd>{formatEventDate(event.starts_at)}</dd>
              </div>
              <div>
                <dt>Lugar</dt>
                <dd>{event.location}</dd>
              </div>
              {event.capacity && (
                <div>
                  <dt>Aforo</dt>
                  <dd>{event.capacity} personas</dd>
                </div>
              )}
            </dl>
            {event.capacity && (
              <Alert variant="info">
                La inscripción está sujeta al aforo disponible del evento.
              </Alert>
            )}
            <Link className="button event-detail__register" to={`/eventos/${event.id}/inscripcion`}>
              Inscribirme <span aria-hidden="true">→</span>
            </Link>
          </div>
        </article>
      )}
    </section>
  )
}

export default EventDetailPage
