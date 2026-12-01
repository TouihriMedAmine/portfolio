import { useEffect, useState } from 'react'
import { Link, usePathname } from '../lib/router'
import { site } from '../content/site'

const links = [
  { to: '/', label: 'Index' },
  { to: '/#work', label: 'Work' },
  { to: '/#demos', label: 'Demos' },
  { to: '/#about', label: 'About' },
  { to: '/#contact', label: 'Contact' },
]

export function Nav() {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  return (
    <header className={`nav${scrolled ? ' is-scrolled' : ''}`}>
      <div className="container nav-inner">
        <Link to="/" className="brand" aria-label="Amine Touihri, home">
          <span className="brand-mark">A</span>
          <span>
            Amine Touihri
            <span aria-hidden="true" style={{ color: 'var(--dim)' }}> / AI</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Primary">
          {links.map((link) => (
            <Link key={link.to} to={link.to} aria-current={link.to === '/' && pathname === '/' ? 'page' : undefined}>
              {link.label}
            </Link>
          ))}
        </nav>

        <a className="nav-status" href={`mailto:${site.email}`}>
          <span className="status-dot" aria-hidden="true" />
          {site.availability}
        </a>

        <button
          className={`nav-toggle${open ? ' is-open' : ''}`}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <span />
        </button>
      </div>

      <div className={`nav-mobile${open ? ' is-open' : ''}`}>
        {links.map((link) => (
          <Link key={link.to} to={link.to} onClick={() => setOpen(false)}>
            {link.label}
            <span aria-hidden="true">↗</span>
          </Link>
        ))}
        <a href={`mailto:${site.email}`}>
          Email
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </header>
  )
}
