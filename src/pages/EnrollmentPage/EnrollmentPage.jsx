import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Alert from '../../components/Alert/Alert.jsx'
import Button from '../../components/Button/Button.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import ErrorState from '../../components/ErrorState/ErrorState.jsx'
import FormField from '../../components/FormField/FormField.jsx'
import LoadingState from '../../components/LoadingState/LoadingState.jsx'
import StaleDataAlert from '../../components/StaleDataAlert/StaleDataAlert.jsx'
import useOfflineQuery from '../../hooks/useOfflineQuery.js'
import { useAuth } from '../../state/AuthContext.jsx'
import { getEvent } from '../../services/api/eventsService.js'
import {
  findMyTicketForEvent,
  registerForEvent,
} from '../../services/api/ticketsService.js'
import { saveTicketForUser } from '../../storage/eventFlowStorage.js'
import './EnrollmentPage.css'

function EnrollmentPage() {
  const { id: eventId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const loadEvent = useCallback(() => getEvent(eventId), [eventId])
  const {
    data: event,
    isLoading,
    errorMessage: eventError,
    isStale,
    refresh,
  } = useOfflineQuery(`event:${eventId}`, loadEvent)
  const [attendeeName, setAttendeeName] = useState(user?.user_metadata?.full_name || '')
  const [attendeeEmail, setAttendeeEmail] = useState(user?.email || '')
  const [formError, setFormError] = useState('')
  const [confirmedTicket, setConfirmedTicket] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(formEvent) {
    formEvent.preventDefault()
    setFormError('')

    if (!attendeeName.trim()) {
      setFormError('Escribe el nombre que aparecerá en tu entrada.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(attendeeEmail.trim())) {
      setFormError('Ingresa un correo electrónico válido.')
      return
    }

    setIsSubmitting(true)
    try {
      const ticket = await registerForEvent(eventId, attendeeName.trim(), attendeeEmail.trim())
      const ticketWithEvent = { ...ticket, event }
      saveTicketForUser(user.id, ticketWithEvent)
      setConfirmedTicket(ticketWithEvent)
    } catch (error) {
      if (error.code === '23505') {
        try {
          const existingTicket = await findMyTicketForEvent(eventId)
          if (existingTicket) {
            saveTicketForUser(user.id, existingTicket)
            navigate(`/entradas/${existingTicket.id}`, {
              replace: true,
              state: { message: 'Ya estabas inscrito. Aquí tienes tu entrada.' },
            })
            return
          }
          setFormError('Ya tienes una inscripción para este evento. Revisa la sección Mis entradas.')
        } catch (lookupError) {
          setFormError(
            `La inscripción ya existe, pero no se pudo abrir la entrada: ${lookupError.message}`,
          )
        }
      } else {
        setFormError(error.message)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="enrollment-page" aria-labelledby="enrollment-title">
      <title>Inscripción · EventFlow</title>
      <Link className="enrollment-page__back" to={`/eventos/${eventId}`}>
        <span aria-hidden="true">←</span> Volver al evento
      </Link>

      {isStale && event && <StaleDataAlert message={eventError} />}
      {isLoading && !event && <LoadingState label="Cargando formulario de inscripción" lines={4} />}
      {eventError && !event && (
        <ErrorState message={eventError} onRetry={refresh} retrying={isLoading} />
      )}
      {!event && !isLoading && !eventError && (
        <EmptyState
          title="Evento no disponible"
          description="No encontramos el evento al que quieres inscribirte."
          actionLabel="Volver a eventos"
          onAction={() => navigate('/')}
        />
      )}

      {event && (
        <div className="enrollment-card">
          <div className="enrollment-card__heading">
            <p className="home-section-kicker">UN PASO MÁS</p>
            <h1 id="enrollment-title">Inscríbete al evento</h1>
            <p>
              <strong>{event.title}</strong>
              <span>{event.location}</span>
            </p>
          </div>

          {confirmedTicket ? (
            <div className="enrollment-confirmation">
              <Alert variant="success" title="¡Inscripción confirmada!">
                Tu entrada digital para {event.title} está lista.
              </Alert>
              <Button onClick={() => navigate(`/entradas/${confirmedTicket.id}`)}>
                Ver mi entrada
              </Button>
            </div>
          ) : (
            <>
              {formError && (
                <Alert variant="error" title="No se pudo completar la inscripción">
                  {formError}
                </Alert>
              )}
              <form className="enrollment-form" onSubmit={handleSubmit} noValidate>
                <FormField
                  label="Nombre completo"
                  name="attendeeName"
                  autoComplete="name"
                  placeholder="Nombre de la persona asistente"
                  required
                  value={attendeeName}
                  onChange={(formChangeEvent) => setAttendeeName(formChangeEvent.target.value)}
                />
                <FormField
                  label="Correo electrónico"
                  name="attendeeEmail"
                  type="email"
                  autoComplete="email"
                  placeholder="tu@correo.com"
                  required
                  value={attendeeEmail}
                  onChange={(formChangeEvent) => setAttendeeEmail(formChangeEvent.target.value)}
                />
                <p className="enrollment-form__note">
                  Se creará una entrada personal asociada a tu cuenta. Solo puedes inscribirte una
                  vez a este evento.
                </p>
                <Button className="enrollment-form__submit" type="submit" loading={isSubmitting}>
                  Confirmar inscripción
                </Button>
              </form>
            </>
          )}
        </div>
      )}
    </section>
  )
}

export default EnrollmentPage
