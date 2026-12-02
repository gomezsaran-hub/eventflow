import { Navigate, useLocation } from 'react-router'
import { getRoleHomePath, useAuth } from '../../state/AuthContext.jsx'
import ErrorState from '../ErrorState/ErrorState.jsx'
import LoadingState from '../LoadingState/LoadingState.jsx'

function ProtectedRoute({ allowedRoles = [], children }) {
  const { isAuthenticated, isLoading, role } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <LoadingState label="Verificando tu sesión" />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (!role) {
    return (
      <ErrorState
        title="Tu cuenta no tiene un rol válido"
        message="Cierra sesión y crea una cuenta seleccionando asistente, organizador o staff."
      />
    )
  }

  if (!allowedRoles.includes(role)) {
    return <Navigate to={getRoleHomePath(role)} replace />
  }

  return children
}

export default ProtectedRoute
