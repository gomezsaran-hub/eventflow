import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import ProtectedRoute from '../components/ProtectedRoute/ProtectedRoute.jsx'
import LoadingState from '../components/LoadingState/LoadingState.jsx'
import HomePage from '../pages/HomePage/HomePage.jsx'

const LoginPage = lazy(() => import('../pages/LoginPage/LoginPage.jsx'))
const RegistrationPage = lazy(() => import('../pages/RegistrationPage/RegistrationPage.jsx'))
const DesignPage = lazy(() => import('../pages/DesignPage/DesignPage.jsx'))
const EventDetailPage = lazy(() => import('../pages/EventDetailPage/EventDetailPage.jsx'))
const EnrollmentPage = lazy(() => import('../pages/EnrollmentPage/EnrollmentPage.jsx'))
const MyTicketsPage = lazy(() => import('../pages/MyTicketsPage/MyTicketsPage.jsx'))
const TicketPage = lazy(() => import('../pages/TicketPage/TicketPage.jsx'))
const TicketRatingPage = lazy(() => import('../pages/TicketRatingPage/TicketRatingPage.jsx'))
const AdminPage = lazy(() => import('../pages/AdminPage/AdminPage.jsx'))
const AdminParticipantsPage = lazy(() =>
  import('../pages/AdminParticipantsPage/AdminParticipantsPage.jsx'),
)
const StaffEventsPage = lazy(() => import('../pages/StaffEventsPage/StaffEventsPage.jsx'))
const StaffScannerPage = lazy(() => import('../pages/StaffScannerPage/StaffScannerPage.jsx'))

function AppRouter() {
  return (
    <Suspense fallback={<LoadingState label="Cargando pantalla" />}>
      <Routes>
        <Route path="/" element={<ProtectedRoute allowedRoles={['attendee']}><HomePage /></ProtectedRoute>} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegistrationPage />} />
        <Route
          path="/eventos/:id"
          element={
            <ProtectedRoute allowedRoles={['attendee']}>
              <EventDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/eventos/:id/inscripcion"
          element={
            <ProtectedRoute allowedRoles={['attendee']}>
              <EnrollmentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/mis-entradas"
          element={
            <ProtectedRoute allowedRoles={['attendee']}>
              <MyTicketsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/entradas/:id"
          element={
            <ProtectedRoute allowedRoles={['attendee']}>
              <TicketPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/entradas/:id/valoracion"
          element={
            <ProtectedRoute allowedRoles={['attendee']}>
              <TicketRatingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['organizer']}>
              <AdminPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/eventos/:id/participantes"
          element={
            <ProtectedRoute allowedRoles={['organizer']}>
              <AdminParticipantsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff"
          element={
            <ProtectedRoute allowedRoles={['staff']}>
              <StaffEventsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/staff/escaner/:eventId"
          element={
            <ProtectedRoute allowedRoles={['staff']}>
              <StaffScannerPage />
            </ProtectedRoute>
          }
        />
        <Route path="/design" element={<DesignPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

export default AppRouter
