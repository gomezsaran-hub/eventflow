import { useEffect, useState } from 'react'
import Alert from '../../components/Alert/Alert.jsx'
import Button from '../../components/Button/Button.jsx'
import ConnectionIndicator from '../../components/ConnectionIndicator/ConnectionIndicator.jsx'
import EventCard from '../../components/EventCard/EventCard.jsx'
import './HomePage.css'

const featuredEvents = [
  {
    id: 'festival-horizonte',
    title: 'Festival Horizonte',
    category: 'Música',
    description: 'Una noche para descubrir nuevos sonidos, artistas y escenarios.',
    location: 'Parque Norte · Medellín',
    starts_at: '2027-01-16T18:00:00-05:00',
    capacity: 1200,
  },
  {
    id: 'sabores-locales',
    title: 'Sabores de nuestra tierra',
    category: 'Gastronomía',
    description: 'Cocina local, productores independientes y encuentros alrededor de la mesa.',
    location: 'Plaza de la Aduana · Cartagena',
    starts_at: '2027-01-23T12:00:00-05:00',
    capacity: 600,
  },
  {
    id: 'encuentro-creativo',
    title: 'Encuentro creativo',
    category: 'Comunidad',
    description: 'Ideas, talleres y conversaciones para quienes crean lo que viene.',
    location: 'Centro de Convenciones · Cali',
    starts_at: '2027-02-06T09:30:00-05:00',
    capacity: 350,
  },
]

function HomePage() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )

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

        <div className="home-hero__visual" aria-label="Una entrada para tu próximo evento">
          <div className="home-hero__glow" />
          <div className="home-hero__ticket">
            <div className="home-hero__ticket-top">
              <span className="home-hero__ticket-mark" aria-hidden="true">EF</span>
              <span>EVENTFLOW · LIVE</span>
            </div>
            <div className="home-hero__ticket-art" aria-hidden="true">
              <span>HORIZONTE</span>
              <span className="home-hero__ticket-sun" />
              <span className="home-hero__ticket-wave home-hero__ticket-wave--one" />
              <span className="home-hero__ticket-wave home-hero__ticket-wave--two" />
            </div>
            <div className="home-hero__ticket-info">
              <div>
                <span>PRÓXIMO EVENTO</span>
                <strong>Festival Horizonte</strong>
              </div>
              <span className="home-hero__ticket-date">16 ENE</span>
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
          <span className="home-events__count">03 eventos destacados</span>
        </div>

        <Alert variant="info" className="home-page__preview-note">
          Estos eventos son contenido de muestra para revisar el diseño; la conexión de datos se
          integrará en los siguientes pasos.
        </Alert>

        <div className="home-events__grid">
          {featuredEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      </section>
    </div>
  )
}

export default HomePage
