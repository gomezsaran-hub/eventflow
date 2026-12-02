import { getSupabaseClient } from '../../lib/supabaseClient.js'

const TABLE_NAME = 'events'

export async function getEvents() {
  const { data, error } = await getSupabaseClient()
    .from(TABLE_NAME)
    .select('*')
    .order('starts_at', { ascending: true })

  if (error) {
    throw new Error(`No se pudieron cargar los eventos: ${error.message}`)
  }

  return data
}

export async function getEvent(eventId) {
  const { data, error } = await getSupabaseClient()
    .from(TABLE_NAME)
    .select('*')
    .eq('id', eventId)
    .single()

  if (error) {
    throw new Error(`No se pudo cargar el evento: ${error.message}`)
  }

  return data
}

export async function createEvent(eventDetails) {
  const supabase = getSupabaseClient()
  const { data: { user }, error: userError } = await supabase.auth.getUser()

  if (userError) {
    throw new Error(`No se pudo verificar la sesión: ${userError.message}`)
  }
  if (!user) {
    throw new Error('Debes iniciar sesión para crear un evento.')
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert({ ...eventDetails, organizer_id: user.id })
    .select()
    .single()

  if (error) {
    throw new Error(`No se pudo crear el evento: ${error.message}`)
  }

  return data
}

export async function updateEvent(eventId, eventDetails) {
  const { data, error } = await getSupabaseClient()
    .from(TABLE_NAME)
    .update(eventDetails)
    .eq('id', eventId)
    .select()
    .single()

  if (error) {
    throw new Error(`No se pudo actualizar el evento: ${error.message}`)
  }

  return data
}
