import { getSupabaseClient } from '../../lib/supabaseClient.js'

const TABLE_NAME = 'events'
const EVENT_LIST_LIMIT = 100

async function getOrganizer(supabase, action) {
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error) {
    throw new Error(`No se pudo verificar la sesión: ${error.message}`)
  }
  if (!user || user.app_metadata?.role !== 'organizer') {
    throw new Error(`Debes iniciar sesión como organizador para ${action}.`)
  }

  return user
}

async function getStaffUser(supabase, action) {
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error) {
    throw new Error(`No se pudo verificar la sesión: ${error.message}`)
  }
  if (!user || user.app_metadata?.role !== 'staff') {
    throw new Error(`Debes iniciar sesión como staff para ${action}.`)
  }

  return user
}

function assertOnline(action) {
  if (!navigator.onLine) {
    throw new Error(`Necesitas conexión a internet para ${action}.`)
  }
}

function eventMutationError(action, error) {
  if (error.code === '42501' || error.message?.includes('row-level security')) {
    return new Error(`Supabase no autorizó la acción. Solo puedes ${action} tus propios eventos.`)
  }
  if (error.code === 'PGRST116') {
    return new Error('No encontramos el evento o no tienes permiso para modificarlo.')
  }

  return new Error(`No se pudo ${action} el evento: ${error.message}`)
}

export async function getEvents() {
  const { data, error } = await getSupabaseClient()
    .from(TABLE_NAME)
    .select('*')
    .order('starts_at', { ascending: true })
    .limit(EVENT_LIST_LIMIT)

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

export async function getOrganizerEvents() {
  const supabase = getSupabaseClient()
  const user = await getOrganizer(supabase, 'consultar tus eventos')
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .eq('organizer_id', user.id)
    .order('starts_at', { ascending: true })
    .limit(EVENT_LIST_LIMIT)

  if (error) {
    throw new Error(`No se pudieron cargar tus eventos: ${error.message}`)
  }

  return data
}

export async function getStaffEvents() {
  const supabase = getSupabaseClient()
  const user = await getStaffUser(supabase, 'consultar tus eventos asignados')
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('id, title, description, location, starts_at, image_url, capacity')
    .contains('staff_ids', [user.id])
    .order('starts_at', { ascending: true })
    .limit(EVENT_LIST_LIMIT)

  if (error) {
    throw new Error(`No se pudieron cargar tus eventos asignados: ${error.message}`)
  }

  return data
}

export async function getStaffEvent(eventId) {
  const supabase = getSupabaseClient()
  const user = await getStaffUser(supabase, 'consultar este evento')
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('id, title, description, location, starts_at')
    .eq('id', eventId)
    .contains('staff_ids', [user.id])
    .maybeSingle()

  if (error) {
    throw new Error(`No se pudo cargar el evento: ${error.message}`)
  }
  if (!data) {
    throw new Error('Este evento no está asignado a tu cuenta de staff.')
  }

  return data
}

export async function createEvent(eventDetails) {
  assertOnline('crear un evento')
  const supabase = getSupabaseClient()
  const user = await getOrganizer(supabase, 'crear un evento')

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert({ ...eventDetails, organizer_id: user.id })
    .select()
    .single()

  if (error) {
    throw eventMutationError('crear', error)
  }

  return data
}

export async function updateEvent(eventId, eventDetails) {
  assertOnline('guardar los cambios')
  const supabase = getSupabaseClient()
  const user = await getOrganizer(supabase, 'editar un evento')
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update(eventDetails)
    .eq('id', eventId)
    .eq('organizer_id', user.id)
    .select()
    .single()

  if (error) {
    throw eventMutationError('editar', error)
  }

  return data
}

export async function deleteEvent(eventId) {
  assertOnline('eliminar un evento')
  const supabase = getSupabaseClient()
  const user = await getOrganizer(supabase, 'eliminar un evento')
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .delete()
    .eq('id', eventId)
    .eq('organizer_id', user.id)
    .select('id')
    .single()

  if (error) {
    throw eventMutationError('eliminar', error)
  }

  return data.id
}
