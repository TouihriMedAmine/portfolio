import { Link } from '../lib/router'
import { site } from '../content/site'
import { projects } from '../content/project-data'
import { DemoVisual, Metrics, SectionHead, WorkRow } from '../components/ui'
import { ArrowRight, GithubIcon, MailIcon } from '../components/Icons'

export function Home() {
  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="hero-grid">
            <div>
              <div className="kicker mono reveal">Portfolio / 2026 · {site.location}</div>
              <h1 className="hero-title reveal" data-delay="1">
                Amine <em>Touihri</em>
              </h1>
              <p className="hero-role reveal" data-delay="2">
                AI Engineer · Machine Learning · Computer Vision
              </p>
              <p className="hero-intro reveal" data-delay="3">
                {site.intro}
              </p>
              <div className="hero-actions reveal" data-delay="3">
                <Link to="/#work" className="btn btn-primary">
                  Selected work
                  <ArrowRight size={13} />
                </Link>
                <a href={site.github} className="btn btn-ghost" target="_blank" rel="noreferrer noopener">
                  <GithubIcon size={14} /> GitHub
                </a>
              </div>
            </div>

            <aside className="hero-side reveal" data-delay="2" aria-label="Current focus">
              <div className="hero-side-head">
                <span className="hero-side-title">Currently</span>
                <span className="status-dot" aria-hidden="true" />
              </div>
              <ul className="hero-focus">
                <li>
                  <span>01</span> Applied ML &amp; evaluation
                </li>
                <li>
                  <span>02</span> Computer vision
                </li>
                <li>
                  <span>03</span> Audio &amp; speech
                </li>
                <li>
                  <span>04</span> Full-stack engineering
                </li>
              </ul>
              <div className="monitor-glyphs" aria-hidden="true">
                <span className="monitor-glyph" />
                <span className="monitor-glyph on" />
                <span className="monitor-glyph" />
              </div>
              <p className="mono" style={{ marginTop: 18 }}>
                Final-year @ ESPRIT · seeking an internship
              </p>
            </aside>
          </div>

          <div className="scroll-cue reveal">Scroll to inspect the work</div>
        </div>
      </section>

      <Metrics
        metrics={[
          { value: '5', label: 'selected systems' },
          { value: '30/30', label: 'gaze selections correct' },
          { value: '17', label: 'radio streams monitored' },
          { value: '77', label: 'tests in one CV project' },
        ]}
      />

      <section className="section" id="work">
        <div className="container">
          <SectionHead
            index="01 — Selected work"
            title={
              <>
                Systems built to be <em>measured</em>.
              </>
            }
            note="Five projects, ordered by technical depth and how honestly their behaviour can be demonstrated. Every figure below is traceable to a repository or a saved run."
          />
          <div className="work-list">
            {projects.map((project) => (
              <WorkRow project={project} key={project.slug} />
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="demos">
        <div className="container">
          <SectionHead
            index="02 — Try it"
            title={
              <>
                Demos that run <em>here</em>, not on a slide.
              </>
            }
            note="Two run the real algorithms in your browser; three are guided walkthroughs of the actual workflows. Nothing is a screenshot."
          />
          <div className="demo-grid">
            <Link to="/demos/gaze" className="demo-card reveal">
              <DemoVisual variant="gaze" />
              <span className="demo-badge">
                <span className="status-dot" aria-hidden="true" /> Runs in your browser
              </span>
              <div className="demo-card-body">
                <h3>Gaze monitor selection</h3>
                <p>
                  Calibrate three screens with your webcam and watch the same landmark → iris → classifier
                  pipeline pick LEFT, CENTER or RIGHT. All processing stays on-device.
                </p>
                <span className="demo-card-link">
                  Open the demo <ArrowRight size={12} />
                </span>
              </div>
            </Link>

            <Link to="/demos/fairplay" className="demo-card reveal" data-delay="1">
              <DemoVisual variant="audio" />
              <span className="demo-badge">
                <span className="status-dot" aria-hidden="true" /> Real DSP in the browser
              </span>
              <div className="demo-card-body">
                <h3>Audio fingerprinting</h3>
                <p>
                  A TypeScript port of the FairPlay matcher: STFT peaks, landmark hashes, offset histograms.
                  Identify a degraded excerpt, record with your microphone, or upload a clip.
                </p>
                <span className="demo-card-link">
                  Open the demo <ArrowRight size={12} />
                </span>
              </div>
            </Link>
          </div>

          <div className="demo-strip">
            <Link to="/demos/medcase" className="demo-strip-item reveal">
              <span className="demo-strip-kind">Guided walkthrough</span>
              <strong>MED CASE</strong>
              <p>A student answers a case, the rubric scores it 40/30/20/10, and the formateur publishes a grade.</p>
              <span className="demo-strip-link">Open <ArrowRight size={12} /></span>
            </Link>
            <Link to="/demos/tutortrack" className="demo-strip-item reveal" data-delay="1">
              <span className="demo-strip-kind">Guided walkthrough</span>
              <strong>TutorTrack</strong>
              <p>Schedule a session, complete it, and watch prepaid payments recompute for pupils and parents.</p>
              <span className="demo-strip-link">Open <ArrowRight size={12} /></span>
            </Link>
            <Link to="/demos/budget" className="demo-strip-item reveal" data-delay="2">
              <span className="demo-strip-kind">Guided walkthrough</span>
              <strong>Budget Manager</strong>
              <p>Log transactions, then compare weekly, monthly and semester plans against real spending.</p>
              <span className="demo-strip-link">Open <ArrowRight size={12} /></span>
            </Link>
          </div>
        </div>
      </section>

      <section className="section" id="capabilities">
        <div className="container">
          <SectionHead
            index="03 — Capabilities"
            title={
              <>
                Tools I can <em>defend</em>.
              </>
            }
            note="Only what appears in the projects or the CV. If it is listed here, there is code behind it."
          />
          <div className="skills-grid reveal">
            {site.skillGroups.map((group) => (
              <div className="skill-group" key={group.title}>
                <h3>{group.title}</h3>
                <ul>
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="about">
        <div className="container">
          <SectionHead
            index="04 — About"
            title={
              <>
                Between the model and the <em>product</em>.
              </>
            }
          />
          <div className="about-grid">
            <div className="about-copy reveal">
              {site.about.map((paragraph) => (
                <p key={paragraph.slice(0, 24)}>{paragraph}</p>
              ))}
            </div>
            <div className="reveal" data-delay="1">
              <div className="timeline">
                {site.education.map((item) => (
                  <div className="timeline-item" key={item.title}>
                    <div className="timeline-period">{item.period}</div>
                    <div className="timeline-title">{item.title}</div>
                    <div className="timeline-org">{item.org}</div>
                    <p className="timeline-note">{item.note}</p>
                  </div>
                ))}
              </div>
              <div className="cert-block">
                <h3>Certifications</h3>
                <ul className="cert-list">
                  {site.certifications.map((certification) => (
                    <li key={certification}>{certification}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="contact" id="contact">
        <div className="container">
          <div className="mono reveal">05 — Contact</div>
          <h2 className="contact-title reveal" data-delay="1">
            Let’s build something <em>honest</em>.
          </h2>
          <a className="contact-email reveal" data-delay="2" href={`mailto:${site.email}`}>
            {site.email}
          </a>
          <div className="contact-links reveal" data-delay="3">
            <a href={site.github} className="btn btn-ghost" target="_blank" rel="noreferrer noopener">
              <GithubIcon size={14} /> github.com/{site.githubHandle}
            </a>
            <a href={`mailto:${site.email}`} className="btn btn-ghost">
              <MailIcon size={14} /> Email
            </a>
          </div>
          <p className="mono" style={{ marginTop: 30 }}>
            {site.location} · {site.timezone} · open to relocation
          </p>
        </div>
      </section>
    </>
  )
}
