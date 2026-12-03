import { useCallback } from 'react'
import { Link, useNavigate } from 'react-router'
import Alert from '../../components/Alert/Alert.jsx'
import Button from '../../components/Button/Button.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import ErrorState from '../../components/ErrorState/ErrorState.jsx'
import LoadingState from '../../components/LoadingState/LoadingState.jsx'
import StaleDataAlert from '../../components/StaleDataAlert/StaleDataAlert.jsx'
import TicketCard from '../../components/TicketCard/TicketCard.jsx'
import useOfflineQuery from '../../hooks/useOfflineQuery.js'
import { useAuth } from '../../state/AuthContext.jsx'
import { getMyTickets } from '../../services/api/ticketsService.js'
import { getItem } from '../../storage/localStorageService.js'
import { getTicketsCacheKey, saveTicketsForUser } from '../../storage/eventFlowStorage.js'
import './MyTicketsPage.css'

function MyTicketsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const cacheKey = getTicketsCacheKey(user.id)
  const loadTickets = useCallback(() => getMyTickets(), [])
  const getCachedData = useCallback(() => getItem(cacheKey), [cacheKey])
  const saveCachedData = useCallback(
    (tickets) => saveTicketsForUser(user.id, tickets),
    [user.id],
  )
  const {
    data: tickets,
    isLoading,
    errorMessage,
    isStale,
    refresh,
  } = useOfflineQuery(cacheKey, loadTickets, { getCachedData, saveCachedData })

  return (
    <section className="my-tickets-page" aria-labelledby="my-tickets-title">
      <title>Mis entradas · EventFlow</title>
      <div className="my-tickets-page__heading">
        <div>
          <p className="home-section-kicker">LISTAS PARA DISFRUTAR</p>
          <h1 id="my-tickets-title">Mis entradas</h1>
          <p>Encuentra tus entradas digitales y tenlas a mano cuando llegues al evento.</p>
        </div>
        <Button variant="secondary" onClick={refresh} loading={isLoading}>
          Actualizar
        </Button>
      </div>

      {isStale && tickets && <StaleDataAlert message={errorMessage} />}
      {tickets && tickets.length > 0 && !navigator.onLine && (
        <Alert variant="info">
          Tus entradas guardadas están disponibles sin conexión en este dispositivo.
        </Alert>
      )}
      {isLoading && !tickets && <LoadingState label="Cargando tus entradas" lines={4} />}
      {errorMessage && !tickets && (
        <ErrorState message={errorMessage} onRetry={refresh} retrying={isLoading} />
      )}
      {tickets && tickets.length === 0 && (
        <EmptyState
          title="Todavía no tienes entradas"
          description="Cuando te inscribas a un evento, tu entrada aparecerá aquí."
          actionLabel="Explorar eventos"
          onAction={() => navigate('/')}
        />
      )}
      {tickets && tickets.length > 0 && (
        <div className="my-tickets-page__list">
          {tickets.map((ticket) => <TicketCard key={ticket.id} ticket={ticket} />)}
        </div>
      )}

      <Link className="my-tickets-page__browse" to="/">
        Explorar eventos <span aria-hidden="true">→</span>
      </Link>
    </section>
  )
}

export default MyTicketsPage
