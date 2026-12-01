import { lazy, Suspense, useEffect } from 'react'
import { Nav } from './components/Nav'
import { Footer } from './components/Footer'
import { Home } from './pages/Home'
import { ProjectPage } from './pages/Project'
import { NotFound } from './pages/NotFound'
import { projectBySlug } from './content/project-data'
import { usePathname, useScrollToHash } from './lib/router'
import { useReveal } from './lib/useReveal'

const GazeDemo = lazy(() => import('./pages/demos/GazeDemo'))

const HOSTED: Record<string, string> = {
  '/demos/fairplay': 'https://fairplay-airplay-qvfmip5oruz.qoder.website',
  '/demos/medcase': 'https://med-case-qvfmip5oruz.qoder.website',
  '/demos/tutortrack': 'https://tutortrack-qvfmip5oruz.qoder.website',
  '/demos/budget': 'https://budget-manager-qvfmip5oruz.qoder.website',
}

export default function App() {
  const pathname = usePathname()
  useReveal()
  useScrollToHash()

  const hosted = HOSTED[pathname]
  useEffect(() => {
    if (hosted) window.location.replace(hosted)
  }, [hosted])

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [pathname])

  useEffect(() => {
    const project = pathname.startsWith('/work/') ? projectBySlug(pathname.replace('/work/', '')) : undefined
    const titles: Record<string, string> = {
      '/demos/gaze': 'GazeSwitch demo — Amine Touihri',
    }
    document.title = project
      ? `${project.title} — Amine Touihri`
      : titles[pathname] ?? 'Amine Touihri — AI / Machine Learning Engineer'
  }, [pathname])

  let view
  if (pathname === '/' || pathname === '') {
    view = <Home />
  } else if (pathname.startsWith('/work/')) {
    const project = projectBySlug(pathname.replace('/work/', ''))
    view = project ? <ProjectPage project={project} /> : <NotFound />
  } else if (pathname === '/demos/gaze') {
    view = <GazeDemo />
  } else if (hosted) {
    view = <div className="container" style={{ padding: '160px 0', minHeight: '50vh' }}><span className="mono">Opening the live app…</span></div>
  } else {
    view = <NotFound />
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Suspense fallback={<div className="container" style={{ padding: '160px 0', minHeight: '60vh' }}><span className="mono">Loading demo…</span></div>}>
          {view}
        </Suspense>
      </main>
      <Footer />
    </>
  )
}
