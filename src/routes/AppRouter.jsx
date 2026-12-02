import { Navigate, Route, Routes } from 'react-router'
import HomePage from '../pages/HomePage/HomePage.jsx'
import DesignPage from '../pages/DesignPage/DesignPage.jsx'

function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/design" element={<DesignPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default AppRouter
