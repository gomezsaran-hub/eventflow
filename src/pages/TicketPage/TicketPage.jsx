import { useCallback } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import Alert from '../../components/Alert/Alert.jsx'
import Button from '../../components/Button/Button.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import ErrorState from '../../components/ErrorState/ErrorState.jsx'
import LoadingState from '../../components/LoadingState/LoadingState.jsx'
import StaleDataAlert from '../../components/StaleDataAlert/StaleDataAlert.jsx'
import TicketQR from '../../components/TicketQR/TicketQR.jsx'
import useOfflineQuery from '../../hooks/useOfflineQuery.js'
import { useAuth } from '../../state/AuthContext.jsx'
import { getMyTicket } from '../../services/api/ticketsService.js'
import {
  getCachedTicket,
  getUserTicketCacheKey,
  saveTicketForUser,
} from '../../storage/eventFlowStorage.js'
import { formatDateTimeEsCo } from '../../utils/dateFormatting.js'
import './TicketPage.css'

function TicketPage() {
  const { id: ticketId } = useParams()
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const cacheKey = getUserTicketCacheKey(user.id, ticketId)
  const loadTicket = useCallback(() => getMyTicket(ticketId), [ticketId])
  const getCachedData = useCallback(
    () => getCachedTicket(user.id, ticketId),
    [ticketId, user.id],
  )
  const saveCachedData = useCallback(
    (ticket) => saveTicketForUser(user.id, ticket),
    [user.id],
  )
  const {
    data: ticket,
    isLoading,
    errorMessage,
    isStale,
    refresh,
  } = useOfflineQuery(cacheKey, loadTicket, { getCachedData, saveCachedData })

  const event = ticket?.event || ticket?.events || {}
  const isUsed = ticket?.status === 'used'
  const canRate = isUsed
    && event.starts_at
    && new Date(event.starts_at).getTime() <= Date.now()

  return (
    <section className="ticket-page" aria-labelledby="ticket-page-title">
      <title>{event.title ? `Entrada · ${event.title}` : 'Entrada digital · EventFlow'}</title>
      <div className="ticket-page__toolbar">
        <Link className="ticket-page__back" to="/mis-entradas">
          <span aria-hidden="true">←</span> Mis entradas
        </Link>
        <Button variant="secondary" onClick={refresh} loading={isLoading}>
          Actualizar
        </Button>
      </div>

      {isStale && ticket && <StaleDataAlert message={errorMessage} />}
      {ticket && !navigator.onLine && (
        <Alert variant="info">
          Esta entrada está guardada en tu dispositivo y disponible sin conexión.
        </Alert>
      )}
      {location.state?.message && (
        <Alert variant="success">{location.state.message}</Alert>
      )}
      {isLoading && !ticket && <LoadingState label="Cargando tu entrada" lines={5} />}
      {errorMessage && !ticket && (
        <ErrorState message={errorMessage} onRetry={refresh} retrying={isLoading} />
      )}
      {!ticket && !isLoading && !errorMessage && (
        <EmptyState
          title="No encontramos esta entrada"
          description="La entrada puede haber sido eliminada o no pertenecer a tu cuenta."
          actionLabel="Volver a mis entradas"
          onAction={() => navigate('/mis-entradas')}
        />
      )}

      {ticket && (
        <article className={`digital-ticket${isUsed ? ' digital-ticket--used' : ''}`}>
          <header className="digital-ticket__header">
            <div className="digital-ticket__brand">
              <span className="digital-ticket__mark" aria-hidden="true">EF</span>
              <span>Event<span>Flow</span></span>
            </div>
            <span className="digital-ticket__kind">ENTRADA DIGITAL</span>
          </header>

          {event.image_url ? (
            <img className="digital-ticket__image" src={event.image_url} alt={event.title} />
          ) : (
            <div className="digital-ticket__artwork" aria-hidden="true">
              <span>VIVE EL MOMENTO</span>
              <span className="digital-ticket__artwork-orb" />
              <span className="digital-ticket__artwork-wave" />
            </div>
          )}

          <div className="digital-ticket__event">
            <div className="digital-ticket__event-info">
              <p className="digital-ticket__eyebrow">TU EVENTO</p>
              <h1 id="ticket-page-title">{event.title || 'Evento'}</h1>
              <p className="digital-ticket__date">{formatDateTimeEsCo(event.starts_at)}</p>
              <p className="digital-ticket__location">{event.location || 'Ubicación por confirmar'}</p>
            </div>
            <span className={`digital-ticket__status${isUsed ? ' digital-ticket__status--used' : ''}`}>
              <span aria-hidden="true">{isUsed ? '✓' : '•'}</span>
              {isUsed ? 'Utilizada' : 'No utilizada'}
            </span>
          </div>
          {canRate && (
            <Link className="digital-ticket__rating-link" to={`/entradas/${ticket.id}/valoracion`}>
              {ticket.rating ? 'Ver o actualizar valoración' : 'Valorar este evento'}
              <span aria-hidden="true">→</span>
            </Link>
          )}

          <div className="digital-ticket__perforation" aria-hidden="true" />

          <div className="digital-ticket__qr-section">
            <TicketQR
              value={ticket.qr_code}
              size={256}
              label={`Código QR de la entrada de ${ticket.attendee_name}`}
            />
            <p className="digital-ticket__qr-help">
              Presenta este código en el acceso. El equipo de staff validará tu entrada.
            </p>
            <code className="digital-ticket__code">{ticket.qr_code}</code>
          </div>

          <footer className="digital-ticket__footer">
            <div>
              <span>ASISTENTE</span>
              <strong>{ticket.attendee_name}</strong>
            </div>
            <div>
              <span>ENTRADA</span>
              <strong>#{ticket.id.slice(0, 8).toUpperCase()}</strong>
            </div>
            {isUsed && ticket.checked_in_at && (
              <div className="digital-ticket__checkin">
                <span>INGRESO REGISTRADO</span>
                <strong>{formatDateTimeEsCo(ticket.checked_in_at)}</strong>
              </div>
            )}
          </footer>
        </article>
      )}
    </section>
  )
}

export default TicketPage
