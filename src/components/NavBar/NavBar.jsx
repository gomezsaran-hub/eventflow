import { Link, useLocation } from 'react-router'
import './NavBar.css'

const navigationByRole = {
  attendee: [
    { label: 'Explorar', to: '/', icon: 'explore' },
    { label: 'Mis entradas', to: '/mis-entradas', icon: 'ticket' },
  ],
  organizer: [{ label: 'Mis eventos', to: '/admin', icon: 'events' }],
  staff: [{ label: 'Acceso', to: '/staff', icon: 'scan' }],
}

const roleLabels = {
  attendee: 'Asistente',
  organizer: 'Organizador',
  staff: 'Staff',
}

function NavIcon({ name }) {
  const iconContent = {
    explore: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v11h14V9M9 20v-6h6v6" />
      </>
    ),
    ticket: (
      <>
        <path d="M4 7a2 2 0 0 0 0 4v6a2 2 0 0 0 0 4h16a2 2 0 0 0 0-4v-6a2 2 0 0 0 0-4H4Z" />
        <path d="M13 7v2m0 3v2m0 3v2" />
      </>
    ),
    events: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    scan: (
      <>
        <path d="M4 8V5a1 1 0 0 1 1-1h3m8 0h3a1 1 0 0 1 1 1v3m0 8v3a1 1 0 0 1-1 1h-3m-8 0H5a1 1 0 0 1-1-1v-3" />
        <path d="M7 12h10M12 7v10" />
      </>
    ),
  }

  return (
    <svg
      className="nav-bar__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {iconContent[name]}
    </svg>
  )
}

function NavBar({ role = 'attendee', preview = false }) {
  const { pathname } = useLocation()
  const links = navigationByRole[role] || navigationByRole.attendee
  const classes = ['nav-bar', preview ? 'nav-bar--preview' : ''].filter(Boolean).join(' ')

  function isActive(to) {
    return to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`)
  }

  function renderLinks(navClassName, label) {
    return (
      <nav className={navClassName} aria-label={label}>
        {links.map(({ label: linkLabel, to, icon }) => (
          <Link
            className={`nav-bar__link${isActive(to) ? ' nav-bar__link--active' : ''}`}
            to={to}
            aria-current={isActive(to) ? 'page' : undefined}
            key={`${linkLabel}-${to}`}
          >
            {navClassName === 'nav-bar__mobile-links' && <NavIcon name={icon} />}
            {linkLabel}
          </Link>
        ))}
      </nav>
    )
  }

  return (
    <header className={classes}>
      <div className="nav-bar__inner container">
        <Link className="nav-bar__brand" to="/" aria-label="EventFlow, ir al inicio">
          <span className="nav-bar__mark" aria-hidden="true">EF</span>
          <span>Event<span>Flow</span></span>
        </Link>
        {renderLinks('nav-bar__desktop-links', 'Navegación principal')}
        <span className="nav-bar__role">{roleLabels[role] || roleLabels.attendee}</span>
      </div>
      {renderLinks('nav-bar__mobile-links', 'Navegación móvil')}
    </header>
  )
}

export default NavBar
