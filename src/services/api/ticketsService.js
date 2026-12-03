import { getSupabaseClient } from '../../lib/supabaseClient.js'

const TABLE_NAME = 'tickets'

async function getAuthenticatedUserId(supabase, actionDescription) {
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error) {
    throw new Error(`No se pudo verificar la sesión: ${error.message}`)
  }
  if (!user) {
    throw new Error(`Debes iniciar sesión para ${actionDescription}.`)
  }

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

  if (error) {
    throw new Error(`No se pudieron cargar tus entradas: ${error.message}`)
  }

  return data
}

export async function getEventParticipants(eventId) {
  const { data, error } = await getSupabaseClient()
    .from(TABLE_NAME)
    .select(
      'id, attendee_name, attendee_email, status, checked_in_at, created_at, rating, rating_comment',
    )
    .eq('event_id', eventId)
    .order('created_at', { ascending: true })

  if (error) {
    throw new Error(`No se pudieron cargar los participantes: ${error.message}`)
  }

  return data
}

export async function checkInTicket(qrCode, eventId) {
  const { data, error } = await getSupabaseClient().rpc('check_in_ticket', {
    p_qr_code: qrCode,
    p_event_id: eventId,
  })

  if (error) {
    throw new Error(`No se pudo validar la entrada: ${error.message}`)
  }
  if (!data?.length) {
    throw new Error('La validación no devolvió un resultado.')
  }

  return data[0]
}

export async function rateTicket(ticketId, rating, ratingComment = null) {
  const { data, error } = await getSupabaseClient()
    .from(TABLE_NAME)
    .update({ rating, rating_comment: ratingComment })
    .eq('id', ticketId)
    .select()
    .single()

  if (error) {
    throw new Error(`No se pudo guardar la valoración: ${error.message}`)
  }

  return data
}
