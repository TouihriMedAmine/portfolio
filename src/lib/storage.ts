import { useEffect, useState } from 'react'

export function readStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw) return JSON.parse(raw) as T
  } catch {
    /* corrupted or unavailable storage falls back to seed data */
  }
  return fallback()
}

export function usePersistentState<T>(key: string, fallback: () => T) {
  const [state, setState] = useState<T>(() => readStorage(key, fallback))
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch {
      /* quota or private mode: the demo still works, just without persistence */
    }
  }, [key, state])
  const reset = () => setState(fallback())
  return [state, setState, reset] as const
}

export function uid() {
  return Math.random().toString(36).slice(2, 9)
}

export function monthKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function shiftMonth(key: string, delta: number) {
  const [y, m] = key.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return monthKey(d)
}

export function monthLabel(key: string) {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}

export function isoDay(day: number) {
  const d = new Date()
  const y = d.getFullYear()
  const m = d.getMonth()
  const max = new Date(y, m + 1, 0).getDate()
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(Math.min(day, max)).padStart(2, '0')}`
}

export function money(n: number) {
  return n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
