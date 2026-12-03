import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Alert from '../../components/Alert/Alert.jsx'
import Button from '../../components/Button/Button.jsx'
import ConnectionIndicator from '../../components/ConnectionIndicator/ConnectionIndicator.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import ErrorState from '../../components/ErrorState/ErrorState.jsx'
import FormField from '../../components/FormField/FormField.jsx'
import LoadingState from '../../components/LoadingState/LoadingState.jsx'
import StarRating from '../../components/StarRating/StarRating.jsx'
import StaleDataAlert from '../../components/StaleDataAlert/StaleDataAlert.jsx'
import useOfflineQuery from '../../hooks/useOfflineQuery.js'
import { getMyTicket, rateTicket } from '../../services/api/ticketsService.js'
import { useAuth } from '../../state/AuthContext.jsx'
import {
  getCachedTicket,
  getUserTicketCacheKey,
  saveTicketForUser,
} from '../../storage/eventFlowStorage.js'
import { formatDateTimeEsCo } from '../../utils/dateFormatting.js'
import './TicketRatingPage.css'

function TicketRatingPage() {
  const { id: ticketId } = useParams()
  const { user } = useAuth()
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

  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [isOnline, setIsOnline] = useState(() => navigator.onLine)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    function updateConnection() {
      setIsOnline(navigator.onLine)
    }

    window.addEventListener('online', updateConnection)
    window.addEventListener('offline', updateConnection)
    return () => {
      window.removeEventListener('online', updateConnection)
      window.removeEventListener('offline', updateConnection)
    }
  }, [])

  useEffect(() => {
    if (ticket) {
      setRating(ticket.rating || 0)
      setComment(ticket.rating_comment || '')
    }
  }, [ticket?.id, ticket?.rating, ticket?.rating_comment])

  const event = ticket?.event || ticket?.events || {}
  const eventHasOccurred = Boolean(
    event.starts_at && new Date(event.starts_at).getTime() <= Date.now(),
  )
  const ticketWasUsed = ticket?.status === 'used'
  const canRate = ticketWasUsed && eventHasOccurred

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    setSubmitError('')

    if (!isOnline) {
      setSubmitError('Sin conexión: conecta tu dispositivo para guardar la valoración.')
      return
    }
    if (!canRate) {
      setSubmitError('La valoración solo está disponible cuando la entrada fue utilizada y el evento ya ocurrió.')
      return
    }
    if (!rating) {
      setSubmitError('Selecciona de 1 a 5 estrellas antes de guardar.')
      return
    }

    setIsSubmitting(true)
    try {
      await rateTicket(ticketId, rating, comment)
      saveTicketForUser(user.id, {
        ...ticket,
        rating,
        rating_comment: comment.trim() || null,
      })
      navigate(`/entradas/${ticketId}`, {
        replace: true,
        state: { message: 'Tu valoración se guardó correctamente. ¡Gracias por compartir tu experiencia!' },
      })
    } catch (error) {
      setSubmitError(error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="ticket-rating page-section" aria-labelledby="ticket-rating-title">
      <title>{event.title ? `Valorar · ${event.title}` : 'Valorar evento · EventFlow'}</title>
      <div className="ticket-rating__toolbar">
        <Link className="ticket-rating__back" to={`/entradas/${ticketId}`}>
          <span aria-hidden="true">←</span> Volver a mi entrada
        </Link>
        <ConnectionIndicator isOnline={isOnline} />
      </div>

      {isStale && ticket && <StaleDataAlert message={errorMessage} />}
      {!isOnline && (
        <Alert variant="warning" title="Valoración sin conexión">
          Puedes consultar los datos guardados, pero no guardar una valoración hasta recuperar internet.
        </Alert>
      )}
      {isLoading && !ticket && <LoadingState label="Cargando entrada para valorar" lines={4} />}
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
        <article className="ticket-rating__card">
          <header className="ticket-rating__heading">
            <p className="ticket-rating__eyebrow">TU EXPERIENCIA</p>
            <h1 id="ticket-rating-title">{event.title || 'Valora el evento'}</h1>
            {event.starts_at && (
              <p className="ticket-rating__date">{formatDateTimeEsCo(event.starts_at)}</p>
            )}
          </header>

          {!ticketWasUsed && (
            <Alert variant="info" title="Todavía no puedes valorar">
              La entrada debe aparecer como utilizada. El equipo de acceso marca este estado al validar el QR.
            </Alert>
          )}
          {ticketWasUsed && !eventHasOccurred && (
            <Alert variant="info" title="El evento aún no ha ocurrido">
              Podrás compartir tu valoración después de la fecha del evento.
            </Alert>
          )}

          {canRate ? (
            <form className="ticket-rating__form" onSubmit={handleSubmit}>
              <StarRating
                label="¿Cómo calificarías este evento?"
                value={rating}
                onChange={setRating}
              />
              <FormField
                as="textarea"
                label="Comentario (opcional)"
                name="ratingComment"
                value={comment}
                onChange={(changeEvent) => setComment(changeEvent.target.value)}
                maxLength={1000}
                rows={5}
                placeholder="Cuéntanos qué fue lo que más disfrutaste."
                hint={`${comment.length}/1000 caracteres`}
              />
              {submitError && (
                <Alert variant="error" title="No se pudo guardar tu valoración">
                  {submitError}
                </Alert>
              )}
              <Button
                type="submit"
                loading={isSubmitting}
                disabled={!isOnline || isSubmitting || rating < 1}
              >
                {ticket.rating ? 'Actualizar valoración' : 'Guardar valoración'}
              </Button>
            </form>
          ) : (
            <p className="ticket-rating__disabled-note">
              La valoración se habilitará cuando se cumplan las dos condiciones: entrada utilizada y evento realizado.
            </p>
          )}
        </article>
      )}
    </section>
  )
}

export default TicketRatingPage
