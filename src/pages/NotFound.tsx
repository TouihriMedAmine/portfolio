import { Link } from '../lib/router'
import { ArrowLeft } from '../components/Icons'

export function NotFound() {
  return (
    <div className="container" style={{ paddingTop: 180, paddingBottom: 120, minHeight: '70vh' }}>
      <p className="mono">Error 404</p>
      <h1 className="serif" style={{ fontSize: 'clamp(3rem, 9vw, 6rem)', lineHeight: 1, marginTop: 20 }}>
        This page is not in the index.
      </h1>
      <p className="lead" style={{ marginTop: 24 }}>
        The link may be old or mistyped. The selected work is still on the home page.
      </p>
      <Link to="/" className="btn btn-primary" style={{ marginTop: 36 }}>
        <ArrowLeft size={13} /> Back to the index
      </Link>
    </div>
  )
}
