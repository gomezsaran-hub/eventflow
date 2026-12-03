import { Link, useLocation } from 'react-router'
import { useAuth } from '../../state/AuthContext.jsx'
import './OrganizerLayout.css'

function OrganizerLayout({
  title,
  description,
  actions,
  children,
  participantsHref = '/admin#participantes',
}) {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const isParticipantsPage = pathname.startsWith('/admin/eventos/')

  function navLink(label, href, icon, active) {
    return (
      <Link
        className={`organizer-layout__nav-link${active ? ' organizer-layout__nav-link--active' : ''}`}
        to={href}
        aria-current={active ? 'page' : undefined}
        key={label}
      >
        <span className="organizer-layout__nav-icon" aria-hidden="true">{icon}</span>
        <span>{label}</span>
      </Link>
    )
  }

  return (
    <div className="organizer-layout">
      <aside className="organizer-layout__sidebar" aria-label="Navegación del organizador">
        <p className="organizer-layout__sidebar-kicker">EVENTFLOW</p>
        <p className="organizer-layout__sidebar-title">Panel organizador</p>
        <nav className="organizer-layout__sidebar-nav">
          {navLink('Mis eventos', '/admin', '▦', !isParticipantsPage)}
          {navLink('Participantes', participantsHref, '◉', isParticipantsPage)}
        </nav>
        {user?.email && <p className="organizer-layout__user">{user.email}</p>}
      </aside>

      <div className="organizer-layout__main">
        <nav className="organizer-layout__mobile-nav" aria-label="Menú del organizador">
          {navLink('Mis eventos', '/admin', '▦', !isParticipantsPage)}
          {navLink('Participantes', participantsHref, '◉', isParticipantsPage)}
        </nav>

        <header className="organizer-layout__header">
          <div>
            <p className="organizer-layout__eyebrow">PANEL DEL ORGANIZADOR</p>
            <h1>{title}</h1>
            <p className="organizer-layout__description">{description}</p>
          </div>
          {actions && <div className="organizer-layout__actions">{actions}</div>}
        </header>

        <div className="organizer-layout__content">{children}</div>
      </div>
    </div>
  )
}

export default OrganizerLayout
