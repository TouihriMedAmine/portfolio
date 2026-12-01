export type Pt = { x: number; y: number; z: number }

export const L = {
  eyeOuterL: 33,
  eyeInnerL: 133,
  eyeOuterR: 263,
  eyeInnerR: 362,
  noseTip: 1,
  irisL: 468,
  irisR: 473,
  lidTopL: 159,
  lidBottomL: 145,
  lidTopR: 386,
  lidBottomR: 374,
} as const

export function dist(a: Pt, b: Pt) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function mid(a: Pt, b: Pt): Pt {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 }
}

export type GazeFeatures = {
  interocular: number
  yaw: number
  iris: number
  openness: number | null
  raw: number
}

/**
 * Fuses head yaw (nose relative to the eye midpoint) with iris offset inside
 * the eye opening. Both are normalised by interocular distance so the signal
 * does not depend on how far the face is from the camera.
 */
export function gazeFeatures(lm: Pt[]): GazeFeatures {
  const outerL = lm[L.eyeOuterL]
  const innerL = lm[L.eyeInnerL]
  const outerR = lm[L.eyeOuterR]
  const innerR = lm[L.eyeInnerR]
  const nose = lm[L.noseTip]

  const interocular = Math.max(dist(outerL, outerR), 1e-6)
  const eyeMid = mid(outerL, outerR)
  const yaw = (nose.x - eyeMid.x) / interocular

  let iris = 0
  if (lm[L.irisL] && lm[L.irisR]) {
    const eyeMidL = mid(outerL, innerL)
    const eyeMidR = mid(innerR, outerR)
    const offL = (lm[L.irisL].x - eyeMidL.x) / interocular
    const offR = (lm[L.irisR].x - eyeMidR.x) / interocular
    iris = (offL + offR) / 2
  }

  let openness: number | null = null
  if (lm[L.lidTopL] && lm[L.lidBottomL]) {
    const openL = Math.abs(lm[L.lidTopL].y - lm[L.lidBottomL].y) / interocular
    const openR = Math.abs(lm[L.lidTopR].y - lm[L.lidBottomR].y) / interocular
    openness = (openL + openR) / 2
  }

  const raw = 0.55 * yaw + 1.9 * iris
  return { interocular, yaw, iris, openness, raw }
}

export type Calibration = {
  center: number
  left: number
  right: number
}

export type Side = 'left' | 'center' | 'right'

/** Signed horizontal position in [-1, 1]; negative = user's left. */
export function normaliseSignal(raw: number, cal: Calibration | null): number | null {
  if (!cal) return null
  const dl = cal.left - cal.center
  const dr = cal.right - cal.center
  if (Math.abs(dl) < 0.006 || Math.abs(dr) < 0.006) return null
  const scale = Math.max(Math.abs(dl), Math.abs(dr))
  let x = (raw - cal.center) / scale
  if (dr < dl) x = -x
  return Math.max(-1.4, Math.min(1.4, x))
}

export function classify(x: number | null, threshold = 0.42): Side {
  if (x === null) return 'center'
  if (x <= -threshold) return 'left'
  if (x >= threshold) return 'right'
  return 'center'
}

/** Majority vote over the last N frames, same idea as the desktop dwell logic. */
export class VoteWindow {
  private frames: Side[] = []
  private size: number

  constructor(size = 9) {
    this.size = size
  }

  push(side: Side): Side {
    this.frames.push(side)
    if (this.frames.length > this.size) this.frames.shift()
    const counts: Record<Side, number> = { left: 0, center: 0, right: 0 }
    for (const f of this.frames) counts[f]++
    let best: Side = 'center'
    let bestN = 0
    for (const key of ['left', 'center', 'right'] as Side[]) {
      if (counts[key] > bestN) {
        bestN = counts[key]
        best = key
      }
    }
    return bestN > this.frames.length / 2 ? best : 'center'
  }

  clear() {
    this.frames = []
  }
}
