import { getSupabaseClient } from '../../lib/supabaseClient.js'

const VALID_ROLES = ['attendee', 'organizer', 'staff']

function getErrorMessage(error) {
  const message = error?.message || 'Error desconocido de autenticación.'
  const normalizedMessage = message.toLowerCase()

  if (normalizedMessage.includes('invalid login credentials')) {
    return 'El correo o la contraseña no son correctos.'
  }
  if (normalizedMessage.includes('email not confirmed')) {
    return 'Confirma tu correo electrónico antes de iniciar sesión.'
  }
  if (normalizedMessage.includes('user already registered')) {
    return 'Ya existe una cuenta con ese correo electrónico.'
  }
  if (normalizedMessage.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 6 caracteres.'
  }
  if (normalizedMessage.includes('unable to validate email address')) {
    return 'El correo electrónico no tiene un formato válido.'
  }

  return message
}

export async function registerWithEmail({ email, password, fullName, role }) {
  if (!VALID_ROLES.includes(role)) {
    throw new Error('Selecciona un tipo de cuenta válido.')
  }

  const { data, error } = await getSupabaseClient().auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName.trim(),
        role,
      },
    },
  })

  if (error) {
    throw new Error(`No se pudo crear la cuenta: ${getErrorMessage(error)}`)
  }

  return data
}

export async function loginWithEmail({ email, password }) {
  const { data, error } = await getSupabaseClient().auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    throw new Error(`No se pudo iniciar sesión: ${getErrorMessage(error)}`)
  }

  return data
}

export async function logout() {
  const { error } = await getSupabaseClient().auth.signOut()

  if (error) {
    throw new Error(`No se pudo cerrar sesión: ${getErrorMessage(error)}`)
  }
}
