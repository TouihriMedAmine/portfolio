import type { ReactNode } from 'react'
import { Link } from '../lib/router'
import type { Metric, Project, Stage } from '../content/projects'
import { ArrowUpRight } from './Icons'

export function SectionHead({
  index,
  title,
  note,
}: {
  index: string
  title: ReactNode
  note?: string
}) {
  return (
    <div className="section-head reveal">
      <div>
        <div className="section-index mono">{index}</div>
        <h2 className="section-title">{title}</h2>
      </div>
      {note ? <p className="section-note">{note}</p> : null}
    </div>
  )
}

export function Metrics({ metrics, variant = 'strip' }: { metrics: Metric[]; variant?: 'strip' | 'row' }) {
  const cells = metrics.map((metric) => (
    <div className="metric-cell" key={metric.label}>
      <div className="metric-value">{metric.value}</div>
      <div className="metric-label">{metric.label}</div>
    </div>
  ))

  if (variant === 'row') {
    return <div className="metrics-row">{cells}</div>
  }

  return (
    <div className="metrics-strip">
      <div className="container metrics-strip-grid">{cells}</div>
    </div>
  )
}

export function Architecture({ stages, caption }: { stages: Stage[]; caption: string }) {
  return (
    <div className="diagram">
      <div className="diagram-stages">
        {stages.map((stage) => (
          <div className="diagram-stage" key={stage.label}>
            <span className="diagram-stage-label">{stage.label}</span>
            <span className="diagram-stage-note">{stage.note}</span>
          </div>
        ))}
      </div>
      <p className="diagram-caption">{caption}</p>
    </div>
  )
}

export function WorkRow({ project }: { project: Project }) {
  return (
    <Link to={`/work/${project.slug}`} className={`work-row tone-${project.tone}`}>
      <span className="work-index">{project.index}</span>
      <span>
        <span className="work-title">{project.title}</span>
        <span className="work-summary" style={{ display: 'block' }}>
          {project.summary}
        </span>
      </span>
      <span className="work-tech">
        {project.stack.slice(0, 4).map((item) => (
          <span className="chip" key={item}>
            {item}
          </span>
        ))}
      </span>
      <span className="work-year">{project.year}</span>
      <span className="work-arrow" aria-hidden="true">
        <ArrowUpRight size={13} />
      </span>
    </Link>
  )
}

export function DemoVisual({ variant }: { variant: 'gaze' | 'audio' }) {
  if (variant === 'gaze') {
    return (
      <div className="demo-card-visual" aria-hidden="true">
        <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="gazeGlow" cx="50%" cy="45%" r="50%">
              <stop offset="0%" stopColor="rgba(201,242,91,0.22)" />
              <stop offset="100%" stopColor="rgba(201,242,91,0)" />
            </radialGradient>
          </defs>
          <rect width="400" height="300" fill="url(#gazeGlow)" />
          <g stroke="rgba(255,255,255,0.16)" fill="rgba(255,255,255,0.02)">
            <rect x="52" y="118" width="88" height="58" rx="3" />
            <rect x="156" y="106" width="98" height="66" rx="3" stroke="rgba(201,242,91,0.75)" fill="rgba(201,242,91,0.09)" />
            <rect x="270" y="118" width="80" height="58" rx="3" />
          </g>
          <g stroke="rgba(201,242,91,0.55)" strokeWidth="1">
            <path d="M170 200c12-16 29-16 40 0" fill="none" strokeDasharray="3 4" />
            <circle cx="190" cy="188" r="18" fill="none" strokeDasharray="2 5" />
            <circle cx="190" cy="188" r="3.5" fill="#c9f25b" stroke="none" />
          </g>
          <text x="205" y="96" fill="rgba(201,242,91,0.75)" fontFamily="monospace" fontSize="9" letterSpacing="2">CENTER</text>
        </svg>
      </div>
    )
  }

  return (
    <div className="demo-card-visual" aria-hidden="true">
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="audioGlow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(185,168,255,0.24)" />
            <stop offset="100%" stopColor="rgba(185,168,255,0)" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#audioGlow)" />
        <g fill="rgba(185,168,255,0.55)">
          {Array.from({ length: 26 }).map((_, index) => {
            const bars = [18, 42, 66, 34, 88, 52, 24, 72, 96, 40, 60, 30, 84, 48, 22, 58, 76, 36, 90, 44, 26, 64, 80, 38, 54, 20]
            const height = bars[index]
            return <rect key={index} x={26 + index * 13.6} y={250 - height} width="5" height={height} rx="1.5" opacity={0.35 + (index % 4) * 0.14} />
          })}
        </g>
        <g stroke="rgba(255,255,255,0.55)" strokeWidth="1">
          {[
            [70, 150], [128, 110], [176, 176], [232, 96], [288, 142], [336, 108],
          ].map(([x, y], index) => (
            <circle key={index} cx={x} cy={y} r="2.6" fill="#0a0a0b" />
          ))}
        </g>
        <path d="M70 150 128 110M128 110 176 176M176 176 232 96M232 96 288 142M288 142 336 108" stroke="rgba(185,168,255,0.4)" strokeDasharray="2 3" fill="none" />
      </svg>
    </div>
  )
}

export function Chip({ children }: { children: ReactNode }) {
  return <span className="chip">{children}</span>
}
