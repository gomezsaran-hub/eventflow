import { useState } from 'react'
import Alert from '../../components/Alert/Alert.jsx'
import Button from '../../components/Button/Button.jsx'
import FormField from '../../components/FormField/FormField.jsx'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function toLocalDateTime(value) {
  if (!value) {
    return ''
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return localDate.toISOString().slice(0, 16)
}

function getInitialValues(event) {
  return {
    title: event?.title || '',
    description: event?.description || '',
    location: event?.location || '',
    starts_at: toLocalDateTime(event?.starts_at),
    capacity: event?.capacity == null ? '' : String(event.capacity),
    image_url: event?.image_url || '',
    staff_ids: (event?.staff_ids || []).join('\n'),
  }
}

function validate(values) {
  const errors = {}
  const title = values.title.trim()
  const description = values.description.trim()
  const location = values.location.trim()
  const capacity = values.capacity.trim()
  const imageUrl = values.image_url.trim()
  const staffIds = values.staff_ids
    .split(/[\n,;]+/)
    .map((id) => id.trim())
    .filter(Boolean)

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

  if (!location) {
    errors.location = 'Indica el lugar del evento.'
  } else if (location.length > 180) {
    errors.location = 'El lugar no puede superar los 180 caracteres.'
  }

  if (!values.starts_at || Number.isNaN(new Date(values.starts_at).getTime())) {
    errors.starts_at = 'Indica una fecha y hora válidas.'
  }

  if (capacity && (!/^\d+$/.test(capacity) || Number(capacity) < 1 || Number(capacity) > 2147483647)) {
    errors.capacity = 'El aforo debe ser un entero entre 1 y 2.147.483.647.'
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

  const invalidStaffIds = staffIds.filter((id) => !UUID_PATTERN.test(id))
  if (invalidStaffIds.length) {
    errors.staff_ids = 'Cada identificador debe ser un UUID válido. Pega uno por línea.'
  } else if (new Set(staffIds).size !== staffIds.length) {
    errors.staff_ids = 'Hay UUID repetidos. Deja cada integrante de staff una sola vez.'
  }

  return {
    errors,
    staffIds,
    payload: {
      title,
      description,
      location,
      starts_at: values.starts_at ? new Date(values.starts_at).toISOString() : '',
      capacity: capacity ? Number(capacity) : null,
      image_url: imageUrl || null,
      staff_ids: staffIds,
    },
  }
}

function EventForm({ event, isOnline, isSaving, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => getInitialValues(event))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')

  function updateField(eventChange) {
    const { name, value } = eventChange.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    setSubmitError('')
  }

  async function handleSubmit(eventSubmit) {
    eventSubmit.preventDefault()
    setSubmitError('')

    if (!isOnline) {
      setSubmitError('No puedes guardar cambios sin conexión. Conéctate a internet e inténtalo de nuevo.')
      return
    }

    const validation = validate(values)
    setErrors(validation.errors)
    if (Object.keys(validation.errors).length) {
      setSubmitError('Revisa los campos marcados antes de guardar.')
      return
    }

    try {
      await onSubmit(validation.payload)
    } catch (error) {
      setSubmitError(error.message)
    }
  }

  return (
    <section className="admin-event-form" id="event-form" aria-labelledby="event-form-title">
      <header className="admin-event-form__header">
        <div>
          <p className="admin-event-form__eyebrow">{event ? 'EDITAR EVENTO' : 'NUEVO EVENTO'}</p>
          <h2 id="event-form-title">{event ? 'Actualiza los detalles' : 'Crea tu evento'}</h2>
        </div>
        <Button variant="secondary" onClick={onCancel} disabled={isSaving}>
          Cancelar
        </Button>
      </header>

      {!isOnline && (
        <Alert variant="warning" title="Sin conexión">
          No puedes guardar cambios mientras estés sin conexión. Tus datos cargados siguen disponibles.
        </Alert>
      )}
      {submitError && (
        <Alert variant="error" title="No se pudo guardar el evento">
          {submitError}
        </Alert>
      )}

      <form className="admin-event-form__fields" onSubmit={handleSubmit} noValidate>
        <FormField
          label="Título del evento"
          name="title"
          value={values.title}
          onChange={updateField}
          required
          maxLength={120}
          autoComplete="off"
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
          error={errors.description}
        />
        <FormField
          label="Lugar"
          name="location"
          value={values.location}
          onChange={updateField}
          required
          maxLength={180}
          error={errors.location}
        />
        <div className="admin-event-form__row">
          <FormField
            label="Fecha y hora"
            name="starts_at"
            type="datetime-local"
            value={values.starts_at}
            onChange={updateField}
            required
            error={errors.starts_at}
          />
          <FormField
            label="Aforo (opcional)"
            name="capacity"
            type="number"
            min="1"
            max="2147483647"
            step="1"
            value={values.capacity}
            onChange={updateField}
            hint="Déjalo vacío si no quieres definir un límite."
            error={errors.capacity}
          />
        </div>
        <FormField
          label="Imagen (opcional)"
          name="image_url"
          type="url"
          value={values.image_url}
          onChange={updateField}
          placeholder="https://ejemplo.com/imagen.jpg"
          error={errors.image_url}
        />
        <FormField
          as="textarea"
          label="Asignar staff"
          name="staff_ids"
          value={values.staff_ids}
          onChange={updateField}
          rows={3}
          hint="Pega el UUID de cada persona con rol staff, uno por línea. También puedes separarlos con comas."
          error={errors.staff_ids}
        />
        <div className="admin-event-form__actions">
          <Button type="submit" loading={isSaving} disabled={!isOnline}>
            {event ? 'Guardar cambios' : 'Crear evento'}
          </Button>
          <Button variant="secondary" onClick={onCancel} disabled={isSaving}>
            Cancelar
          </Button>
        </div>
      </form>
    </section>
  )
}

export default EventForm
