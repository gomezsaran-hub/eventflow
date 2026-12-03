const BOGOTA_TIME_ZONE = 'America/Bogota'
const DATE_FORMATTER = new Intl.DateTimeFormat('es-CO', {
  timeZone: BOGOTA_TIME_ZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const TIME_FORMATTER = new Intl.DateTimeFormat('es-CO', {
  timeZone: BOGOTA_TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
})
const DATE_TIME_PARTS_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: BOGOTA_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function formatDateTimeEsCo(value, fallback = 'Fecha por confirmar') {
  if (!value) {
    return fallback
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return fallback
  }

  return `${DATE_FORMATTER.format(date)} · ${TIME_FORMATTER.format(date)}`
}

export function getBogotaDateTimeParts(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return null
  }

  const parts = Object.fromEntries(
    DATE_TIME_PARTS_FORMATTER
      .formatToParts(date)
      .filter(({ type }) => type !== 'literal')
      .map(({ type, value: partValue }) => [type, partValue]),
  )
  const hour24 = Number(parts.hour)
  const hour12 = hour24 % 12 || 12

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hour: String(hour12),
    minute: parts.minute,
    period: hour24 >= 12 ? 'PM' : 'AM',
  }
}

export function createBogotaDateTimeIso(date, hour, minute, period) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !['AM', 'PM'].includes(period)) {
    return null
  }

  const [year, month, day] = date.split('-').map(Number)
  const calendarDate = new Date(Date.UTC(year, month - 1, day))
  if (
    calendarDate.getUTCFullYear() !== year
    || calendarDate.getUTCMonth() !== month - 1
    || calendarDate.getUTCDate() !== day
  ) {
    return null
  }

  const hour12 = Number(hour)
  const minutes = Number(minute)
  if (
    !Number.isInteger(hour12)
    || hour12 < 1
    || hour12 > 12
    || ![0, 15, 30, 45].includes(minutes)
  ) {
    return null
  }

  const hour24 = (hour12 % 12) + (period === 'PM' ? 12 : 0)
  const hourText = String(hour24).padStart(2, '0')
  const minuteText = String(minutes).padStart(2, '0')
  const timestamp = new Date(`${date}T${hourText}:${minuteText}:00-05:00`)

  return Number.isNaN(timestamp.getTime()) ? null : timestamp.toISOString()
}
