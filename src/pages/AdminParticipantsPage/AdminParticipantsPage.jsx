import { useCallback, useEffect, useState } from 'react'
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
import { formatDateTimeEsCo } from '../../utils/dateFormatting.js'
import './AdminParticipantsPage.css'

const FILTERS = [
  { value: 'all', label: 'Todos' },
  { value: 'not_used', label: 'No utilizada' },
  { value: 'used', label: 'Utilizada' },
]
const PAGE_SIZE = 50

function AdminParticipantsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(0)
  const loadParticipants = useCallback(
    () => getOrganizerEventParticipants(id, { page, pageSize: PAGE_SIZE, status: filter }),
    [filter, id, page],
  )
  const {
    data,
    isLoading,
    errorMessage,
    isStale,
    refresh,
  } = useOfflineQuery(
    `organizer:participants:${user?.id || 'organizer'}:${id}:${filter}:${page}`,
    loadParticipants,
  )

  const participants = data?.participants || []
  const totalCount = data?.totalCount ?? 0
  const filteredCount = data?.filteredCount ?? 0
  const checkedInCount = data?.checkedInCount ?? 0
  const pageCount = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE))
  const attendance = totalCount
    ? Math.round((checkedInCount / totalCount) * 100)
    : 0

  useEffect(() => {
    if (data && page >= pageCount) {
      setPage(pageCount - 1)
    }
  }, [data, page, pageCount])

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
              <strong>{totalCount} inscritos <span>/</span> {checkedInCount} ingresaron</strong>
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
                    onClick={() => {
                      setFilter(value)
                      setPage(0)
                    }}
                    key={value}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {totalCount === 0 ? (
              <EmptyState
                title="Todavía no hay inscritos"
                description="Cuando alguien se registre, sus datos aparecerán aquí."
              />
            ) : filteredCount === 0 ? (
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
                    {participants.map((participant) => (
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
                        <td data-label="Fecha y hora de ingreso">
                          {formatDateTimeEsCo(participant.checked_in_at, 'Sin ingreso')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {filteredCount > 0 && (
              <div className="admin-participants__pagination">
                <p aria-live="polite">
                  Mostrando {participants.length} de {filteredCount}
                  {filter === 'all' ? ' participantes' : ' con este estado'} · Página {page + 1} de {pageCount}
                </p>
                <div className="admin-participants__pagination-actions">
                  <Button
                    variant="secondary"
                    onClick={() => setPage((current) => Math.max(0, current - 1))}
                    disabled={page === 0 || isLoading}
                    aria-label="Ver página anterior de participantes"
                  >
                    Anterior
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
                    disabled={page >= pageCount - 1 || isLoading}
                    aria-label="Ver página siguiente de participantes"
                  >
                    Siguiente
                  </Button>
                </div>
              </div>
            )}
          </section>

        </>
      )}
    </OrganizerLayout>
  )
}

export default AdminParticipantsPage
