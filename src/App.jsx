import AppRouter from './routes/AppRouter.jsx'
import NavBar from './components/NavBar/NavBar.jsx'
import Alert from './components/Alert/Alert.jsx'
import { useAuth } from './state/AuthContext.jsx'

function App() {
  const { errorMessage } = useAuth()

  return (
    <>
      <a className="skip-link" href="#main-content">
        Saltar al contenido principal
      </a>

      <NavBar />
      {errorMessage && (
        <div className="container app-auth-error">
          <Alert variant="error" title="No se pudo recuperar tu sesión">
            {errorMessage}
          </Alert>
        </div>
      )}

      <main id="main-content" className="container app-main" tabIndex="-1">
        <AppRouter />
      </main>

      <footer className="app-footer">
        <div className="container">
          <p>EventFlow · El ritmo de tu evento empieza en la entrada</p>
        </div>
      </footer>
    </>
  )
}

export default App
