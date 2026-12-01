import { buildIndex, fingerprint, type CatalogIndex, type Fingerprint } from './dsp'

export const SR = 44100

export type DemoTrack = {
  id: string
  title: string
  bpm: number
  seconds: number
  samples: Float32Array
}

type Spec = {
  id: string
  title: string
  bpm: number
  seconds: number
  seed: number
  chords: number[][]
  roots: number[]
  melody: number[]
  padGain: number
  melodyGain: number
  melodyDecay: number
}

const SPECS: Spec[] = [
  {
    id: 'neon-corridor',
    title: 'Neon Corridor',
    bpm: 104,
    seconds: 12,
    seed: 0x9e3779b9,
    chords: [
      [57, 60, 64],
      [53, 57, 60],
      [48, 52, 55],
      [55, 59, 62],
    ],
    roots: [45, 41, 36, 43],
    melody: [69, 72, 76, 72, 69, 64, 67, 72, 74, 72, 69, 64],
    padGain: 0.085,
    melodyGain: 0.13,
    melodyDecay: 0.3,
  },
  {
    id: 'paper-satellites',
    title: 'Paper Satellites',
    bpm: 124,
    seconds: 12,
    seed: 0x2545f491,
    chords: [
      [50, 53, 57],
      [46, 50, 53],
      [41, 45, 48],
      [48, 52, 55],
    ],
    roots: [38, 34, 29, 36],
    melody: [74, 77, 81, 77, 74, 69, 72, 77, 79, 77, 74, 69],
    padGain: 0.07,
    melodyGain: 0.12,
    melodyDecay: 0.22,
  },
  {
    id: 'low-tide',
    title: 'Low Tide',
    bpm: 78,
    seconds: 12,
    seed: 0x7f4a7c15,
    chords: [
      [40, 47, 52],
      [36, 43, 48],
      [43, 47, 50],
      [38, 45, 50],
    ],
    roots: [28, 24, 31, 26],
    melody: [64, 67, 71, 67, 62, 59, 64, 67],
    padGain: 0.1,
    melodyGain: 0.09,
    melodyDecay: 0.45,
  },
]

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hz(midi: number) {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

function addTone(
  buf: Float32Array,
  sr: number,
  startSec: number,
  durSec: number,
  freq: number,
  gain: number,
  harmonics: number[],
  attack = 0.01,
  release = 0.5,
) {
  const start = Math.floor(startSec * sr)
  const len = Math.floor(durSec * sr)
  const n = Math.min(len, buf.length - start)
  if (n <= 0) return
  const attackN = Math.max(1, Math.floor(attack * sr))
  for (let i = 0; i < n; i++) {
    const t = i / sr
    const env = Math.min(1, i / attackN) * Math.exp(-t * release)
    let v = 0
    for (let h = 0; h < harmonics.length; h++) v += harmonics[h] * Math.sin(2 * Math.PI * freq * (h + 1) * t)
    buf[start + i] += v * env * gain
  }
}

function addNoise(buf: Float32Array, sr: number, startSec: number, durSec: number, gain: number, rng: () => number) {
  const start = Math.floor(startSec * sr)
  const n = Math.min(Math.floor(durSec * sr), buf.length - start)
  if (n <= 0) return
  for (let i = 0; i < n; i++) {
    const env = Math.exp(-(i / sr) * 60)
    buf[start + i] += (rng() * 2 - 1) * env * gain
  }
}

function addKick(buf: Float32Array, sr: number, startSec: number, gain: number) {
  const start = Math.floor(startSec * sr)
  const n = Math.min(Math.floor(0.16 * sr), buf.length - start)
  if (n <= 0) return
  let phase = 0
  for (let i = 0; i < n; i++) {
    const t = i / sr
    const f = 130 * Math.exp(-t * 22) + 42
    phase += (2 * Math.PI * f) / sr
    const env = Math.exp(-t * 16)
    buf[start + i] += Math.sin(phase) * env * gain
  }
}

function render(spec: Spec): DemoTrack {
  const { bpm, seconds, seed } = spec
  const n = Math.floor(seconds * SR)
  const buf = new Float32Array(n)
  const rng = mulberry32(seed)
  const beat = 60 / bpm
  const barBeats = 4

  for (let bar = 0; bar * barBeats * beat < seconds; bar++) {
    const barStart = bar * barBeats * beat
    const chord = spec.chords[bar % spec.chords.length]
    const root = spec.roots[bar % spec.roots.length]

    for (const note of chord) {
      addTone(buf, SR, barStart, beat * 2.1, hz(note), spec.padGain, [1, 0.42, 0.18, 0.08], 0.08, 1.1)
      addTone(buf, SR, barStart, beat * 2.1, hz(note) * 1.004, spec.padGain * 0.5, [1, 0.3, 0.1], 0.1, 1.0)
    }

    for (let b = 0; b < barBeats; b++) {
      const t0 = barStart + b * beat
      if (t0 >= seconds) break
      addTone(buf, SR, t0, beat * 0.9, hz(root), 0.17, [1, 0.5, 0.2], 0.01, 3.2)
      if (b % 2 === 0) addKick(buf, SR, t0, 0.3)
      addNoise(buf, SR, t0 + beat / 2, 0.05, 0.05, rng)
      addNoise(buf, SR, t0, 0.04, 0.03, rng)

      for (let s = 0; s < 2; s++) {
        const ts = t0 + (s * beat) / 2
        if (ts >= seconds) break
        if (rng() < 0.38) continue
        const degIndex = (bar * 2 + b * 2 + s) % spec.melody.length
        const note = spec.melody[degIndex] + (rng() < 0.15 ? 12 : 0)
        addTone(buf, SR, ts, beat * 0.62, hz(note), spec.melodyGain, [1, 0.35, 0.16, 0.06], 0.005, spec.melodyDecay * 6)
      }
    }
  }

  let peak = 0
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(buf[i]))
  const g = peak > 0 ? 0.85 / peak : 1
  for (let i = 0; i < n; i++) buf[i] *= g

  return { id: spec.id, title: spec.title, bpm, seconds, samples: buf }
}

export function synthesizeCatalog(): DemoTrack[] {
  return SPECS.map(render)
}

export type IndexedTrack = { track: DemoTrack; fp: Fingerprint }

export function buildCatalogIndex(tracks: DemoTrack[]): { indexed: IndexedTrack[]; index: CatalogIndex } {
  const indexed: IndexedTrack[] = tracks.map((track) => ({ track, fp: fingerprint(track.samples, SR) }))
  const index = buildIndex(indexed.map((it) => ({ id: it.track.id, hashes: it.fp.hashes })))
  return { indexed, index }
}

export function slice(samples: Float32Array, startSec: number, durSec: number): Float32Array {
  const start = Math.floor(startSec * SR)
  const n = Math.floor(durSec * SR)
  return samples.slice(start, Math.min(samples.length, start + n))
}

/** Add broadband noise + gentle gain change, like a phone recording of a speaker. */
export function degrade(clip: Float32Array, seed = 7): Float32Array {
  const rng = mulberry32(seed)
  const out = new Float32Array(clip.length)
  let peak = 0
  for (let i = 0; i < clip.length; i++) peak = Math.max(peak, Math.abs(clip[i]))
  const norm = peak > 0 ? 0.7 / peak : 1
  let lp = 0
  for (let i = 0; i < clip.length; i++) {
    lp = lp * 0.72 + clip[i] * norm * 0.28
    out[i] = lp * 0.85 + (rng() * 2 - 1) * 0.028
  }
  return out
}

export function fingerprintClip(clip: Float32Array): Fingerprint {
  return fingerprint(clip, SR)
}
