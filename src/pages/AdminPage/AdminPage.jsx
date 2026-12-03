import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import Alert from '../../components/Alert/Alert.jsx'
import Button from '../../components/Button/Button.jsx'
import ErrorState from '../../components/ErrorState/ErrorState.jsx'
import LoadingState from '../../components/LoadingState/LoadingState.jsx'
import OrganizerLayout from '../../components/OrganizerLayout/OrganizerLayout.jsx'
import StaleDataAlert from '../../components/StaleDataAlert/StaleDataAlert.jsx'
import useOfflineQuery from '../../hooks/useOfflineQuery.js'
import { createEvent, deleteEvent, getOrganizerEvents, updateEvent } from '../../services/api/eventsService.js'
import { useAuth } from '../../state/AuthContext.jsx'
import { formatDateTimeEsCo } from '../../utils/dateFormatting.js'
import EventForm from './EventForm.jsx'
import './AdminPage.css'

function EventRow({
  event,
  isOnline,
  isConfirmingDelete,
  isFormOpen,
  isDeleting,
  onEdit,
  onDelete,
  onCancelDelete,
  onConfirmDelete,
}) {
  return (
    <article className="admin-event-row">
      {event.image_url ? (
        <img className="admin-event-row__image" src={event.image_url} alt="" />
      ) : (
        <div className="admin-event-row__image admin-event-row__image--placeholder" aria-hidden="true">
          EF
        </div>
      )}
      <div className="admin-event-row__main">
        <div className="admin-event-row__heading">
          <div>
            <h3>{event.title}</h3>
            <p className="admin-event-row__meta">{formatDateTimeEsCo(event.starts_at)} · {event.location}</p>
          </div>
          <span className="admin-event-row__capacity">
            {event.capacity ? `Aforo ${event.capacity}` : 'Aforo abierto'}
          </span>
        </div>
        <p className="admin-event-row__description">
          {event.description || 'Este evento todavía no tiene descripción.'}
        </p>
        <div className="admin-event-row__actions">
          <Link className="button button--secondary" to={`/admin/eventos/${event.id}/participantes`}>
            Ver participantes
          </Link>
          <Button variant="secondary" onClick={() => onEdit(event)} disabled={isFormOpen}>
            Editar
          </Button>
          <Button variant="danger" onClick={() => onDelete(event.id)} disabled={isFormOpen}>
            Eliminar
          </Button>
        </div>
        {isConfirmingDelete && (
          <Alert variant="warning" title="¿Eliminar este evento?">
            <span>Esta acción también elimina las entradas asociadas y no se puede deshacer.</span>
            <div className="admin-event-row__confirm-actions">
              <Button
                variant="danger"
                onClick={() => onConfirmDelete(event.id)}
                loading={isDeleting}
                disabled={!isOnline}
              >
                {isOnline ? 'Sí, eliminar' : 'Sin conexión'}
              </Button>
              <Button variant="secondary" onClick={onCancelDelete} disabled={isDeleting}>
                Cancelar
              </Button>
            </div>
          </Alert>
        )}
      </div>
    </article>
  )
}

function GettingStarted({ onCreate }) {
  const steps = [
    ['01', 'Cuéntales qué vivirán', 'Escribe un nombre claro y una descripción que invite a participar.'],
    ['02', 'Elige dónde y cuándo', 'Selecciona un recinto del catálogo o agrega una dirección propia.'],
    ['03', 'Prepara el acceso', 'Define el aforo si aplica y asigna al equipo de staff por correo.'],
  ]

  return (
    <section className="admin-getting-started" aria-labelledby="admin-getting-started-title">
      <div className="admin-getting-started__intro">
        <span className="admin-getting-started__mark" aria-hidden="true">EF</span>
        <div>
          <p className="admin-page__eyebrow">TU PRIMER EVENTO</p>
          <h2 id="admin-getting-started-title">Empieza con estos pasos</h2>
          <p>En pocos minutos tendrás la información lista para compartir con tus asistentes.</p>
        </div>
      </div>
      <ol className="admin-getting-started__steps">
        {steps.map(([number, title, description]) => (
          <li key={number}>
            <span>{number}</span>
            <div>
              <strong>{title}</strong>
              <p>{description}</p>
            </div>
          </li>
        ))}
      </ol>
      <Button onClick={onCreate}>Crear mi primer evento</Button>
    </section>
  )
}

