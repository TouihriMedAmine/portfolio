import { Link } from '../lib/router'
import type { Project as ProjectType } from '../content/projects'
import { projects } from '../content/project-data'
import { Architecture, Chip, Metrics } from '../components/ui'
import { ArrowLeft, ArrowRight, ArrowUpRight, GithubIcon } from '../components/Icons'

export function ProjectPage({ project }: { project: ProjectType }) {
  const index = projects.findIndex((item) => item.slug === project.slug)
  const previous = projects[(index - 1 + projects.length) % projects.length]
  const next = projects[(index + 1) % projects.length]

  return (
    <div className={`project-page tone-${project.tone}`}>
      <div className="container">
        <Link to="/#work" className="back-link">
          <ArrowLeft size={12} /> All work
        </Link>

        <header className="proj-head">
          <div>
            <div className="proj-index">Project {project.index} — {project.category}</div>
            <h1 className="proj-title">{project.title}</h1>
            <p className="proj-tagline">{project.tagline}</p>
            <div className="proj-links">
              <a href={project.links.repo} className="btn btn-ghost" target="_blank" rel="noreferrer noopener">
                <GithubIcon size={14} /> Repository
              </a>
              {project.links.live ? (
                <a href={project.links.live} className="btn btn-ghost" target="_blank" rel="noreferrer noopener">
                  Live endpoint <ArrowUpRight size={12} />
                </a>
              ) : null}
              {project.links.demo ? (
                project.links.demo.startsWith('http') ? (
                  <a href={project.links.demo} className="btn btn-primary" target="_blank" rel="noreferrer noopener">
                    Open live app <ArrowUpRight size={12} />
                  </a>
                ) : (
                  <Link to={project.links.demo} className="btn btn-primary">
                    Open demo <ArrowRight size={12} />
                  </Link>
                )
              ) : null}
            </div>
          </div>

          <dl className="proj-meta">
            <div>
              <dt>Year</dt>
              <dd>{project.year}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{project.role}</dd>
            </div>
            <div>
              <dt>Stack</dt>
              <dd style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                {project.stack.slice(0, 6).map((item) => (
                  <Chip key={item}>{item}</Chip>
                ))}
              </dd>
            </div>
          </dl>
        </header>
      </div>

      <div className="container">
        <Metrics metrics={project.metrics} variant="row" />
      </div>

      <div className="container proj-body">
        <section className="proj-section">
          <div className="proj-section-head">
            <span className="mono">01 — Problem</span>
            <h2>What it has to solve</h2>
          </div>
          <div className="proj-copy">
            <span className="mono" aria-hidden="true" />
            <div className="body">
              <p>{project.problem}</p>
            </div>
          </div>
        </section>

        <section className="proj-section">
          <div className="proj-section-head">
            <span className="mono">02 — Approach</span>
            <h2>How the system works</h2>
          </div>
          <div className="proj-copy">
            <span className="mono" aria-hidden="true" />
            <ol className="numbered">
              {project.approach.map((step) => (
                <li key={step.slice(0, 24)}>{step}</li>
              ))}
            </ol>
          </div>
        </section>

        <section className="proj-section">
          <div className="proj-section-head">
            <span className="mono">03 — Architecture</span>
            <h2>The path through the system</h2>
          </div>
          <Architecture stages={project.architecture.stages} caption={project.architecture.caption} />
        </section>

        <section className="proj-section">
          <div className="proj-section-head">
            <span className="mono">04 — Contribution</span>
            <h2>What I actually built</h2>
          </div>
          <div className="cards-3">
            {project.contributions.map((item) => (
              <article className="info-card" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="proj-section">
          <div className="proj-section-head">
            <span className="mono">05 — Capabilities</span>
            <h2>Features in the shipped code</h2>
          </div>
          <ul className="feature-list">
            {project.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </section>

        <section className="proj-section">
          <div className="proj-section-head">
            <span className="mono">06 — Evidence</span>
            <h2>Verified results</h2>
          </div>
          <table className="result-table">
            <thead>
              <tr>
                <th scope="col">Measure</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {project.results.rows.map(([measure, result]) => (
                <tr key={measure}>
                  <td>{measure}</td>
                  <td>{result}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {project.results.caveat ? (
            <p className="caveat">
              <strong>Limits. </strong>
              {project.results.caveat}
            </p>
          ) : null}
        </section>

        <section className="proj-section">
          <div className="proj-section-head">
            <span className="mono">07 — Hard parts</span>
            <h2>Technical challenges</h2>
          </div>
          <div className="cards-3">
            {project.challenges.map((item) => (
              <article className="info-card" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="proj-section">
          <div className="proj-section-head">
            <span className="mono">08 — Next</span>
            <h2>What I would do with more time</h2>
          </div>
          <ul className="feature-list">
            {project.future.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        {project.links.demo ? (
          <section className="proj-section">
            <div className="demo-cta">
              <div>
                <h3>Try {project.title} yourself</h3>
                <p>
                  {project.slug === 'gazeswitch'
                    ? 'The browser demo runs the same landmark and iris signals as the desktop app; all inference stays on your device.'
                    : project.slug === 'fairplay'
                      ? 'FairPlay runs as a standalone web app: a 30-day airplay capture with the searchable log, station share and analysis charts. The fingerprint matcher stays in the desktop pipeline.'
                      : project.slug === 'med-case'
                        ? 'MED CASE runs as a standalone web app: pick a case, answer it in four steps, get the weighted self-evaluation, then switch to the trainer profile to grade it. Changes are saved in your browser.'
                        : project.slug === 'tutortrack'
                          ? 'TutorTrack runs as a standalone web app with three demo profiles — tutor, student and parent. Sessions, prepaid balances and homework review update live; data is saved in your browser.'
                          : 'Budget Manager runs as a standalone web app: log transactions and compare a weekly, monthly or semester plan against actual spending, saved in your browser.'}
                </p>
              </div>
              {project.links.demo.startsWith('http') ? (
                <a href={project.links.demo} className="btn btn-primary" target="_blank" rel="noreferrer noopener">
                  Open live app <ArrowUpRight size={12} />
                </a>
              ) : (
                <Link to={project.links.demo} className="btn btn-primary">
                  Open demo <ArrowRight size={12} />
                </Link>
              )}
            </div>
          </section>
        ) : null}

        <nav className="next-prev" aria-label="Project navigation">
          <Link to={`/work/${previous.slug}`}>
            <span className="mono">← Previous</span>
            <span className="title">{previous.title}</span>
          </Link>
          <Link to={`/work/${next.slug}`}>
            <span className="mono">Next →</span>
            <span className="title">{next.title}</span>
          </Link>
        </nav>
      </div>
    </div>
  )
}
