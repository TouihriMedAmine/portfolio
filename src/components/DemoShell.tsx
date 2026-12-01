import type { ReactNode } from 'react'
import { Link } from '../lib/router'
import { ArrowLeft } from './Icons'

export type Badge = { text: string; kind?: 'live' | 'sim' | 'plain' }

export function DemoShell({
  tone,
  kicker,
  title,
  lede,
  badges,
  projectSlug,
  children,
  wide = false,
}: {
  tone: string
  kicker: string
  title: ReactNode
  lede: ReactNode
  badges: Badge[]
  projectSlug: string
  children: ReactNode
  wide?: boolean
}) {
  return (
    <div className={`demo-page ${tone}`}>
      <div className="demo-container">
        <div className="demo-top">
          <Link className="back-link" to={`/work/${projectSlug}`}>
            <ArrowLeft size={12} /> Project dossier
          </Link>
          <span className="mono" style={{ fontSize: 10.5, letterSpacing: '0.12em', color: 'var(--dim)' }}>
            LIVE DEMO / {kicker}
          </span>
        </div>

        <header className="demo-head">
          <div className="demo-badges">
            {badges.map((b) => (
              <span key={b.text} className={`demo-badge ${b.kind === 'sim' ? 'is-sim' : b.kind === 'live' ? 'is-live' : ''}`}>
                {b.text}
              </span>
            ))}
          </div>
          <h1>{title}</h1>
          <p className="demo-lede">{lede}</p>
        </header>

        <div className={wide ? 'demo-layout is-wide' : 'demo-layout'}>
          {children}
        </div>
      </div>
    </div>
  )
}