function AdminPage() {
  const { user } = useAuth()
  const userId = user?.id || 'organizer'
  const [formEvent, setFormEvent] = useState(undefined)
  const [isSaving, setIsSaving] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [mutationError, setMutationError] = useState('')
  const [notice, setNotice] = useState('')
  const [isOnline, setIsOnline] = useState(() => navigator.onLine)
  const loadEvents = useCallback(() => getOrganizerEvents(), [])
  const {
    data: events,
    isLoading,
    errorMessage,
    isStale,
    refresh,
  } = useOfflineQuery(`organizer:events:${userId}`, loadEvents)

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  async function saveEvent(eventDetails) {
    setIsSaving(true)
    setMutationError('')
    setNotice('')
    try {
      if (formEvent) {
        await updateEvent(formEvent.id, eventDetails)
        setNotice('Los cambios del evento se guardaron correctamente.')
      } else {
        await createEvent(eventDetails)
        setNotice('El evento se creó correctamente.')
      }
      setFormEvent(undefined)
      refresh()
    } finally {
      setIsSaving(false)
    }
  }

  async function confirmDelete(eventId) {
    if (!isOnline) {
      setMutationError('No puedes eliminar eventos sin conexión. Conéctate a internet e inténtalo de nuevo.')
      return
    }

    setIsDeleting(true)
    setMutationError('')
    setNotice('')
    try {
      await deleteEvent(eventId)
      setPendingDeleteId('')
      setNotice('El evento se eliminó correctamente.')
      refresh()
    } catch (error) {
      setMutationError(error.message)
    } finally {
      setIsDeleting(false)
    }
  }

  function startCreate() {
    setMutationError('')
    setNotice('')
    setPendingDeleteId('')
    setFormEvent(null)
  }

  function startEdit(event) {
    setMutationError('')
    setNotice('')
    setPendingDeleteId('')
    setFormEvent(event)
  }

  function closeForm() {
    setFormEvent(undefined)
    setMutationError('')
  }

  const actions = (
    <div className="admin-page__toolbar">
      <Button variant="secondary" onClick={refresh} loading={isLoading}>
        Actualizar
      </Button>
      {formEvent === undefined && <Button onClick={startCreate}>Crear evento</Button>}
    </div>
  )

  return (
    <OrganizerLayout
      title="Mis eventos"
      description="Crea experiencias, mantén sus datos al día y revisa quiénes asistirán."
      actions={actions}
    >
      <title>Mis eventos · EventFlow</title>
      {!isOnline && (
        <Alert variant="warning" title="Sin conexión a internet">
          Puedes revisar los eventos guardados en este dispositivo, pero no crear, editar ni eliminar eventos.
        </Alert>
      )}
      {isStale && events && <StaleDataAlert message={errorMessage} />}
      {mutationError && !formEvent && (
        <Alert variant="error" title="No se pudo completar la acción">{mutationError}</Alert>
      )}
      {notice && <Alert variant="success" title="Listo">{notice}</Alert>}

      {formEvent !== undefined && (
        <EventForm
          event={formEvent}
          isOnline={isOnline}
          isSaving={isSaving}
          onSubmit={saveEvent}
          onCancel={closeForm}
        />
      )}

      {isLoading && (!events || events.length === 0) && (
        <LoadingState label="Cargando tus eventos" lines={5} />
      )}
      {errorMessage && !events && (
        <ErrorState message={errorMessage} onRetry={refresh} retrying={isLoading} />
      )}
      {!isLoading && (events?.length === 0 || (!events && !errorMessage)) && (
        <GettingStarted onCreate={startCreate} />
      )}
      {events?.length > 0 && (
        <section className="admin-page__events" id="participantes" aria-labelledby="admin-events-title">
          <div className="admin-page__section-heading">
            <div>
              <p className="admin-page__eyebrow">TU ACTIVIDAD</p>
              <h2 id="admin-events-title">Eventos que organizas</h2>
            </div>
            <span className="admin-page__count">{events.length} {events.length === 1 ? 'evento' : 'eventos'}</span>
          </div>
          <div className="admin-page__event-list">
            {events.map((event) => (
              <EventRow
                event={event}
                key={event.id}
                isOnline={isOnline}
                isConfirmingDelete={pendingDeleteId === event.id}
                isFormOpen={formEvent !== undefined}
                isDeleting={isDeleting && pendingDeleteId === event.id}
                onEdit={startEdit}
                onDelete={(eventId) => {
                  setMutationError('')
                  setPendingDeleteId(eventId)
                }}
                onCancelDelete={() => setPendingDeleteId('')}
                onConfirmDelete={confirmDelete}
              />
            ))}
          </div>
        </section>
      )}

      {events?.length > 0 && pendingDeleteId && !isOnline && (
        <p className="admin-page__offline-delete" role="status">
          Conéctate a internet para confirmar la eliminación del evento.
        </p>
      )}
      {isDeleting && <span className="sr-only" role="status">Eliminando evento</span>}
    </OrganizerLayout>
  )
}

export default AdminPage
