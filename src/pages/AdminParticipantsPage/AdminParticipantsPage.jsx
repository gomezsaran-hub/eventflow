import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Button from '../../components/Button/Button.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import ErrorState from '../../components/ErrorState/ErrorState.jsx'
import LoadingState from '../../components/LoadingState/LoadingState.jsx'
import OrganizerLayout from '../../components/OrganizerLayout/OrganizerLayout.jsx'
import StaleDataAlert from '../../components/StaleDataAlert/StaleDataAlert.jsx'
import useOfflineQuery from '../../hooks/useOfflineQuery.js'
import { getOrganizerEventParticipants } from '../../services/api/ticketsService.js'
import { useAuth } from '../../state/AuthContext.jsx'
import './AdminParticipantsPage.css'

const FILTERS = [
  { value: 'all', label: 'Todos' },
  { value: 'not_used', label: 'No utilizada' },
  { value: 'used', label: 'Utilizada' },
]

function formatCheckInDate(value) {
  if (!value) {
    return 'Sin ingreso'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'Fecha no disponible'
  }

  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function AdminParticipantsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [filter, setFilter] = useState('all')
  const loadParticipants = useCallback(() => getOrganizerEventParticipants(id), [id])
  const {
    data,
    isLoading,
    errorMessage,
    isStale,
    refresh,
  } = useOfflineQuery(`organizer:participants:${user?.id || 'organizer'}:${id}`, loadParticipants)

  const participants = data?.participants || []
  const checkedInCount = participants.filter((participant) => participant.status === 'used').length
  const attendance = participants.length
    ? Math.round((checkedInCount / participants.length) * 100)
    : 0
  const visibleParticipants = useMemo(
    () => filter === 'all'
      ? participants
      : participants.filter((participant) => participant.status === filter),
    [filter, participants],
  )

  const actions = (
    <Button variant="secondary" onClick={refresh} loading={isLoading}>
      Actualizar
    </Button>
  )

  return (
    <OrganizerLayout
      title="Participantes"
      description={data?.event?.title || 'Consulta las inscripciones y el ingreso de asistentes.'}
      actions={actions}
      participantsHref={`/admin/eventos/${id}/participantes`}
    >
      <title>{data?.event?.title ? `Participantes · ${data.event.title}` : 'Participantes · EventFlow'}</title>
      <Link className="admin-participants__back" to="/admin">
        <span aria-hidden="true">←</span> Volver a mis eventos
      </Link>

      {isStale && data && <StaleDataAlert message={errorMessage} />}
      {isLoading && !data && <LoadingState label="Cargando participantes" lines={5} />}
      {errorMessage && !data && (
        <ErrorState message={errorMessage} onRetry={refresh} retrying={isLoading} />
      )}
      {!data && !isLoading && !errorMessage && (
        <EmptyState
          title="No encontramos este evento"
          description="Comprueba que el enlace corresponda a un evento que organizas."
          actionLabel="Volver a mis eventos"
          onAction={() => navigate('/admin')}
        />
      )}

      {data && (
        <>
          <section className="admin-participants__summary" aria-label="Resumen de asistencia">
            <div className="admin-participants__summary-copy">
              <span className="admin-participants__summary-label">Asistencia al evento</span>
              <strong>{participants.length} inscritos <span>/</span> {checkedInCount} ingresaron</strong>
            </div>
            <div
              className="admin-participants__progress"
              role="progressbar"
              aria-label="Porcentaje de asistencia"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow={attendance}
            >
              <span style={{ width: `${attendance}%` }} />
            </div>
            <span className="admin-participants__percentage">{attendance}% asistencia</span>
          </section>

          <section className="admin-participants__list" aria-labelledby="participants-heading">
            <div className="admin-participants__list-header">
              <div>
                <p className="admin-participants__eyebrow">LISTA DE ENTRADAS</p>
                <h2 id="participants-heading">Participantes inscritos</h2>
              </div>
              <div className="admin-participants__filters" role="group" aria-label="Filtrar por estado de entrada">
                {FILTERS.map(({ value, label }) => (
                  <button
                    className={`admin-participants__filter${filter === value ? ' admin-participants__filter--active' : ''}`}
                    type="button"
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                    key={value}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {participants.length === 0 ? (
              <EmptyState
                title="Todavía no hay inscritos"
                description="Cuando alguien se registre, sus datos aparecerán aquí."
              />
            ) : visibleParticipants.length === 0 ? (
              <p className="admin-participants__no-filter-results">
                No hay participantes con el estado seleccionado.
              </p>
            ) : (
              <div className="admin-participants__table-wrap">
                <table className="admin-participants__table">
                  <thead>
                    <tr>
                      <th scope="col">Participante</th>
                      <th scope="col">Correo electrónico</th>
                      <th scope="col">Estado</th>
                      <th scope="col">Fecha y hora de ingreso</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleParticipants.map((participant) => (
                      <tr key={participant.id}>
                        <td data-label="Participante">{participant.attendee_name}</td>
                        <td data-label="Correo electrónico">
                          <a href={`mailto:${participant.attendee_email}`}>{participant.attendee_email}</a>
                        </td>
                        <td data-label="Estado">
                          <span className={`admin-participants__status admin-participants__status--${participant.status}`}>
                            {participant.status === 'used' ? 'Utilizada' : 'No utilizada'}
                          </span>
                        </td>
                        <td data-label="Fecha y hora de ingreso">{formatCheckInDate(participant.checked_in_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

        </>
      )}
    </OrganizerLayout>
  )
}

export default AdminParticipantsPage
