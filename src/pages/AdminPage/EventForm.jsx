import { useMemo, useRef, useState } from 'react'
import Alert from '../../components/Alert/Alert.jsx'
import Button from '../../components/Button/Button.jsx'
import FormField from '../../components/FormField/FormField.jsx'
import { venues } from '../../data/venues.js'
import { findStaffByEmail } from '../../services/api/staffService.js'
import {
  createBogotaDateTimeIso,
  formatDateTimeEsCo,
  getBogotaDateTimeParts,
} from '../../utils/dateFormatting.js'
import './AdminPage.css'

const STEPS = [
  'Información básica',
  'Lugar',
  'Fecha y hora',
  'Cupo y equipo de acceso',
  'Revisión y publicar',
]
const MINUTES = ['00', '15', '30', '45']
const ALL_CITIES = 'Todas las ciudades'
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function formatVenueLocation(venue) {
  return `${venue.nombre} — ${venue.direccion}, ${venue.ciudad} (${venue.tipo})`
}

function normalizeSearch(value) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('es-CO')
    .trim()
}

function getInitialValues(event) {
  const matchingVenue = venues.find((venue) => formatVenueLocation(venue) === event?.location)
  const timeParts = event?.starts_at ? getBogotaDateTimeParts(event.starts_at) : null

  return {
    title: event?.title || '',
    description: event?.description || '',
    image_url: event?.image_url || '',
    venueId: matchingVenue?.id || (event?.location ? 'other' : ''),
    customLocation: matchingVenue ? '' : event?.location || '',
    date: timeParts?.date || '',
    hour: timeParts?.hour || '6',
    minute: timeParts?.minute || '00',
    period: timeParts?.period || 'PM',
    capacity: event?.capacity == null ? '' : String(event.capacity),
    staff: (event?.staff_ids || []).map((id) => ({ id, email: '', fullName: '' })),
  }
}

function validateStep(values, step, now = new Date()) {
  const errors = {}

  if (step === 0) {
    const title = values.title.trim()
    const description = values.description.trim()
    const imageUrl = values.image_url.trim()

    if (!title) {
      errors.title = 'Escribe el nombre del evento.'
    } else if (title.length > 120) {
      errors.title = 'El título no puede superar los 120 caracteres.'
    }

    if (!description) {
      errors.description = 'Describe brevemente el evento.'
    } else if (description.length > 3000) {
      errors.description = 'La descripción no puede superar los 3000 caracteres.'
    }

    if (imageUrl) {
      try {
        const url = new URL(imageUrl)
        if (!['http:', 'https:'].includes(url.protocol)) {
          errors.image_url = 'La imagen debe usar una dirección web HTTP o HTTPS.'
        }
      } catch {
        errors.image_url = 'Escribe una dirección web válida para la imagen.'
      }
    }
  }

  if (step === 1) {
    if (values.venueId === 'other') {
      const location = values.customLocation.trim()
      if (!location) {
        errors.customLocation = 'Escribe el nombre y la dirección del lugar.'
      } else if (location.length > 180) {
        errors.customLocation = 'El lugar no puede superar los 180 caracteres.'
      }
    } else if (!venues.some((venue) => venue.id === values.venueId)) {
      errors.venueId = 'Selecciona un lugar del catálogo o elige “Otro lugar”.'
    }
  }

  if (step === 2) {
    const startsAt = createBogotaDateTimeIso(
      values.date,
      values.hour,
      values.minute,
      values.period,
    )
    if (!startsAt) {
      errors.date = 'Selecciona una fecha y una hora válidas.'
    } else if (new Date(startsAt).getTime() <= now.getTime()) {
      errors.date = 'La fecha y hora del evento deben ser futuras en horario de Bogotá.'
    }
  }

  if (step === 3) {
    const capacity = values.capacity.trim()

    if (capacity && (!/^\d+$/.test(capacity) || Number(capacity) < 1 || Number(capacity) > 2147483647)) {
      errors.capacity = 'El aforo debe ser un entero entre 1 y 2.147.483.647.'
    }
  }

  return errors
}

function getFieldStep(fieldName) {
  if (['title', 'description', 'image_url'].includes(fieldName)) {
    return 0
  }
  if (['venueId', 'customLocation'].includes(fieldName)) {
    return 1
  }
  if (['date', 'hour', 'minute', 'period'].includes(fieldName)) {
    return 2
  }
  return 3
}

