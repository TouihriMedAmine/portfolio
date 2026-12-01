import { Link } from '../lib/router'
import { site } from '../content/site'
import { GithubIcon } from './Icons'

const YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <span>© {YEAR} {site.name}</span>
        <div className="footer-links">
          <Link to="/#work">Work</Link>
          <Link to="/#about">About</Link>
          <a href={`mailto:${site.email}`}>Email</a>
          <a href={site.github} target="_blank" rel="noreferrer noopener" aria-label="GitHub">
            <GithubIcon size={13} />
          </a>
        </div>
        <span>Built with React · hosted on GitHub Pages</span>
      </div>
    </footer>
  )
}
