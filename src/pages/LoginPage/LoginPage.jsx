import { useState } from 'react'
import { Link, Navigate } from 'react-router'
import Alert from '../../components/Alert/Alert.jsx'
import Button from '../../components/Button/Button.jsx'
import FormField from '../../components/FormField/FormField.jsx'
import LoadingState from '../../components/LoadingState/LoadingState.jsx'
import { getRoleHomePath, useAuth } from '../../state/AuthContext.jsx'
import { loginWithEmail } from '../../services/api/authService.js'
import './LoginPage.css'

function LoginPage() {
  const { isAuthenticated, isLoading: isAuthLoading, role } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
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

    if (!email.trim() || !password) {
      setErrorMessage('Completa tu correo electrónico y contraseña.')
      return
    }

    setIsSubmitting(true)
    try {
      await loginWithEmail({ email: email.trim(), password })
    } catch (error) {
      setErrorMessage(error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="auth-page" aria-labelledby="login-title">
      <title>Iniciar sesión · EventFlow</title>
      <div className="auth-card">
        <div className="auth-card__brand" aria-hidden="true">
          <span className="auth-card__mark">EF</span>
          <span>Event<span>Flow</span></span>
        </div>
        <p className="auth-card__eyebrow">QUÉ BUENO TENERTE DE VUELTA</p>
        <h1 id="login-title">Inicia sesión</h1>
        <p className="auth-card__intro">
          Entra a tu cuenta y sigue disfrutando de los eventos que te mueven.
        </p>

        {errorMessage && (
          <Alert variant="error" title="No se pudo iniciar sesión">
            {errorMessage}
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
            autoComplete="current-password"
            placeholder="Tu contraseña"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <Button className="auth-form__submit" type="submit" loading={isSubmitting}>
            Iniciar sesión
          </Button>
        </form>

        <p className="auth-card__switch">
          ¿Aún no tienes cuenta? <Link to="/registro">Crear cuenta</Link>
        </p>
      </div>
    </section>
  )
}

export default LoginPage
