import { useEffect, useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from 'react'

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const getSnapshot = () => window.location.pathname + window.location.search + window.location.hash

function stripBase(value: string) {
  if (BASE && value.startsWith(BASE)) {
    const rest = value.slice(BASE.length)
    return rest === '' ? '/' : rest
  }
  return value || '/'
}

export function href(to: string) {
  const path = to.startsWith('/') ? to : `/${to}`
  return `${BASE}${path === '/' ? '/' : path}`
}

export function navigate(to: string, options: { replace?: boolean } = {}) {
  const url = href(to)
  if (options.replace) window.history.replaceState(null, '', url)
  else window.history.pushState(null, '', url)
  emit()
  const [, hash] = to.split('#')
  if (hash) {
    requestAnimationFrame(() => {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  } else {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', emit)
}

export function useLocation() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => '/')
  return stripBase(raw)
}

export function usePathname() {
  const path = useLocation().split(/[?#]/)[0]
  return path.length > 1 ? path.replace(/\/+$/, '') : path
}

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; replace?: boolean }

export function Link({ to, replace, onClick, ...rest }: LinkProps) {
  const isExternal = /^(https?:|mailto:|tel:)/.test(to)
  const isHash = to.startsWith('#')

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event)
    if (isExternal || isHash) return
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (rest.target && rest.target !== '_self') return
    event.preventDefault()
    navigate(to, { replace })
  }

  return (
    <a
      href={isExternal || isHash ? to : href(to)}
      onClick={handleClick}
      {...(isExternal ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
      {...rest}
    />
  )
}

export function useScrollToHash() {
  const location = useLocation()
  useEffect(() => {
    const [, hash] = location.split('#')
    if (!hash) return
    const frame = requestAnimationFrame(() => {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    return () => cancelAnimationFrame(frame)
  }, [location])
}
