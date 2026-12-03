import { useCallback } from 'react'
import { Link } from 'react-router'
import Button from '../../components/Button/Button.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import ErrorState from '../../components/ErrorState/ErrorState.jsx'
import LoadingState from '../../components/LoadingState/LoadingState.jsx'
import StaleDataAlert from '../../components/StaleDataAlert/StaleDataAlert.jsx'
import useOfflineQuery from '../../hooks/useOfflineQuery.js'
import { getStaffEvents } from '../../services/api/eventsService.js'
import { useAuth } from '../../state/AuthContext.jsx'
import { formatDateTimeEsCo } from '../../utils/dateFormatting.js'
import './StaffEventsPage.css'

function StaffEventsPage() {
  const { user } = useAuth()
  const loadEvents = useCallback(() => getStaffEvents(), [])
  const {
    data: events,
    isLoading,
    errorMessage,
    isStale,
    refresh,
  } = useOfflineQuery(`staff:events:${user?.id || 'staff'}`, loadEvents)

  return (
    <section className="staff-events page-section" aria-labelledby="staff-events-title">
      <title>Mis accesos · EventFlow</title>
      <header className="staff-events__header">
        <div>
          <p className="staff-events__eyebrow">EQUIPO DE ACCESO</p>
          <h1 id="staff-events-title">Tus eventos asignados</h1>
          <p>Selecciona un evento para validar las entradas en la puerta.</p>
        </div>
        <Button variant="secondary" onClick={refresh} loading={isLoading}>
          Actualizar
        </Button>
      </header>

      {isStale && events && <StaleDataAlert message={errorMessage} />}
      {isLoading && !events && <LoadingState label="Cargando eventos asignados" lines={4} />}
      {errorMessage && !events && (
        <ErrorState message={errorMessage} onRetry={refresh} retrying={isLoading} />
      )}
      {!events && !isLoading && !errorMessage && (
        <EmptyState
          title="No tienes eventos asignados"
          description="Cuando un organizador te agregue al equipo de acceso, el evento aparecerá aquí."
        />
      )}

      {events?.length === 0 && !isLoading && (
        <EmptyState
          title="No tienes eventos asignados"
          description="Cuando un organizador te agregue al equipo de acceso, el evento aparecerá aquí."
        />
      )}

      {events?.length > 0 && (
        <div className="staff-events__grid">
          {events.map((event) => (
            <article className="staff-event-card" key={event.id}>
              {event.image_url ? (
                <img className="staff-event-card__image" src={event.image_url} alt="" />
              ) : (
                <div className="staff-event-card__image staff-event-card__image--placeholder" aria-hidden="true">
                  EF
                </div>
              )}
              <div className="staff-event-card__content">
                <p className="staff-event-card__date">{formatDateTimeEsCo(event.starts_at)}</p>
                <h2>{event.title}</h2>
                <p className="staff-event-card__location">{event.location}</p>
                <Link className="staff-event-card__action" to={`/staff/escaner/${event.id}`}>
                  <span aria-hidden="true">⌗</span>
                  Abrir escáner
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default StaffEventsPage
