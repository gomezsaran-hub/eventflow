import { useState } from 'react'
import { Link, Navigate } from 'react-router'
import Alert from '../../components/Alert/Alert.jsx'
import Button from '../../components/Button/Button.jsx'
import FormField from '../../components/FormField/FormField.jsx'
import LoadingState from '../../components/LoadingState/LoadingState.jsx'
import { getRoleHomePath, useAuth } from '../../state/AuthContext.jsx'
import { registerWithEmail } from '../../services/api/authService.js'
import './RegistrationPage.css'

const availableRoles = [
  { value: 'attendee', label: 'Asistente', description: 'Descubre eventos y guarda tus entradas.' },
  { value: 'organizer', label: 'Organizador', description: 'Crea eventos y revisa participantes.' },
  { value: 'staff', label: 'Staff de acceso', description: 'Valida entradas el día del evento.' },
]

function RegistrationPage() {
  const { isAuthenticated, isLoading: isAuthLoading, role } = useAuth()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [selectedRole, setSelectedRole] = useState('attendee')
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (isAuthLoading) {
    return <LoadingState label="Comprobando tu sesión" />
  }

  if (isAuthenticated && role) {
    return <Navigate to={getRoleHomePath(role)} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setErrorMessage('Completa todos los campos para crear tu cuenta.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMessage('Ingresa un correo electrónico válido.')
      return
    }
    if (password.length < 6) {
      setErrorMessage('La contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (password !== confirmPassword) {
      setErrorMessage('Las contraseñas no coinciden.')
      return
    }

    setIsSubmitting(true)
    try {
      const { user, session } = await registerWithEmail({
        email: email.trim(),
        password,
        fullName,
        role: selectedRole,
      })

      if (session) {
        return
      }

      if (user) {
        setSuccessMessage(
          'Tu cuenta se creó. Revisa tu correo para confirmar la dirección antes de iniciar sesión.',
        )
      } else {
        setErrorMessage('Supabase no devolvió una cuenta. Inténtalo de nuevo.')
      }
    } catch (error) {
      setErrorMessage(error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="auth-page registration-page" aria-labelledby="registration-title">
      <title>Crear cuenta · EventFlow</title>
      <div className="auth-card">
        <div className="auth-card__brand" aria-hidden="true">
          <span className="auth-card__mark">EF</span>
          <span>Event<span>Flow</span></span>
        </div>
        <p className="auth-card__eyebrow">TU PRÓXIMA EXPERIENCIA TE ESPERA</p>
        <h1 id="registration-title">Crea tu cuenta</h1>
        <p className="auth-card__intro">
          Elige cómo participar. Podrás encontrar eventos y entradas según tu perfil.
        </p>

        {errorMessage && (
          <Alert variant="error" title="Revisa tus datos">
            {errorMessage}
          </Alert>
        )}
        {successMessage && (
          <Alert variant="success" title="Cuenta creada">
            {successMessage}
          </Alert>
        )}
        {isAuthenticated && !role && (
          <Alert variant="warning" title="Rol de cuenta no reconocido">
            Tu sesión está activa, pero no encontramos un rol válido en tu cuenta. Contacta al
            administrador del proyecto.
          </Alert>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <FormField
            label="Nombre completo"
            name="fullName"
            autoComplete="name"
            placeholder="¿Cómo te llamas?"
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
          />
          <FormField
            label="Correo electrónico"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="tu@correo.com"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <FormField
            label="Contraseña"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="Mínimo 6 caracteres"
            hint="Usa al menos 6 caracteres."
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <FormField
            label="Confirmar contraseña"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Escribe de nuevo tu contraseña"
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
          <fieldset className="role-picker">
            <legend>Quiero participar como</legend>
            <div className="role-picker__options">
              {availableRoles.map(({ value, label, description }) => (
                <label
                  className={`role-picker__option${selectedRole === value ? ' role-picker__option--selected' : ''}`}
                  htmlFor={`role-${value}`}
                  key={value}
                >
                  <input
                    id={`role-${value}`}
                    type="radio"
                    name="role"
                    value={value}
                    checked={selectedRole === value}
                    onChange={() => setSelectedRole(value)}
                  />
                  <span className="role-picker__radio" aria-hidden="true" />
                  <span>
                    <strong>{label}</strong>
                    <span className="role-picker__description">{description}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <Button className="auth-form__submit" type="submit" loading={isSubmitting}>
            Crear cuenta
          </Button>
        </form>

        <p className="auth-card__switch">
          ¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link>
        </p>
      </div>
    </section>
  )
}

export default RegistrationPage
