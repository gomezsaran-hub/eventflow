import { useCallback, useEffect, useMemo, useState } from 'react'
import Alert from '../../components/Alert/Alert.jsx'
import Button from '../../components/Button/Button.jsx'
import ConnectionIndicator from '../../components/ConnectionIndicator/ConnectionIndicator.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import ErrorState from '../../components/ErrorState/ErrorState.jsx'
import EventCard from '../../components/EventCard/EventCard.jsx'
import FormField from '../../components/FormField/FormField.jsx'
import LoadingState from '../../components/LoadingState/LoadingState.jsx'
import useOfflineQuery from '../../hooks/useOfflineQuery.js'
import { getEvents } from '../../services/api/eventsService.js'
import { EVENTS_CACHE_KEY } from '../../storage/eventFlowStorage.js'
import './HomePage.css'

function normalizeText(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
}

function HomePage() {
  const [searchText, setSearchText] = useState('')
  const [isOnline, setIsOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )
  const loadEvents = useCallback(() => getEvents(), [])
  const { data: events, isLoading, errorMessage, isStale, refresh } = useOfflineQuery(
    EVENTS_CACHE_KEY,
    loadEvents,
  )

  const filteredEvents = useMemo(() => {
    const search = normalizeText(searchText.trim())
    if (!search) {
      return events || []
    }

    return (events || []).filter((event) =>
      normalizeText(`${event.title} ${event.description} ${event.location}`).includes(search),
    )
  }, [events, searchText])

  function scrollToEvents() {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    document.getElementById('eventos')?.scrollIntoView({ behavior })
  }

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

  return (
    <div className="home-page">
      <title>EventFlow · Descubre tu próximo evento</title>

      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero__content">
          <div className="home-hero__eyebrow">
            <span className="home-hero__eyebrow-dot" aria-hidden="true" />
            El ritmo de tu evento empieza en la entrada
          </div>
          <h1 id="home-title">
            Los mejores planes
            <span> empiezan aquí.</span>
          </h1>
          <p className="home-hero__description">
            Encuentra eventos que te mueven. Inscríbete en segundos y lleva tu entrada digital
            siempre contigo.
          </p>
          <div className="home-hero__actions">
            <Button onClick={scrollToEvents}>
              Explorar eventos <span aria-hidden="true">→</span>
            </Button>
            <ConnectionIndicator isOnline={isOnline} />
          </div>
        </div>

        <div className="home-hero__visual" aria-label="Tu próxima entrada de EventFlow">
          <div className="home-hero__glow" />
          <div className="home-hero__ticket">
            <div className="home-hero__ticket-top">
              <span className="home-hero__ticket-mark" aria-hidden="true">EF</span>
              <span>EVENTFLOW · LIVE</span>
            </div>
            <div className="home-hero__ticket-art" aria-hidden="true">
              <span>VIVE EL MOMENTO</span>
              <span className="home-hero__ticket-sun" />
              <span className="home-hero__ticket-wave home-hero__ticket-wave--one" />
              <span className="home-hero__ticket-wave home-hero__ticket-wave--two" />
            </div>
            <div className="home-hero__ticket-info">
              <div>
                <span>TU PRÓXIMO PLAN</span>
                <strong>Una experiencia única</strong>
              </div>
              <span className="home-hero__ticket-date">EVENTO</span>
            </div>
            <div className="home-hero__ticket-perforation" />
          </div>
          <div className="home-hero__floating-note">
            <span className="home-hero__floating-icon" aria-hidden="true">✓</span>
            Tu entrada, lista para disfrutar
          </div>
        </div>
      </section>

      <section className="home-events" id="eventos" aria-labelledby="events-title">
        <div className="home-events__heading">
          <div>
            <p className="home-section-kicker">Hechos para compartir</p>
            <h2 id="events-title">Encuentra tu próximo plan</h2>
          </div>
          <div className="home-events__tools">
            {events && (
              <span className="home-events__count">
                {events.length} {events.length === 1 ? 'evento' : 'eventos'}
              </span>
            )}
            <Button variant="secondary" onClick={refresh} loading={isLoading}>
              Actualizar
            </Button>
          </div>
        </div>

        <div className="home-events__search">
          <FormField
            label="Buscar eventos"
            name="event-search"
            type="search"
            placeholder="Nombre, descripción o lugar"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </div>

        {isStale && events && (
          <Alert variant="warning" title="Datos posiblemente desactualizados">
            {errorMessage || 'Se muestran los últimos eventos guardados en este dispositivo.'}
          </Alert>
        )}

        {isLoading && !events && <LoadingState label="Cargando eventos" lines={4} />}

        {errorMessage && !events && (
          <ErrorState message={errorMessage} onRetry={refresh} retrying={isLoading} />
        )}

        {events && filteredEvents.length === 0 && (
          <EmptyState
            title={searchText ? 'No encontramos eventos' : 'Todavía no hay eventos'}
            description={
              searchText
                ? 'Prueba con otro nombre, descripción o lugar.'
                : 'Cuando se publiquen eventos, aparecerán aquí.'
            }
            actionLabel={searchText ? 'Limpiar búsqueda' : undefined}
            onAction={searchText ? () => setSearchText('') : undefined}
          />
        )}

        {filteredEvents.length > 0 && (
          <div className="home-events__grid">
            {filteredEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default HomePage