function EventForm({ event, isOnline, isSaving, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => getInitialValues(event))
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [venueSearch, setVenueSearch] = useState('')
  const [cityFilter, setCityFilter] = useState(ALL_CITIES)
  const [staffEmail, setStaffEmail] = useState('')
  const [isFindingStaff, setIsFindingStaff] = useState(false)
  const [staffLookupError, setStaffLookupError] = useState('')
  const stepHeadingRef = useRef(null)

  const cities = useMemo(
    () => [...new Set(venues.map((venue) => venue.ciudad))]
      .sort((first, second) => first.localeCompare(second, 'es-CO')),
    [],
  )
  const selectedVenue = venues.find((venue) => venue.id === values.venueId)
  const filteredVenues = useMemo(() => {
    const query = normalizeSearch(venueSearch)
    return venues.filter((venue) => {
      const matchesCity = cityFilter === ALL_CITIES || venue.ciudad === cityFilter
      const searchableText = normalizeSearch(
        `${venue.nombre} ${venue.ciudad} ${venue.direccion} ${venue.tipo}`,
      )
      return matchesCity && (!query || searchableText.includes(query))
    })
  }, [cityFilter, venueSearch])
  const venueOptions = selectedVenue && !filteredVenues.some(({ id }) => id === selectedVenue.id)
    ? [selectedVenue, ...filteredVenues]
    : filteredVenues

  function updateField(eventChange) {
    const { name, value } = eventChange.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    setSubmitError('')
  }

  function selectVenue(eventChange) {
    const venueId = eventChange.target.value
    setValues((current) => ({
      ...current,
      venueId,
      customLocation: venueId === 'other' ? current.customLocation : '',
    }))
    setErrors((current) => ({ ...current, venueId: '', customLocation: '' }))
    setSubmitError('')
  }

  async function addStaffByEmail() {
    const email = staffEmail.trim().toLowerCase()
    setStaffLookupError('')

    if (!EMAIL_PATTERN.test(email)) {
      setStaffLookupError('Escribe un correo electrónico válido.')
      return
    }
    if (!isOnline) {
      setStaffLookupError('Conéctate a internet para buscar una cuenta staff.')
      return
    }

    setIsFindingStaff(true)
    try {
      const staffMember = await findStaffByEmail(email)
      if (!staffMember) {
        setStaffLookupError('No encontramos una cuenta staff con ese correo. Verifica la dirección e inténtalo de nuevo.')
        return
      }
      if (values.staff.some((member) => member.id === staffMember.id)) {
        setStaffLookupError('Esa persona ya está asignada a este evento.')
        return
      }

      setValues((current) => ({
        ...current,
        staff: [...current.staff, { ...staffMember, email }],
      }))
      setStaffEmail('')
    } catch (error) {
      setStaffLookupError(error.message)
    } finally {
      setIsFindingStaff(false)
    }
  }

  function removeStaff(id) {
    setValues((current) => ({
      ...current,
      staff: current.staff.filter((member) => member.id !== id),
    }))
  }

  function handleNext() {
    setSubmitError('')
    const stepErrors = validateStep(values, step)
    setErrors((current) => ({ ...current, ...stepErrors }))
    if (Object.keys(stepErrors).length) {
      setSubmitError('Corrige los campos marcados para continuar.')
      return
    }

    setStep((current) => Math.min(current + 1, STEPS.length - 1))
    stepHeadingRef.current?.focus()
  }

  function handleBack() {
    setSubmitError('')
    setStep((current) => Math.max(current - 1, 0))
    stepHeadingRef.current?.focus()
  }

  async function handleSubmit(eventSubmit) {
    eventSubmit.preventDefault()
    setSubmitError('')

    if (!isOnline) {
      setSubmitError('No puedes guardar cambios sin conexión. Conéctate a internet e inténtalo de nuevo.')
      return
    }

    const allErrors = Object.assign(
      {},
      ...STEPS.slice(0, 4).map((_, index) => validateStep(values, index)),
    )
    if (Object.keys(allErrors).length) {
      setErrors(allErrors)
      setStep(getFieldStep(Object.keys(allErrors)[0]))
      setSubmitError('Revisa los campos marcados antes de publicar.')
      return
    }

    const startsAt = createBogotaDateTimeIso(
      values.date,
      values.hour,
      values.minute,
      values.period,
    )
    const location = values.venueId === 'other'
      ? values.customLocation.trim()
      : formatVenueLocation(selectedVenue)
    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      location,
      starts_at: startsAt,
      capacity: values.capacity.trim() ? Number(values.capacity) : null,
      image_url: values.image_url.trim() || null,
      staff_ids: values.staff.map(({ id }) => id),
    }

    try {
      await onSubmit(payload)
    } catch (error) {
      setSubmitError(error.message)
    }
  }

  const reviewDate = createBogotaDateTimeIso(
    values.date,
    values.hour,
    values.minute,
    values.period,
  )
  const reviewLocation = values.venueId === 'other'
    ? values.customLocation.trim()
    : selectedVenue
      ? formatVenueLocation(selectedVenue)
      : 'Selecciona un lugar'

  function renderStep() {
    if (step === 0) {
      return (
        <div className="admin-event-form__step-fields">
          <FormField
            label="Título del evento"
            name="title"
            value={values.title}
            onChange={updateField}
            required
            maxLength={120}
            autoComplete="off"
            hint="Dale un nombre claro. Ej.: Festival Horizonte 2027."
            error={errors.title}
          />
          <FormField
            as="textarea"
            label="Descripción"
            name="description"
            value={values.description}
            onChange={updateField}
            required
            maxLength={3000}
            rows={4}
            hint="Cuenta qué vivirán las personas asistentes. Ej.: música en vivo, arte y gastronomía local."
            error={errors.description}
          />
          <FormField
            label="Imagen (opcional)"
            name="image_url"
            type="url"
            value={values.image_url}
            onChange={updateField}
            placeholder="https://ejemplo.com/mi-evento.jpg"
            hint="Pega un enlace público a la imagen. Ej.: https://ejemplo.com/festival.jpg."
            error={errors.image_url}
          />
        </div>
      )
    }

    if (step === 1) {
      return (
        <div className="admin-event-form__step-fields">
          <p className="admin-event-form__step-help">
            Busca un recinto por nombre o dirección y, si quieres, limita los resultados a una ciudad.
          </p>
          <div className="admin-event-form__venue-filters">
            <FormField
              label="Buscar lugar"
              type="search"
              value={venueSearch}
              onChange={(eventChange) => setVenueSearch(eventChange.target.value)}
              placeholder="Ej.: Movistar Arena"
              hint="Puedes escribir el nombre, la ciudad o una dirección."
            />
            <FormField
              as="select"
              label="Filtrar por ciudad"
              value={cityFilter}
              onChange={(eventChange) => setCityFilter(eventChange.target.value)}
              hint="Elige una ciudad o muestra todos los lugares."
            >
              <option value={ALL_CITIES}>{ALL_CITIES}</option>
              {cities.map((city) => <option value={city} key={city}>{city}</option>)}
            </FormField>
          </div>
          <FormField
            as="select"
            label="Lugar del evento"
            name="venueId"
            value={values.venueId}
            onChange={selectVenue}
            required
            hint="Selecciona un recinto o elige “Otro lugar” para escribirlo."
            error={errors.venueId}
          >
            <option value="">Selecciona un lugar</option>
            {venueOptions.map((venue) => (
              <option value={venue.id} key={venue.id}>
                {venue.nombre} — {venue.ciudad}
              </option>
            ))}
            <option value="other">Otro lugar</option>
          </FormField>
          {filteredVenues.length === 0 && (
            <p className="admin-event-form__no-venues" role="status">
              No encontramos lugares con esa búsqueda. Prueba otra palabra o elige “Otro lugar”.
            </p>
          )}
          {selectedVenue && (
            <div className="admin-event-form__venue-preview">
              <strong>{selectedVenue.nombre}</strong>
              <span>{selectedVenue.tipo}</span>
              <span>{selectedVenue.direccion}, {selectedVenue.ciudad}</span>
            </div>
          )}
          {values.venueId === 'other' && (
            <FormField
              label="Nombre y dirección del lugar"
              name="customLocation"
              value={values.customLocation}
              onChange={updateField}
              required
              maxLength={180}
              placeholder="Ej.: Casa Cultural, Calle 10 #5-20, Tunja"
              hint="Incluye el nombre, la dirección y la ciudad para que asistentes puedan encontrarlo."
              error={errors.customLocation}
            />
          )}
        </div>
      )
    }

    if (step === 2) {
      return (
        <div className="admin-event-form__step-fields">
          <p className="admin-event-form__step-help">
            La fecha y hora se guardan en la zona horaria de Bogotá (America/Bogota, UTC-5).
          </p>
          <FormField
            label="Fecha"
            name="date"
            type="date"
            value={values.date}
            onChange={updateField}
            required
            hint="Elige un día futuro. Ej.: 16 de enero de 2027."
            error={errors.date}
          />
          <fieldset className="admin-event-form__time-group">
            <legend>Hora local de Bogotá</legend>
            <div className="admin-event-form__time-selects">
              <FormField
                as="select"
                label="Hora"
                name="hour"
                value={values.hour}
                onChange={updateField}
                required
                hint="Elige una hora del 1 al 12."
                error={errors.hour}
              >
                {Array.from({ length: 12 }, (_, index) => String(index + 1)).map((hour) => (
                  <option value={hour} key={hour}>{hour}</option>
                ))}
              </FormField>
              <FormField
                as="select"
                label="Minutos"
                name="minute"
                value={values.minute}
                onChange={updateField}
                required
                hint="Intervalos de 15 minutos."
                error={errors.minute}
              >
                {MINUTES.map((minute) => <option value={minute} key={minute}>{minute}</option>)}
              </FormField>
              <FormField
                as="select"
                label="a. m. / p. m."
                name="period"
                value={values.period}
                onChange={updateField}
                required
                hint="Indica mañana o tarde/noche."
                error={errors.period}
              >
                <option value="AM">a. m.</option>
                <option value="PM">p. m.</option>
              </FormField>
            </div>
          </fieldset>
        </div>
      )
    }

    if (step === 3) {
      return (
        <div className="admin-event-form__step-fields">
          <FormField
            label="Aforo (opcional)"
            name="capacity"
            type="number"
            min="1"
            max="2147483647"
            step="1"
            value={values.capacity}
            onChange={updateField}
            placeholder="Ej.: 250"
            hint="Déjalo vacío si no quieres definir un límite."
            error={errors.capacity}
          />
          <FormField
            label="Correo de la persona de staff"
            type="email"
            value={staffEmail}
            onChange={(eventChange) => {
              setStaffEmail(eventChange.target.value)
              setStaffLookupError('')
            }}
            placeholder="acceso@ejemplo.com"
            hint="Ej.: acceso@ejemplo.com. La cuenta debe tener el rol staff asignado por un administrador."
          />
          <div className="admin-event-form__staff-add">
            <Button
              type="button"
              variant="secondary"
              onClick={addStaffByEmail}
              loading={isFindingStaff}
              disabled={!isOnline}
            >
              Buscar y agregar staff
            </Button>
          </div>
          {staffLookupError && (
            <Alert variant="error" title="No se pudo agregar al staff">
              {staffLookupError}
            </Alert>
          )}
          {values.staff.length === 0 ? (
            <p className="admin-event-form__no-staff">Todavía no has asignado personas al equipo de acceso.</p>
          ) : (
            <ul className="admin-event-form__staff-list" aria-label="Equipo de acceso asignado">
              {values.staff.map((member) => (
                <li key={member.id}>
                  <span>
                    {member.fullName
                      ? `${member.fullName}${member.email ? ` · ${member.email}` : ''}`
                      : member.email || `Staff asignado · ${member.id.slice(0, 8)}…`}
                  </span>
                  <button
                    className="admin-event-form__remove-staff"
                    type="button"
                    onClick={() => removeStaff(member.id)}
                    disabled={isSaving || isFindingStaff}
                    aria-label={`Quitar ${member.fullName || member.email || 'persona staff'}`}
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )
    }

    return (
      <div className="admin-event-form__review">
        <p className="admin-event-form__step-help">
          Revisa la información antes de {event ? 'guardar los cambios' : 'publicar el evento'}.
        </p>
        <dl className="admin-event-form__summary">
          <div>
            <dt>Evento</dt>
            <dd>{values.title.trim() || 'Sin título'}</dd>
          </div>
          <div>
            <dt>Descripción</dt>
            <dd>{values.description.trim() || 'Sin descripción'}</dd>
          </div>
          <div>
            <dt>Lugar</dt>
            <dd>{reviewLocation || 'Selecciona un lugar'}</dd>
          </div>
          <div>
            <dt>Fecha y hora</dt>
            <dd>{reviewDate ? formatDateTimeEsCo(reviewDate) : 'Completa la fecha y hora'}</dd>
          </div>
          <div>
            <dt>Aforo</dt>
            <dd>{values.capacity.trim() ? `${values.capacity} personas` : 'Sin límite definido'}</dd>
          </div>
          <div>
            <dt>Equipo de acceso</dt>
            <dd>
              {values.staff.length
                ? values.staff
                  .map((member) => member.fullName || member.email || `Staff · ${member.id.slice(0, 8)}…`)
                  .join(', ')
                : 'No has asignado staff'}
            </dd>
          </div>
          {values.image_url.trim() && (
            <div>
              <dt>Imagen</dt>
              <dd><a href={values.image_url.trim()} target="_blank" rel="noreferrer">Ver imagen</a></dd>
            </div>
          )}
        </dl>
        <Alert variant="info">
          {event
            ? 'Al guardar, los asistentes verán los datos actualizados del evento.'
            : 'Al publicar, los asistentes podrán descubrir e inscribirse a este evento.'}
        </Alert>
      </div>
    )
  }

  return (
    <section className="admin-event-form" id="event-form" aria-labelledby="event-form-title">
      <header className="admin-event-form__header">
        <div>
          <p className="admin-event-form__eyebrow">{event ? 'EDITAR EVENTO' : 'NUEVO EVENTO'}</p>
          <h2 id="event-form-title" ref={stepHeadingRef} tabIndex="-1">
            {event ? 'Actualiza los detalles' : 'Crea tu evento'}
          </h2>
        </div>
        <Button variant="secondary" onClick={onCancel} disabled={isSaving || isFindingStaff}>
          Cancelar
        </Button>
      </header>

      <div className="admin-event-form__progress" aria-label="Progreso del formulario">
        <div className="admin-event-form__progress-copy">
          <span>Paso {step + 1} de {STEPS.length}</span>
          <strong>{STEPS[step]}</strong>
        </div>
        <div
          className="admin-event-form__progress-track"
          role="progressbar"
          aria-valuemin="1"
          aria-valuemax={STEPS.length}
          aria-valuenow={step + 1}
          aria-label={`Paso ${step + 1} de ${STEPS.length}`}
        >
          <span style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
        <ol className="admin-event-form__steps">
          {STEPS.map((stepName, index) => (
            <li
              className={[
                index === step ? 'admin-event-form__step--current' : '',
                index < step ? 'admin-event-form__step--complete' : '',
              ].filter(Boolean).join(' ')}
              aria-current={index === step ? 'step' : undefined}
              key={stepName}
            >
              <span>{index + 1}</span>
              <span>{stepName}</span>
            </li>
          ))}
        </ol>
      </div>

      {!isOnline && (
        <Alert variant="warning" title="Sin conexión">
          Puedes completar el formulario, pero no guardar cambios hasta recuperar la conexión.
        </Alert>
      )}
      {submitError && (
        <Alert variant="error" title="Revisa el formulario">
          {submitError}
        </Alert>
      )}

      <form className="admin-event-form__fields" onSubmit={handleSubmit} noValidate>
        {renderStep()}
        <div className="admin-event-form__actions">
          {step > 0 && (
            <Button variant="secondary" onClick={handleBack} disabled={isSaving || isFindingStaff}>
              Volver
            </Button>
          )}
          <Button variant="secondary" onClick={onCancel} disabled={isSaving || isFindingStaff}>
            Cancelar
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={handleNext} disabled={isSaving || isFindingStaff}>
              Continuar
            </Button>
          ) : (
            <Button type="submit" loading={isSaving} disabled={!isOnline}>
              {event ? 'Guardar cambios' : 'Publicar evento'}
            </Button>
          )}
        </div>
      </form>
    </section>
  )
}

export default EventForm
