import AppRouter from './routes/AppRouter.jsx'
import NavBar from './components/NavBar/NavBar.jsx'

function App() {
  return (
    <>
      <a className="skip-link" href="#main-content">
        Saltar al contenido principal
      </a>

      <NavBar role="attendee" />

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
