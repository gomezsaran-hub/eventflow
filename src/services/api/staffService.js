import { getSupabaseClient } from '../../lib/supabaseClient.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function findStaffByEmail(email) {
  const normalizedEmail = email.trim().toLowerCase()
  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    throw new Error('Escribe un correo electrónico válido.')
  }
  if (!navigator.onLine) {
    throw new Error('Necesitas conexión a internet para buscar una cuenta staff.')
  }

  const supabase = getSupabaseClient()
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError) {
    throw new Error(`No se pudo verificar la sesión: ${userError.message}`)
  }
  if (!user || user.app_metadata?.role !== 'organizer') {
    throw new Error('Solo un organizador puede buscar cuentas staff.')
  }

  const { data, error } = await supabase.rpc('buscar_staff_por_correo', {
    p_email: normalizedEmail,
  })

  if (error) {
    if (error.code === '42501') {
      throw new Error('Solo un organizador puede buscar cuentas staff.')
    }
    throw new Error(`No se pudo buscar la cuenta staff: ${error.message}`)
  }
  if (data !== null && (typeof data !== 'string' || !UUID_PATTERN.test(data))) {
    throw new Error('La búsqueda de staff devolvió un identificador inválido.')
  }

  return data
}
