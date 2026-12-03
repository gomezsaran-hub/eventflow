import { getSupabaseClient } from '../../lib/supabaseClient.js'

const TABLE_NAME = 'tickets'
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MY_TICKETS_LIMIT = 100
const PARTICIPANTS_PAGE_SIZE = 50

async function getAuthenticatedUser(supabase, actionDescription) {
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error) {
    throw new Error(`No se pudo verificar la sesión: ${error.message}`)
  }
  if (!user) {
    throw new Error(`Debes iniciar sesión para ${actionDescription}.`)
  }

  return user
}

async function getAuthenticatedUserId(supabase, actionDescription) {
  const user = await getAuthenticatedUser(supabase, actionDescription)
  return user.id
}

export async function registerForEvent(eventId, attendeeName, attendeeEmail) {
  const supabase = getSupabaseClient()
  const userId = await getAuthenticatedUserId(supabase, 'inscribirte')
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert({
      event_id: eventId,
      user_id: userId,
      attendee_name: attendeeName,
      attendee_email: attendeeEmail,
    })
    .select()
    .single()

  if (error) {
    const registrationError = new Error(
      error.code === '23505'
        ? 'Ya tienes una entrada para este evento.'
        : `No se pudo completar la inscripción: ${error.message}`,
    )
    registrationError.code = error.code
    throw registrationError
  }

  return data
}

export async function findMyTicketForEvent(eventId) {
  const supabase = getSupabaseClient()
  const userId = await getAuthenticatedUserId(supabase, 'buscar tu entrada')
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*, event:events(*)')
    .eq('event_id', eventId)
    .eq('user_id', userId)
    .maybeSingle()

  if (error) {
    throw new Error(`No se pudo buscar tu entrada: ${error.message}`)
  }

  return data
}

export async function getMyTicket(ticketId) {
  const supabase = getSupabaseClient()
  const userId = await getAuthenticatedUserId(supabase, 'consultar tu entrada')
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*, event:events(*)')
    .eq('id', ticketId)
    .eq('user_id', userId)
    .single()

  if (error) {
    throw new Error(`No se pudo cargar la entrada: ${error.message}`)
  }

  return data
}

export async function getMyTickets() {
  const supabase = getSupabaseClient()
  const userId = await getAuthenticatedUserId(supabase, 'consultar tus entradas')
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*, event:events(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(MY_TICKETS_LIMIT)

  if (error) {
    throw new Error(`No se pudieron cargar tus entradas: ${error.message}`)
  }

  return data
}

export async function getOrganizerEventParticipants(
  eventId,
  { page = 0, pageSize = PARTICIPANTS_PAGE_SIZE, status = 'all' } = {},
) {
  const supabase = getSupabaseClient()
  const user = await getAuthenticatedUser(supabase, 'consultar los participantes')
  if (user.app_metadata?.role !== 'organizer') {
    throw new Error('Debes iniciar sesión como organizador para consultar los participantes.')
  }
  if (!['all', 'not_used', 'used'].includes(status)) {
    throw new Error('El filtro de estado de entrada no es válido.')
  }

  const safePage = Math.max(0, Math.floor(page))
  const safePageSize = Math.min(100, Math.max(1, Math.floor(pageSize)))

  const { data: event, error: eventError } = await supabase
    .from('events')
    .select('id, title')
    .eq('id', eventId)
    .eq('organizer_id', user.id)
    .maybeSingle()

  if (eventError) {
    throw new Error(`No se pudo verificar el evento: ${eventError.message}`)
  }
  if (!event) {
    throw new Error('No encontramos este evento entre los que organizas.')
  }

  let participantsQuery = supabase
    .from(TABLE_NAME)
    .select('id, attendee_name, attendee_email, status, checked_in_at, created_at', {
      count: 'exact',
    })
    .eq('event_id', eventId)
    .order('created_at', { ascending: true })
    .range(safePage * safePageSize, (safePage + 1) * safePageSize - 1)

  if (status !== 'all') {
    participantsQuery = participantsQuery.eq('status', status)
  }

  const checkedInCountQuery = supabase
    .from(TABLE_NAME)
    .select('id', { count: 'exact', head: true })
    .eq('event_id', eventId)
    .eq('status', 'used')

  const totalCountQuery = status === 'all'
    ? Promise.resolve(null)
    : supabase
      .from(TABLE_NAME)
      .select('id', { count: 'exact', head: true })
      .eq('event_id', eventId)

  const [
    { data: participants, error, count: filteredCount },
    { count: checkedInCount, error: checkedInCountError },
    totalCountResponse,
  ] = await Promise.all([
    participantsQuery,
    checkedInCountQuery,
    totalCountQuery,
  ])

  if (error) {
    throw new Error(`No se pudieron cargar los participantes: ${error.message}`)
  }
  if (checkedInCountError) {
    throw new Error(`No se pudo calcular la asistencia: ${checkedInCountError.message}`)
  }
  if (totalCountResponse?.error) {
    throw new Error(`No se pudo contar el total de participantes: ${totalCountResponse.error.message}`)
  }

  return {
    event,
    participants,
    totalCount: status === 'all' ? filteredCount : totalCountResponse.count,
    filteredCount,
    checkedInCount,
    page: safePage,
    pageSize: safePageSize,
  }
}

export async function checkInTicket(qrCode, eventId) {
  if (!navigator.onLine) {
    throw new Error('Sin conexión: no se puede validar, reintenta cuando vuelva la red.')
  }

  const normalizedQrCode = String(qrCode || '').trim()
  if (!UUID_PATTERN.test(normalizedQrCode)) {
    throw new Error('El código de la entrada no tiene un formato válido.')
  }
  if (!UUID_PATTERN.test(String(eventId || ''))) {
    throw new Error('El evento que intentas validar no tiene un identificador válido.')
  }

  const { data, error } = await getSupabaseClient().rpc('check_in_ticket', {
    p_qr_code: normalizedQrCode,
    p_event_id: eventId,
  })

  if (error) {
    if (error.code === '42501') {
      throw new Error('No tienes permiso para validar entradas de este evento.')
    }
    throw new Error(`No se pudo validar la entrada: ${error.message}`)
  }
  if (!data?.length) {
    throw new Error('La validación no devolvió un resultado.')
  }

  return data[0]
}

export async function rateTicket(ticketId, rating, ratingComment = null) {
  if (!navigator.onLine) {
    throw new Error('Sin conexión: conecta tu dispositivo para guardar la valoración.')
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error('Selecciona una valoración entre 1 y 5 estrellas.')
  }

  const supabase = getSupabaseClient()
  const user = await getAuthenticatedUser(supabase, 'valorar este evento')
  if (user.app_metadata?.role !== 'attendee') {
    throw new Error('Solo un asistente puede valorar su entrada.')
  }

  const normalizedComment = ratingComment?.trim() || null
  if (normalizedComment && normalizedComment.length > 1000) {
    throw new Error('El comentario no puede superar los 1000 caracteres.')
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update({ rating, rating_comment: normalizedComment })
    .eq('id', ticketId)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) {
    if (error.code === '42501') {
      throw new Error('Solo puedes valorar entradas usadas de eventos que ya ocurrieron.')
    }
    throw new Error(`No se pudo guardar la valoración: ${error.message}`)
  }

  return data
}
