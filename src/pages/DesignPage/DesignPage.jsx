import { useState } from 'react'
import Alert from '../../components/Alert/Alert.jsx'
import Button from '../../components/Button/Button.jsx'
import ConnectionIndicator from '../../components/ConnectionIndicator/ConnectionIndicator.jsx'
import EmptyState from '../../components/EmptyState/EmptyState.jsx'
import ErrorState from '../../components/ErrorState/ErrorState.jsx'
import EventCard from '../../components/EventCard/EventCard.jsx'
import FormField from '../../components/FormField/FormField.jsx'
import LoadingState from '../../components/LoadingState/LoadingState.jsx'
import NavBar from '../../components/NavBar/NavBar.jsx'
import StarRating from '../../components/StarRating/StarRating.jsx'
import TicketCard from '../../components/TicketCard/TicketCard.jsx'
import Toast from '../../components/Toast/Toast.jsx'
import './DesignPage.css'

const sampleEvent = {
  id: 'muestra-evento',
  title: 'Festival Horizonte',
  category: 'Música en vivo',
  description: 'Una noche para descubrir nuevos sonidos y compartir bajo las estrellas.',
  location: 'Parque Norte · Medellín',
  starts_at: '2027-01-16T18:00:00-05:00',
  capacity: 1200,
}

const sampleTicket = {
  id: 'muestra-entrada',
  status: 'not_used',
  event: sampleEvent,
}

function DesignSection({ title, description, children, className = '' }) {
  return (
    <section className={`design-section ${className}`.trim()}>
      <div className="design-section__heading">
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {children}
    </section>
  )
}

function DesignPage() {
  const [role, setRole] = useState('attendee')
  const [rating, setRating] = useState(4)
  const [isOnline, setIsOnline] = useState(true)
  const [toastOpen, setToastOpen] = useState(true)
  const [retryCount, setRetryCount] = useState(0)

  return (
    <div className="design-page">
      <title>Sistema de diseño · EventFlow</title>

      <header className="design-page__hero">
        <span className="design-page__kicker">EVENTFLOW · UI KIT</span>
        <h1>Sistema de diseño</h1>
        <p>
          Componentes y estados base de EventFlow. Esta página temporal sirve para revisar
          visualmente la interfaz antes de construir los flujos.
        </p>
        <div className="design-page__hero-meta">
          <span><span className="design-page__hero-dot" /> Mobile-first</span>
          <span>CSS estándar</span>
          <span>Accesible por teclado</span>
        </div>
      </header>

      <DesignSection
        title="Paleta y tokens"
        description="Neutros cálidos, tinta azul profunda y coral energético para dar identidad."
      >
        <div className="design-swatches">
          {[
            { label: 'Coral principal', token: '--color-primary', value: '#B9382A' },
            { label: 'Acento', token: '--color-accent', value: '#F27B55' },
            { label: 'Tinta', token: '--color-text', value: '#192437' },
            { label: 'Fondo', token: '--color-background', value: '#F7F7F5' },
            { label: 'Éxito', token: '--color-success', value: '#16764D' },
            { label: 'Advertencia', token: '--color-warning', value: '#9A5700' },
          ].map(({ label, token, value }) => (
            <div className="design-swatch" key={token}>
              <span className="design-swatch__color" style={{ backgroundColor: `var(${token})` }} />
              <span className="design-swatch__label">{label}</span>
              <code>{value}</code>
            </div>
          ))}
        </div>
        <div className="design-type-sample">
          <p>Tipografía de sistema</p>
          <strong>Tu próximo gran plan empieza aquí.</strong>
        </div>
      </DesignSection>

      <DesignSection
        title="Botones"
        description="Variantes, carga y estado deshabilitado. Todos tienen un área táctil mínima de 44 px."
      >
        <div className="design-row">
          <Button>Continuar</Button>
          <Button variant="secondary">Ver detalles</Button>
          <Button variant="danger">Cancelar evento</Button>
          <Button variant="ghost">Acción secundaria</Button>
          <Button loading>Guardando</Button>
          <Button disabled>Deshabilitado</Button>
        </div>
      </DesignSection>

      <DesignSection title="Campos de formulario" description="Etiquetas asociadas, ayuda, requerido y error visible.">
        <div className="design-form-grid">
          <FormField
            label="Nombre del evento"
            name="event-name"
            placeholder="Ej. Festival Horizonte"
            required
            hint="Usa un nombre claro y fácil de encontrar."
          />
          <FormField
            label="Correo electrónico"
            name="email"
            type="email"
            placeholder="nombre@correo.com"
            error="Ingresa un correo electrónico válido."
            defaultValue="correo-invalido"
          />
          <FormField label="Categoría" name="category" as="select" defaultValue="musica">
            <option value="musica">Música</option>
            <option value="gastronomia">Gastronomía</option>
            <option value="comunidad">Comunidad</option>
          </FormField>
          <FormField
            label="Descripción"
            name="description"
            as="textarea"
            placeholder="Cuéntale a las personas qué hace especial este evento."
          />
        </div>
      </DesignSection>

      <DesignSection title="Alertas y notificaciones" description="Mensajes de estado con texto además de color.">
        <div className="design-alert-stack">
          <Alert variant="success" title="Inscripción confirmada">
            Tu entrada ya está lista para consultar.
          </Alert>
          <Alert variant="warning" title="Conexión inestable">
            Los datos que ves podrían estar desactualizados.
          </Alert>
          <Alert variant="error" title="No se pudo guardar">
            Revisa tu conexión e inténtalo de nuevo.
          </Alert>
          <div className="design-row">
            <Button variant="secondary" onClick={() => setToastOpen(true)}>
              Mostrar Toast
            </Button>
            <span className="design-muted">El aviso flotante se puede cerrar.</span>
          </div>
        </div>
        <Toast
          open={toastOpen}
          duration={0}
          onClose={() => setToastOpen(false)}
          title="Cambios guardados"
        >
          Tu información se actualizó correctamente.
        </Toast>
      </DesignSection>

      <DesignSection title="Estados de pantalla" description="Loading, vacío y error para evitar pantallas en blanco.">
        <div className="design-state-grid">
          <div className="design-state-card">
            <h3>Cargando</h3>
            <LoadingState label="Cargando eventos" />
          </div>
          <div className="design-state-card">
            <h3>Vacío</h3>
            <EmptyState
              title="Aún no tienes entradas"
              description="Cuando te inscribas a un evento, tu entrada aparecerá aquí."
              actionLabel="Explorar eventos"
              onAction={() => setToastOpen(true)}
            />
          </div>
          <div className="design-state-card">
            <h3>Error y reintento</h3>
            <ErrorState
              title="No se pudieron cargar tus entradas"
              message={retryCount ? `Reintento de demostración: ${retryCount}.` : 'Comprueba tu conexión e inténtalo otra vez.'}
              onRetry={() => setRetryCount((count) => count + 1)}
            />
          </div>
        </div>
      </DesignSection>

      <DesignSection title="Conectividad" description="La interfaz informa el estado de red con texto y señal visual.">
        <div className="design-row">
          <ConnectionIndicator isOnline={isOnline} />
          <Button variant="secondary" onClick={() => setIsOnline((online) => !online)}>
            Simular {isOnline ? 'sin conexión' : 'conexión'}
          </Button>
        </div>
      </DesignSection>

      <DesignSection title="Navegación por rol" description="La barra adapta sus opciones y conserva el diseño táctil en móvil.">
        <div className="design-nav-control">
          <FormField
            label="Previsualizar como"
            name="preview-role"
            as="select"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            <option value="attendee">Asistente</option>
            <option value="organizer">Organizador</option>
            <option value="staff">Staff de acceso</option>
          </FormField>
        </div>
        <NavBar role={role} preview />
      </DesignSection>

      <DesignSection title="Tarjetas de evento y entrada" description="Tarjetas reutilizables con información adaptable por props.">
        <div className="design-card-grid">
          <EventCard event={sampleEvent} />
          <div className="design-ticket-stack">
            <TicketCard ticket={sampleTicket} />
            <TicketCard ticket={{ ...sampleTicket, id: 'entrada-usada', status: 'used' }} />
          </div>
        </div>
      </DesignSection>

      <DesignSection title="Valoración" description="Control de cinco estrellas operable con teclado.">
        <div className="design-rating-panel">
          <StarRating value={rating} onChange={setRating} />
          <StarRating value={5} readOnly label="Valoración recibida" />
        </div>
      </DesignSection>
    </div>
  )
}

export default DesignPage
